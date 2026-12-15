// One page of a PDF as a PNG, drawn from its vectors at any width, on white, with the Mac's own
// PDF drawing (Core Graphics), so nothing beyond Xcode's command line tools is needed:
//
//     swift tools/tile-stage/pdfpage.swift <file.pdf> <page, from 1> <width px> <out.png>
//     swift tools/tile-stage/pdfpage.swift <file.pdf> <page> <scale>x <out.png>   (px per pt)
//
// page14.py uses it for the WAVE LENGTH font book's page 14, its letters enlarged cleanly;
// make.py for the Pattern Book's pages, at a scale, so its narrow pages come out as large as
// the rest.
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let a = CommandLine.arguments
let box_ = { (p: CGPDFPage) in p.getBoxRect(.mediaBox) }
guard a.count == 5, let doc = CGPDFDocument(URL(fileURLWithPath: a[1]) as CFURL),
      let n = Int(a[2]), let page = doc.page(at: n),
      let s = a[3].hasSuffix("x") ? Double(a[3].dropLast()).map({ CGFloat($0) })
                                  : Int(a[3]).map({ CGFloat($0) / box_(page).width }) else {
  FileHandle.standardError.write("usage: pdfpage.swift <file.pdf> <page> <width | scale x> <out.png>\n".data(using: .utf8)!)
  exit(1)
}
let box = box_(page)
let W = Int((box.width * s).rounded()), H = Int((box.height * s).rounded())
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
