import { useFlash } from "@/context/app-context";
import { parseBackupFile } from "@/lib/backup-file";
import { pickTextFile } from "@/lib/pick-text-file";
import { Alert } from "react-native";
import { showNotification } from "../notifier";
import { ActionRow } from "../ui/action-row";

const importMessage = (added: number, skipped: number) => {
  const decks = (n: number) => `${n} ${n === 1 ? "deck" : "decks"}`;
  if (added === 0) return "Every deck in that file is already here.";
  if (skipped === 0) return `Added ${decks(added)}.`;
  return `Added ${decks(added)}. ${decks(skipped)} already here, left as they are.`;
};

/** Adds decks from a backup file; a deck already here is left as it is. */
export const ImportDecks = () => {
  const { importBackup } = useFlash();

  const importAll = async () => {
    try {
      const text = await pickTextFile();
      if (text === null) return;
      const { added, skipped } = importBackup(parseBackupFile(text));
      showNotification(
        added > 0 ? "Success" : "Nothing new",
        importMessage(added, skipped),
      );
    } catch (error: any) {
      Alert.alert("Couldn't import", error.message);
    }
  };

  return (
    <ActionRow
      icon="upload"
      label="Import decks"
      description="Add decks from an exported file"
      onPress={() => void importAll()}
    />
  );
};
