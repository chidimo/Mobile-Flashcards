import renderer, { act } from "react-test-renderer";

import { AiProviderSection } from "../ai-provider-section";

const mockSaveLlm = jest.fn();
jest.mock("@/context/magpie-context", () => ({
  useMagpie: () => ({
    llm: null,
    llmSettings: { provider: "openai", model: "gpt-4o-mini" },
    saveLlm: mockSaveLlm,
    clearLlm: jest.fn(),
  }),
}));

describe("AiProviderSection", () => {
  it("saves the chosen provider, its default model and the key", async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<AiProviderSection />);
    });

    await act(async () => {
      tree.root.findByProps({ accessibilityLabel: "Provider" }).props.onPress();
    });
    await act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: "Anthropic option" })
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

    expect(mockSaveLlm).toHaveBeenCalledWith({
      provider: "anthropic",
      model: "claude-haiku-5-5",
      baseUrl: "",
      apiKey: "sk-test",
    });
  });

  it("takes a typed model name when Other is chosen", async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<AiProviderSection />);
    });
    await act(async () => {
      tree.root.findByProps({ accessibilityLabel: "Model" }).props.onPress();
    });
    await act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: "Other (type a name) option" })
        .props.onPress();
    });
    await act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: "Model name" })
        .props.onChangeText("gpt-5-nano");
    });
    await act(async () => {
      tree.root.findByProps({ accessibilityLabel: "Save" }).props.onPress();
    });

    expect(mockSaveLlm).toHaveBeenLastCalledWith(
      expect.objectContaining({ provider: "openai", model: "gpt-5-nano" }),
    );
  });
});
