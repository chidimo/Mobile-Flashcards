import { View as MockView } from "react-native";
import { act, create } from "react-test-renderer";

import { ProviderLogo } from "../provider-logo";

jest.mock("@react-native-vector-icons/feather", () => ({
  __esModule: true,
  default: (props: object) => <MockView {...props} testID="feather" />,
}));
jest.mock("@react-native-vector-icons/material-design-icons", () => ({
  __esModule: true,
  default: (props: object) => <MockView {...props} testID="mdi" />,
}));

const render = (id: string) => {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<ProviderLogo id={id} />);
  });
  return tree.toJSON() as unknown as {
    type: string;
    props: Record<string, unknown>;
  };
};

describe("ProviderLogo", () => {
  it.each([
    ["drive", "google-drive", "#1FA463"],
    ["dropbox", "dropbox", "#0061FF"],
    ["onedrive", "microsoft-onedrive", "#0078D4"],
  ])("shows the %s logo in its brand colour", (id, glyph, colour) => {
    const out = render(id);

    expect(out.props.testID).toBe("mdi");
    expect(out.props).toMatchObject({ name: glyph, color: colour });
  });

  it("falls back to a plain cloud for an unknown service", () => {
    expect(render("other").props.testID).toBe("feather");
  });
});
