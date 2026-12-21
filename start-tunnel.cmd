@echo off
chcp 65001 >nul
title Tunnel - День рождения Йоси

echo.
echo 1) Убедись, что Apache в XAMPP запущен (localhost открывается).
echo 2) Временно выключи VPN / Happ / прокси — иначе туннель часто не поднимается.
echo.
echo Запускаю Cloudflare Tunnel на http://127.0.0.1:80 ...
echo Окно не закрывай, пока сайт должен быть доступен гостям.
echo.

set "CF=C:\Program Files (x86)\cloudflared\cloudflared.exe"
if not exist "%CF%" set "CF=C:\Program Files\cloudflared\cloudflared.exe"
if not exist "%CF%" (
  echo cloudflared не найден. Установи: winget install Cloudflare.cloudflared
  pause
  exit /b 1
)

"%CF%" tunnel --protocol http2 --url http://127.0.0.1:80
echo.
echo Туннель остановлен.
pause
