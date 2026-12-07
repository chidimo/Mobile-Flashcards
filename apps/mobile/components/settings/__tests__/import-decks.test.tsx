import { Alert } from "react-native";
import { act, create } from "react-test-renderer";

import { ImportDecks } from "../import-decks";

const mockPick = jest.fn();
const mockImport = jest.fn();
const mockImportSaved = jest.fn();
const mockNotify = jest.fn();

jest.mock("@react-native-vector-icons/feather", () => () => null);
jest.mock("../../notifier", () => ({
  showNotification: (...args: unknown[]) => mockNotify(...args),
}));
jest.mock("@/lib/pick-text-file", () => ({
  pickTextFile: () => mockPick(),
}));
jest.mock("@/context/magpie-context", () => ({
  useMagpie: () => ({
    importSaved: (...args: unknown[]) => mockImportSaved(...args),
  }),
}));
jest.mock("@/context/app-context", () => ({
  useFlash: () => ({
    importBackup: (...args: unknown[]) => mockImport(...args),
  }),
}));

const render = () => {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<ImportDecks />);
  });
  return (label: string) =>
    tree.root.findAll(
      (n) => n.props.accessibilityLabel === label && typeof n.type !== "string",
    )[0];
};

const ID = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";
const backupText = JSON.stringify({
  type: "flashcards-backup",
  version: 1,
  decks: [{ id: ID, title: "Spanish", passMark: 70, questions: [] }],
});

beforeEach(() => {
  [mockPick, mockImport, mockImportSaved, mockNotify].forEach((m) =>
    m.mockReset(),
  );
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe("ImportDecks", () => {
  it("adds the decks and says how many", async () => {
    mockPick.mockResolvedValue(backupText);
    mockImport.mockReturnValue({ added: 1, skipped: 0 });
    const byLabel = render();

    await act(async () => byLabel("Import backup").props.onPress());

    expect(mockImport.mock.calls[0][0][0].title).toBe("Spanish");
    expect(mockNotify).toHaveBeenCalledWith("Success", "Added 1 deck.");
  });

  it("reports decks that were already here", async () => {
    mockPick.mockResolvedValue(backupText);
    mockImport.mockReturnValue({ added: 0, skipped: 1 });
    const byLabel = render();

    await act(async () => byLabel("Import backup").props.onPress());

    expect(mockNotify).toHaveBeenCalledWith(
      "Nothing new",
      "Everything in that file is already here.",
    );
  });

  it("does nothing when the person backs out of the picker", async () => {
    mockPick.mockResolvedValue(null);
    const byLabel = render();

    await act(async () => byLabel("Import backup").props.onPress());

    expect(mockImport).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("shows why a file can't be imported", async () => {
    mockPick.mockResolvedValue('{"title":"just a deck"}');
    const byLabel = render();

    await act(async () => byLabel("Import backup").props.onPress());

    expect(mockImport).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      "Couldn't import",
      expect.stringContaining("isn't a Flashcards backup"),
    );
  });

  it("adds saved items from the file and says so", async () => {
    mockPick.mockResolvedValue(
      JSON.stringify({
        type: "flashcards-backup",
        version: 1,
        decks: [],
        saved: { items: [{ id: "i1", url: "https://a.com" }], groups: [] },
      }),
    );
    mockImport.mockReturnValue({ added: 0, skipped: 0 });
    mockImportSaved.mockReturnValue({ addedItems: 1, addedGroups: 0 });
    const byLabel = render();

    await act(async () => byLabel("Import backup").props.onPress());

    expect(mockImportSaved).toHaveBeenCalledTimes(1);
    expect(mockNotify).toHaveBeenCalledWith(
      "Success",
      "Added 0 decks and 1 saved item.",
    );
  });
});
