@echo off
rem Запуск Firefox в режиме ANON: отдельный профиль, всё через SOCKS5.
rem Обычный профиль Firefox не затрагивается.
rem
rem Переменные окружения (необязательные):
rem   ANON_SOCKS_HOST  хост SOCKS5 (по умолчанию 127.0.0.1 — это Tor)
rem   ANON_SOCKS_PORT  порт SOCKS5 (по умолчанию 9050)
rem   ANON_FX          путь к firefox.exe (по умолчанию "firefox")
setlocal

if "%ANON_SOCKS_HOST%"=="" set ANON_SOCKS_HOST=127.0.0.1
if "%ANON_SOCKS_PORT%"=="" set ANON_SOCKS_PORT=9050
if "%ANON_FX%"=="" set ANON_FX=firefox

set "PROFILE=%APPDATA%\FF-Anon-Profile"
if not exist "%PROFILE%" mkdir "%PROFILE%"

powershell -NoProfile -Command "(Get-Content '%~dp0user.js') -replace '__SOCKS_HOST__','%ANON_SOCKS_HOST%' -replace '__SOCKS_PORT__','%ANON_SOCKS_PORT%' | Set-Content '%PROFILE%\user.js'"

rem Красивая тема: chrome\userChrome.css -> профиль
if exist "%~dp0chrome" (
  if not exist "%PROFILE%\chrome" mkdir "%PROFILE%\chrome"
  copy /Y "%~dp0chrome\*.css" "%PROFILE%\chrome\" >nul 2>&1
)

echo ANON-rezhim: profil=%PROFILE%, SOCKS5=%ANON_SOCKS_HOST%:%ANON_SOCKS_PORT%
start "" "%ANON_FX%" -profile "%PROFILE%" -no-remote %*
endlocal
