import { useFlash } from "@/context/app-context";
import { useMagpie } from "@/context/magpie-context";
import { parseBackup } from "@/lib/backup-file";
import { pickTextFile } from "@/lib/pick-text-file";
import { Alert } from "react-native";
import { showNotification } from "../notifier";
import { ActionRow } from "../ui/action-row";

const importMessage = (added: number, skipped: number, items: number) => {
  const decks = (n: number) => `${n} ${n === 1 ? "deck" : "decks"}`;
  const links =
    items > 0 ? ` and ${items} saved ${items === 1 ? "item" : "items"}` : "";
  if (added === 0 && items === 0)
    return "Everything in that file is already here.";
  if (skipped === 0) return `Added ${decks(added)}${links}.`;
  return `Added ${decks(added)}${links}. ${decks(skipped)} already here, left as they are.`;
};

/** Adds decks and Library items from a backup file; anything already here is left as it is. */
export const ImportDecks = () => {
  const { importBackup } = useFlash();
  const { importSaved } = useMagpie();

  const importAll = async () => {
    try {
      const text = await pickTextFile();
      if (text === null) return;
      const { decks, saved } = parseBackup(text);
      const { added, skipped } = importBackup(decks);
      const items = saved ? importSaved(saved).addedItems : 0;
      showNotification(
        added > 0 || items > 0 ? "Success" : "Nothing new",
        importMessage(added, skipped, items),
      );
    } catch (error: any) {
      Alert.alert("Couldn't import", error.message);
    }
  };

  return (
    <ActionRow
      icon="upload"
      label="Import backup"
      description="Add decks and your Library from an exported file"
      onPress={() => void importAll()}
    />
  );
};
