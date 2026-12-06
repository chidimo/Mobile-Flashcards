import { SyncStatus, useSync } from "@/context/sync-context";
import { useOnOffSwitch } from "@/hooks/use-on-off-switch";
import dayjs from "dayjs";
import { Alert, Text } from "react-native";
import { ActionRow } from "../ui/action-row";
import { Card } from "../ui/card";
import { ConfirmDialog } from "../ui/confirm-dialog";
import { ProviderLogo } from "./provider-logo";

const statusText = (
  status: SyncStatus,
  lastSyncedAt: string | null,
  error: string | null,
) => {
  if (status === "syncing") return "Syncing…";
  if (status === "error") return error ?? "Sync failed.";
  if (!lastSyncedAt) return "Not synced yet";
  return `Synced ${dayjs(lastSyncedAt).format("D MMM, HH:mm")}`;
};

/** Connect a cloud service to keep decks the same across devices. Hidden when no service is set up. */
export const SyncSection = () => {
  const {
    providers,
    connectedId,
    status,
    lastSyncedAt,
    error,
    connect,
    disconnect,
    deleteSyncedData,
    syncNow,
  } = useSync();
  const confirmDisconnect = useOnOffSwitch();
  const confirmDelete = useOnOffSwitch();
  const available = providers.filter((p) => p.isConfigured());
  const connected = providers.find((p) => p.id === connectedId);
  if (available.length === 0 && !connected) return null;

  const connectTo = async (id: string) => {
    try {
      await connect(id);
    } catch (e: any) {
      Alert.alert("Couldn't connect", e.message);
    }
  };

  const removeSyncedData = async () => {
    try {
      await deleteSyncedData();
    } catch (e: any) {
      Alert.alert("Couldn't delete synced data", e.message);
    }
  };

  return (
    <>
      <Text className="px-1 pt-2 text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
        Sync
      </Text>
      <Card className="gap-1 p-2">
        {connected ? (
          <>
            <ActionRow
              leading={<ProviderLogo id={connected.id} />}
              label={`Syncing with ${connected.label}`}
              description={statusText(status, lastSyncedAt, error)}
              onPress={() => void syncNow()}
            />
            <ActionRow
              icon="log-out"
              label={`Disconnect ${connected.label}`}
              description="Stop syncing. Decks on this device stay"
              onPress={confirmDisconnect.setOn}
            />
            <ActionRow
              icon="trash-2"
              label="Delete synced data"
              description={`Remove the copies from ${connected.label}`}
              destructive
              onPress={confirmDelete.setOn}
            />
          </>
        ) : (
          available.map((p) => (
            <ActionRow
              key={p.id}
              leading={<ProviderLogo id={p.id} />}
              label={`Sync with ${p.label}`}
              description="Keep your decks the same on every device"
              onPress={() => void connectTo(p.id)}
            />
          ))
        )}
      </Card>
      <ConfirmDialog
        visible={confirmDisconnect.isOn}
        title={`Disconnect ${connected?.label}?`}
        message="Syncing stops. Your decks stay on this device and the copies in your cloud storage are left as they are."
        confirmTitle="Disconnect"
        onCancel={confirmDisconnect.setOff}
        onConfirm={() => {
          confirmDisconnect.setOff();
          void disconnect();
        }}
      />
      <ConfirmDialog
        visible={confirmDelete.isOn}
        title={`Delete synced data from ${connected?.label}?`}
        message="This removes the synced copies of your decks from your cloud storage and stops syncing. Decks on this device stay. Any other device still connected will upload its decks again until you disconnect it there."
        confirmTitle="Delete"
        onCancel={confirmDelete.setOff}
        onConfirm={() => {
          confirmDelete.setOff();
          void removeSyncedData();
        }}
      />
    </>
  );
};
