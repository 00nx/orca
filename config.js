// server/config.js

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';


/* global config */


export const VERBOSE = 'off'; // on or off



/* =====================
   PATH SETUP
===================== */

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Anchored to this file's directory so the whole project is relocatable
// (works from any drive letter / folder, e.g. a USB stick).
export const DATA_DIR = path.join(__dirname, 'data');

// Auto-create /data folder if missing
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const DB_PATH = path.join(DATA_DIR, 'db.sqlite');

/* =====================
   SERVER CONFIG
===================== */

export const PORT = 3010;

export const HEARTBEAT_TIMEOUT_SECONDS = 90;

export const TIMEOUT_CHECK_INTERVAL_MS = 30_000;

/* =====================
   I2P TRANSPORT (operator side)
===================== */

// The C2 server itself always listens on the local port above. To expose it
// over I2P, an I2P router on the operator box runs a "server tunnel" that
// forwards an .i2p port to this local port (see `node utils/i2p.js`).
// Implants then only ever talk to their own local I2P SOCKS proxy, so the
// C2 endpoint needs no public IP / port-forward and both sides stay hidden
// behind I2P's distributed traffic (reduces attribution in authorized engagements).
export const I2P = {
  enabled: false,          // set true to print the tunnel guide at boot
  serverTunnelPort: PORT   // .i2p-side port used in the tunnel
};
