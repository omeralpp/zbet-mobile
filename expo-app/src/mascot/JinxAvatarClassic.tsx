import { useId } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { btbBrandColors as brand } from "@/src/theme/brand";

type JinxFrame = 0 | 1 | 2;

export function JinxAvatarClassicBack({ size, flame, headTurn = 0 }: { size: number; flame: number; headTurn?: number }) {
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 100 100">
      <G rotation={headTurn} originX={50} originY={42}>
        <Path d="M51 16V8" stroke={brand.ice} strokeWidth={3} strokeLinecap="round" />
        <Circle cx={51} cy={7} r={4} fill={brand.mintLight} />
        <Rect x={7} y={41} width={17} height={26} rx={7} fill={brand.ink} stroke={brand.mint} strokeWidth={2} />
        <Rect x={76} y={41} width={17} height={26} rx={7} fill={brand.ink} stroke={brand.mint} strokeWidth={2} />
        <Circle cx={50} cy={44} r={31} fill="#20445B" stroke={brand.ice} strokeWidth={2.5} />
        <Path d="M22 40h56M24 51h52M50 16v17" fill="none" stroke="#547A8B" strokeWidth={1.5} />
      </G>
      <Rect x={30} y={44} width={15} height={32} rx={7} fill={brand.mint} stroke={brand.ink} strokeWidth={2} />
      <Rect x={55} y={44} width={15} height={32} rx={7} fill={brand.mint} stroke={brand.ink} strokeWidth={2} />
      <Rect x={43} y={47} width={14} height={21} rx={4} fill={brand.ink} stroke={brand.mintLight} strokeWidth={1.5} />
      <Path d="M47 55h6" stroke={brand.ice} strokeWidth={2} strokeLinecap="round" />
      {flame > 0 ? [37, 63].map(x => <G key={x}>
        <Path d={`M${x - 5} 75 Q${x - 5} 87 ${x} ${81 + 17 * flame} Q${x + 6} 86 ${x + 5} 75Z`} fill={brand.mint} />
        <Path d={`M${x - 2} 76 ${x} ${81 + 11 * flame} ${x + 2} 76Z`} fill="#F4E8B6" />
      </G>) : null}
    </Svg>
  );
}

function Eye({ frame, color }: { frame: JinxFrame; color: string }) {
  if (frame === 2) {
    return <Path d="M24 55c5-7 13-8 20 0" fill="none" stroke={brand.ink} strokeLinecap="round" strokeWidth={3.4} />;
  }
  if (frame === 1) {
    return <>
      <Path d="M24 52q10 1 20 0c-1 7-5 11-10 11s-9-4-10-11Z" fill={brand.ink} />
      <Path d="M28 55q6 1 12 0c-1 4-3.5 6-6 6s-5-2-6-6Z" fill={color} />
    </>;
  }
  return <>
    <Path d="M22.5 53c3-8 10-11 16-7 5.5 3.5 8 10 5.5 15.5-4.5 3.5-11.5 4-16-1-2.5-2.5-4-5-5.5-7.5Z" fill={brand.ink} />
    <Ellipse cx={34.5} cy={55.1} rx={6.7} ry={7.6} fill={color} />
    <Ellipse cx={35.2} cy={54.8} rx={4.5} ry={5.5} fill={brand.night} />
    <Circle cx={36.5} cy={52} r={1.8} fill="white" />
  </>;
}

function EarCup({ color }: { color: string }) {
  return <>
    <Rect x={7.7} y={39} width={16.6} height={29} rx={8.3} fill={brand.ink} stroke={color} strokeWidth={2.2} />
    <Rect x={10.9} y={44} width={8} height={19} rx={4} fill="#183C55" stroke={color} strokeWidth={1.2} />
    <Path d="M14.7 49v9" stroke={brand.ice} strokeWidth={1.5} strokeLinecap="round" />
  </>;
}

/** One silhouette and face for the animated mascot and its small static portraits. */
/** Jinx in the accepted BTB look (classic style). */
export function JinxAvatarClassic({ size, frame = 0, style }: { size: number; frame?: JinxFrame; style?: StyleProp<ViewStyle> }) {
  const id = `jinx${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const rim = `${id}-rim`;
  const shell = `${id}-shell`;
  const face = `${id}-face`;
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 100 100" style={style}>
      <Defs>
        <LinearGradient id={rim} x1="0%" y1="18%" x2="100%" y2="84%">
          <Stop offset="0" stopColor={brand.sky} />
          <Stop offset="1" stopColor={brand.mint} />
        </LinearGradient>
        <LinearGradient id={shell} x1="25%" y1="0%" x2="78%" y2="100%">
          <Stop offset="0" stopColor="#224766" />
          <Stop offset="0.62" stopColor={brand.ink} />
          <Stop offset="1" stopColor="#143B46" />
        </LinearGradient>
        <LinearGradient id={face} x1="22%" y1="0%" x2="85%" y2="100%">
          <Stop offset="0" stopColor={brand.ice} />
          <Stop offset="1" stopColor="#AECBDC" />
        </LinearGradient>
      </Defs>
      <Circle cx={50} cy={50} r={39} fill={brand.ink} stroke={brand.ink} strokeWidth={3} />
      <Circle cx={50} cy={50} r={37.5} fill={`url(#${shell})`} stroke={`url(#${rim})`} strokeWidth={2.6} />
      <Path d="M20 35l10-12 11 2m39 10L70 23l-11 2M22 72l9-5m47 5-9-5" fill="none" stroke="#41738D" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M18 47c1-8 7-13 14-12 8 0 12 7 18 11 6-4 10-11 18-11 7-1 13 4 14 12 2 15-7 31-21 35a43 43 0 0 1-22 0c-14-4-23-20-21-35Z" fill={`url(#${face})`} stroke={brand.ink} strokeWidth={1.8} />
      <Path d="M38 24q12-5 24 0l6 9-11 13H43L32 33Z" fill={brand.ink} stroke={`url(#${rim})`} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M44 35l4-4 4 2 5-5m-3 0h3v3" fill="none" stroke={brand.mintLight} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Eye color={brand.sky} frame={frame} />
      <G transform="translate(100 0) scale(-1 1)"><Eye color={brand.mint} frame={frame} /></G>
      <Path d="M41 68c6 3 13 2 19-2-3 5-7 8-12 7-3 0-5-2-7-5Z" fill={brand.ink} />
      <Path d="M46 71c4 .7 7 0 10-2.2" fill="none" stroke={brand.sky} strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M39 82l4-5h14l4 5a30 30 0 0 1-22 0Z" fill={brand.ink} stroke="#456E83" strokeWidth={1.25} />
      <EarCup color={brand.sky} />
      <G transform="translate(100 0) scale(-1 1)"><EarCup color={brand.mint} /></G>
    </Svg>
  );
}
