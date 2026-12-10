import Svg, { Circle, Path, Rect } from "react-native-svg";
import { gotham } from "@/src/theme/theme-style";
import { BtbIconClassic, isClassicIconName } from "./BtbIconClassic";

/**
 * BTB's own icon family (Gotham, 2026-12-09). The classic style keeps the
 * accepted family (BtbIconClassic) for every glyph that family draws.
 *
 * Every glyph is drawn from the shield's geometry on a 24 pt grid: a 1.75 pt
 * line with square ends and mitred joins, 45° chamfers where a rectangle would
 * have a round corner, and the shield's vertical light slit as the family's
 * signature stroke. Selection changes shape as well as colour: the glyph's body
 * takes a quiet fill and its signature part turns solid, so a selected tab is
 * still readable in greyscale and to someone who cannot tell the hues apart.
 */
const outlines = {
  calendar: "M3.5 9h17M7.75 3.5v4m8.5-4v4M5 5.5h14l1.5 1.5v12l-1.5 1.5H5L3.5 19V7Zm4 9.5 2 2 4-4",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7.5V12l3 2",
  filters: "M3.5 6.5h5m4 0h8m-10-2v4M3.5 12h10m4 0h3m-5-2v4m-12 3.5h3m4 0h10m-12-2v4",
  form: "M4 6h1m3 0h12M4 12h1m3 0h8M4 18h1m3 0h10",
  pressure: "M2.5 12h4l2.5-6 4 12 3-8 1.5 2h4",
  reset: "M4.5 10.25A7.8 7.8 0 1 1 7.3 18m-3-11.75v4.5h4.5",
  sections: "M4.5 6.5h2m3 0h10m-15 5.5h2m3 0h10m-15 5.5h2m3 0h10",
  similar: "M9 9h11v11H9zm6-5H4v11",
  sort: "M8 19V5m-3 3 3-3 3 3m5-3v14m-3-3 3 3 3-3",
  standings: "M4 19.5h16M5.5 19.5v-7h4.25v7m0 0V5.5h4.5v14m0 0v-10h4.25v10",
  statistics: "M4.5 4.5v15h15m-11-4v-4m4 4v-8m4 8v-5",
  trend: "m4.5 17.5 5.5-6 3.5 2.5 6-7.5m-4.5 0h4.5v4.5"
} as const;

/** The shield outline at icon scale: chamfered shoulders, pointed base. */
const shield = "M12 2.75 18.75 4.75 20.25 6.25V11.5C20.25 16.4 16.9 19.6 12 21.75 7.1 19.6 3.75 16.4 3.75 11.5V6.25L5.25 4.75Z";
const shieldLeft = "M11.25 3 5.25 4.75 3.75 6.25V11.5C3.75 16.1 6.7 19.2 11.25 21.4Z";
/** A file with the family's chamfered corner. */
const file = "M4.75 6.75H13.5L17 10.25V20.25H4.75Z";
/** The ticket: chamfered corners, two punched notches. */
const ticket = "M5 5H19L20.25 6.25V10.5A1.5 1.5 0 0 0 20.25 13.5V17.75L19 19H5L3.75 17.75V13.5A1.5 1.5 0 0 0 3.75 10.5V6.25Z";

export type BtbIconName =
  | keyof typeof outlines
  | "summary"
  | "pulse"
  | "reports"
  | "toto"
  | "timeline"
  | "evidence"
  | "jinx"
  | "grid"
  | "live"
  | "star"
  | "ticket"
  | "more"
  | "circle";

type BtbIconProps = { name: BtbIconName; color: string; size: number; selected?: boolean };

/** Body fill for a selected glyph: present, but quieter than its solid part. */
const selectedBody = 0.22;

