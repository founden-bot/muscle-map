import { useState } from "react";
import { Pressable, SafeAreaView, Text, TextInput, View } from "react-native";
import { front, back } from "muscle-map";
import { exercise, findExercises } from "muscle-map/exercises";
import { MuscleMap } from "muscle-map/react-native";

// Look up an exercise to see the muscles it works, or press a muscle to color it.
export default function App() {
  const [worked, setWorked] = useState(exercise("Barbell Squat").muscles);
  const [name, setName] = useState("Barbell Squat");
  const [text, setText] = useState("");
  const press = (muscle) => {
    setName(muscle.name);
    setWorked((w) => ({ ...w, [muscle.id]: w[muscle.id] ? 0 : 1 }));
  };
  const pick = (found) => {
    setName(found.name);
    setWorked(found.muscles);
    setText("");
  };
  return (
    <SafeAreaView style={{ flex: 1, alignItems: "center", backgroundColor: "#fff", paddingTop: 48 }}>
      <TextInput value={text} onChangeText={setText} placeholder="Find an exercise: incline press" style={{ width: 320, padding: 12, borderWidth: 1, borderColor: "#d5d5d5", borderRadius: 10, fontSize: 16 }} />
      {findExercises(text, 5).map((found) => (
        <Pressable key={found.id} onPress={() => pick(found)} style={{ width: 320, padding: 10 }}>
          <Text style={{ fontSize: 16 }}>{found.name}</Text>
        </Pressable>
      ))}
      <Text style={{ marginVertical: 20, fontSize: 18, fontWeight: "600" }}>{name}</Text>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <MuscleMap map={front} width={160} highlight={worked} onSelect={press} />
        <MuscleMap map={back} width={160} highlight={worked} onSelect={press} />
      </View>
    </SafeAreaView>
  );
}
