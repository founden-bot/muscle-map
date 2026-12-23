import SwiftUI

/// Which muscles are colored: `["chest": 1, "triceps": 0.6, "calves": .left(1), "obliques": .color(.purple)]`.
/// A key is a muscle, a group, or any name `MuscleNames.find` knows.
public typealias MuscleHighlight = [String: MuscleLevel]

/// How strongly a muscle is colored: a number between 0 and the map's `max`, or a color of its own, on both sides or on one.
public struct MuscleLevel: ExpressibleByFloatLiteral, ExpressibleByIntegerLiteral, Equatable, Sendable {
    enum Value: Equatable, Sendable { case amount(Double), color(Color) }
    let left: Value?, right: Value?

    init(left: Value?, right: Value?) { self.left = left; self.right = right }
    public init(_ amount: Double) { self.init(left: .amount(amount), right: .amount(amount)) }
    public init(floatLiteral value: Double) { self.init(value) }
    public init(integerLiteral value: Int) { self.init(Double(value)) }

    public static func color(_ color: Color) -> MuscleLevel { .init(left: .color(color), right: .color(color)) }
    public static func left(_ amount: Double) -> MuscleLevel { .init(left: .amount(amount), right: nil) }
    public static func right(_ amount: Double) -> MuscleLevel { .init(left: nil, right: .amount(amount)) }
    public static func sides(left: Double, right: Double) -> MuscleLevel { .init(left: .amount(left), right: .amount(right)) }

    /// The number, the stronger one when the sides differ; nil for a color.
    public var amount: Double? {
        [left, right].compactMap { if case .amount(let v)? = $0 { return v } else { return nil } }.max()
    }
}
