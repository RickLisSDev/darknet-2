@echo off
cd /d "%~dp0"
set "FACTION_HOST="
set /p "FACTION_HOST=LAN IPv4 (Enter = 127.0.0.1): "
node faction-server.mjs
pause
