param([switch]$Testing)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
[Environment]::CurrentDirectory=$PSScriptRoot
if($Testing){
  Add-Type -Path .\TestRelease.cs
  $html=(Get-Item .\stage.html).FullName
}else{
  Add-Type -Path ..\outputs\Studio.cs
  $html=(Get-Item -LiteralPath ('..\outputs\'+(-join [char[]](20303,23429,30333,27169))+'.html')).FullName
}
[Studio]::Run($html,$false)
