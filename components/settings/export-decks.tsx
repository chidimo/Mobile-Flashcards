import { useFlash } from "@/context/app-context";
import { backupFileName, backupToFileContent } from "@/lib/backup-file";
import { shareJsonFile } from "@/lib/share-deck";
import { Alert } from "react-native";
import { ActionRow } from "../ui/action-row";

/** Saves every deck (archived too) and its scores to one backup file. */
export const ExportDecks = () => {
  const { deckOfCards, archivedDecks, getScoresById } = useFlash();

  const exportAll = async () => {
    const decks = [...(deckOfCards ?? []), ...archivedDecks];
    if (decks.length === 0) {
      Alert.alert("Nothing to export", "Add a deck first.");
      return;
    }
    const now = new Date();
    const scores = Object.fromEntries(
      decks.map((deck) => [deck.id, getScoresById(deck.id) ?? []]),
    );
    try {
      await shareJsonFile(
        backupFileName(now),
        backupToFileContent(decks, scores, now),
        "Save your decks",
      );
    } catch (error: any) {
      Alert.alert(error.message);
    }
  };

  return (
    <ActionRow
      icon="download"
      label="Export all decks"
      description="Save every deck and its scores to one file"
      onPress={() => void exportAll()}
    />
  );
};
