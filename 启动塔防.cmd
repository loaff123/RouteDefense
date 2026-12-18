@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
where.exe node.exe >nul 2>nul || (echo 未找到 Node.js。请在装有 Node.js 的电脑上运行，或使用本地静态服务器。 & pause & exit /b 1)
node.exe "%~dp0server.mjs"
if errorlevel 1 pause
