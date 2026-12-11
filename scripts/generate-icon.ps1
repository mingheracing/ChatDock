# Genera il logo "Fessura di luce" e tutte le icone dell'app ChatDock.
# Un quadrato nero con una sottile fessura diagonale di luce ambra, piatta.
# Ogni dimensione viene disegnata da zero (non ridimensionata), così resta
# leggibile anche a 16 px nella barra delle applicazioni e nella tray.

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$buildDir = Join-Path $root 'build'
$resourcesDir = Join-Path $root 'resources'
New-Item -ItemType Directory -Force -Path $buildDir, $resourcesDir | Out-Null

# Colori del marchio.
$ink = [System.Drawing.Color]::FromArgb(255, 11, 11, 12)        # #0B0B0C
$edge = [System.Drawing.Color]::FromArgb(255, 35, 35, 38)       # #232326
$warmLow = [System.Drawing.Color]::FromArgb(255, 190, 122, 51)  # #BE7A33
$warmHigh = [System.Drawing.Color]::FromArgb(255, 244, 205, 137) # #F4CD89
$core = [System.Drawing.Color]::FromArgb(255, 255, 233, 204)    # #FFE9CC

function New-RoundedRectanglePath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $d = [Math]::Min($r * 2, [Math]::Min($w, $h))
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

# Pennello con la luce che si accende al centro e si dissolve alle estremità.
function New-FadeBrush([System.Drawing.PointF]$from, [System.Drawing.PointF]$to, [System.Drawing.Color]$low, [System.Drawing.Color]$high) {
  $brush = [System.Drawing.Drawing2D.LinearGradientBrush]::new($from, $to, $low, $high)
  $clearLow = [System.Drawing.Color]::FromArgb(0, $low.R, $low.G, $low.B)
  $clearHigh = [System.Drawing.Color]::FromArgb(0, $high.R, $high.G, $high.B)
  $blend = [System.Drawing.Drawing2D.ColorBlend]::new(6)
  $blend.Colors = @($clearLow, $low, $low, $high, $high, $clearHigh)
  $blend.Positions = @(0.0, 0.08, 0.32, 0.68, 0.92, 1.0)
  $brush.InterpolationColors = $blend
  return $brush
}

# Disegna il logo su un bitmap quadrato della dimensione richiesta.
function New-LogoBitmap([int]$size) {
  $bmp = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)

  $s = $size / 512.0
  # Il quadrato con un piccolo margine attorno, come le icone di Windows 11.
  $margin = 12 * $s
  $side = $size - (2 * $margin)
  $radius = 116 * $s

  $path = New-RoundedRectanglePath $margin $margin $side $side $radius
  $bgBrush = [System.Drawing.SolidBrush]::new($ink)
  $g.FillPath($bgBrush, $path)

  # Bordo appena visibile: stacca il quadrato nero dagli sfondi scuri.
  $edgeWidth = [Math]::Max(1.0, 4 * $s)
  $edgePen = [System.Drawing.Pen]::new($edge, $edgeWidth)
  $g.DrawPath($edgePen, $path)

  # La fessura resta dentro il quadrato.
  $g.SetClip($path)

  $cx = $size / 2.0
  $cy = $size / 2.0
  $half = 208 * $s
  $offset = $half / [Math]::Sqrt(2)
  $from = [System.Drawing.PointF]::new([float]($cx - $offset), [float]($cy + $offset))
  $to = [System.Drawing.PointF]::new([float]($cx + $offset), [float]($cy - $offset))

  # Il fascio di luce: dalla base calda in basso a sinistra alla punta chiara.
  $seamBrush = New-FadeBrush $from $to $warmLow $warmHigh
  $seamWidth = [Math]::Max(2.4, 20 * $s)
  $seamPen = [System.Drawing.Pen]::new($seamBrush, [float]$seamWidth)
  $g.DrawLine($seamPen, $from, $to)
  $seamPen.Dispose()
  $seamBrush.Dispose()

  # Un filo più chiaro al centro: dà l'idea della luce, senza bagliori.
  if ($size -ge 40) {
    $coreBrush = New-FadeBrush $from $to $core $core
    $corePen = [System.Drawing.Pen]::new($coreBrush, [float]([Math]::Max(1.2, 6 * $s)))
    $g.DrawLine($corePen, $from, $to)
    $corePen.Dispose()
    $coreBrush.Dispose()
  }

  $g.ResetClip()
  $edgePen.Dispose()
  $bgBrush.Dispose()
  $path.Dispose()
  $g.Dispose()
  return $bmp
}

