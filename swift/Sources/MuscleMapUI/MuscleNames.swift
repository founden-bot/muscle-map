import Foundation

/// What the muscles are called: by id ("rear-deltoid"), by group ("quadriceps") and by the names exercise lists use ("lats", "gluteal").
public enum MuscleNames {
    private struct File: Decodable { struct Region: Decodable { let id: String, name: String, groups: [String] }; let regions: [Region], also: [String: [String]] }
    private static let file: File = Bundle.muscleMap.decoded("muscle-map-names")
    private static let names = Dictionary(uniqueKeysWithValues: file.regions.map { ($0.id, $0.name) })

    /// Every group with its muscles.
    public static let groups: [String: [String]] = file.regions.reduce(into: [:]) { all, region in for g in region.groups { all[g, default: []].append(region.id) } }

    /// The name to show for a muscle: "Rear deltoid" for "rear-deltoid".
    public static func name(of id: String) -> String { names[id] ?? id }

    /// The muscles a name stands for. Empty when the name is not known.
    public static func find(_ name: String) -> [String] {
        let key = slug(name)
        var found = names[key] == nil ? [] : [key]
        found += groups[key] ?? []
        for target in file.also[key] ?? [] { found += groups[target] ?? [target] }
        var seen = Set<String>()
        return found.filter { seen.insert($0).inserted }
    }

    private static func slug(_ text: String) -> String {
        text.lowercased().split { !("a"..."z").contains($0) && !("0"..."9").contains($0) }.joined(separator: "-")
    }
}
