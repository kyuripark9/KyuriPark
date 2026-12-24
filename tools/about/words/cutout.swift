import Vision; import CoreImage; import Foundation
let a=CommandLine.arguments
for i in stride(from:1,to:a.count,by:2){
 let ci=CIImage(contentsOf:URL(fileURLWithPath:a[i]),options:[.applyOrientationProperty:true])!
 let h=VNImageRequestHandler(ciImage:ci); let r=VNGenerateForegroundInstanceMaskRequest(); try! h.perform([r])
 guard let o=r.results?.first else {print("none",a[i]);continue}
 let b=try! o.generateMaskedImage(ofInstances:o.allInstances,from:h,croppedToInstancesExtent:true)
 try! CIContext().writePNGRepresentation(of:CIImage(cvPixelBuffer:b),to:URL(fileURLWithPath:a[i+1]),format:.RGBA8,colorSpace:CGColorSpace(name:CGColorSpace.sRGB)!)
 print(a[i+1])
}
