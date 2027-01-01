import Foundation

/// An exercise with the muscles it works.
public struct Exercise: Identifiable, Sendable {
    /// The id it has in free-exercise-db: "Barbell_Squat".
    public let id: String
    public let name: String
    /// "strength", "stretching"...
    public let category: String
    /// "barbell", "cable", "body only"...; nil when the source does not say.
    public let equipment: String?
    /// 1 does the main work (or is stretched), 0.6 helps, 0.3 works lightly. Ready to be the `highlight` of a map.
    public let muscles: MuscleHighlight
    let words: [String]
}

/// The score of a muscle is a drawing weight. Each lift contributes once per muscle.
public struct MuscleWork: Identifiable, Sendable {
    public struct Contribution: Sendable {
        public let id: String
        public let name: String
        public let sets: Double
        public let level: Double
        public var points: Double { sets * (level * 10) / 10 }
    }

    public let id: String
    public fileprivate(set) var main = 0.0
    public fileprivate(set) var assisting = 0.0
    public fileprivate(set) var light = 0.0
    public fileprivate(set) var contributions: [Contribution] = []
    public var points: Double { (main * 10 + assisting * 6 + light * 3) / 10 }
}

public struct WorkoutBreakdown: Sendable {
    public let totalSets: Double
    public let muscles: [MuscleWork]
    public let highlight: MuscleHighlight
    public let skipped: [String]
}

/// The exercises, by name.
public enum Exercises {
    public static let all: [Exercise] = Bundle.muscleMap.decoded("muscle-map-exercises", as: File.self).rows.map(\.exercise)

    /// One exercise by its id in free-exercise-db ("Barbell_Squat") or by its exact name ("Barbell Squat").
    public static func named(_ idOrName: String) -> Exercise? { byName[idOrName.trimmingCharacters(in: .whitespaces).lowercased()] }

    /// The exercises whose name holds every word of the text, the closest first: `search("incline press")`.
    public static func search(_ text: String, limit: Int = 24) -> [Exercise] {
        let asked = words(text), whole = asked.joined(separator: " ")
        var found = named(asked)
        for pair in also where whole.contains(pair.said) { found += named(words(whole.replacingFirst(pair.said, with: pair.listed))) }
        var seen = Set<String>()
        return Array(found.filter { seen.insert($0.id).inserted }.prefix(limit))
    }

    /// The muscles of a whole workout on one scale: each set counts for a muscle as much as the exercise works it, and the hardest worked
    /// muscle gets 1. `workout([("Barbell_Squat", 5), ("Leg_Press", 3)])` is the `highlight` of that session.
    public static func workout(_ done: [(exercise: String, sets: Double)]) -> MuscleHighlight {
        workoutBreakdown(done).highlight
    }

    /// The colors, their contributing lifts, and the inputs that could not be counted.
    public static func workoutBreakdown(_ done: [(exercise: String, sets: Double)]) -> WorkoutBreakdown {
        var rows: [String: MuscleWork] = [:]
        var total = 0.0
        var skipped: [String] = []
        for (name, sets) in done {
            guard sets.isFinite, sets > 0, let e = named(name) else {
                skipped.append(name)
                continue
            }
            total += sets
            // As on the map: a muscle named by itself has its own level, whatever the group it is in; in two groups the stronger one holds.
            var here: [String: Double] = [:]
            let own = e.muscles.map { (ids: MuscleNames.find($0.key), level: $0.value.amount ?? 0) }
            for m in own where m.ids.count > 1 { for id in m.ids { here[id] = max(here[id] ?? 0, m.level) } }
            for m in own where m.ids.count == 1 { here[m.ids[0]] = m.level }
            for (id, level) in here {
                if rows[id] == nil { rows[id] = MuscleWork(id: id) }
                if level == 1 { rows[id]?.main += sets }
                else if level == 0.6 { rows[id]?.assisting += sets }
                else { rows[id]?.light += sets }
                rows[id]?.contributions.append(.init(id: e.id, name: e.name, sets: sets, level: level))
            }
        }
        // Preserve the skin-area colors in highlight without listing a group as another muscle.
        let muscles = rows.values.filter { MuscleNames.groups[$0.id]?.contains($0.id) ?? true }.sorted { $0.points == $1.points ? $0.id < $1.id : $0.points > $1.points }
        let top = rows.values.map { $0.points }.max() ?? 1
        let highlight = rows.mapValues { MuscleLevel(($0.points / top * 100).rounded() / 100) }
        return WorkoutBreakdown(totalSets: total, muscles: muscles, highlight: highlight, skipped: skipped)
    }

