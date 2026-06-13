Add-Type -AssemblyName System.Drawing
$size = 1024
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

# Rounded background tile with gradient
$rect = New-Object System.Drawing.Rectangle(0,0,$size,$size)
$c1 = [System.Drawing.Color]::FromArgb(255,16,22,33)
$c2 = [System.Drawing.Color]::FromArgb(255,11,15,23)
$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect,$c1,$c2,90)
$radius = 200
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$d = $radius * 2
$path.AddArc(0,0,$d,$d,180,90)
$path.AddArc($size-$d,0,$d,$d,270,90)
$path.AddArc($size-$d,$size-$d,$d,$d,0,90)
$path.AddArc(0,$size-$d,$d,$d,90,90)
$path.CloseFigure()
$g.FillPath($brush,$path)

# Two cyan sine waves
$accent = [System.Drawing.Color]::FromArgb(255,56,189,248)
$accent2 = [System.Drawing.Color]::FromArgb(180,14,165,233)
$pen1 = New-Object System.Drawing.Pen($accent, 60)
$pen1.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen1.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen2 = New-Object System.Drawing.Pen($accent2, 60)
$pen2.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen2.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

function Wave($pen, $amp, $yc) {
  $pts = New-Object System.Collections.Generic.List[System.Drawing.PointF]
  for ($x = 230; $x -le 794; $x += 8) {
    $y = $yc + $amp * [Math]::Sin(($x - 230) / 564.0 * 2 * [Math]::PI)
    $pts.Add((New-Object System.Drawing.PointF([single]$x, [single]$y)))
  }
  $g.DrawCurve($pen, $pts.ToArray())
}
Wave $pen2 70 440
Wave $pen1 70 580

$bmp.Save("app-icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output "icon written"
