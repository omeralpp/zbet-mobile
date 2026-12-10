import { useId } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { gothamBrandColors as brand } from "@/src/theme/brand";
import { gotham } from "@/src/theme/theme-style";
import { JinxAvatarClassic } from "./JinxAvatarClassic";

type JinxFrame = 0 | 1 | 2;

/**
 * Jinx, BTB's field analyst (Gotham redraw, 2026-12-09).
 *
 * The face is the one users know: the same determined lids, the same smirk and
 * the same blink frames. Everything around it moved into the new language: a
 * steel ball with Art Deco panel facets, a bone rim like the shield's, steel
 * ear cups, and a single small turquoise light on the antenna. In Gotham he
 * wears a night-blue vigilante mask whose wings rise to the brow (owner,
 * 2026-12-10); its eye openings keep the eyes and blinks readable. The mask is
 * BTB's own: no bat ears, no emblem. The ink outline
 * keeps the silhouette on the day print; the bone rim keeps it on the night.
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
    <Rect x={6.5} y={39} width={17} height={29} fill={brand.steel} stroke={ink} strokeWidth={2} />
    <Path d="M6.5 39h17v29h-17z" fill="none" stroke={brand.bone} strokeWidth={1} strokeOpacity={0.55} />
    <Path d="M11 44h8v19h-8z" fill={brand.charcoal} stroke={brand.steelLight} strokeWidth={1.2} />
    <Path d="M15 48v11" stroke={brand.bone} strokeWidth={1.5} />
  </>;
}

/** The vigilante mask: brow wings, a bridge over the nose, two eye openings. */
function Mask({ fill }: { fill: string }) {
  return <>
    <Path
      d="M24 33c3 4 6.5 6.5 11 7.5 7 1 11 4.5 15 4.5s8-3.5 15-4.5c4.5-1 8-3.5 11-7.5 2 5 6 9 10 18 1.5 9-5 16-15 16.5-9 .5-14-4-21-4s-12 4.5-21 4c-10-.5-16.5-7.5-15-16.5 4-9 8-13 10-18ZM21.5 54.5a12.5 10.5 0 1 0 25 0a12.5 10.5 0 1 0-25 0ZM53.5 54.5a12.5 10.5 0 1 0 25 0a12.5 10.5 0 1 0-25 0Z"
      fill={fill}
      fillRule="evenodd"
      stroke={ink}
      strokeLinejoin="round"
      strokeWidth={1.6}
    />
    <Path d="M26.5 37c3 2.5 6 3.8 9.5 4.5M73.5 37c-3 2.5-6 3.8-9.5 4.5" fill="none" stroke={brand.steelLight} strokeOpacity={0.8} strokeWidth={1} />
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
  const mask = `${id}-mask`;
  const badge = `${id}-badge`;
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
        <LinearGradient id={badge} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={brand.capeLight} />
          <Stop offset="1" stopColor={brand.cape} />
        </LinearGradient>
        <LinearGradient id={mask} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#2A3A63" />
          <Stop offset="1" stopColor="#121A2E" />
        </LinearGradient>
      </Defs>
      {/* Antenna and its light: the one turquoise in the character. */}
      <Path d="M64 20 72 9.5" stroke={ink} strokeWidth={3.6} />
      <Path d="M64 20 72 9.5" stroke={brand.steelLight} strokeWidth={1.6} />
      <Circle cx={74.5} cy={6.5} r={5.5} fill={brand.turquoise} opacity={0.22} />
      <Path d="M74.5 2.6 78.4 6.5 74.5 10.4 70.6 6.5Z" fill={brand.turquoise} stroke={ink} strokeWidth={1.2} />
      <Circle cx={50} cy={50} r={39.5} fill={ink} />
      <Circle cx={50} cy={50} r={37.4} fill={`url(#${shell})`} stroke={brand.bone} strokeWidth={2.4} />
      {/* Art Deco panel facets in place of the stitched ball. */}
      <Path d="M20 35l10-12 11 2m39 10L70 23l-11 2M22 72l9-5m47 5-9-5" fill="none" stroke={brand.steelLight} strokeOpacity={0.6} strokeWidth={1.6} />
      <Path d="M18 47c1-8 7-13 14-12 8 0 12 7 18 11 6-4 10-11 18-11 7-1 13 4 14 12 2 15-7 31-21 35a43 43 0 0 1-22 0c-14-4-23-20-21-35Z" fill={`url(#${face})`} stroke={ink} strokeWidth={1.8} />
      {/* The forehead badge in the shield's Gotham colours: cape-blue rim,
          night field, emblem-yellow rising line. */}
      <Path d="M38 24q12-5 24 0l6 9-11 13H43L32 33Z" fill={brand.night} stroke={`url(#${badge})`} strokeWidth={1.8} strokeLinejoin="miter" />
      <Path d="M44 35l4-4 4 2 5-5m-3 0h3v3" fill="none" stroke={brand.signal} strokeWidth={1.8} strokeLinejoin="miter" />
      <Mask fill={`url(#${mask})`} />
      <Eye frame={frame} />
      <G transform="translate(100 0) scale(-1 1)"><Eye frame={frame} /></G>
      <Path d="M41 68c6 3 13 2 19-2-3 5-7 8-12 7-3 0-5-2-7-5Z" fill={ink} />
      <Path d="M46 71c4 .7 7 0 10-2.2" fill="none" stroke={iris} strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M39 82l4-5h14l4 5a30 30 0 0 1-22 0Z" fill={brand.charcoal} stroke={brand.steelLight} strokeWidth={1.25} />
      <EarCup />
      <G transform="translate(100 0) scale(-1 1)"><EarCup /></G>
    </Svg>
  );
}
