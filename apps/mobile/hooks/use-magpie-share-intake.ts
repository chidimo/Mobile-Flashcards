import { showNotification } from "@/components/notifier";
import { useMagpie } from "@/context/magpie-context";
import { inputFromShare } from "@/lib/magpie/shared-text";
import { Href, useRouter } from "expo-router";
import { useShareIntent } from "expo-share-intent";
import { useEffect } from "react";

/** Text or a link shared to the app from another app's share sheet is saved to Saved. */
export const useMagpieShareIntake = () => {
  const { save, isLoaded } = useMagpie();
  const router = useRouter();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();

  useEffect(() => {
    // Wait for saved items to load, so a share never lands on an empty list that is then overwritten.
    if (!hasShareIntent || !isLoaded) return;
    const input = inputFromShare({
      text: shareIntent.text,
      webUrl: shareIntent.webUrl,
    });
    resetShareIntent();
    if (!input) return;
    save(input);
    showNotification("Saved", "Added to your saved links and notes.");
    router.navigate("/magpie" as Href);
  }, [hasShareIntent, isLoaded, shareIntent, resetShareIntent, save, router]);
};
