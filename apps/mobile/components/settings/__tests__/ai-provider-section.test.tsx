import renderer, { act } from "react-test-renderer";

import { AiProviderSection } from "../ai-provider-section";

const mockSaveLlm = jest.fn();
jest.mock("@/context/magpie-context", () => ({
  useMagpie: () => ({
    llm: null,
    llmSettings: { provider: "openai", model: "gpt-4o-mini" },
    saveLlm: mockSaveLlm,
    clearLlmKey: jest.fn(),
  }),
}));

describe("AiProviderSection", () => {
  it("saves the chosen provider, its default model and the key", async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<AiProviderSection />);
    });

    await act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: "Anthropic provider" })
        .props.onPress();
    });
    await act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: "API key" })
        .props.onChangeText("sk-test");
    });
    await act(async () => {
      tree.root.findByProps({ accessibilityLabel: "Save" }).props.onPress();
    });

    expect(mockSaveLlm).toHaveBeenCalledWith(
      "anthropic",
      "claude-haiku-5-5",
      "sk-test",
    );
  });
});
