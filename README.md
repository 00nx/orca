<div align="center">

  
  
  <h1>Orca C2</h1>
  
  <p>
    <strong>Lightweight • Cross-platform • Terminal-first C2 framework</strong><br>
    Remote command execution • Live streaming output • Elegant TUI dashboard
  </p>

  <p>
    <img src="https://img.shields.io/badge/Node.js-20+-green?style=flat-square&logo=node.js&logoColor=white" alt="Node.js"/>
    <img src="https://img.shields.io/badge/Electron-Forge-blue?style=flat-square&logo=electron" alt="Electron"/>
    <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="MIT License"/>
  </p>

</div>

<br>

<p align="center">
  <img src="images/oc.png" alt="Orca C2 Logo" width="220">
</p>


## 📍 Overview

**Orca C2** is a minimalist, educational-purpose command-and-control (C2) framework written in modern JavaScript.

- **Server + TUI Dashboard**  
  Runs on the operator's machine  
  Uses Blessed for a clean terminal UI  
  Real-time device list, command dispatch, live output streaming

- **Client (Implant/Agent)**  
  Portable Windows `.exe` built with Electron  
  WebSocket beaconing & command execution (cmd.exe or PowerShell)  
  Streams command output in real-time (chunked)
  


It consists of two main parts:

- **Server + TUI Dashboard**  
  → Runs on your control machine  
  → Blessed-based terminal user interface  
  → Real-time device list, command sending, live output streaming

- **Client (implant / agent)**  
  → Built as a portable Windows executable via Electron  
  → Connects back via WebSocket  
  → Executes commands in cmd or PowerShell  
  → Streams output live (chunked)

Designed for:

- Red team simulation & training  
- Learning C2 development  
- Understanding WebSocket-based implants  
- Terminal-first control experience

**Important:** This project is built **for educational and authorized security research purposes only**. Do not use it against systems you do not own or have explicit permission to test.

## Features

- Real-time command execution (cmd.exe & powershell.exe)
- Live streaming of command output (chunked)
- Persistent WebSocket connection with automatic reconnect
- Unique machine fingerprinting using `node-machine-id`
- Blessed-based terminal UI (TUI) control panel
- SQLite-backed device database (online/offline status, last seen, heartbeat timeout)
- One-command artifact builder (produces standalone `.exe` payloads)
- Portable Electron client (no installation needed)


### Setup

```bash
git clone https://github.com/00nx/orca.git

cd orca-c2

setup.bat
```

## Architecture

```s
┌─────────────────────┐       ┌─────────────────────┐
│  Control Server     │       │  Operator Dashboard │
│  (Node.js + ws)     │◄─────►│  (Blessed TUI)      │
└──────────┬──────────┘       └─────────────────────┘
│ WebSocket
▼
┌─────────────────────┐
│  Implant / Client   │
│  (Electron + ws)    │
└─────────────────────┘
```


## Project Structure

```s
electronc2/
├── src/
│   ├── main.js           # Electron client (implant) – connects to C2, runs commands
│   ├── server/
│   │   ├── server.js     # WebSocket + HTTP control server
│   │   └── database.js   # SQLite device management
│   ├── ui/
│   │   ├── dashboard.js  # Blessed TUI control panel
│   │   └── outputBus.js  # Pub/sub for live command output
│   └── utils/
│       ├── builder.js    # Builds standalone client .exe
│       └── logger.js     # Centralized logging to TUI
├── builds/               # Generated artifacts go here
├── package.json
└── index.js              # Entry point (starts server + dashboard)
```

## 📸 Previews

<div align="center">
  <table>
    <tr>
      <td><strong>Main Dashboard</strong></td>
      <td><strong>Device List</strong></td>
    </tr>
    <tr>
      <td>
        <img src="images/prev1.png" width="420" alt="Main TUI Dashboard"/>
      </td>
      <td>
        <img src="images/prev2.png" width="420" alt="Connected Devices List"/>
      </td>
    </tr>
    <tr>

  </table>
</div>

<br>





> [!WARNING]
> Default port is local at 3010. You will have to use ngrok or cloudflared in order to make it public.

> [!CAUTION]
> **This tool is provided strictly for educational purposes, red team engagements with explicit written permission, and authorized security research.**

> **Unauthorized use against any system or network without consent is illegal and unethical.**

<br>

---

## 🔧 Changes in This Fork

This fork builds on upstream [00nx/orca](https://github.com/00nx/orca) with portability,
an alternative transport and an interactive shell. Default behaviour is unchanged when
the new options are left untouched.

### Portable / USB-friendly layout
- `DATA_DIR` (`config.js`) is anchored to the source file instead of the current working
  directory, so the project runs from any drive letter or folder (USB stick included).
- Added launchers: `start_orca.bat` (server + TUI, prefers a bundled `runtime\node`),
  `build_artifact.bat` (CLI build with an optional gateway argument) and `rebuild_deps.bat`.
- `runtime/` and `builds/` are git-ignored, and local runtime databases (`data/*.sqlite*`)
  are kept out of the repository.
- Full portable guide: [README_USB.md](README_USB.md) (中文).

### Reworked artifact builder (`utils/builder.js`)
- Builds in place inside `src/` with the existing `src/node_modules`, instead of copying
  the tree and creating Windows directory junctions — works on FAT32/exFAT drives and is
  faster. `src/package.json` is always restored afterwards, stale output folders are
  cleaned automatically.
- Build-time overrides: `ORCA_GATEWAY` (C2 gateway, e.g. `ws://192.168.1.10:3010` or
  `ws://<b32>.i2p:3010`), `ORCA_I2P_SOCKS_HOST` / `ORCA_I2P_SOCKS_PORT`.
- Neutralises PE metadata (generic author/description, repository fields removed),
  disables the signing/editing step, and streams build output live from a terminal.

### I2P transport (`src/i2p.js`, `utils/i2p.js`)
- Dependency-free SOCKS5 agent: when the gateway is an `.i2p` destination, the implant
  tunnels its WebSocket through the local I2P router's SOCKS proxy (default
  `127.0.0.1:4447`) and never connects to the C2 directly.
- Operator helpers: `node utils/i2p.js` prints an I2P server-tunnel guide, and `config.js`
  exposes `I2P.enabled` / `I2P.serverTunnelPort` for the same guide at server boot.
- The server records the channel (`i2p-tunnel`) for I2P-registered implants instead of a
  meaningless loopback address.

### Interactive reverse shell
- New `shell` message type (`open` / `input` / `close`) between server and implant, backed
  by a persistent `cmd.exe` (or PowerShell) process per session on the same WebSocket.
- TUI: press `F2` in the device command screen to toggle shell mode; shell output is
  rendered through a dedicated bus (`subscribeShell` / `pushShell` in `ui/outputBus.js`).
- Sessions are closed automatically when the device disconnects or the operator leaves
  command mode.

### Client adjustments (`src/main.js`, `src/package.json`)
- Command-execution tokens (`cmd.exe`, `powershell.exe`, flags) are decoded at runtime
  instead of appearing as plaintext strings in the source.
- Heartbeat interval is jittered (20–40 s) and carries the transport type.
- Client `package.json` simplified (`productName` / `executableName` / `artifactName` are
  set from the artifact name at build time, unsigned portable build).

### Documentation
- [README_USB.md](README_USB.md) — USB/portable usage, build and I2P setup guide (中文).
- [README_EVASION.md](README_EVASION.md) — reducing false positives in authorized lab
  environments (中文).

