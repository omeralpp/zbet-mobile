import { useId } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

/**
 * BTB's night city (Gotham, 2026-12-09): an original Art Deco skyline drawn
 * for the launch scene and the Özet cover.
 *
 * Two depths of stepped towers with setbacks and spires, one crown with a
 * sunburst, and a stadium on the right whose floodlights throw the only
 * turquoise into the sky. Sparse window lights keep the city alive without
 * turning it into texture. On the day print the same drawing becomes an
 * engraving: warm grey masses and ink windows on paper.
 *
 * Purely decorative: it is hidden from assistive technology and never carries
 * data, so nothing on a screen depends on it being visible.
 */
export type SkylineTone = {
  far: string;
  near: string;
  window: string;
  beam: string;
  /** Page colour the city fades into at its foot. */
  ground: string;
};

export const skylineTones: Record<"dark" | "light", SkylineTone> = {
  dark: { far: "#1C2742", near: "#0F1626", window: "#F2C230", beam: "#F2C230", ground: "#0A0F1A" },
  light: { far: "#D8D6D2", near: "#C2C3C6", window: "#7A5C00", beam: "#B98A00", ground: "#EFEAE0" }
};

const far =
  "M0 120V78h14v-8h10v-14h6v-6h4v6h6v14h10v22h12V64h8V52l6-8 6 8v12h8v30h10V70h18V58h6v-8h8v8h6v12h14V84h10V46h6V34h4l3-10 3 10h4v12h6v38h12V62h10v-8h12v8h10v24h14V72h16v-10h8v10h8v20h12V66h10V56h6v10h10v54Z";
const near =
  "M0 120V96h18V86h8v-8h12v8h8v10h10V74h6V64h10v10h6v46h12V88h14V80h10v8h8v32h8V98h10V60h4V48h6l2-8 2 8h6v12h4v60h10V92h12V84h16v8h8v28h10v-14h10V94h10v26Z";
/** The crown of the tallest far tower: a sunburst fan above its setbacks. */
const crown = "M163 46 157 30M163 46 160 26M163 46V24M163 46 166 26M163 46 169 30";
/** Stadium bowl and its two floodlight masts. */
const stadium = "M312 120V100q38-14 76 0v20Z";
const masts = "M318 101V70m64 31V70";
const lamps = "M313 66h10v4h-10zM377 66h10v4h-10z";
/** Lit windows, as [x, y] in the near and far masses. */
const windows: readonly (readonly [number, number])[] = [
  [20, 92], [30, 84], [66, 80], [66, 92], [104, 96], [132, 72], [150, 104], [168, 66], [168, 84],
  [206, 100], [228, 92], [248, 76], [276, 104], [292, 82]
];

/** How many city blocks fit a width at this height, so towers keep their scale on desktop. */
export function skylineTiles(width: number, height: number): number {
  return Math.max(1, Math.round(width / (height * (400 / 120))));
}

export function CitySkyline({
  tone,
  height,
  width,
  beams = true,
  style
}: {
  tone: SkylineTone;
  height: number;
  /** Laid-out width; the drawing repeats instead of scaling up on wide screens. */
  width?: number;
  beams?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const id = `city${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const tiles = width ? skylineTiles(width, height) : 1;
  return (
    <Svg aria-hidden height={height} preserveAspectRatio="xMidYMax slice" style={style} viewBox={`0 0 ${400 * tiles} 120`} width="100%">
      <Defs>
        <LinearGradient id={`${id}-beam`} x1="0" x2="0" y1="1" y2="0">
          <Stop offset="0" stopColor={tone.beam} stopOpacity={0.34} />
          <Stop offset="1" stopColor={tone.beam} stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={`${id}-foot`} x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0.55" stopColor={tone.ground} stopOpacity={0} />
          <Stop offset="1" stopColor={tone.ground} stopOpacity={0.9} />
        </LinearGradient>
      </Defs>
      {Array.from({ length: tiles }, (_, tile) => (
      <G key={tile} transform={`translate(${tile * 400} 0)`}>
      {beams ? (
        <G>
          <Path d="M316 68 286 0h18l18 68Z" fill={`url(#${id}-beam)`} />
          <Path d="M384 68 400 0h-6l-16 68Z" fill={`url(#${id}-beam)`} />
        </G>
      ) : null}
      <Path d={far} fill={tone.far} />
      <Path d={crown} opacity={0.3} stroke={tone.window} strokeWidth={1.2} />
      <Path d={near} fill={tone.near} />
      <Path d={stadium} fill={tone.near} />
      <Path d={masts} stroke={tone.near} strokeWidth={2.4} />
      <Path d={lamps} fill={tone.beam} opacity={0.9} />
      {windows.map(([x, y], index) => (
        <Rect
          fill={index === 7 ? tone.beam : tone.window}
          height={3}
          key={`${x}-${y}`}
          opacity={index === 7 ? 0.9 : 0.32}
          width={2}
          x={x}
          y={y}
        />
      ))}
      </G>
      ))}
      <Rect fill={`url(#${id}-foot)`} height={120} width={400 * tiles} x={0} y={0} />
    </Svg>
  );
}
