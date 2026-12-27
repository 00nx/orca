@echo off
setlocal EnableExtensions
title Orca C2 - Build Artifact

rem ============================================================
rem  Orca C2 - Build a standalone Windows implant .exe
rem
rem  Usage:
rem     build_artifact.bat <ArtifactName> [gateway]
rem
rem  Examples:
rem     build_artifact.bat MyAgent
rem     build_artifact.bat MyAgent ws://192.168.1.10:3010
rem     build_artifact.bat MyAgent ws://<b32>.i2p:3010   (stealth over I2P)
rem
rem  If gateway is omitted, src\package.json config.gateway is used
rem  (default: ws://localhost:3010).
rem
rem  Optional: set ORCA_I2P_SOCKS_PORT=<port> (and ORCA_I2P_SOCKS_HOST if
rem  needed) to bake a non-default local I2P SOCKS proxy into the implant.
rem  Default is 127.0.0.1:4447.
rem ============================================================

cd /d "%~dp0"

set "NODE_EXE=node"
if exist "%~dp0runtime\node\node.exe" (
    set "NODE_EXE=%~dp0runtime\node\node.exe"
    set "PATH=%~dp0runtime\node;%PATH%"
)

if "%~1"=="" (
    echo.
    echo Usage:  build_artifact.bat ^<ArtifactName^>  [gateway]
    echo.
    echo Examples:
    echo    build_artifact.bat MyAgent
    echo    build_artifact.bat MyAgent ws://192.168.1.10:3010
    echo    build_artifact.bat MyAgent ws://^<b32^>.i2p:3010   ^(stealth over I2P^)
    echo.
    echo If gateway is omitted, src\package.json config.gateway is used
    echo ^(default: ws://localhost:3010^).
    echo.
    echo Optional: ORCA_I2P_SOCKS_PORT ^<port^> / ORCA_I2P_SOCKS_HOST override
    echo the local I2P SOCKS proxy baked into the implant ^(default 127.0.0.1:4447^).
    echo.
    pause
    exit /b 1
)

set "ARTIFACT=%~1"
if not "%~2"=="" set "ORCA_GATEWAY=%~2"

echo [*] Building artifact : %ARTIFACT%
if defined ORCA_GATEWAY echo [*] Gateway          : %ORCA_GATEWAY%
echo [*] Output folder    : %~dp0builds\%ARTIFACT%
echo [*] This may take a few minutes...
echo.

"%NODE_EXE%" utils/builder.js "%ARTIFACT%"

if errorlevel 1 (
    echo.
    echo [ERROR] Build failed. See messages above.
    pause
    exit /b 1
)

echo.
echo [*] Done. EXE saved under builds\%ARTIFACT%\
pause
