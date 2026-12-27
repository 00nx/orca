@echo off
setlocal EnableExtensions
title Orca C2 - Reinstall dependencies

rem ============================================================
rem  Re-installs npm dependencies (root + src) using the bundled
rem  Node runtime if present. Use this to refresh node_modules.
rem  Requires network access.
rem ============================================================

cd /d "%~dp0"

if exist "%~dp0runtime\node\node.exe" (
    set "PATH=%~dp0runtime\node;%PATH%"
)

echo [*] Installing root dependencies...
call npm install --no-audit --no-fund

echo.
echo [*] Installing implant (src) dependencies...
pushd src
call npm install --no-audit --no-fund
popd

echo.
echo [*] All dependencies are ready.
pause
