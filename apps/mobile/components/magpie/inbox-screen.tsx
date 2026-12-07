import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/page-title";
import { Pill } from "@/components/ui/pill";
import { Screen } from "@/components/ui/screen";
import { useMagpie } from "@/context/magpie-context";
import { useClipboard } from "@/hooks/use-clipboard";
import { useMakeQuiz } from "@/hooks/use-make-quiz";
import { hasCsvHeader, parseBulk } from "@/lib/magpie/bulk";
import { pickTextFile } from "@/lib/pick-text-file";
import { showNotification } from "@/components/notifier";
import { filterItems, itemTitle, tagCounts } from "@/lib/magpie/items";
import { SavedItem } from "@/lib/magpie/types";
import { cn } from "@/utils/cn";
import { Href, useRouter } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { ItemSheet } from "./item-sheet";

const FilterChip = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ selected: active }}
    onPress={onPress}
    className={cn(
      "shrink-0 rounded-full border px-3 py-2 active:opacity-70",
      active
        ? "border-primary-600 bg-primary-600"
        : "border-neutral-300 dark:border-ink-700",
    )}
  >
    <Text
      className={cn(
        "text-sm font-medium",
        active ? "text-white" : "text-neutral-700 dark:text-neutral-200",
      )}
    >
      {label}
    </Text>
  </Pressable>
);

const ItemCard = ({
  item,
  groupName,
  onOpen,
  onMenu,
}: {
  item: SavedItem;
  groupName: string | null;
  onOpen: () => void;
  onMenu: () => void;
}) => (
  <Card
    onPress={onOpen}
    onLongPress={onMenu}
    accessibilityLabel={itemTitle(item)}
  >
    <View className="flex-row gap-3">
      {item.image ? (
        <Image
          source={{ uri: item.image }}
          className="h-20 w-20 rounded-xl bg-neutral-200 dark:bg-ink-700"
        />
      ) : null}
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={2}
          className="text-base font-semibold text-neutral-900 dark:text-white"
        >
          {itemTitle(item)}
        </Text>
        {item.description ? (
          <Text
            numberOfLines={2}
            className="text-sm text-neutral-600 dark:text-neutral-300"
          >
            {item.description}
          </Text>
        ) : null}
        {item.title && item.text ? (
          <Text
            numberOfLines={2}
            className="text-sm text-neutral-600 dark:text-neutral-300"
          >
            {item.text}
          </Text>
        ) : null}
        {item.siteName ? (
          <Text className="text-xs text-neutral-500 dark:text-neutral-400">
            {item.siteName}
          </Text>
        ) : null}
      </View>
    </View>
    {groupName || item.tags.length > 0 ? (
      <View className="mt-3 flex-row flex-wrap gap-2">
        {groupName ? <Pill text={groupName} tone="primary" /> : null}
        {item.tags.map((tag) => (
          <Pill key={tag} text={`#${tag}`} />
        ))}
      </View>
    ) : null}
  </Card>
);

export const InboxScreen = () => {
  const { store, save, saveMany } = useMagpie();
  const { fetchCopiedText } = useClipboard();
  const { makeQuizFromItem, isMaking } = useMakeQuiz();
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [groupId, setGroupId] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [menuItemId, setMenuItemId] = useState<string | null>(null);

  const tags = tagCounts(store.items);
  const items = filterItems(store.items, { groupId, tag });
  const groupName = (id: string | null) =>
    store.groups.find((g) => g.id === id)?.name ?? null;

  // More than one link in the draft (a pasted list or CSV) is saved as separate items.
  const bulkRows = parseBulk(draft);
  const isBulk =
    bulkRows.length > 1 || (bulkRows.length === 1 && hasCsvHeader(draft));

  const tellImported = ({
    added,
    skipped,
  }: {
    added: number;
    skipped: number;
  }) =>
    showNotification(
      added > 0 ? "Imported" : "Nothing new",
      added > 0
        ? `Added ${added} ${added === 1 ? "link" : "links"}${skipped > 0 ? `, skipped ${skipped} already here` : ""}.`
        : "Every link in that is already in your Library.",
    );

  const saveDraft = () => {
    if (isBulk) tellImported(saveMany(bulkRows));
    else save(draft);
    setDraft("");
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
  };

  const open = (item: SavedItem) => {
    if (item.url) {
      router.navigate(
        `/reader?url=${encodeURIComponent(item.url)}&id=${item.id}` as Href,
      );
    } else {
      setMenuItemId(item.id);
    }
  };

  const menuItem = store.items.find((i) => i.id === menuItemId) ?? null;

  return (
    <Screen>
      <PageTitle title="Library" subtitle="Links and notes to come back to" />
      <View className="gap-2">
        <TextInput
          accessibilityLabel="Paste a link or write a note"
          placeholder="Paste a link, write a note, or paste a CSV of links"
          placeholderTextColor="#9ca3af"
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          value={draft}
          onChangeText={setDraft}
          className="max-h-32 min-h-14 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-ink-700 dark:bg-ink-800 dark:text-white"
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

      {store.groups.length > 0 || tags.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
          className="shrink-0 grow-0"
        >
          <FilterChip
            label="All"
            active={!groupId && !tag}
            onPress={() => {
              setGroupId(null);
              setTag(null);
            }}
          />
          {store.groups.map((g) => (
            <FilterChip
              key={g.id}
              label={g.name}
              active={groupId === g.id}
              onPress={() => setGroupId(groupId === g.id ? null : g.id)}
            />
          ))}
          {tags.map((t) => (
            <FilterChip
              key={t.tag}
              label={`#${t.tag}`}
              active={tag === t.tag}
              onPress={() => setTag(tag === t.tag ? null : t.tag)}
            />
          ))}
        </ScrollView>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="bookmark"
          title={
            store.items.length === 0 ? "Nothing saved yet" : "Nothing here"
          }
          message={
            store.items.length === 0
              ? "Paste a link or write a note above. Press and hold an item to add a group or tags."
              : "No item in your library matches this group and tag."
          }
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-6"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ItemCard
              item={item}
              groupName={groupName(item.groupId)}
              onOpen={() => open(item)}
              onMenu={() => setMenuItemId(item.id)}
            />
          )}
        />
      )}

      <ItemSheet
        itemId={menuItemId}
        onClose={() => setMenuItemId(null)}
        onRead={
          menuItem
            ? () => {
                setMenuItemId(null);
                open(menuItem);
              }
            : undefined
        }
        onMakeQuiz={() => menuItem && void makeQuizFromItem(menuItem)}
        isMaking={isMaking}
      />
    </Screen>
  );
};
