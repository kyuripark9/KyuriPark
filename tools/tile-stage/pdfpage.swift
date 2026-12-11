// One page of a PDF as a PNG, drawn from its vectors at any width, on white, with the Mac's own
// PDF drawing (Core Graphics), so nothing beyond Xcode's command line tools is needed:
//
//     swift tools/tile-stage/pdfpage.swift <file.pdf> <page, from 1> <width px> <out.png>
//
// page14.py uses it for the WAVE LENGTH font book's page 14, its letters enlarged cleanly.
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let a = CommandLine.arguments
guard a.count == 5, let doc = CGPDFDocument(URL(fileURLWithPath: a[1]) as CFURL),
      let n = Int(a[2]), let page = doc.page(at: n), let W = Int(a[3]) else {
  FileHandle.standardError.write("usage: pdfpage.swift <file.pdf> <page> <width> <out.png>\n".data(using: .utf8)!)
  exit(1)
}
let box = page.getBoxRect(.mediaBox)
let s = CGFloat(W) / box.width, H = Int((box.height * s).rounded())
let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
ctx.scaleBy(x: s, y: s)
ctx.translateBy(x: -box.minX, y: -box.minY)
ctx.drawPDFPage(page)
let dst = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[4]) as CFURL,
                                          UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dst, ctx.makeImage()!, nil)
if !CGImageDestinationFinalize(dst) { exit(1) }
