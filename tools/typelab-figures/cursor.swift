/* macOS's own cursors, for cursor.py to lay on TypeLab's screens where the pointer rests (2026-12-04): the arrow
   (NSCursor.arrow) and the pointing hand (NSCursor.pointingHand, Chrome's for CSS `cursor: pointer`), each with its
   soft shadow in the picture, and the ones Chrome shows for CSS `cursor: move` and `nwse-resize`
   (HIServices' cursors/move, its four arrows, and cursors/resizenorthwestsoutheast), as PNGs at twice the pixels, the
   screens' own, or the scale given (the screens' DPR). Writes arrow.png, hand.png, move.png and nwse.png to the folder:

     swift tools/typelab-figures/cursor.swift <folder> [scale, 2] */
import AppKit
_ = NSApplication.shared   // (NSCursor's pictures are empty without it)

let scale = CommandLine.arguments.count > 2 ? Double(CommandLine.arguments[2])! : 2
func save(_ img: NSImage, _ path: String) {
  let size = img.size
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width * scale), pixelsHigh: Int(size.height * scale),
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
save(NSCursor.pointingHand.image, out + "/hand.png")
print("hand hot spot", NSCursor.pointingHand.hotSpot, NSCursor.pointingHand.image.size)
let cursors = "/System/Library/Frameworks/ApplicationServices.framework/Versions/A/Frameworks/HIServices.framework/Versions/A/Resources/cursors"
save(NSImage(contentsOfFile: cursors + "/move/cursor.pdf")!, out + "/move.png")
save(NSImage(contentsOfFile: cursors + "/resizenorthwestsoutheast/cursor.pdf")!, out + "/nwse.png")
print(out + "/arrow.png", out + "/hand.png", out + "/move.png", out + "/nwse.png")