function glyph({ name, color, selected }: BtbIconProps) {
  const stroke = { stroke: color, strokeWidth: 1.75, strokeLinecap: "square", strokeLinejoin: "miter", strokeMiterlimit: 4 } as const;
  const body = selected ? { fill: color, fillOpacity: selectedBody } : { fill: "none" };
  const solid = selected ? color : "none";

  switch (name) {
    // Özet: the BTB shield itself, the home of the file.
    case "summary":
      return <>
        <Path d={shield} {...body} {...stroke} />
        {selected ? <Path d={shieldLeft} fill={color} /> : null}
        <Path d="M12 5.25V19.25" {...stroke} />
        <Path d="M14.75 12.75H17.25" {...stroke} />
      </>;
    // Canlı: the score line with a pulse running through it and the live light.
    case "pulse":
      return <>
        <Path d="M2.75 14.5H7L9 9.5 12.25 18.5 14.5 12 15.75 14.5H21.25" fill="none" {...stroke} />
        <Rect fill={color} height={selected ? 4.5 : 3.5} transform={`rotate(45 18.5 6.5)`} width={selected ? 4.5 : 3.5}
          x={selected ? 16.25 : 16.75} y={selected ? 4.25 : 4.75} />
      </>;
    // Raporlar: layered files, the archive the decisions are kept in.
    case "reports":
      return <>
        <Path d="M8 3.75H16.75L20.25 7.25V16.75" fill="none" {...stroke} />
        <Path d={file} {...body} {...stroke} />
        <Path d="M13.5 6.75V10.25H17" fill={solid} {...stroke} />
        <Path d="M7.75 14H12.75M7.75 17H10.75" {...stroke} />
      </>;
    // Toto: a punched 1/X/2 ticket; the X hole is the one punched when selected.
    case "toto":
      return <>
        <Path d={ticket} {...body} {...stroke} />
        <Path d="M7.5 9.25H16.5" {...stroke} strokeWidth={1.25} />
        <Circle cx={8.5} cy={13.75} fill="none" r={1.5} {...stroke} strokeWidth={1.4} />
        <Circle cx={12} cy={13.75} fill={solid} r={1.5} {...stroke} strokeWidth={1.4} />
        <Circle cx={15.5} cy={13.75} fill="none" r={1.5} {...stroke} strokeWidth={1.4} />
      </>;
    // Maçın yolu: a marked time axis with the moment flagged on it.
    case "timeline":
      return <>
        <Path d="M2.75 17.5H21.25M6 15.75V19.25M10 15.75V19.25M18 15.75V19.25" fill="none" {...stroke} />
        <Path d="M14 17.5V5.25" {...stroke} />
        <Path d="M14 5.25 19 7.5 14 9.75Z" fill={solid} {...stroke} />
      </>;
    // Karar kanıtı: the file under the lens.
    case "evidence":
      return <>
        <Path d="M10.5 20.25H4.25V3.75H12.25L15.75 7.25V8.5" fill="none" {...stroke} />
        <Path d="M7 8.25H10.5M7 11.25H8.75" {...stroke} />
        <Circle cx={14.25} cy={14.5} r={3.75} {...body} {...stroke} />
        <Path d="M17 17.25 20.25 20.5" {...stroke} strokeWidth={selected ? 2.4 : 1.75} />
      </>;
    // Jinx: the field analyst, a ball with a face and one turquoise light.
    case "jinx":
      return <>
        <Circle cx={12} cy={13.25} r={7.75} {...body} {...stroke} />
        <Path d="M16.25 6.75 18 4.5" {...stroke} />
        <Rect fill={color} height={2.6} transform="rotate(45 18.75 3.75)" width={2.6} x={17.45} y={2.45} />
        <Path d="M7.75 10.75 10.5 11.1M16.25 10.75 13.5 11.1" {...stroke} strokeWidth={1.4} />
        <Circle cx={9.5} cy={13.6} fill={color} r={1.15} />
        <Circle cx={14.5} cy={13.6} fill={color} r={1.15} />
        <Path d="M9.4 16.6C11.2 18.2 13.4 18 14.9 16" fill="none" {...stroke} strokeLinecap="round" strokeWidth={1.5} />
      </>;
    case "grid":
      return [3.75, 13.75].flatMap((x) => [3.75, 13.75].map((y) => (
        <Path d={`M${x + 1.25} ${y}H${x + 6.5}V${y + 5.25}L${x + 5.25} ${y + 6.5}H${x}V${y + 1.25}Z`} fill={selected ? color : "none"} key={`${x}-${y}`} {...stroke} />
      )));
    case "live":
      return <>
        <Path d="M7.5 8.3a5.4 5.4 0 0 0 0 7.4m9-7.4a5.4 5.4 0 0 1 0 7.4M4.5 5.5a9.4 9.4 0 0 0 0 13m15-13a9.4 9.4 0 0 1 0 13" fill="none" {...stroke} strokeLinecap="round" />
        <Circle cx={12} cy={12} fill={color} r={selected ? 2.5 : 1.9} />
      </>;
    case "star":
      return <Path d="m12 3 2.75 5.6 6.2.9-4.48 4.36 1.06 6.16L12 17.1l-5.53 2.92 1.06-6.16L3.05 9.5l6.2-.9Z" fill={selected ? color : "none"} {...stroke} />;
    case "ticket":
      return <>
        <Path d={ticket} fill="none" {...stroke} />
        <Path d="M14 8.75v.5m0 2.5v.5m0 2.5v.5" fill="none" {...stroke} />
      </>;
    // Daha Fazla: three Art Deco diamonds, outlined until the tab is open.
    case "more":
      return [5.25, 12, 18.75].map((x) => (
        <Path d={`M${x} 9 ${x + 3} 12 ${x} 15 ${x - 3} 12Z`} fill={selected ? color : "none"} key={x} {...stroke} strokeWidth={1.6} />
      ));
    case "circle":
      return <Circle cx={12} cy={12} fill={selected ? color : "none"} r={7} {...stroke} />;
    default:
      return <Path d={outlines[name]} fill="none" {...stroke} />;
  }
}

export function BtbIcon(props: BtbIconProps) {
  if (!gotham && isClassicIconName(props.name)) {
    return <BtbIconClassic {...props} name={props.name} />;
  }
  return (
    <Svg aria-hidden width={props.size} height={props.size} viewBox="0 0 24 24">
      {glyph(props)}
    </Svg>
  );
}