    private struct File: Decodable {
        struct Row: Decodable {
            let exercise: Exercise
            init(from decoder: Decoder) throws {
                var row = try decoder.unkeyedContainer()
                let id = try row.decode(String.self), name = try row.decode(String.self), category = try row.decode(String.self), equipment = try row.decode(String?.self)
                var muscles: MuscleHighlight = [:]
                for part in try row.decode(String.self).split(separator: " ") {
                    let m = part.split(separator: ":")
                    muscles[String(m[0])] = MuscleLevel(m.count > 1 ? Double(m[1]) ?? 1 : 1)
                }
                exercise = Exercise(id: id, name: name, category: category, equipment: equipment, muscles: muscles, words: Exercises.words(name))
            }
        }
        let rows: [Row]
        init(from decoder: Decoder) throws { rows = try decoder.singleValueContainer().decode([Row].self) }
    }

    private static let byName: [String: Exercise] = all.reduce(into: [:]) { $0[$1.id.lowercased()] = $1; $0[$1.name.lowercased()] = $1 }

    /// What people call an exercise that the list has under another name.
    private static let also: [(said: String, listed: String)] = Bundle.muscleMap.decoded("muscle-map-also", as: [[String]].self).map { (words($0[0]).joined(separator: " "), $0[1]) }

    private static func named(_ asked: [String]) -> [Exercise] {
        guard !asked.isEmpty else { return [] }
        return all.compactMap { e -> (Exercise, Int)? in
            var far = 0
            for w in asked {
                guard let own = e.words.first(where: { $0.hasPrefix(w) }) else { return nil }
                far += own == w ? 0 : 1
            }
            // What is left of the name after the words asked for: "Barbell Squat" is closer to "squat" than a longer name.
            return (e, far + (e.words.count - asked.count) * 2 + (e.category == "stretching" ? 3 : 0))
        }
        .sorted { $0.1 != $1.1 ? $0.1 < $1.1 : $0.0.name.localizedCompare($1.0.name) == .orderedAscending }.map(\.0)
    }

    private static let spellings: [(NSRegularExpression, String)] = [
        ("['’]", ""), (#"\b(pull|push|sit|chin|step|press|get|kick)[\s-]*(up|down|back)s?\b"#, "$1$2"),
        (#"\bdb\b"#, "dumbbell"), (#"\bbb\b"#, "barbell"), (#"\bkb\b"#, "kettlebell"), (#"\brdl\b"#, "romanian deadlift"),
    ].map { (try! NSRegularExpression(pattern: $0.0), $0.1) }

    /// Two spellings of one thing: "Pull-Ups", "pullup" and "pull up" are the same word.
    static func words(_ text: String) -> [String] {
        let plain = spellings.reduce(text.lowercased()) { $1.0.stringByReplacingMatches(in: $0, range: NSRange($0.startIndex..., in: $0), withTemplate: $1.1) }
        return plain.split { !("a"..."z").contains($0) && !("0"..."9").contains($0) }.map { w in w.count > 3 && w.hasSuffix("s") && !w.hasSuffix("ss") ? String(w.dropLast()) : String(w) }
    }
}

private extension String {
    func replacingFirst(_ text: String, with other: String) -> String { range(of: text).map { replacingCharacters(in: $0, with: other) } ?? self }
}
