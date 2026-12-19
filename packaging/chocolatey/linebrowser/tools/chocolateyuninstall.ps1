$ErrorActionPreference = 'Stop'
[array]$key = Get-UninstallRegistryKey -SoftwareName 'Line Browser*'
if ($key.Count -eq 1) {
  Uninstall-ChocolateyPackage -PackageName 'linebrowser' -FileType 'exe' -SilentArgs '/S' -File $key[0].UninstallString.Trim('"')
} elseif ($key.Count -eq 0) {
  Write-Warning 'Line Browser is not installed.'
} else {
  Write-Warning "$($key.Count) Line Browser installs found; uninstall them from Settings > Apps."
}
