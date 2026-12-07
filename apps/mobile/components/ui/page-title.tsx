import Feather from "@react-native-vector-icons/feather";
import { Pressable, Text, View } from "react-native";

type Props = {
  title: string;
  subtitle?: string;
  /** A small round button to the right of the title, e.g. "add". */
  action?: { label: string; onPress: () => void };
};

export const PageTitle = ({ title, subtitle, action }: Props) => (
  <View className="flex-row items-start justify-between gap-3">
    <View className="flex-1 gap-1">
      <Text
        accessibilityRole="header"
        className="text-3xl font-extrabold text-neutral-900 dark:text-white"
      >
        {title}
      </Text>
      {subtitle ? (
        <Text className="text-base text-neutral-500 dark:text-neutral-400">
          {subtitle}
        </Text>
      ) : null}
    </View>
    {action ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={action.label}
        onPress={action.onPress}
        className="h-11 w-11 items-center justify-center rounded-full bg-primary-600 active:opacity-70"
      >
        <Feather name="plus" size={22} color="#ffffff" />
      </Pressable>
    ) : null}
  </View>
);
