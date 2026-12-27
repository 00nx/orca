/*
 * src/i2p.js — self-contained I2P transport support for the implant.
 *
 * When the C2 gateway is an `.i2p` destination the implant MUST NOT talk to
 * the server directly: every byte goes through the local I2P daemon's SOCKS
 * proxy (default 127.0.0.1:4447). From there the traffic is carried inside
 * the I2P network — garlic-routed, mixed and re-encrypted hop by hop — which
 * is what hides the operator and the implant behind I2P's distributed
 * traffic (reduces attribution in authorized red-team engagements).
 *
 * Only the loopback I2P daemon address is ever contacted by the implant, so
 * the beacon itself never learns (or leaks) the real C2 endpoint IP.
 *
 * No third-party dependency is required: this is a minimal SOCKS5 client
 * that plugs into `ws` the same way `socks-proxy-agent`/`agent-base` does
 * (by overriding `http.Agent#addRequest` and handing the connected socket to
 * the outgoing request via `req.onSocket`).
 */

import net from 'net';
import http from 'http';

/* Default I2P SOCKS proxy endpoints (i2pd and the Java I2P router both ship
 * a SOCKS proxy on 127.0.0.1:4447 out of the box). */
export const DEFAULT_SOCKS_HOST = '127.0.0.1';
export const DEFAULT_SOCKS_PORT = 4447;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

export function isI2pHostname(host) {
  if (!host) return false;
  const h = String(host).toLowerCase().replace(/\.$/, '');
  return h.endsWith('.i2p');
}

export function isI2pUrl(url) {
  try {
    return isI2pHostname(new URL(url).hostname);
  } catch {
    return false;
  }
}

function u16be(n) {
  const b = Buffer.alloc(2);
  b.writeUInt16BE(n, 0);
  return b;
}

/* ------------------------------------------------------------------ */
/*  Minimal SOCKS5 agent that tunnels the WebSocket through I2P         */
/* ------------------------------------------------------------------ */

export class I2pSocksAgent extends http.Agent {
  constructor({ host = DEFAULT_SOCKS_HOST, port = DEFAULT_SOCKS_PORT } = {}) {
    super({ keepAlive: false, maxSockets: Infinity });
    this.socksHost = host;
    this.socksPort = port;
  }

  /* ws -> http.request({agent: this}) -> addRequest(req, options)
   * `options.host` / `options.port` are the .i2p destination we want. */
  addRequest(req, options) {
    const host = options?.host || options?.hostname;
    const port = Number(options?.port) || 80;

    // Anything that is not an .i2p destination is connected directly.
    if (!isI2pHostname(host)) {
      return super.addRequest(req, options);
    }

    this._socksConnect(host, port, (err, socket) => {
      if (err) {
        req.destroy(err);
        return;
      }
      req.onSocket(socket);
    });
  }

  /* Open a TCP stream to `host:port` through the local I2P SOCKS proxy. */
  _socksConnect(host, port, cb) {
    const socket = net.connect(this.socksPort, this.socksHost);
    let settled = false;
    const chunks = [];
    let stage = 0; // 0 = waiting for greeting reply, 1 = waiting for connect reply

    /* Keep a permanent no-op 'error' listener so an error that fires between
     * ownership transfers (before `req.onSocket` attaches its handlers)
     * can never crash the process with an unhandled 'error'. */
    socket.on('error', () => {});

    const timer = setTimeout(() => {
      fail(new Error(`I2P SOCKS handshake timed out (${this.socksHost}:${this.socksPort})`));
    }, 30_000);

    function fail(err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.removeListener('data', onData);
      socket.destroy();
      cb(err);
    }

    function onData(buf) {
      chunks.push(buf);
      const acc = Buffer.concat(chunks);

      if (stage === 0) {
        if (acc.length < 2) return;
        const ver = acc[0];
        const method = acc[1];
        if (ver !== 0x05 || method !== 0x00) {
          return fail(new Error('I2P SOCKS proxy rejected the no-auth method'));
        }
        stage = 1;
        chunks.length = 0;

        // SOCKS5 CONNECT with a domain target (remote DNS at the I2P proxy).
        const hostBuf = Buffer.from(host, 'utf8');
        const head = Buffer.from([0x05, 0x01, 0x00, 0x03, hostBuf.length]);
        socket.write(Buffer.concat([head, hostBuf, u16be(port)]));
        return;
      }

      // stage 1 — connect reply
      if (acc.length < 4) return;
      const status = acc[1];
      if (status !== 0x00) {
        return fail(new Error('I2P SOCKS connect failed with code 0x' + status.toString(16)));
      }
      const atyp = acc[3];
      let addrLen;
      if (atyp === 0x01) addrLen = 4; // IPv4
      else if (atyp === 0x03) addrLen = 1 + acc[4]; // domain
      else if (atyp === 0x04) addrLen = 16; // IPv6
      else return fail(new Error('I2P SOCKS unexpected address type 0x' + atyp.toString(16)));

      const total = 4 + addrLen + 2;
      if (acc.length < total) return;

      settled = true;
      clearTimeout(timer);
      socket.removeListener('data', onData);
      cb(null, socket);
    }

    socket.once('connect', () => {
      // SOCKS5 greeting: version 5, 1 method, no authentication.
      socket.write(Buffer.from([0x05, 0x01, 0x00]));
    });
    socket.on('data', onData);
    socket.once('error', (err) => fail(err));
    socket.once('close', () => fail(new Error('I2P SOCKS connection closed before handshake finished')));
  }
}

/* Convenience: build the `ws` connection options for a given gateway URL.
 * Returns an empty object for plain (non-I2P) gateways so the implant still
 * works unchanged on a local test network. */
export function buildWsOptions(rawUrl, socks = {}) {
  if (!isI2pUrl(rawUrl)) return {};

  return {
    agent: new I2pSocksAgent({
      host: socks.host || DEFAULT_SOCKS_HOST,
      port: socks.port || DEFAULT_SOCKS_PORT
    }),
    handshakeTimeout: 60_000, // I2P tunnel establishment can be slow
    perMessageDeflate: false
  };
}
