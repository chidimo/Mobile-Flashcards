import { Button } from "@/components/ui/button";
import { useMagpie } from "@/context/magpie-context";
import { useMakeQuiz } from "@/hooks/use-make-quiz";
import { itemTitle } from "@/lib/magpie/items";
import { useLocalSearchParams } from "expo-router";
import { ComponentType, Ref, useRef, useState } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WebViewNative, {
  WebViewMessageEvent,
  WebViewProps,
} from "react-native-webview";
import { ItemSheet } from "./item-sheet";

// The package's class typing doesn't resolve under this React version, so the props are restated.
const WebView = WebViewNative as unknown as ComponentType<
  WebViewProps & { ref?: Ref<WebViewNative> }
>;

const READ_TEXT =
  "window.ReactNativeWebView.postMessage(document.body.innerText);true;";

/** A saved link in a web view, with a bar to organise it or make a quiz from the page. */
export const ReaderScreen = () => {
  const { url, id } = useLocalSearchParams<{ url: string; id?: string }>();
  const { store } = useMagpie();
  const { makeQuiz, isMaking } = useMakeQuiz();
  const { bottom } = useSafeAreaInsets();
  const webview = useRef<WebViewNative>(null);
  const waiting = useRef<((text: string) => void) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const item = store.items.find((i) => i.id === id) ?? null;

  const onMessage = (event: WebViewMessageEvent) => {
    waiting.current?.(event.nativeEvent.data);
    waiting.current = null;
  };

  /** The text of the page as loaded, so pages built with JavaScript work too. */
  const readPage = () =>
    new Promise<{ title: string | null; text: string | null }>((resolve) => {
      const title = item ? itemTitle(item) : null;
      const timer = setTimeout(() => resolve({ title, text: null }), 8000);
      waiting.current = (text) => {
        clearTimeout(timer);
        resolve({ title, text });
      };
      webview.current?.injectJavaScript(READ_TEXT);
    });

  return (
    <View className="flex-1 bg-canvas dark:bg-ink-950">
      <View className="flex-1">
        <WebView
          ref={webview}
          source={{ uri: url }}
          onLoadStart={() => setIsLoading(true)}
          onLoadEnd={() => setIsLoading(false)}
          onMessage={onMessage}
          allowsBackForwardNavigationGestures
        />
        {isLoading ? (
          <View className="absolute inset-x-0 top-4 items-center">
            <ActivityIndicator />
          </View>
        ) : null}
      </View>
      <View
        style={{ paddingBottom: bottom + 8 }}
        className="flex-row gap-2 border-t border-neutral-200 px-4 pt-2 dark:border-ink-700"
      >
        <Button
          title={isMaking ? "Making…" : "Make quiz"}
          className="flex-1"
          loading={isMaking}
          onPress={() => void makeQuiz(readPage)}
        />
        {item ? (
          <Button
            title="Group & tags"
            variant="outline"
            className="flex-1"
            onPress={() => setIsMenuOpen(true)}
          />
        ) : null}
        <Button
          title="Browser"
          variant="outline"
          onPress={() => void Linking.openURL(url)}
        />
      </View>
      {isMenuOpen ? (
        <ItemSheet
          itemId={id ?? null}
          onClose={() => setIsMenuOpen(false)}
          onMakeQuiz={() => void makeQuiz(readPage)}
          isMaking={isMaking}
        />
      ) : null}
    </View>
  );
};
