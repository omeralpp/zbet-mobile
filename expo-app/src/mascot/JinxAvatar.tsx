import { useId } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { gothamBrandColors as brand } from "@/src/theme/brand";
import { gotham } from "@/src/theme/theme-style";
import { JinxAvatarClassic } from "./JinxAvatarClassic";

type JinxFrame = 0 | 1 | 2;

export function JinxAvatarGothamBack({ size, wind = 0, lift = 0, headTurn = 0, hook = false }: {
  size: number; wind?: number; lift?: number; headTurn?: number; hook?: boolean;
}) {
  const flare = 12 * wind;
  const hem = 7 * lift;
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 100 100">
      <Path d={`M29 51 Q50 41 72 53 L${87 + flare} ${91 + hem} Q${72 + flare} ${82 + hem} ${65 + flare} ${94 + hem} Q${54 + flare} ${85 + hem} ${47 + flare} ${96 + hem} Q${34 + flare} ${86 + hem} ${16 + flare} ${92 + hem}Z`}
        fill="#273956" stroke="#7186AD" strokeWidth={2.3} strokeLinejoin="round" />
      <Path d={`M37 55 Q${31 + flare * .45} 70 ${27 + flare} ${89 + hem} M52 54 Q${50 + flare * .6} 74 ${47 + flare} ${93 + hem} M65 55 Q${70 + flare * .45} 73 ${73 + flare} ${87 + hem}`}
        fill="none" stroke="#405981" strokeWidth={2} />
      <G rotation={headTurn} originX={50} originY={42}>
        <Path d="M21 40 24 9 38 22 Q51 15 65 23 L78 8 80 40 Q80 66 50 68 Q20 65 21 40Z" fill="#273956" stroke="#A7B8D3" strokeWidth={2.2} strokeLinejoin="round" />
        <Path d="M38 25Q50 20 64 25M29 42Q25 61 50 65M69 38Q77 55 65 61" fill="none" stroke="#516A97" strokeWidth={1.5} />
        <Path d="M79 18 87 10" stroke="#A7B8D3" strokeWidth={2} strokeLinecap="round" />
        <Circle cx={88} cy={9} r={3} fill="#59D8D0" />
      </G>
      <Rect x={45} y={66} width={11} height={5} rx={2} fill="#F2C230" />
      {hook ? <Path d={headTurn < 0 ? "M19 61 8 44V37l7 4" : "M81 61 92 44V37l-7 4"}
        fill="none" stroke="#F2C230" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </Svg>
  );
}

/**
 * Jinx, BTB's field analyst (Gotham redraw, 2026-12-09).
 *
 * The face is the one users know: the same determined lids, the same smirk and
 * the same blink frames. Everything around it moved into the new language: a
 * steel ball with Art Deco panel facets, a bone rim like the shield's, steel
 * ear cups, and a single small turquoise light on the antenna. In Gotham he
 * wears a full night-blue cowl (owner, 2026-12-10, owner-only pilot): it
 * covers the top and sides of the head, the brow and the bridge of the nose,
 * with two pointed ears and an angular brow for the silhouette. Jinx's own
 * eyes, smirk and blink frames show through angular eye openings; the lower
 * face stays his. The antenna moves onto the right ear and the cowl carries
 * BTB's rising line, not a bat emblem. The ink outline keeps the silhouette on
 * the day print; the bone edge keeps it on the night.
 */
const ink = "#0A0F1A";
const iris = "#8EA8DE";

function Eye({ frame }: { frame: JinxFrame }) {
  if (frame === 2) {
    return <Path d="M24 55c5-7 13-8 20 0" fill="none" stroke={ink} strokeLinecap="round" strokeWidth={3.4} />;
  }
  if (frame === 1) {
    return <>
      <Path d="M24 52q10 1 20 0c-1 7-5 11-10 11s-9-4-10-11Z" fill={ink} />
      <Path d="M28 55q6 1 12 0c-1 4-3.5 6-6 6s-5-2-6-6Z" fill={iris} />
    </>;
  }
  return <>
    <Path d="M22.5 53c3-8 10-11 16-7 5.5 3.5 8 10 5.5 15.5-4.5 3.5-11.5 4-16-1-2.5-2.5-4-5-5.5-7.5Z" fill={ink} />
    <Ellipse cx={34.5} cy={55.1} rx={6.7} ry={7.6} fill={iris} />
    <Ellipse cx={35.2} cy={54.8} rx={4.5} ry={5.5} fill={brand.night} />
    <Circle cx={36.5} cy={52} r={1.8} fill="white" />
  </>;
}

function EarCup() {
  return <>
    {/* Smaller and lower than before the cowl, so the cowl's sides and the
        eye openings stay clear (2026-12-10). */}
    <Rect x={4.5} y={48} width={13} height={22} fill={brand.steel} stroke={ink} strokeWidth={2} />
    <Path d="M4.5 48h13v22h-13z" fill="none" stroke={brand.bone} strokeWidth={1} strokeOpacity={0.55} />
    <Path d="M8 52h6v14h-6z" fill={brand.charcoal} stroke={brand.steelLight} strokeWidth={1.2} />
    <Path d="M11 55v8" stroke={brand.bone} strokeWidth={1.5} />
  </>;
}

/**
 * The cowl, as one even-odd shape: the outline follows the head (r 39.5) up
 * to two pointed ears, drops to a point over the bridge of the nose, and two
 * angular openings leave the eyes on the face plate. Mirrored about x = 50.
 */
