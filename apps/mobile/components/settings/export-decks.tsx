import { useFlash } from "@/context/app-context";
import { useMagpie } from "@/context/magpie-context";
import { backupFileName, backupToFileContent } from "@/lib/backup-file";
import { shareJsonFile } from "@/lib/share-deck";
import { Alert } from "react-native";
import { ActionRow } from "../ui/action-row";

/** Saves every deck (archived too), its scores and the saved links and notes to one backup file. */
export const ExportDecks = () => {
  const { deckOfCards, archivedDecks, getScoresById } = useFlash();
  const { store } = useMagpie();

  const exportAll = async () => {
    const decks = [...(deckOfCards ?? []), ...archivedDecks];
    if (decks.length === 0 && store.items.length === 0) {
      Alert.alert("Nothing to export", "Add a deck or save a link first.");
      return;
    }
    const now = new Date();
    const scores = Object.fromEntries(
      decks.map((deck) => [deck.id, getScoresById(deck.id) ?? []]),
    );
    try {
      await shareJsonFile(
        backupFileName(now),
        backupToFileContent(decks, scores, now, store),
        "Save your backup",
      );
    } catch (error: any) {
      Alert.alert(error.message);
    }
  };

  return (
    <ActionRow
      icon="download"
      label="Export backup"
      description="Save your decks, scores and saved links to one file"
      onPress={() => void exportAll()}
    />
  );
};
