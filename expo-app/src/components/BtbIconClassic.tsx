import Svg, { Circle, Path, Rect } from "react-native-svg";

const outlines = {
  calendar: "M3.5 9h17M7.75 3.5v4m8.5-4v4M6 5.5h12a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V8A2.5 2.5 0 0 1 6 5.5Zm3 9.5 2 2 4-4",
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
  timeline: "M3 12h3.5m4.5 0h3.5m4.5 0h2m-10 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm8 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z",
  trend: "m4.5 17.5 5.5-6 3.5 2.5 6-7.5m-4.5 0h4.5v4.5"
} as const;

export type BtbIconClassicName = keyof typeof outlines | "grid" | "live" | "star" | "ticket" | "more" | "circle";

type BtbIconProps = { name: BtbIconClassicName; color: string; size: number; selected?: boolean };

function glyph({ name, color, selected }: BtbIconProps) {
  const stroke = { stroke: color, strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const selectedFill = selected ? color : "none";

  switch (name) {
    case "grid":
      return [3.75, 13.75].flatMap((x) => [3.75, 13.75].map((y) => (
        <Rect fill={selectedFill} height={6.5} key={`${x}-${y}`} rx={1.2} width={6.5} x={x} y={y} {...stroke} />
      )));
    case "live":
      return <>
        <Path d="M7.5 8.3a5.4 5.4 0 0 0 0 7.4m9-7.4a5.4 5.4 0 0 1 0 7.4M4.5 5.5a9.4 9.4 0 0 0 0 13m15-13a9.4 9.4 0 0 1 0 13" fill="none" {...stroke} />
        <Circle cx={12} cy={12} fill={color} r={selected ? 2.5 : 1.9} />
      </>;
    case "star":
      return <Path d="m12 3 2.75 5.6 6.2.9-4.48 4.36 1.06 6.16L12 17.1l-5.53 2.92 1.06-6.16L3.05 9.5l6.2-.9Z" fill={selectedFill} {...stroke} />;
    case "ticket":
      return <>
        <Path d="M3 6.5h18v3a2.5 2.5 0 0 0 0 5v3H3v-3a2.5 2.5 0 0 0 0-5Z" fill="none" {...stroke} />
        <Path d="M14 8.75v.5m0 2.5v.5m0 2.5v.5" fill="none" {...stroke} />
      </>;
    case "more":
      return <>
        <Circle cx={12} cy={12} fill="none" r={8.25} {...stroke} />
        <Circle cx={7.5} cy={12} fill={color} r={1.1} />
        <Circle cx={12} cy={12} fill={color} r={1.1} />
        <Circle cx={16.5} cy={12} fill={color} r={1.1} />
      </>;
    case "circle":
      return <Circle cx={12} cy={12} fill={selectedFill} r={7} {...stroke} />;
    default:
      return <Path d={outlines[name]} fill="none" {...stroke} />;
  }
}

/** The accepted icon family (classic style): round caps and joins. */
export function BtbIconClassic(props: BtbIconProps) {
  return (
    <Svg aria-hidden width={props.size} height={props.size} viewBox="0 0 24 24">
      {glyph(props)}
    </Svg>
  );
}

const classicNames = new Set<string>([...Object.keys(outlines), "grid", "live", "star", "ticket", "more", "circle"]);

/** True for a glyph the accepted family draws; Gotham-only names fall back to the Gotham glyph. */
export function isClassicIconName(name: string): name is BtbIconClassicName {
  return classicNames.has(name);
}
