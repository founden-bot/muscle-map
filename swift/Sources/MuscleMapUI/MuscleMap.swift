import SwiftUI

/// The front or the back of the body with its muscles colored.
///
///     MuscleMap(.front, highlight: ["chest": 1, "triceps": 0.6]) { muscle in
///         print(muscle.name, muscle.side)
///     }
///     .frame(width: 180)
public struct MuscleMap: View {
    /// A muscle that was pressed.
    public struct Muscle: Hashable, Sendable {
        /// "rear-deltoid"
        public let id: String
        /// "Rear deltoid"
        public let name: String
        public let side: BodySide
    }

    /// The credit the license of the artwork asks for. Put it once where your app keeps its credits.
    public static let credit = "Muscle map: Humanome (humanome.co), from Z-Anatomy and BodyParts3D, CC BY-SA 4.0"
    /// From the lightest to the full color.
    public static let colors = [Color(rgb: 0xF7C3B5), Color(rgb: 0xE2452F)]

    enum Fill: Equatable { case plain(Color), mix(Color, Color, Double) }
    struct Painted: Identifiable { let id: Int, muscle: Muscle, path: Path, fill: Fill }

    private let map: BodyMap, painted: [Painted], skin: Color, line: Color, lineWidth: CGFloat, relief: Image?, label: String, value: String
    private let onSelect: ((Muscle) -> Void)?

    /// - Parameters:
    ///   - map: `.front`, `.back`, or a map of your own.
    ///   - highlight: Muscles, groups or names with a number, a color or a side.
    ///   - max: The number that gets the full color. Pass 20 to give sets a week as they are.
    ///   - colors: From the lightest to the full color, two or more.
    ///   - base: A muscle that is not highlighted.
    ///   - skin: The body around the muscles, with the head, the hands and the feet.
    ///   - line: The line between two muscles.
    ///   - relief: The shading of the body, laid over the flat colors (from the muscle map kit).
    ///   - label: What VoiceOver says for the picture.
    ///   - onSelect: Called with the muscle that was pressed.
    public init(_ map: BodyMap, highlight: MuscleHighlight = [:], max: Double = 1, colors: [Color] = MuscleMap.colors, base: Color? = nil, skin: Color? = nil,
                line: Color = .white, lineWidth: CGFloat = 0.8, relief: Image? = nil, label: String? = nil, onSelect: ((Muscle) -> Void)? = nil) {
        self.map = map; self.line = line; self.lineWidth = lineWidth; self.relief = relief; self.onSelect = onSelect
        // Under the shading, which grays them, a warmer ground.
        let base = base ?? Color(rgb: relief == nil ? 0xCFC6BF : 0xCBA99D), skin = skin ?? Color(rgb: relief == nil ? 0xE9E4DF : 0xE0D9D1)
        self.skin = skin
        self.label = label ?? "Muscle map, \(map.view.rawValue)"
        value = highlight.sorted { ($0.value.amount ?? .infinity, $1.key) > ($1.value.amount ?? .infinity, $0.key) }.map { $0.key.replacingOccurrences(of: "-", with: " ") }.joined(separator: ", ")
        let levels = Self.levels(of: highlight, in: map)
        painted = map.shapes.enumerated().map { at, shape in
            let quiet = Self.plain.contains(shape.id) || map.layer == "body" ? skin : base
            return Painted(id: at, muscle: Muscle(id: shape.id, name: MuscleNames.name(of: shape.id), side: shape.side), path: shape.path,
                           fill: Self.fill(levels[shape.side]?[shape.id], max: max, colors: colors, quiet: quiet))
        }
    }

