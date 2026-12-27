@echo off
setlocal
pushd "%~dp0"
title Runfu 143 - Local editor
echo Keep this window open while editing. Close it when finished.
powershell.exe -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; Add-Type -Path '.\Studio.cs'; $html=(Get-Item -LiteralPath ((-join [char[]](20303,23429,30333,27169))+'.html')).FullName; if (!$html){ throw 'Missing HTML' }; [Studio]::Run($html,$true)"
if errorlevel 1 pause
popd
