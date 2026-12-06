import { useFlash } from "@/context/app-context";
import { useAppTheme } from "@/hooks/use-app-theme";
import { Stack, useGlobalSearchParams } from "expo-router";
import { MenuButton } from "@/components/menu-button";
import { SyncIndicator } from "@/components/sync-indicator";

export default function TabLayout() {
  const { getDeckById } = useFlash();
  const { deckId } = useGlobalSearchParams();
  const deck = getDeckById(deckId as string);
  const { background, primary, text } = useAppTheme();

  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: background },
        headerTransparent: false,
        headerShadowVisible: false,
        headerTitleStyle: { color: text, fontWeight: "700" },
        headerStyle: { backgroundColor: background },
        headerTintColor: primary,
        headerTitle: deck?.title ?? "Deck",
        headerLeft: () => <MenuButton />,
        headerRight: () => <SyncIndicator />,
        // iOS 26 wraps header buttons in a glass bubble; hide it.
        unstable_headerLeftItems: () => [
          {
            type: "custom",
            element: <MenuButton />,
            hidesSharedBackground: true,
          },
        ],
        unstable_headerRightItems: () => [
          {
            type: "custom",
            element: <SyncIndicator />,
            hidesSharedBackground: true,
          },
        ],
      }}
    >
      <Stack.Screen name="(tabs)" options={{}} />
    </Stack>
  );
}
