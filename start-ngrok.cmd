@echo off
chcp 65001 >nul
title Ngrok - День рождения Йоси

echo.
echo 1) Убедись, что Apache в XAMPP запущен (localhost открывается).
echo 2) VPN лучше держать выключенным.
echo.
echo Запускаю ngrok на http://127.0.0.1:80 ...
echo Окно не закрывай. Ссылка появится здесь или на http://127.0.0.1:4040
echo.

set "NGROK="
if exist "%LOCALAPPDATA%\ngrok\ngrok.exe" set "NGROK=%LOCALAPPDATA%\ngrok\ngrok.exe"
if not defined NGROK if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\Ngrok.Ngrok_Microsoft.Winget.Source_8wekyb3d8bbwe\ngrok.exe" (
  set "NGROK=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Ngrok.Ngrok_Microsoft.Winget.Source_8wekyb3d8bbwe\ngrok.exe"
)
if not defined NGROK (
  where ngrok >nul 2>&1 && set "NGROK=ngrok"
)
if not defined NGROK (
  echo ngrok не найден. Установи: winget install Ngrok.Ngrok
  pause
  exit /b 1
)

if not exist "%LOCALAPPDATA%\ngrok\ngrok.yml" (
  echo.
  echo Нужен бесплатный аккаунт ngrok и authtoken:
  echo   1. Открой https://dashboard.ngrok.com/signup
  echo   2. Скопируй Authtoken: https://dashboard.ngrok.com/get-started/your-authtoken
  echo   3. Вставь сюда команду и нажми Enter:
  echo.
  echo      "%NGROK%" config add-authtoken ВАШ_ТОКЕН
  echo.
  echo Потом снова запусти этот файл.
  echo.
  start "" "https://dashboard.ngrok.com/get-started/your-authtoken"
  pause
  exit /b 1
)

"%NGROK%" http 80
echo.
echo Туннель остановлен.
pause
