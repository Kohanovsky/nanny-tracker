@echo off
rem Збирає додаток і публікує його разом із правилами бази у Firebase-проєкт з .firebaserc
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules call npm.cmd install || goto :error
call npm.cmd test || goto :error
call npm.cmd run build || goto :error
call npx.cmd firebase deploy || goto :error
pause
exit /b 0
:error
echo.
echo Помилка! Публікацію зупинено, сайт не змінено.
pause
exit /b 1
