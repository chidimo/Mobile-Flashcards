import { Alert } from "react-native";
import { act, create } from "react-test-renderer";

import { ExportDecks } from "../export-decks";

const mockShare = jest.fn();
let mockDecks: unknown[] = [];
let mockSaved: unknown[] = [];

jest.mock("@react-native-vector-icons/feather", () => () => null);
jest.mock("@/lib/share-deck", () => ({
  shareJsonFile: (...args: unknown[]) => mockShare(...args),
}));
jest.mock("@/context/magpie-context", () => ({
  useMagpie: () => ({ store: { items: mockSaved, groups: [] } }),
}));
jest.mock("@/context/app-context", () => ({
  useFlash: () => ({
    deckOfCards: mockDecks,
    archivedDecks: [],
    getScoresById: () => null,
  }),
}));

const render = () => {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<ExportDecks />);
  });
  return (label: string) =>
    tree.root.findAll(
      (n) => n.props.accessibilityLabel === label && typeof n.type !== "string",
    )[0];
};

const ID = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";

beforeEach(() => {
  mockShare.mockReset();
  mockDecks = [];
  mockSaved = [];
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe("ExportDecks", () => {
  it("says so when there is nothing to export", async () => {
    const byLabel = render();

    await act(async () => byLabel("Export backup").props.onPress());

    expect(mockShare).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      "Nothing to export",
      "Add a deck or save a link first.",
    );
  });

  it("shares one backup file holding every deck", async () => {
    mockDecks = [
      { id: ID, title: "Spanish", passMark: 70, addedOn: "", questions: [] },
    ];
    const byLabel = render();

    await act(async () => byLabel("Export backup").props.onPress());

    const [fileName, content] = mockShare.mock.calls[0];
    expect(fileName).toMatch(/^flashcards-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(content).decks[0].title).toBe("Spanish");
  });

  it("exports saved links even when there are no decks", async () => {
    mockSaved = [{ id: "i1", url: "https://a.com", text: "", tags: [] }];
    const byLabel = render();

    await act(async () => byLabel("Export backup").props.onPress());

    const [, content] = mockShare.mock.calls[0];
    expect(JSON.parse(content).saved.items[0].url).toBe("https://a.com");
  });
});
