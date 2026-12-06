import { Alert } from "react-native";
import { act, create } from "react-test-renderer";

import { ExportDecks } from "../export-decks";

const mockShare = jest.fn();
let mockDecks: unknown[] = [];

jest.mock("@react-native-vector-icons/feather", () => () => null);
jest.mock("@/lib/share-deck", () => ({
  shareJsonFile: (...args: unknown[]) => mockShare(...args),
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
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe("ExportDecks", () => {
  it("says so when there is nothing to export", async () => {
    const byLabel = render();

    await act(async () => byLabel("Export all decks").props.onPress());

    expect(mockShare).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      "Nothing to export",
      "Add a deck first.",
    );
  });

  it("shares one backup file holding every deck", async () => {
    mockDecks = [
      { id: ID, title: "Spanish", passMark: 70, addedOn: "", questions: [] },
    ];
    const byLabel = render();

    await act(async () => byLabel("Export all decks").props.onPress());

    const [fileName, content] = mockShare.mock.calls[0];
    expect(fileName).toMatch(/^flashcards-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(content).decks[0].title).toBe("Spanish");
  });
});
