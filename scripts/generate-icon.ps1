Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$buildDir = Join-Path $root 'build'
$resourcesDir = Join-Path $root 'resources'
New-Item -ItemType Directory -Force -Path $buildDir, $resourcesDir | Out-Null

function New-RoundedRectanglePath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

$size = 512
$bmp = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.Clear([System.Drawing.Color]::Transparent)

$bgPath = New-RoundedRectanglePath 16 16 480 480 104
$bgBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
  [System.Drawing.Point]::new(0, 0),
  [System.Drawing.Point]::new($size, $size),
  [System.Drawing.Color]::FromArgb(255, 18, 18, 31),
  [System.Drawing.Color]::FromArgb(255, 38, 38, 62)
)
$g.FillPath($bgBrush, $bgPath)
$borderPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 74, 74, 112), 8)
$g.DrawPath($borderPen, $bgPath)

# fumetto bianco
$bubblePath = New-RoundedRectanglePath 92 112 328 224 52
$tail = [System.Drawing.Drawing2D.GraphicsPath]::new()
$tail.AddPolygon([System.Drawing.Point[]]@(
  [System.Drawing.Point]::new(148, 316),
  [System.Drawing.Point]::new(116, 396),
  [System.Drawing.Point]::new(214, 330)
))
$bubbleBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 246, 246, 255))
$g.FillPath($bubbleBrush, $bubblePath)
$g.FillPath($bubbleBrush, $tail)

# tre pallini: Twitch, YouTube, TikTok
$dots = @(
  @{ X = 170; Y = 224; Color = [System.Drawing.Color]::FromArgb(255, 145, 70, 255) },
  @{ X = 256; Y = 224; Color = [System.Drawing.Color]::FromArgb(255, 255, 0, 51) },
  @{ X = 342; Y = 224; Color = [System.Drawing.Color]::FromArgb(255, 37, 244, 238) }
)
foreach ($dot in $dots) {
  $brush = [System.Drawing.SolidBrush]::new($dot.Color)
  $g.FillEllipse($brush, $dot.X - 26, $dot.Y - 26, 52, 52)
  $brush.Dispose()
}

# scintilla
$sparkleBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
$g.FillEllipse($sparkleBrush, 388, 80, 28, 28)
$g.FillEllipse($sparkleBrush, 360, 108, 14, 14)

$bmp.Save((Join-Path $buildDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Save((Join-Path $resourcesDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)

# icona tray 32x32
$tray = [System.Drawing.Bitmap]::new(32, 32, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$tg = [System.Drawing.Graphics]::FromImage($tray)
$tg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$tg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$tg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$tg.Clear([System.Drawing.Color]::Transparent)
$tg.DrawImage($bmp, [System.Drawing.Rectangle]::new(0, 0, 32, 32))
$tray.Save((Join-Path $resourcesDir 'tray.png'), [System.Drawing.Imaging.ImageFormat]::Png)

function Write-Ico([string]$path, [System.Drawing.Bitmap]$source, [int[]]$sizes) {
  $images = @()
  foreach ($s in $sizes) {
    $resized = [System.Drawing.Bitmap]::new($s, $s, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $rg = [System.Drawing.Graphics]::FromImage($resized)
    $rg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $rg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $rg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $rg.Clear([System.Drawing.Color]::Transparent)
    $rg.DrawImage($source, [System.Drawing.Rectangle]::new(0, 0, $s, $s))
    $ms = [System.IO.MemoryStream]::new()
    $resized.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $images += [PSCustomObject]@{ Size = $s; Bytes = $ms.ToArray() }
    $ms.Dispose()
    $rg.Dispose()
    $resized.Dispose()
  }

  $fs = [System.IO.File]::Create($path)
  $bw = [System.IO.BinaryWriter]::new($fs)
  $bw.Write([UInt16]0)
  $bw.Write([UInt16]1)
  $bw.Write([UInt16]$images.Count)
  $offset = 6 + (16 * $images.Count)
  foreach ($img in $images) {
    $dim = if ($img.Size -ge 256) { 0 } else { $img.Size }
    $bw.Write([byte]$dim)
    $bw.Write([byte]$dim)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([UInt16]1)
    $bw.Write([UInt16]32)
    $bw.Write([UInt32]$img.Bytes.Length)
    $bw.Write([UInt32]$offset)
    $offset += $img.Bytes.Length
  }
  foreach ($img in $images) {
    $bw.Write([byte[]]$img.Bytes)
  }
  $bw.Flush()
  $bw.Close()
  $fs.Close()
}

Write-Ico (Join-Path $buildDir 'icon.ico') $bmp @(16, 24, 32, 48, 64, 128, 256)

$g.Dispose()
$bmp.Dispose()
$tg.Dispose()
$tray.Dispose()
$bgBrush.Dispose()
$borderPen.Dispose()
$bubbleBrush.Dispose()
$sparkleBrush.Dispose()
$bgPath.Dispose()
$bubblePath.Dispose()
$tail.Dispose()

Write-Output "Icone generate in build/ e resources/"
