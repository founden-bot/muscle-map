import ImageIO
import SwiftUI
import XCTest
@testable import MuscleMapUI

/// answers.json holds what the npm package answers (swift/answers.mjs writes it). Both packages must say the same.
final class MuscleMapUITests: XCTestCase {
    func testWorkoutBreakdown() throws {
        let session = Exercises.workoutBreakdown([("Seated_Cable_Rows", 3), ("Face Pull", 2), ("missing", 1), ("Pullups", .infinity)])
        let row = try XCTUnwrap(session.muscles.first { $0.id == "rhomboids" })
        XCTAssertEqual(session.totalSets, 5)
        XCTAssertEqual(row.main, 3)
        XCTAssertEqual(row.assisting, 2)
        XCTAssertEqual(row.light, 0)
        XCTAssertEqual(row.points, 4.2)
        XCTAssertEqual(row.contributions.map { $0.points }, [3, 1.2])
        XCTAssertEqual(session.highlight["rhomboids"]?.amount, 0.84)
        XCTAssertEqual(session.skipped, ["missing", "Pullups"])
        XCTAssertTrue(Exercises.workoutBreakdown([]).highlight.isEmpty)
        for lift in Exercises.all {
            let single = Exercises.workoutBreakdown([(lift.id, 3)])
            XCTAssertTrue(single.skipped.isEmpty)
            XCTAssertTrue(single.muscles.allSatisfy { $0.contributions.count == 1 && $0.main + $0.assisting + $0.light == 3 })
        }
    }

    struct Answers: Decodable {
        struct Find: Decodable { let name: String, ids: [String] }
        struct Search: Decodable { let text: String, ids: [String] }
        struct Key: Decodable { let key: String, left: Double?, right: Double? }
        struct Paint: Decodable { let highlight: [Key], front: [String: Double], back: [String: Double] }
        struct Listed: Decodable { let id: String, front: [String: Double], back: [String: Double] }
        struct Done: Decodable { let name: String, sets: Double }
        struct Workout: Decodable { let done: [Done], levels: [String: Double] }
        let find: [Find], search: [Search], paint: [Paint], exercises: [Listed], workout: [Workout], ids: [String], names: [String: String]
    }
    static let answers = try! JSONDecoder().decode(Answers.self, from: Data(contentsOf: Bundle.module.url(forResource: "answers", withExtension: "json")!))

    private func colored(_ map: BodyMap, _ highlight: MuscleHighlight) -> [String: Double] {
        var out: [String: Double] = [:]
        for (side, muscles) in MuscleMap.levels(of: highlight, in: map) { for (id, value) in muscles { if case .amount(let v) = value, v > 0 { out["\(id) \(side.rawValue)"] = (min(1, v) * 1000).rounded() / 1000 } } }
        return out
    }

    func testNames() {
        for a in Self.answers.find { XCTAssertEqual(MuscleNames.find(a.name), a.ids, a.name) }
        for (id, name) in Self.answers.names { XCTAssertEqual(MuscleNames.name(of: id), name) }
        XCTAssertGreaterThan(Self.answers.find.count, 100)
    }

    func testColors() {
        for a in Self.answers.paint {
            let highlight = Dictionary(uniqueKeysWithValues: a.highlight.map { ($0.key, MuscleLevel(left: $0.left.map { .amount($0) }, right: $0.right.map { .amount($0) })) })
            XCTAssertEqual(colored(.front, highlight), a.front); XCTAssertEqual(colored(.back, highlight), a.back)
        }
        XCTAssertEqual(MuscleMap.fill(.amount(10), max: 20, colors: [.red, .blue], quiet: .gray), .mix(.red, .blue, 0.5))
        XCTAssertEqual(MuscleMap.fill(.amount(30), max: 20, colors: [.red, .green, .blue], quiet: .gray), .mix(.green, .blue, 1))
        XCTAssertEqual(MuscleMap.fill(.amount(0), max: 1, colors: [.red, .blue], quiet: .gray), .plain(.gray))
        XCTAssertEqual(MuscleMap.fill(.color(.purple), max: 1, colors: [.red, .blue], quiet: .gray), .plain(.purple))
    }

    func testExercises() {
        XCTAssertEqual(Exercises.all.map(\.id), Self.answers.ids)
        for a in Self.answers.exercises {
            let muscles = Exercises.named(a.id)!.muscles
            XCTAssertEqual(colored(.front, muscles), a.front, a.id); XCTAssertEqual(colored(.back, muscles), a.back, a.id)
        }
        for a in Self.answers.search { XCTAssertEqual(Exercises.search(a.text).map(\.id), a.ids, a.text) }
        XCTAssertEqual(Exercises.named(" barbell squat ")?.id, "Barbell_Squat")
    }

    func testWorkout() {
        for a in Self.answers.workout { XCTAssertEqual(Exercises.workout(a.done.map { ($0.name, $0.sets) }).compactMapValues(\.amount), a.levels) }
        XCTAssertTrue(Exercises.workout([("nothing", 3)]).isEmpty)
    }

    func testShapes() {
        for map in [BodyMap.front, .back] {
            let box = CGRect(x: 0, y: 0, width: map.width, height: map.height).insetBy(dx: -2, dy: -2)
            XCTAssertEqual(map.shapes.count, map.muscles.count * 2)
            for s in map.shapes { XCTAssertFalse(s.path.isEmpty, s.id); XCTAssertTrue(box.contains(s.path.boundingRect), s.id) }
        }
        // From the front, the body's right side is on the left of the picture.
        XCTAssertLessThan(BodyMap.front.shapes.first { $0.id == "mid-chest" && $0.side == .right }!.path.boundingRect.midX, BodyMap.front.width / 2)
        XCTAssertLessThan(BodyMap.back.shapes.first { $0.id == "latissimus-dorsi" && $0.side == .left }!.path.boundingRect.midX, BodyMap.back.width / 2)
    }

    /// Draws the map for real. With PICTURE set, the picture is written there to be looked at.
    @MainActor func testPicture() throws {
        guard #available(macOS 13, iOS 16, tvOS 16, watchOS 9, *) else { return }
        let view = HStack(spacing: 24) {
            MuscleMap(.front, highlight: Exercises.named("Barbell_Bench_Press_-_Medium_Grip")!.muscles) { _ in }
            MuscleMap(.back, highlight: Exercises.workout([("Barbell_Deadlift", 5), ("Pullups", 4)]))
            MuscleMap(.back, highlight: ["lats": 12, "calves": .left(6), "glutes": .color(.purple)], max: 20, colors: [.mint, .teal], base: .gray, skin: .black, line: .black)
        }
        .frame(height: 400).padding(16).background(.white)
        let picture = try XCTUnwrap(ImageRenderer(content: view).cgImage)
        XCTAssertGreaterThan(picture.width, 400)
        guard let file = ProcessInfo.processInfo.environment["PICTURE"] else { return }
        let to = try XCTUnwrap(CGImageDestinationCreateWithURL(URL(fileURLWithPath: file) as CFURL, "public.png" as CFString, 1, nil))
        CGImageDestinationAddImage(to, picture, nil)
        XCTAssertTrue(CGImageDestinationFinalize(to))
    }
}
