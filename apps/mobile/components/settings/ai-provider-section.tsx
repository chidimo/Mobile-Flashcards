import { useMagpie } from "@/context/magpie-context";
import { defaultModel, ProviderId, providers } from "@/lib/magpie/llm";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Select } from "../ui/select";
import { TextField } from "../ui/text-field";

const defaultProvider: ProviderId = "openai";

/** The provider, model and key used to make quizzes from saved pages. */
export const AiProviderSection = () => {
  const { llm, llmSettings, saveLlm, clearLlm } = useMagpie();
  const [provider, setProvider] = useState<ProviderId>(llmSettings.provider);
  const [model, setModel] = useState(llmSettings.model);
  const [baseUrl, setBaseUrl] = useState(llmSettings.baseUrl ?? "");
  const [apiKey, setApiKey] = useState("");
  const [isReplacing, setIsReplacing] = useState(false);

  const changeProvider = (next: ProviderId) => {
    setProvider(next);
    setModel(defaultModel(next));
  };

  // A saved key is never shown or edited; it can only be replaced or removed.
  const isConfigured = llm !== null || llmSettings.provider !== defaultProvider;
  const showKeyField = !llm || isReplacing;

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
      <Select
        label="Provider"
        value={provider}
        onChange={changeProvider}
        options={providers.map((p) => ({ value: p.id, label: p.label }))}
      />
      {provider === "custom" ? (
        <TextField
          label="Base URL"
          placeholder="https://api.example.com/v1"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          value={baseUrl}
          onChangeText={setBaseUrl}
        />
      ) : null}
      <TextField
        label="Model"
        autoCapitalize="none"
        autoCorrect={false}
        value={model}
        onChangeText={setModel}
      />
      {showKeyField ? (
        <TextField
          label="API key"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          value={apiKey}
          onChangeText={setApiKey}
        />
      ) : (
        <View className="gap-1.5">
          <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
            API key
          </Text>
          <Text className="text-base text-neutral-500 dark:text-neutral-400">
            Saved ••••••••
          </Text>
        </View>
      )}
      <View className="flex-row gap-2">
        <Button
          title="Save"
          className="flex-1"
          onPress={() => {
            saveLlm({ provider, model, baseUrl, apiKey });
            setApiKey("");
            setIsReplacing(false);
          }}
        />
        {llm && !isReplacing ? (
          <Button
            title="Replace key"
            variant="outline"
            className="flex-1"
            onPress={() => setIsReplacing(true)}
          />
        ) : null}
        {isConfigured ? (
          <Button
            title="Clear"
            variant="outline"
            className="flex-1"
            onPress={() => {
              clearLlm();
              setProvider(defaultProvider);
              setModel(defaultModel(defaultProvider));
              setBaseUrl("");
              setApiKey("");
              setIsReplacing(false);
            }}
          />
        ) : null}
      </View>
    </Card>
  );
};
