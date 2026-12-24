// TypeLab's demo film, cut to half its length for its page: the main steps at their own speed, one
// melting into the next where a stretch is left out, and its end into its start, so it loops.
//   swiftc -O demo-short.swift -o /tmp/demo-short && /tmp/demo-short demo.mp4 demo-short.mp4
import AVFoundation

let melt = 0.5
/// What is kept, in seconds of the whole film.
let parts: [(Double, Double)] = [
  (0.6, 9.4),    // pick a style, type a word, shape it with sliders
  (15.4, 18.6),  // one letter on its grid
  (22.8, 31.7),  // a point redrawn, then effects
  (35.4, 41.2),  // the library, then the export
  (45.4, 48.9),  // the font, installed
  (53.9, 55.9),  // the name
  (0.1, 0.6),    // into the start again
]

let args = CommandLine.arguments
let source = AVURLAsset(url: URL(fileURLWithPath: args[1]))
let out = URL(fileURLWithPath: args[2])
try? FileManager.default.removeItem(at: out)
let film = source.tracks(withMediaType: .video)[0]
let time = { (s: Double) in CMTime(value: CMTimeValue((s * 600).rounded()), timescale: 600) }

let mix = AVMutableComposition()
let tracks = (0..<2).map { _ in mix.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)! }
var starts: [Double] = []
var at = 0.0
for (i, part) in parts.enumerated() {
  starts.append(at)
  let range = CMTimeRange(start: time(part.0), end: time(part.1))
  try tracks[i % 2].insertTimeRange(range, of: film, at: time(at))
  at += part.1 - part.0 - melt
}
let total = at + melt

let plan = AVMutableVideoComposition()
plan.renderSize = CGSize(width: 1920, height: 1080)
plan.frameDuration = CMTime(value: 1, timescale: 30)
let scale = CGAffineTransform(scaleX: 1920 / film.naturalSize.width, y: 1080 / film.naturalSize.height)
func layer(_ i: Int) -> AVMutableVideoCompositionLayerInstruction {
  let one = AVMutableVideoCompositionLayerInstruction(assetTrack: tracks[i % 2])
  one.setTransform(scale, at: .zero)
  return one
}
var steps: [AVMutableVideoCompositionInstruction] = []
for (i, part) in parts.enumerated() {
  let end = starts[i] + part.1 - part.0
  let last = i == parts.count - 1
  let clear = (i == 0 ? 0 : starts[i] + melt, last ? end : end - melt)
  if clear.1 - clear.0 > 0.001 {
    let step = AVMutableVideoCompositionInstruction()
    step.timeRange = CMTimeRange(start: time(clear.0), end: time(clear.1))
    step.layerInstructions = [layer(i)]
    steps.append(step)
  }
  if last { continue }
  let step = AVMutableVideoCompositionInstruction()
  step.timeRange = CMTimeRange(start: time(end - melt), end: time(end))
  let leaving = layer(i)
  leaving.setOpacityRamp(fromStartOpacity: 1, toEndOpacity: 0, timeRange: step.timeRange)
  step.layerInstructions = [leaving, layer(i + 1)]
  steps.append(step)
}
plan.instructions = steps

let reader = try AVAssetReader(asset: mix)
let frames = AVAssetReaderVideoCompositionOutput(videoTracks: tracks, videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange])
frames.videoComposition = plan
reader.add(frames)
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: 1920, AVVideoHeightKey: 1080,
  AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 1_100_000, AVVideoMaxKeyFrameIntervalKey: 150, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel],
])
writer.add(input)
guard reader.startReading() else { fatalError("\(String(describing: reader.error))") }
writer.startWriting()
writer.startSession(atSourceTime: .zero)
while let frame = frames.copyNextSampleBuffer() {
  while !input.isReadyForMoreMediaData { usleep(2000) }
  input.append(frame)
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
print(writer.status.rawValue, reader.status.rawValue, total, starts, writer.error ?? "")
