Add-Type -AssemblyName System.Drawing

function New-Icon {
    param(
        [double]$Size,
        [string]$Path
    )

    $bmp = New-Object -TypeName System.Drawing.Bitmap -ArgumentList @([int]$Size, [int]$Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

    $bg = [System.Drawing.Color]::FromArgb(255, 15, 23, 42)
    $accent = [System.Drawing.Color]::FromArgb(255, 52, 211, 153)
    $ring = [System.Drawing.Color]::FromArgb(255, 79, 124, 255)

    $g.Clear($bg)

    $margin = $Size * 0.12
    $ringWidth = [Math]::Max(2, $Size * 0.045)
    $rectX = $margin
    $rectY = $margin
    $rectW = $Size - (2 * $margin)
    $rectH = $Size - (2 * $margin)
    $ringRect = New-Object -TypeName System.Drawing.RectangleF -ArgumentList @([float]$rectX, [float]$rectY, [float]$rectW, [float]$rectH)
    $ringPen = New-Object -TypeName System.Drawing.Pen -ArgumentList @($ring, [float]$ringWidth)
    $g.DrawEllipse($ringPen, $ringRect)

    $checkWidth = $Size * 0.09
    $checkPen = New-Object -TypeName System.Drawing.Pen -ArgumentList @($accent, [float]$checkWidth)
    $checkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $checkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $checkPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

    $x1 = $Size * 0.32; $y1 = $Size * 0.53
    $x2 = $Size * 0.45; $y2 = $Size * 0.66
    $x3 = $Size * 0.70; $y3 = $Size * 0.36

    $p1 = New-Object -TypeName System.Drawing.PointF -ArgumentList @([float]$x1, [float]$y1)
    $p2 = New-Object -TypeName System.Drawing.PointF -ArgumentList @([float]$x2, [float]$y2)
    $p3 = New-Object -TypeName System.Drawing.PointF -ArgumentList @([float]$x3, [float]$y3)

    $pts = [System.Drawing.PointF[]]@($p1, $p2, $p3)
    $g.DrawLines($checkPen, $pts)

    $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}

$dir = Join-Path $PSScriptRoot "icons"
if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }

New-Icon -Size 180 -Path (Join-Path $dir "icon-180.png")
New-Icon -Size 192 -Path (Join-Path $dir "icon-192.png")
New-Icon -Size 512 -Path (Join-Path $dir "icon-512.png")

Write-Output "Icons generated in $dir"
