import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/page-title";
import { Pill } from "@/components/ui/pill";
import { Screen } from "@/components/ui/screen";
import { useMagpie } from "@/context/magpie-context";
import { useMakeQuiz } from "@/hooks/use-make-quiz";
import { filterItems, itemTitle, tagCounts } from "@/lib/magpie/items";
import { SavedItem } from "@/lib/magpie/types";
import { cn } from "@/utils/cn";
import Feather from "@react-native-vector-icons/feather";
import { Href, useRouter } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { AddSheet } from "./add-sheet";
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
  const { store } = useMagpie();
  const { makeQuizFromItem, isMaking } = useMakeQuiz();
  const router = useRouter();
  const [isAdding, setIsAdding] = useState(false);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [menuItemId, setMenuItemId] = useState<string | null>(null);

  const tags = tagCounts(store.items);
  const items = filterItems(store.items, { groupId, tag });
  const groupName = (id: string | null) =>
    store.groups.find((g) => g.id === id)?.name ?? null;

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
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <PageTitle
            title="Library"
            subtitle="Links and notes to come back to"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add to Library"
          onPress={() => setIsAdding(true)}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary-600 active:opacity-70"
        >
          <Feather name="plus" size={22} color="#ffffff" />
        </Pressable>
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

      <AddSheet visible={isAdding} onClose={() => setIsAdding(false)} />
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
