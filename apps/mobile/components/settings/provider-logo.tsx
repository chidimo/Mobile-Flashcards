import Feather from "@react-native-vector-icons/feather";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import { useAppTheme } from "@/hooks/use-app-theme";

type Glyph = React.ComponentProps<typeof MaterialDesignIcons>["name"];

const logos: Record<string, { glyph: Glyph; colour: string }> = {
  drive: { glyph: "google-drive", colour: "#1FA463" },
  dropbox: { glyph: "dropbox", colour: "#0061FF" },
  onedrive: { glyph: "microsoft-onedrive", colour: "#0078D4" },
};

/** The service's logo in its brand colour; a plain cloud for one we don't know. */
export const ProviderLogo = ({ id }: { id: string }) => {
  const { primary } = useAppTheme();
  const logo = logos[id];

  if (!logo) return <Feather name="cloud" size={20} color={primary} />;

  return (
    <MaterialDesignIcons name={logo.glyph} size={24} color={logo.colour} />
  );
};
