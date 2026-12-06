import { SyncStatus, useSync } from "@/context/sync-context";
import { useAppTheme } from "@/hooks/use-app-theme";
import { Pressable, View } from "react-native";

const labels: Record<SyncStatus, string> = {
  off: "Sync is off",
  idle: "Synced",
  syncing: "Syncing",
  error: "Sync problem",
};

/** A small light in the header: green when synced, amber while syncing, red on a problem. Hidden when sync is off. */
export const SyncIndicator = () => {
  const { status, syncNow } = useSync();
  const { danger } = useAppTheme();

  if (status === "off") return null;

  const colours: Record<SyncStatus, string> = {
    off: "transparent",
    idle: "#22c55e",
    syncing: "#f59e0b",
    error: danger,
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${labels[status]}. Tap to sync now`}
      hitSlop={12}
      disabled={status === "syncing"}
      onPress={() => void syncNow()}
      className="mr-4 h-10 w-6 items-center justify-center"
    >
      <View
        style={{ backgroundColor: colours[status] }}
        className="h-3 w-3 rounded-full"
      />
    </Pressable>
  );
};
