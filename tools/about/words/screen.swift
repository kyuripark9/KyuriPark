// word-clack.mp4: the screen alone of Clack's film on Home (clack/stage.mp4), small, for the laptop in
// About's sentence. It starts where the film is at its calmest, just before the wave comes in, and ends there.
//   swiftc -O screen.swift -o /tmp/screen && /tmp/screen stage.mp4 word-clack.mp4
// The film says nothing of its colors, and AVFoundation's own scaling guesses them (its blue came out violet,
// then dark): so its planes are cut and made small as they are, and called what browsers take them for, 709.
import Accelerate
import AVFoundation

let from = 3.8
let (left, top, wide, tall) = (204, 832, 1056, 644) // in the film's 1440 x 2000
let (width, height) = (480, 294)

let args = CommandLine.arguments
let source = AVURLAsset(url: URL(fileURLWithPath: args[1]))
let out = URL(fileURLWithPath: args[2])
try? FileManager.default.removeItem(at: out)
let film = source.tracks(withMediaType: .video)[0]
let format = kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange

let reader = try AVAssetReader(asset: source)
let frames = AVAssetReaderTrackOutput(track: film, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: format])
reader.add(frames)
guard reader.startReading() else { fatalError("\(String(describing: reader.error))") }

var small: [(Double, CVPixelBuffer)] = []
while let sample = frames.copyNextSampleBuffer() {
  guard let whole = CMSampleBufferGetImageBuffer(sample) else { continue }
  var made: CVPixelBuffer?
  CVPixelBufferCreate(nil, width, height, format, [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &made)
  let part = made!
  CVPixelBufferLockBaseAddress(whole, .readOnly)
  CVPixelBufferLockBaseAddress(part, [])
  for plane in 0..<2 { // the light, then the two colors, half as many each way
    let k = plane + 1
    let row = CVPixelBufferGetBytesPerRowOfPlane(whole, plane)
    var a = vImage_Buffer(data: CVPixelBufferGetBaseAddressOfPlane(whole, plane)! + top / k * row + left,
                          height: vImagePixelCount(tall / k), width: vImagePixelCount(wide / k), rowBytes: row)
    var b = vImage_Buffer(data: CVPixelBufferGetBaseAddressOfPlane(part, plane)!, height: vImagePixelCount(height / k),
                          width: vImagePixelCount(width / k), rowBytes: CVPixelBufferGetBytesPerRowOfPlane(part, plane))
    let flags = vImage_Flags(kvImageHighQualityResampling)
    _ = plane == 0 ? vImageScale_Planar8(&a, &b, nil, flags) : vImageScale_CbCr8(&a, &b, nil, flags)
  }
  CVPixelBufferUnlockBaseAddress(part, [])
  CVPixelBufferUnlockBaseAddress(whole, .readOnly)
  CVBufferSetAttachment(part, kCVImageBufferColorPrimariesKey, kCVImageBufferColorPrimaries_ITU_R_709_2, .shouldPropagate)
  CVBufferSetAttachment(part, kCVImageBufferTransferFunctionKey, kCVImageBufferTransferFunction_ITU_R_709_2, .shouldPropagate)
  CVBufferSetAttachment(part, kCVImageBufferYCbCrMatrixKey, kCVImageBufferYCbCrMatrix_ITU_R_709_2, .shouldPropagate)
  small.append((CMSampleBufferGetPresentationTimeStamp(sample).seconds, part))
}
let first = small.firstIndex { $0.0 >= from - 0.001 }!
let order = small[first...] + small[..<first]

let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
  AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 650_000, AVVideoMaxKeyFrameIntervalKey: 180, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel],
])
let feed = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: nil)
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)
for (i, (_, frame)) in order.enumerated() {
  while !input.isReadyForMoreMediaData { usleep(2000) }
  feed.append(frame, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: 30))
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
print(order.count, "frames", writer.status == .completed ? "written" : "\(String(describing: writer.error))")
