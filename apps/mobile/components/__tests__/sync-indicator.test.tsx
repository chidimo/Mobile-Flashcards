import { act, create } from "react-test-renderer";

import { SyncIndicator } from "../sync-indicator";

const mockSyncNow = jest.fn();
let mockStatus = "idle";

jest.mock("@/context/sync-context", () => ({
  useSync: () => ({ status: mockStatus, syncNow: mockSyncNow }),
}));

const render = () => {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<SyncIndicator />);
  });
  return tree;
};

const button = (tree: ReturnType<typeof create>) =>
  tree.root.findAll((n) => n.props.accessibilityRole === "button")[0];

beforeEach(() => mockSyncNow.mockReset());

describe("SyncIndicator", () => {
  it("is hidden when sync is off", () => {
    mockStatus = "off";
    expect(render().toJSON()).toBeNull();
  });

  it.each([
    ["idle", "Synced"],
    ["syncing", "Syncing"],
    ["error", "Sync problem"],
  ])("says %s for screen readers", (status, label) => {
    mockStatus = status;
    expect(button(render()).props.accessibilityLabel).toContain(label);
  });

  it("syncs now when tapped", () => {
    mockStatus = "idle";
    const tree = render();

    act(() => button(tree).props.onPress());

    expect(mockSyncNow).toHaveBeenCalled();
  });

  it("can't be tapped while a sync is running", () => {
    mockStatus = "syncing";
    expect(button(render()).props.disabled).toBe(true);
  });
});
