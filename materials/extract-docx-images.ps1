param(
  [string]$InputPath = (Join-Path $PSScriptRoot 'Answerdocx.docx'),
  [string]$OutputDirectory = (Join-Path $PSScriptRoot 'extracted-answerdocx-images')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (-not (Test-Path -LiteralPath $InputPath)) { throw "Không tìm thấy DOCX: $InputPath" }
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null

$archive = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $InputPath))
try {
  $documentEntry = $archive.GetEntry('word/document.xml')
  $relationsEntry = $archive.GetEntry('word/_rels/document.xml.rels')
  if ($null -eq $documentEntry -or $null -eq $relationsEntry) { throw 'DOCX không có document.xml hoặc document.xml.rels.' }
  $document = [xml]([System.IO.StreamReader]::new($documentEntry.Open())).ReadToEnd()
  $relations = [xml]([System.IO.StreamReader]::new($relationsEntry.Open())).ReadToEnd()
  $manager = [System.Xml.XmlNamespaceManager]::new($document.NameTable)
  $manager.AddNamespace('a', 'http://schemas.openxmlformats.org/drawingml/2006/main')
  $manager.AddNamespace('r', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships')
  $embedIds = @($document.SelectNodes('//a:blip/@r:embed', $manager) | ForEach-Object Value)
  $relationshipById = @{}
  foreach ($relation in $relations.Relationships.Relationship) { $relationshipById[$relation.Id] = $relation.Target }
  $manifest = @()
  for ($index = 0; $index -lt $embedIds.Count; $index++) {
    $target = $relationshipById[$embedIds[$index]]
    if ([string]::IsNullOrWhiteSpace($target)) { continue }
    $entry = $archive.GetEntry("word/$target")
    if ($null -eq $entry) { continue }
    $extension = [System.IO.Path]::GetExtension($entry.Name)
    $name = '{0:d2}-{1}' -f ($index + 1), $entry.Name
    $outputPath = Join-Path $OutputDirectory $name
    $input = $entry.Open(); $output = [System.IO.File]::Open($outputPath, [System.IO.FileMode]::Create)
    try { $input.CopyTo($output) } finally { $output.Dispose(); $input.Dispose() }
    $manifest += [pscustomobject]@{ Index = $index + 1; RelationshipId = $embedIds[$index]; Source = "word/$target"; Output = $name; Bytes = (Get-Item -LiteralPath $outputPath).Length; Sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $outputPath).Hash }
  }
  $manifest | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $OutputDirectory 'manifest.json') -Encoding utf8
  Write-Host "Đã tách $($manifest.Count) ảnh nguyên gốc vào $OutputDirectory"
} finally { $archive.Dispose() }
