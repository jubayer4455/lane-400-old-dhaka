@echo off
title Purano Dhakar 400 Nombor Goli - Server
cd /d "%~dp0"
echo Starting Lane 400: Old Dhaka...
start http://localhost:5173/
npm run preview -- --port 5173 --host
