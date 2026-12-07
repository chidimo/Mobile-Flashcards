import { DefaultModal } from "@/components/modal";
import { ActionRow } from "@/components/ui/action-row";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useMagpie } from "@/context/magpie-context";
import { itemTitle, normalizeTag } from "@/lib/magpie/items";
import { cn } from "@/utils/cn";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  itemId: string | null;
  onClose: () => void;
  /** Left out where reading isn't an option (already in the reader). */
  onRead?: () => void;
  onMakeQuiz: () => void;
  isMaking: boolean;
};

const Chip = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ selected }}
    onPress={onPress}
    className={cn(
      "rounded-full border px-3 py-1.5 active:opacity-70",
      selected
        ? "border-primary-600 bg-primary-100 dark:border-primary-400 dark:bg-ink-700"
        : "border-neutral-300 dark:border-ink-700",
    )}
  >
    <Text className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
      {label}
    </Text>
  </Pressable>
);

/** The long-press menu: group, tags, read, make a quiz, delete. */
export const ItemSheet = ({
  itemId,
  onClose,
  onRead,
  onMakeQuiz,
  isMaking,
}: Props) => {
  const { store, setGroup, setTags, remove, createGroup, removeGroup } =
    useMagpie();
  const [newGroup, setNewGroup] = useState("");
  const [newTag, setNewTag] = useState("");
  const item = store.items.find((i) => i.id === itemId) ?? null;
  if (!item) return null;

  const addGroupAndUse = (name: string = newGroup) => {
    const id = createGroup(name);
    if (id) setGroup(item.id, id);
    setNewGroup("");
  };

  const addTag = (text: string = newTag) => {
    const tag = normalizeTag(text);
    if (tag) setTags(item.id, [...item.tags, tag]);
    setNewTag("");
  };

  return (
    <DefaultModal title={itemTitle(item)} visible onRequestClose={onClose}>
      <View className="gap-5 pb-4">
        <View className="gap-2">
          <Text className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">
            Group
          </Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="None"
              selected={item.groupId === null}
              onPress={() => setGroup(item.id, null)}
            />
            {store.groups.map((group) => (
              <Chip
                key={group.id}
                label={group.name}
                selected={item.groupId === group.id}
                onPress={() => setGroup(item.id, group.id)}
              />
            ))}
          </View>
          <View className="flex-row items-end gap-2">
            <TextField
              label="New group"
              className="flex-1"
              value={newGroup}
              onChangeText={setNewGroup}
              onSubmitEditing={(e) => addGroupAndUse(e.nativeEvent.text)}
              returnKeyType="done"
            />
            <Button
              title="Add"
              onPress={() => addGroupAndUse()}
              disabled={!newGroup.trim()}
            />
          </View>
          {item.groupId ? (
            <Pressable onPress={() => removeGroup(item.groupId as string)}>
              <Text className="text-sm text-red-600">
                Delete this group (keeps its items)
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View className="gap-2">
          <Text className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">
            Tags
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {item.tags.map((tag) => (
              <Chip
                key={tag}
                label={`#${tag}  ✕`}
                selected
                onPress={() =>
                  setTags(
                    item.id,
                    item.tags.filter((t) => t !== tag),
                  )
                }
              />
            ))}
          </View>
          <View className="flex-row items-end gap-2">
            <TextField
              label="Add a tag"
              className="flex-1"
              autoCapitalize="none"
              value={newTag}
              onChangeText={setNewTag}
              onSubmitEditing={(e) => addTag(e.nativeEvent.text)}
              returnKeyType="done"
            />
            <Button
              title="Add"
              onPress={() => addTag()}
              disabled={!newTag.trim()}
            />
          </View>
        </View>

        <View className="gap-1">
          {onRead && item.url ? (
            <ActionRow icon="book-open" label="Read" onPress={onRead} />
          ) : null}
          <ActionRow
            icon="help-circle"
            label={isMaking ? "Making the quiz…" : "Make a quiz from this"}
            onPress={onMakeQuiz}
          />
          <ActionRow
            icon="trash-2"
            label="Delete"
            destructive
            onPress={() => {
              remove(item.id);
              onClose();
            }}
          />
        </View>
      </View>
    </DefaultModal>
  );
};