export const cowlPath =
  "M14.4 67A39.5 39.5 0 0 1 26 18.6L27.5 .8 35 13.5A39.5 39.5 0 0 1 65 13.5L72.5 .8 74 18.6A39.5 39.5 0 0 1 85.6 67" +
  "L76 65.5 62 63.5 50 66.5 38 63.5 24 65.5Z" +
  "M21 50 27 43 46 51 46.5 57 41 63 27 63 21 57Z" +
  "M79 50 73 43 54 51 53.5 57 59 63 73 63 79 57Z";

function Cowl({ fill }: { fill: string }) {
  return <>
    {/* Ink outside, bone inside: the ears read on paper and at night. */}
    <Path d={cowlPath} fill={fill} fillRule="evenodd" stroke={ink} strokeLinejoin="miter" strokeWidth={3.6} />
    <Path d={cowlPath} fill="none" stroke={brand.bone} strokeLinejoin="miter" strokeOpacity={0.7} strokeWidth={1.2} />
    {/* Inner ears, the angular brow ridge and the seam down the nose. */}
    <Path d="M28.5 16.5 28.3 6 33.2 14M71.5 16.5 71.7 6 66.8 14" fill="none" stroke={brand.steelLight} strokeOpacity={0.75} strokeWidth={1.2} />
    <Path d="M23.5 45.5 28.5 39.8 45.5 47.5M76.5 45.5 71.5 39.8 54.5 47.5" fill="none" stroke={brand.steelLight} strokeOpacity={0.85} strokeWidth={1.3} />
    <Path d="M50 38v22" stroke={brand.night} strokeOpacity={0.6} strokeWidth={1.2} />
    {/* BTB's rising line on the cowl, in signal yellow. */}
    <Path d="M42.5 32l4.5-4.5 4 2 5.5-5.5m-3.5 0h3.5v3.5" fill="none" stroke={brand.signal} strokeLinejoin="miter" strokeWidth={2.2} />
  </>;
}

function Antenna() {
  return <>
    <Path d="M74.2 12 85 6.5" stroke={ink} strokeWidth={3.6} />
    <Path d="M74.2 12 85 6.5" stroke={brand.steelLight} strokeWidth={1.6} />
    <Circle cx={88.2} cy={5} r={5.5} fill={brand.turquoise} opacity={0.22} />
    <Path d="M88.2 1.2 92 5 88.2 8.8 84.4 5Z" fill={brand.turquoise} stroke={ink} strokeWidth={1.2} />
  </>;
}

/** One silhouette and face for the animated mascot and its small static portraits. */
type JinxAvatarProps = { size: number; frame?: JinxFrame; style?: StyleProp<ViewStyle> };

/** Jinx in the active style: the accepted look, or the Gotham redraw. */
export function JinxAvatar(props: JinxAvatarProps) {
  return gotham ? <JinxAvatarGotham {...props} /> : <JinxAvatarClassic {...props} />;
}

function JinxAvatarGotham({ size, frame = 0, style }: JinxAvatarProps) {
  const id = `jinx${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const shell = `${id}-shell`;
  const face = `${id}-face`;
  const cowl = `${id}-cowl`;
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 100 100" style={style}>
      <Defs>
        <LinearGradient id={shell} x1="20%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0" stopColor="#43557E" />
          <Stop offset="0.55" stopColor={brand.steel} />
          <Stop offset="1" stopColor={brand.charcoal} />
        </LinearGradient>
        <LinearGradient id={face} x1="22%" y1="0%" x2="85%" y2="100%">
          <Stop offset="0" stopColor="#F6F1E7" />
          <Stop offset="1" stopColor="#D9D1C2" />
        </LinearGradient>
        <LinearGradient id={cowl} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#2A3A63" />
          <Stop offset="1" stopColor="#121A2E" />
        </LinearGradient>
      </Defs>
      <Circle cx={50} cy={50} r={39.5} fill={ink} />
      <Circle cx={50} cy={50} r={37.4} fill={`url(#${shell})`} stroke={brand.bone} strokeWidth={2.4} />
      {/* Art Deco panel facets in place of the stitched ball. */}
      <Path d="M20 35l10-12 11 2m39 10L70 23l-11 2M22 72l9-5m47 5-9-5" fill="none" stroke={brand.steelLight} strokeOpacity={0.6} strokeWidth={1.6} />
      <Path d="M18 47c1-8 7-13 14-12 8 0 12 7 18 11 6-4 10-11 18-11 7-1 13 4 14 12 2 15-7 31-21 35a43 43 0 0 1-22 0c-14-4-23-20-21-35Z" fill={`url(#${face})`} stroke={ink} strokeWidth={1.8} />
      <Cowl fill={`url(#${cowl})`} />
      <Eye frame={frame} />
      <G transform="translate(100 0) scale(-1 1)"><Eye frame={frame} /></G>
      <Path d="M41 68c6 3 13 2 19-2-3 5-7 8-12 7-3 0-5-2-7-5Z" fill={ink} />
      <Path d="M46 71c4 .7 7 0 10-2.2" fill="none" stroke={iris} strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M39 82l4-5h14l4 5a30 30 0 0 1-22 0Z" fill={brand.charcoal} stroke={brand.steelLight} strokeWidth={1.25} />
      <EarCup />
      <G transform="translate(100 0) scale(-1 1)"><EarCup /></G>
      {/* Antenna and its light, the one turquoise in the character, on the right ear. */}
      <Antenna />
    </Svg>
  );
}
