@echo off
title Lupa Civica Portugal - Executavel 1-Clique
color 0A
echo =========================================================================
echo       LUPA CIVICA PORTUGAL - PUBLIC PROCUREMENT RISK ANALYTICS
echo =========================================================================
echo.
echo [1/3] A iniciar Servidor Backend Express (Porta 3001)...
start "Lupa Civica Server" cmd /k "cd /d %~dp0 && node server/index.js"

echo.
echo [2/3] A iniciar Frontend Vite Trycompai UI (Porta 3000)...
start "Lupa Civica Frontend" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo [3/3] A abrir aplicacao no navegador em http://localhost:3000 ...
timeout /t 3 >nul
start http://localhost:3000

echo.
echo =========================================================================
echo  APLICACAO EM EXECUCAO COM SUCESSO!
echo  Para fechar, feche as janelas de comando abertas.
echo =========================================================================
pause
