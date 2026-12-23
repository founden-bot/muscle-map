import SwiftUI

/// Left and right are the body's own: seen from the front, its right side is on the left of the picture.
public enum BodySide: String, Codable, Sendable { case left, right }

/// One view of the body: its outline and the shape of every muscle in it.
public struct BodyMap: Decodable, Sendable {
    public enum Facing: String, Decodable, Sendable { case front, back }

    /// Which way the body faces.
    public let view: Facing
    /// "muscles", "deep" (what lies under the first layer) or "body" (areas of the skin).
    public let layer: String
    /// The size the shapes are drawn in. The view fills whatever size you give it.
    public let width: CGFloat, height: CGFloat
    let outline: Path, shapes: [Shape]

    struct Shape: Sendable { let id: String, side: BodySide, path: Path }

    /// The muscles seen from the front and from the back. Artwork, CC BY-SA 4.0: see `MuscleMap.credit`.
    public static let front = bundled("muscle-map-front"), back = bundled("muscle-map-back")

    /// The ids of the muscles in this view.
    public var muscles: [String] { shapes.prefix(shapes.count / 2).map(\.id) }

    /// A map of your own files, such as the deep muscles or the skin areas of the muscle map kit.
    public init(contentsOf url: URL) throws { self = try JSONDecoder().decode(BodyMap.self, from: Data(contentsOf: url)) }

    /// The same by its file name without ".json", from your app.
    public init(named name: String, in bundle: Bundle = .main) throws {
        guard let url = bundle.url(forResource: name, withExtension: "json") else { throw CocoaError(.fileNoSuchFile) }
        try self.init(contentsOf: url)
    }

    private enum Key: String, CodingKey { case view, layer, width, height, outline, regions }
    private struct Region: Decodable { let id: String, d: String }

    public init(from decoder: Decoder) throws {
        let box = try decoder.container(keyedBy: Key.self)
        view = try box.decode(Facing.self, forKey: .view); layer = try box.decode(String.self, forKey: .layer)
        width = try box.decode(CGFloat.self, forKey: .width); height = try box.decode(CGFloat.self, forKey: .height)
        outline = Path(svg: try box.decode(String.self, forKey: .outline))
        // The file holds one half of the body, the one on the left of the picture. The other half is its mirror image.
        let half = try box.decode([Region].self, forKey: .regions).map { ($0.id, Path(svg: $0.d)) }
        let mirror = CGAffineTransform(a: -1, b: 0, c: 0, d: 1, tx: width, ty: 0), near: BodySide = view == .front ? .right : .left
        shapes = half.map { Shape(id: $0.0, side: near, path: $0.1) } + half.map { Shape(id: $0.0, side: near == .left ? .right : .left, path: $0.1.applying(mirror)) }
    }

    private static func bundled(_ name: String) -> BodyMap {
        do { return try BodyMap(named: name, in: .muscleMap) } catch { fatalError("\(name).json is not in the app: \(error)") }
    }
}

extension Bundle {
    /// Where the files of this package are: its own bundle, or your app when you copied the files into it.
    static var muscleMap: Bundle {
        #if SWIFT_PACKAGE
        return .module
        #else
        return .main
        #endif
    }

    func decoded<T: Decodable>(_ name: String, as type: T.Type = T.self) -> T {
        guard let url = url(forResource: name, withExtension: "json") else { fatalError("\(name).json is not in the app") }
        do { return try JSONDecoder().decode(T.self, from: Data(contentsOf: url)) } catch { fatalError("\(name).json cannot be read: \(error)") }
    }
}

extension Path {
    /// The shapes are written with three commands only: M (a start), c (curves from where the last one ended) and z.
    init(svg d: String) {
        self.init()
        var at = CGPoint.zero, start = CGPoint.zero, numbers: [CGFloat] = [], command = UInt8(ascii: "M"), text: [UInt8] = []
        func number() { if !text.isEmpty, let v = Double(String(decoding: text, as: UTF8.self)) { numbers.append(CGFloat(v)) }; text.removeAll(keepingCapacity: true) }
        for ch in Array(d.utf8) + [UInt8(ascii: "z")] {
            switch ch {
            case UInt8(ascii: "M"), UInt8(ascii: "c"), UInt8(ascii: "z"):
                number()
                if command == UInt8(ascii: "M"), numbers.count >= 2 { at = CGPoint(x: numbers[0], y: numbers[1]); start = at; move(to: at) }
                if command == UInt8(ascii: "c") {
                    for i in stride(from: 0, to: numbers.count - 5, by: 6) {
                        let p = (0..<3).map { CGPoint(x: at.x + numbers[i + $0 * 2], y: at.y + numbers[i + $0 * 2 + 1]) }
                        addCurve(to: p[2], control1: p[0], control2: p[1]); at = p[2]
                    }
                }
                numbers.removeAll(keepingCapacity: true)
                if ch == UInt8(ascii: "z"), command == UInt8(ascii: "c") { closeSubpath(); at = start }
                command = ch
            case UInt8(ascii: " "), UInt8(ascii: ","): number()
            case UInt8(ascii: "-"): number(); text.append(ch)
            case UInt8(ascii: "."): if text.contains(ch) { number() }; text.append(ch)
            default: text.append(ch)
            }
        }
    }
}
