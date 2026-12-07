import { showNotification } from "@/components/notifier";
import { DefaultModal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { useMagpie } from "@/context/magpie-context";
import { useClipboard } from "@/hooks/use-clipboard";
import { hasCsvHeader, parseBulk } from "@/lib/magpie/bulk";
import { pickTextFile } from "@/lib/pick-text-file";
import { useState } from "react";
import { TextInput, View } from "react-native";

type Props = { visible: boolean; onClose: () => void };

const tellImported = ({ added, skipped }: { added: number; skipped: number }) =>
  showNotification(
    added > 0 ? "Imported" : "Nothing new",
    added > 0
      ? `Added ${added} ${added === 1 ? "link" : "links"}${skipped > 0 ? `, skipped ${skipped} already here` : ""}.`
      : "Every link in that is already in your Library.",
  );

/** Where links and notes are added: type or paste one, paste a CSV or list, or pick a file. */
export const AddSheet = ({ visible, onClose }: Props) => {
  const { save, saveMany } = useMagpie();
  const { fetchCopiedText } = useClipboard();
  const [draft, setDraft] = useState("");

  // More than one link in the draft (a pasted list or CSV) is saved as separate items.
  const bulkRows = parseBulk(draft);
  const isBulk =
    bulkRows.length > 1 || (bulkRows.length === 1 && hasCsvHeader(draft));

  const close = () => {
    setDraft("");
    onClose();
  };

  const saveDraft = () => {
    if (isBulk) tellImported(saveMany(bulkRows));
    else save(draft);
    close();
  };

  const importFile = async () => {
    const text = await pickTextFile();
    if (text === null) return;
    const rows = parseBulk(text);
    if (rows.length === 0) {
      showNotification("No links found", "That file has no links in it.");
      return;
    }
    tellImported(saveMany(rows));
    close();
  };

  return (
    <DefaultModal
      title="Add to Library"
      visible={visible}
      onRequestClose={close}
    >
      <View className="gap-3 pb-4">
        <TextInput
          accessibilityLabel="Paste a link or write a note"
          placeholder="Paste a link, write a note, or paste a CSV of links"
          placeholderTextColor="#9ca3af"
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          value={draft}
          onChangeText={setDraft}
          className="max-h-40 min-h-24 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-ink-700 dark:bg-ink-800 dark:text-white"
        />
        <View className="flex-row gap-2">
          <Button
            title="Paste"
            variant="outline"
            className="flex-1"
            onPress={() => void fetchCopiedText(setDraft)}
          />
          <Button
            title={
              isBulk
                ? `Save ${bulkRows.length} ${bulkRows.length === 1 ? "link" : "links"}`
                : "Save"
            }
            className="flex-1"
            disabled={!draft.trim()}
            onPress={saveDraft}
          />
        </View>
        <Button
          title="Import links from a file (CSV or text)"
          variant="outline"
          onPress={() => void importFile()}
        />
      </View>
    </DefaultModal>
  );
};
