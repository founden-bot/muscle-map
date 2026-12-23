// swift-tools-version:5.7
import PackageDescription

let package = Package(
    name: "muscle-map",
    platforms: [.iOS(.v15), .macOS(.v12), .watchOS(.v8), .tvOS(.v15)],
    products: [.library(name: "MuscleMapUI", targets: ["MuscleMapUI"])],
    targets: [
        .target(name: "MuscleMapUI", path: "swift/Sources/MuscleMapUI", resources: [.process("Resources")]),
        .testTarget(name: "MuscleMapUITests", dependencies: ["MuscleMapUI"], path: "swift/Tests/MuscleMapUITests", resources: [.copy("answers.json")]),
    ]
)
