import { useState } from "react";
import { SafeAreaView, Text, View } from "react-native";
import { front, back } from "muscle-map";
import { MuscleMap } from "muscle-map/react-native";

// Press a muscle to color it.
export default function App() {
  const [worked, setWorked] = useState({ quads: 1, "gluteus-maximus": 1, adductors: 0.6, calves: 0.3 });
  const [name, setName] = useState("Squat");
  const press = (muscle) => {
    setName(muscle.name);
    setWorked((w) => ({ ...w, [muscle.id]: w[muscle.id] ? 0 : 1 }));
  };
  return (
    <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fff" }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <MuscleMap map={front} width={160} highlight={worked} onSelect={press} />
        <MuscleMap map={back} width={160} highlight={worked} onSelect={press} />
      </View>
      <Text style={{ marginTop: 16, fontSize: 16 }}>{name}</Text>
    </SafeAreaView>
  );
}
