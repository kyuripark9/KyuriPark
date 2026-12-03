/* macOS's own cursors, for cursor.py to lay on TypeLab's screens where the pointer rests (2026-12-04): the arrow
   (NSCursor.arrow, its soft shadow in the picture) and the move cursor Chrome shows for CSS `cursor: move` (the four
   arrows of HIServices' cursors/move), as PNGs at twice the pixels, the screens' own. Writes arrow.png and move.png
   to the folder given:

     swift tools/typelab-figures/cursor.swift <folder> */
import AppKit
_ = NSApplication.shared   // (NSCursor's pictures are empty without it)

func save(_ img: NSImage, _ path: String) {
  let size = img.size
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width * 2), pixelsHigh: Int(size.height * 2),
                             bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                             colorSpaceName: .calibratedRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = size
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  img.draw(in: NSRect(origin: .zero, size: size))
  NSGraphicsContext.restoreGraphicsState()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}
let out = CommandLine.arguments[1]
try! FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
save(NSCursor.arrow.image, out + "/arrow.png")
let cursors = "/System/Library/Frameworks/ApplicationServices.framework/Versions/A/Frameworks/HIServices.framework/Versions/A/Resources/cursors"
save(NSImage(contentsOfFile: cursors + "/move/cursor.pdf")!, out + "/move.png")
print(out + "/arrow.png", out + "/move.png")
