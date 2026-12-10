import { BtbIcon, type BtbIconName } from "@/src/components/BtbIcon";
import { gotham } from "@/src/theme/theme-style";

export const tabLabels: Readonly<Record<string, string>> = {
  index: "Özet",
  live: "Canlı",
  super: "Raporlar",
  toto: "Toto",
  more: "Daha Fazla"
};

const tabIcons: Readonly<Partial<Record<string, BtbIconName>>> = gotham ? {
  index: "summary",
  live: "pulse",
  super: "reports",
  toto: "toto",
  more: "more"
} : {
  index: "grid",
  live: "live",
  super: "statistics",
  toto: "ticket",
  more: "more"
};

export function TabGlyph({ route, color, size, selected }: { route: string; color: string; size: number; selected: boolean }) {
  return <BtbIcon color={color} name={tabIcons[route] ?? "circle"} selected={selected} size={size} />;
}
