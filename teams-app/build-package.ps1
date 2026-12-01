param(
  [Parameter(Mandatory = $true)]
  [string]$OutputPath
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

$destination = [System.IO.Path]::GetFullPath($OutputPath)
if (Test-Path -LiteralPath $destination) {
  throw "Le fichier existe déjà : $destination"
}

$archive = [System.IO.Compression.ZipFile]::Open(
  $destination, [System.IO.Compression.ZipArchiveMode]::Create
)
try {
  foreach ($name in @('manifest.json', 'color.png', 'outline.png')) {
    $source = Join-Path $PSScriptRoot $name
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $archive, $source, $name
    ) | Out-Null
  }
}
finally {
  $archive.Dispose()
}

Write-Output "Paquet créé : $destination"