function Write-Ico([string]$icoPath, [int[]]$sizes) {
  $entries = @()
  foreach ($s in $sizes) {
    $bitmap = New-LogoBitmap $s
    $ms = [System.IO.MemoryStream]::new()
    $bitmap.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $entries += [PSCustomObject]@{ Size = $s; Bytes = $ms.ToArray() }
    $ms.Dispose()
    $bitmap.Dispose()
  }

  $fs = [System.IO.File]::Create($icoPath)
  $bw = [System.IO.BinaryWriter]::new($fs)
  $bw.Write([UInt16]0)
  $bw.Write([UInt16]1)
  $bw.Write([UInt16]$entries.Count)
  $offset = 6 + (16 * $entries.Count)
  foreach ($entry in $entries) {
    $dim = if ($entry.Size -ge 256) { 0 } else { $entry.Size }
    $bw.Write([byte]$dim)
    $bw.Write([byte]$dim)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([UInt16]1)
    $bw.Write([UInt16]32)
    $bw.Write([UInt32]$entry.Bytes.Length)
    $bw.Write([UInt32]$offset)
    $offset += $entry.Bytes.Length
  }
  foreach ($entry in $entries) {
    $bw.Write([byte[]]$entry.Bytes)
  }
  $bw.Flush()
  $bw.Close()
  $fs.Close()
}

# Logo principale (512) usato da finestre e installer.
$logo = New-LogoBitmap 512
$logo.Save((Join-Path $buildDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$logo.Save((Join-Path $resourcesDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$logo.Save((Join-Path $resourcesDir 'logo.png'), [System.Drawing.Imaging.ImageFormat]::Png)

# Set di PNG per documentazione e usi futuri (es. pagina GitHub).
foreach ($size in @(16, 24, 32, 48, 64, 128, 256)) {
  $bitmap = New-LogoBitmap $size
  $bitmap.Save((Join-Path $buildDir "icon-$size.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}
$logo.Dispose()

# Icona della tray: disegnata a 32 px per restare nitida.
$tray = New-LogoBitmap 32
$tray.Save((Join-Path $resourcesDir 'tray.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$tray.Dispose()

# Icona .ico multi-dimensione per l'installer e il collegamento di Windows.
Write-Ico (Join-Path $buildDir 'icon.ico') @(16, 24, 32, 48, 64, 128, 256)

# Sorgente vettoriale del logo, per stampe e futura pagina web.
$svg = @'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <title>ChatDock</title>
  <defs>
    <linearGradient id="luce" x1="108.9" y1="403.1" x2="403.1" y2="108.9" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#BE7A33" stop-opacity="0"/>
      <stop offset="0.3" stop-color="#BE7A33"/>
      <stop offset="0.7" stop-color="#F4CD89"/>
      <stop offset="1" stop-color="#F4CD89" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="filo" x1="108.9" y1="403.1" x2="403.1" y2="108.9" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#FFE9CC" stop-opacity="0"/>
      <stop offset="0.3" stop-color="#FFE9CC"/>
      <stop offset="0.7" stop-color="#FFE9CC"/>
      <stop offset="1" stop-color="#FFE9CC" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="area">
      <rect x="12" y="12" width="488" height="488" rx="116"/>
    </clipPath>
  </defs>
  <rect x="12" y="12" width="488" height="488" rx="116" fill="#0B0B0C" stroke="#232326" stroke-width="4"/>
  <g clip-path="url(#area)">
    <line x1="108.9" y1="403.1" x2="403.1" y2="108.9" stroke="url(#luce)" stroke-width="26" stroke-linecap="butt"/>
    <line x1="108.9" y1="403.1" x2="403.1" y2="108.9" stroke="url(#filo)" stroke-width="9" stroke-linecap="butt"/>
  </g>
</svg>
'@
[System.IO.File]::WriteAllText((Join-Path $resourcesDir 'logo.svg'), $svg, [System.Text.UTF8Encoding]::new($false))

Write-Output "Logo e icone generati in build/ e resources/"

