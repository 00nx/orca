# Orca C2 — USB Portable Package Guide

This project is the **USB plug-and-play (portable)** build of [Orca C2](https://github.com/00nx/orca).
Copy the whole folder to a USB drive and run it on any **Windows 10/11 x64** machine by
double-clicking — no Node.js installation required, and no dependency on a fixed drive letter.

> ⚠️ For **educational, authorized red-team engagements and legitimate security research** only.
> Using it against any system or network without authorization is illegal.

## Directory Layout

```
orca/
├── start_orca.bat        ← MAIN ENTRY: starts server + TUI control panel
├── build_artifact.bat    ← builds the implant .exe (optional gateway argument)
├── rebuild_deps.bat      ← reinstalls dependencies (needs network)
├── README_USB.md         ← this guide
├── runtime\node\         ← bundled portable Node.js (nothing to install)
├── server/ ui/ utils/    ← Orca source (server / UI / builder)
├── src/                  ← implant source (Electron)
├── node_modules/ src\node_modules\  ← preinstalled dependencies
├── builds\               ← implant .exe output (ships with OrcaClient\OrcaClient.exe)
├── data\                 ← runtime data (device database db.sqlite)
└── config.js             ← ports / data directory and other settings
```

## Usage

### 1. Start the operator console

Put the whole folder on a USB drive → plug it into a Windows machine → double-click
**`start_orca.bat`**.

- The script `cd`s to its own folder and prefers the bundled `runtime\node\node.exe`.
- A Blessed TUI control panel opens: `Device Interaction` (view devices / send commands),
  `Build Artifact` (build an implant online), and more.
- The console listens on `0.0.0.0:3010` and stores data in `data\db.sqlite` (anchored to
  the project folder, so changing drive letters does not lose data).

### 2. Build the implant .exe

> A ready-to-use implant is included: `builds\OrcaClient\OrcaClient.exe`, pointing at
> `ws://localhost:3010` (for local testing on the operator machine). Before deploying to
> another machine, rebuild it with the proper gateway as shown below.

- Option A (CLI, recommended):
  ```
  build_artifact.bat MyAgent
  build_artifact.bat MyAgent ws://192.168.1.10:3010
  ```
  The resulting exe is written to `builds\MyAgent\MyAgent.exe`.

- Option B (inside the TUI): choose `Build Artifact` in the control panel, enter a name and
  press Enter. The gateway is taken from `config.gateway` in `src\package.json`.

> **About the gateway**: the callback address is baked into the implant at build time.
> - **Same-machine testing**: `ws://localhost:3010` (default).
> - **Deployed to another machine**: use the operator's LAN/WAN address, e.g.
>   `ws://192.168.1.10:3010`; across the internet forward port 3010 with ngrok/cloudflared
>   or similar.
>
> You can rebuild at any time with `build_artifact.bat <name> <new-gateway>` without
> affecting earlier artifacts.

> **Build notes**:
> - Works on **FAT32/exFAT USB drives**: the builder packs in place inside `src\` (no NTFS
>   junctions / symlinks) and does not copy `node_modules`.
> - Artifacts are **unsigned** portable executables (the signing/editing step is disabled
>   to avoid winCodeSign symlink privilege issues). Use only in authorized environments.
> - The first build on a new machine downloads electron-builder components. If the network
>   is unreliable, run this in a terminal first:
>   ```
>   set ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/
>   set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
>   ```
> - Do not run multiple builds at the same time (they share `src\package.json`).

## I2P Covert Callback (optional)

The default gateway is `ws://localhost:3010` (same-machine / LAN testing). If the
engagement RoE requires **hiding the real C2 address and avoiding a public IP**, route
all callbacks and reverse-shell traffic through the **I2P** distributed anonymity network:

```
Operator                              Target (implant)
┌────────────────────┐         ┌────────────────────────────┐
│ Orca C2 server:3010 │         │ implant  ──► 127.0.0.1:4447 │
│        ▲           │         │     (local I2P SOCKS)      │
│ I2P server tunnel   │         └───────────┬────────────────┘
└────────┼────────────┘                     │
         └───── I2P network (garlic routing / layered obfuscation / distributed forwarding) ──┘
```

- **How it works**: the implant only talks to the SOCKS proxy of the **local** I2P daemon
  (default `127.0.0.1:4447`) and never connects to a public C2 address directly. When the
  gateway is an `.i2p` destination, traffic is tunnelled automatically (see `src\i2p.js`).
  Inside I2P it is obfuscated and forwarded across thousands of nodes, so neither side
  sees the other's real IP.
- **Operator side**: run an I2P router (i2pd or the Java I2P router) on the operator machine
  and add a **server tunnel** pointing at `127.0.0.1:3010`. Run `node utils\i2p.js` to print
  the tunnel configuration and instructions (or set `I2P.enabled = true` in `config.js` to
  print it automatically at server start).
- **Target side**: the target machine also needs its own I2P router (a working local SOCKS
  proxy is enough).
- **Build the implant**:
  ```
  build_artifact.bat Agent ws://<your-b32>.i2p:3010
  ```
  Use the `.b32.i2p` destination generated by your router console as the baked-in gateway.
- **No public endpoint needed**: no ngrok/cloudflared/port forwarding; port 3010 is only
  reachable through the local I2P tunnel.
- **Overridable defaults**: `ORCA_I2P_SOCKS_HOST` / `ORCA_I2P_SOCKS_PORT`
  (default `127.0.0.1:4447`).

> **Metadata neutralisation**: the builder strips framework/author identity metadata from
> artifacts (author, description, repository links); implant logs and messages carry no
> builder identifiers. Do not put real identity information into command output or payloads.

## Moving to Another Computer / USB Drive

1. Just copy the entire `orca` folder (you may delete unused old exes under `builds\` first).
2. If `node_modules` was removed by mistake, double-click `rebuild_deps.bat` (needs network)
   to reinstall. The Node runtime lives in `runtime\node`.

## FAQ

- **Nothing happens / "Node.js not found"**: make sure `runtime\node\node.exe` exists. If
  not, extract the Node.js v20+ win-x64 zip into `runtime\node`.
- **360/Defender flags the implant**: it is Electron-based, and any C2/remote-control sample
  may be flagged by AV. Source-level measures (PE metadata neutralisation, runtime decoding
  of command tokens, etc.) are already in place; if it still gets quarantined, **prefer
  requesting a whitelist from the engagement organizer under the RoE**, or add an exclusion
  for the tool directory. See **`README_EVASION.md`** in the same folder for details
  (including msfvenom practices and a checklist).
- **Data lost after moving machines**: data lives in `data\`; make sure the copy includes it.

## Bundled Node Version

`runtime\node` contains Node.js **v24.13.0** win-x64 (matching the original setup so the
`better-sqlite3` native module ABI matches). If you replace it, use the **same version**
and re-run `rebuild_deps.bat`.