    public var body: some View {
        Canvas { context, size in
            context.scaleBy(x: size.width / map.width, y: size.height / map.height)
            context.fill(map.outline, with: .color(skin))
            for shape in painted {
                switch shape.fill {
                case .plain(let color): context.fill(shape.path, with: .color(color))
                case .mix(let from, let to, let part):
                    context.fill(shape.path, with: .color(from))
                    context.fill(shape.path, with: .color(to.opacity(part)))
                }
                if relief == nil, lineWidth > 0 { context.stroke(shape.path, with: .color(line), style: StrokeStyle(lineWidth: lineWidth, lineJoin: .round)) }
            }
        }
        .accessibilityLabel(label)
        .accessibilityValue(value)
        .accessibilityChildren {
            if let onSelect { ForEach(painted) { shape in Button("\(shape.muscle.name), \(shape.muscle.side.rawValue)") { onSelect(shape.muscle) } } }
        }
        .overlay { relief?.resizable().allowsHitTesting(false).accessibilityHidden(true) }
        .overlay { touch.accessibilityHidden(true) }
        .aspectRatio(map.width / map.height, contentMode: .fit)
    }

    /// Each muscle takes its own taps, in its own shape, so a list the map sits in still scrolls under the finger.
    @ViewBuilder private var touch: some View {
        #if os(tvOS)
        EmptyView()
        #else
        if let onSelect {
            ZStack {
                ForEach(painted) { shape in
                    Color.clear.contentShape(Scaled(path: shape.path, width: map.width, height: map.height)).onTapGesture { onSelect(shape.muscle) }
                }
            }
        }
        #endif
    }

    private struct Scaled: SwiftUI.Shape {
        let path: Path, width: CGFloat, height: CGFloat
        func path(in rect: CGRect) -> Path { path.applying(CGAffineTransform(a: rect.width / width, b: 0, c: 0, d: rect.height / height, tx: rect.minX, ty: rect.minY)) }
    }

    /// Drawn in the color of the body: they are not muscles, but they can be colored and pressed like one.
    static let plain: Set<String> = ["head", "hands", "feet", "knees", "iliotibial-band", "achilles-tendon"]

    /// What each muscle gets on each side. A muscle named by itself wins over the group it is in; in two groups at once the stronger one shows.
    static func levels(of highlight: MuscleHighlight, in map: BodyMap) -> [BodySide: [String: MuscleLevel.Value]] {
        let here = Set(map.shapes.map(\.id))
        var set: [BodySide: [String: (value: MuscleLevel.Value, own: Bool)]] = [.left: [:], .right: [:]]
        for (key, level) in highlight {
            let ids = MuscleNames.find(key).filter(here.contains), own = ids.count == 1
            for (side, value) in [(BodySide.left, level.left), (.right, level.right)] {
                guard let value else { continue }
                for id in ids {
                    if let was = set[side]![id], was.own != own ? was.own : stronger(was.value, than: value) { continue }
                    set[side]![id] = (value, own)
                }
            }
        }
        return set.mapValues { $0.mapValues(\.value) }
    }

    private static func stronger(_ a: MuscleLevel.Value, than b: MuscleLevel.Value) -> Bool {
        switch (a, b) { case (.amount(let x), .amount(let y)): return x > y; case (.color, .amount): return true; default: return false }
    }

    static func fill(_ value: MuscleLevel.Value?, max: Double, colors: [Color], quiet: Color) -> Fill {
        switch value {
        case .color(let own)?: return .plain(own)
        case .amount(let v)?:
            let level = max > 0 ? Swift.min(1, Swift.max(0, v / max)) : 0
            guard level > 0, let last = colors.last else { return .plain(quiet) }
            guard colors.count > 1 else { return .plain(last) }
            let at = level * Double(colors.count - 1), from = Swift.min(colors.count - 2, Int(at))
            return .mix(colors[from], colors[from + 1], at - Double(from))
        case nil: return .plain(quiet)
        }
    }
}

extension Color {
    init(rgb: UInt32) { self.init(.sRGB, red: Double(rgb >> 16 & 255) / 255, green: Double(rgb >> 8 & 255) / 255, blue: Double(rgb & 255) / 255) }
}
