# Cuts the empty (transparent) border off the bug pictures, which are tiny inside their frames.
# Usage: powershell -ExecutionPolicy Bypass -File tools\trim-images.ps1     (safe to run again)
param([string]$Folder = "$PSScriptRoot\..\img", [string]$Filter = "b-*.png")
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System.Drawing; using System.Drawing.Imaging; using System.IO; using System.Runtime.InteropServices;
public static class Trimmer {
  public static string Trim(string path) {
    Bitmap src; using (var ms = new MemoryStream(File.ReadAllBytes(path))) using (var b = new Bitmap(ms)) src = b.Clone(new Rectangle(0, 0, b.Width, b.Height), PixelFormat.Format32bppArgb);
    using (src) {
      int w = src.Width, h = src.Height, x0 = w, y0 = h, x1 = -1, y1 = -1;
      var d = src.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      var px = new byte[d.Stride * h]; Marshal.Copy(d.Scan0, px, 0, px.Length); src.UnlockBits(d);
      for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (px[y * d.Stride + x * 4 + 3] > 24) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return "empty";
      x0 = System.Math.Max(0, x0 - 2); y0 = System.Math.Max(0, y0 - 2); x1 = System.Math.Min(w - 1, x1 + 2); y1 = System.Math.Min(h - 1, y1 + 2);
      var r = new Rectangle(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      if (r.Width >= w - 4 && r.Height >= h - 4) return "already trimmed";
      using (var cut = src.Clone(r, PixelFormat.Format32bppArgb)) cut.Save(path, ImageFormat.Png);
      return w + "x" + h + " -> " + r.Width + "x" + r.Height;
    }
  }
}
'@
Get-ChildItem $Folder -Filter $Filter | ForEach-Object { "$($_.Name): $([Trimmer]::Trim($_.FullName))" }
