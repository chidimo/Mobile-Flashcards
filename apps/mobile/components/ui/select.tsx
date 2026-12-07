import Feather from "@react-native-vector-icons/feather";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { cn } from "@/utils/cn";

type Props<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** A labelled dropdown: a field that opens a list of choices. */
export const Select = <T extends string>({
  label,
  options,
  value,
  onChange,
}: Props<T>) => {
  const [isOpen, setIsOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setIsOpen(true)}
        className="h-12 flex-row items-center justify-between rounded-xl border border-neutral-300 bg-white px-4 active:opacity-70 dark:border-ink-700 dark:bg-ink-800"
      >
        <Text className="text-base text-neutral-900 dark:text-white">
          {current?.label ?? ""}
        </Text>
        <Feather name="chevron-down" size={18} color="#9ca3af" />
      </Pressable>
      <Modal transparent animationType="fade" visible={isOpen}>
        <Pressable
          accessibilityLabel={`Close ${label}`}
          onPress={() => setIsOpen(false)}
          className="flex-1 justify-center bg-black/40 px-6"
        >
          <View className="overflow-hidden rounded-2xl bg-white dark:bg-ink-800">
            {options.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="menuitem"
                accessibilityLabel={`${option.label} option`}
                onPress={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className="flex-row items-center justify-between px-4 py-3.5 active:opacity-70"
              >
                <Text
                  className={cn(
                    "text-base",
                    option.value === value
                      ? "font-semibold text-primary-700 dark:text-primary-200"
                      : "text-neutral-900 dark:text-white",
                  )}
                >
                  {option.label}
                </Text>
                {option.value === value ? (
                  <Feather name="check" size={18} color="#6d28d9" />
                ) : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};
