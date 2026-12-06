import { BtbIcon, type BtbIconName } from "@/src/components/BtbIcon";

export const tabLabels: Readonly<Record<string, string>> = {
  index: "Özet",
  live: "Canlı",
  super: "Raporlar",
  toto: "Toto",
  more: "Daha Fazla"
};

const tabIcons: Readonly<Partial<Record<string, BtbIconName>>> = {
  index: "grid",
  live: "live",
  super: "statistics",
  toto: "ticket",
  more: "more"
};

export function TabGlyph({ route, color, size, selected }: { route: string; color: string; size: number; selected: boolean }) {
  return <BtbIcon color={color} name={tabIcons[route] ?? "circle"} selected={selected} size={size} />;
}
