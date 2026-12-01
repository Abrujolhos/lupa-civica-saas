@echo off
title Lupa Civica
cd /d %~dp0
if not exist node_modules (
  echo A instalar dependencias...
  call npm install
)
echo A iniciar Lupa Civica (API na porta 3001, interface na porta 3000)...
start "Lupa Civica" cmd /k "npm run dev"
timeout /t 4 >nul
start http://localhost:3000
