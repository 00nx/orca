@echo off
setlocal EnableExtensions
title Orca C2 - Operator Console

rem ============================================================
rem  Orca C2 - Portable USB launcher (server + TUI dashboard)
rem  Double-click to start. Works from any drive letter.
rem  Uses the bundled Node runtime in runtime\node if present.
rem ============================================================

rem Always run from this script's own folder (portable)
cd /d "%~dp0"

rem Prefer the bundled portable Node runtime if it exists
set "NODE_EXE=node"
if exist "%~dp0runtime\node\node.exe" (
    set "NODE_EXE=%~dp0runtime\node\node.exe"
    set "PATH=%~dp0runtime\node;%PATH%"
)

rem Verify Node can run
"%NODE_EXE%" --version >nul 2>nul
if errorlevel 1 (
    echo.
    echo [ERROR] Node.js was not found on this machine.
    echo         Restore the bundled runtime in runtime\node,
    echo         or install Node.js 20+ and add it to PATH.
    echo.
    pause
    exit /b 1
)

echo [*] Orca C2 starting...
echo [*] Project dir : %~dp0
echo [*] Data dir    : %~dp0data
echo.

"%NODE_EXE%" index.js

echo.
echo [*] Orca C2 stopped.
pause
