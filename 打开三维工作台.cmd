@echo off
setlocal
pushd "%~dp0outputs\Studio3"
runtime\python.exe -X utf8 server.py
if errorlevel 1 pause
popd
