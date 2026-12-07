import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { ThemedView } from "@/components/themed-view";
import { ChoiceChips } from "@/components/ui/choice-chips";
import { CreateDeck } from "./create-deck";
import { DeckFromClipboard } from "./deck-from-clipboard";
import { DeckFromFile } from "./deck-from-file";

type Mode = "write" | "file" | "paste";

const modes: { value: Mode; label: string }[] = [
  { value: "write", label: "Write it" },
  { value: "file", label: "From a file" },
  { value: "paste", label: "Paste" },
];

/** One place to make a new quiz (a deck): write it, or import it from a file or the clipboard. */
export const AddDeckScreen = () => {
  const [mode, setMode] = useState<Mode>("write");
  const hidden = (m: Mode) =>
    ({ flex: 1, display: mode === m ? "flex" : "none" }) as const;

  return (
    <ThemedView style={{ flex: 1 }}>
      <View className="px-5 pt-4">
        <ChoiceChips
          label="add method"
          value={mode}
          onChange={setMode}
          options={modes}
        />
      </View>
      {/* All three stay mounted so switching never loses what was typed. */}
      <View style={hidden("write")}>
        <CreateDeck />
      </View>
      <View style={hidden("file")}>
        <DeckFromFile onCancel={() => router.back()} />
      </View>
      <View style={hidden("paste")}>
        <DeckFromClipboard onCancel={() => router.back()} />
      </View>
    </ThemedView>
  );
};
