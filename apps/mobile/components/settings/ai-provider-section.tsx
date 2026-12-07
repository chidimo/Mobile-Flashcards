import { useMagpie } from "@/context/magpie-context";
import { defaultModel, ProviderId, providers } from "@/lib/magpie/llm";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ChoiceChips } from "../ui/choice-chips";
import { TextField } from "../ui/text-field";

/** The provider, model and key used to make quizzes from saved pages. */
export const AiProviderSection = () => {
  const { llm, llmSettings, saveLlm, clearLlmKey } = useMagpie();
  const [provider, setProvider] = useState<ProviderId>(llmSettings.provider);
  const [model, setModel] = useState(llmSettings.model);
  const [apiKey, setApiKey] = useState("");

  const changeProvider = (next: ProviderId) => {
    setProvider(next);
    setModel(defaultModel(next));
  };

  return (
    <Card className="gap-4">
      <View className="gap-0.5">
        <Text className="text-base font-semibold text-neutral-900 dark:text-white">
          AI provider
        </Text>
        <Text className="text-sm text-neutral-500 dark:text-neutral-400">
          Used to make quizzes from saved pages. Your key stays on this device
          and is sent only to the provider you pick.
        </Text>
      </View>
      <ChoiceChips
        label="provider"
        value={provider}
        onChange={changeProvider}
        options={providers.map((p) => ({ value: p.id, label: p.label }))}
      />
      <TextField
        label="Model"
        autoCapitalize="none"
        autoCorrect={false}
        value={model}
        onChangeText={setModel}
      />
      <TextField
        label={llm ? "API key (saved, enter a new one to replace)" : "API key"}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
        value={apiKey}
        onChangeText={setApiKey}
      />
      <View className="flex-row gap-2">
        <Button
          title="Save"
          className="flex-1"
          onPress={() => {
            saveLlm(provider, model, apiKey);
            setApiKey("");
          }}
        />
        {llm ? (
          <Button
            title="Remove key"
            variant="outline"
            className="flex-1"
            onPress={clearLlmKey}
          />
        ) : null}
      </View>
    </Card>
  );
};
