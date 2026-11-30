// The object in an image, as a mask, by macOS Vision's subject lifting (Photos' "Lift subject"):
// 8-bit gray PNG, the source's size, white = the object.
//
//   swift tools/archive-grade/mask.swift SRC OUT.png [x0,y0,x1,y1 [scale]]
//
// Vision finds the object at its own, low resolution, so its outline steps on a big image. Given
// a box round the object (pixels, from the top left) it looks at that box alone, scaled up
// (4x by default), and its mask is scaled back down into place: a smooth, exact outline.
import AppKit
import CoreImage
import Foundation
import Vision

let args = CommandLine.arguments
guard args.count >= 3 else { fatalError("swift mask.swift SRC OUT.png [x0,y0,x1,y1 [scale]]") }
let src = URL(fileURLWithPath: args[1]), out = URL(fileURLWithPath: args[2])
guard let full = CIImage(contentsOf: src) else { fatalError("can't read \(src.path)") }
let W = full.extent.width, H = full.extent.height

var box = full.extent  // in Core Image's coordinates (from the bottom left)
var scale: CGFloat = 1
if args.count >= 4 {
    let v = args[3].split(separator: ",").map { CGFloat(Double($0)!) }
    box = CGRect(x: v[0], y: H - v[3], width: v[2] - v[0], height: v[3] - v[1])
    scale = args.count >= 5 ? CGFloat(Double(args[4])!) : 4
}
let input = full.cropped(to: box)
    .transformed(by: CGAffineTransform(translationX: -box.minX, y: -box.minY))
    .applyingFilter("CILanczosScaleTransform", parameters: ["inputScale": scale, "inputAspectRatio": 1])

let ctx = CIContext()
guard let cg = ctx.createCGImage(input, from: input.extent) else { fatalError("can't render") }
let handler = VNImageRequestHandler(cgImage: cg)
let req = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([req])
guard let obs = req.results?.first else { fatalError("no object found") }
let buf = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)

let mask = CIImage(cvPixelBuffer: buf)
    .applyingFilter("CILanczosScaleTransform", parameters: ["inputScale": 1 / scale, "inputAspectRatio": 1])
    .transformed(by: CGAffineTransform(translationX: box.minX, y: box.minY))
    .cropped(to: box)
let black = CIImage(color: .black).cropped(to: full.extent)
let whole = mask.composited(over: black).cropped(to: full.extent)
try ctx.writePNGRepresentation(of: whole, to: out, format: .L8,
                               colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
print("objects:", obs.allInstances.count, "size:", Int(W), "x", Int(H), "box scale:", scale)
