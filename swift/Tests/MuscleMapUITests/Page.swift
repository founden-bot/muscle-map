import MuscleMapUI
import SwiftUI

struct Page0: View {
let worked: MuscleHighlight = [:]
    var body: some View {
HStack {
    MuscleMap(.front, highlight: worked)
    MuscleMap(.back, highlight: worked)
}
    }
}

struct Page1: View {
let worked: MuscleHighlight = ["chest": 1, "triceps": 0.6]
    var body: some View {
HStack {
    MuscleMap(.front, highlight: worked)
    MuscleMap(.back, highlight: worked)
}
    }
}

struct Page2: View {
let worked: MuscleHighlight = [
    "chest": 1,
    "front-deltoid": 0.6,
    "calves": .left(1),
    "quads": .right(0.3),
    "lats": .sides(left: 1, right: 0.6),
]
    var body: some View {
HStack {
    MuscleMap(.front, highlight: worked, colors: [Color(red: 0.81, green: 0.89, blue: 1), Color(red: 0.11, green: 0.37, blue: 0.82)], relief: Image("front-muscles"))
    MuscleMap(.back, highlight: worked, colors: [Color(red: 0.81, green: 0.89, blue: 1), Color(red: 0.11, green: 0.37, blue: 0.82)], relief: Image("back-muscles"))
}
    }
}

struct Page3: View {
let worked: MuscleHighlight = ["glutes": 1]
    var body: some View {
HStack {
    MuscleMap(.front, highlight: worked, colors: [Color(red: 0.84, green: 0.94, blue: 0.86), Color(red: 0.07, green: 0.51, blue: 0.23)])
    MuscleMap(.back, highlight: worked, colors: [Color(red: 0.84, green: 0.94, blue: 0.86), Color(red: 0.07, green: 0.51, blue: 0.23)])
}
    }
}

