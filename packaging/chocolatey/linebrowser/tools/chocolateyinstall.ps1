$ErrorActionPreference = 'Stop'
$packageArgs = @{
  packageName    = 'linebrowser'
  fileType       = 'exe'
  url64bit       = 'https://github.com/line-inc/linebrowser/releases/download/v1.0.4/LineBrowser-1.0.4-Setup-x64.exe'
  checksum64     = '00883e932fc3c43d9f88a6ffb6f9714ee7e29d33c9b4d2b65cfed38bebf64e2a'
  checksumType64 = 'sha256'
  silentArgs     = '/S'
  validExitCodes = @(0)
  softwareName   = 'Line Browser*'
}
Install-ChocolateyPackage @packageArgs
