import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { colors, fontFamilies, semantic } from "@/src/theme/theme";
import { curveSummary, shortDay, signedUnits, type KarnePoint } from "@/src/utils/karne";

/**
 * Karne's curve: the running net in units since the regime started, with
 * each day's own net as a thin bar beneath it. The zero line is the start;
 * above it the hypothetical one-unit stakes are ahead. A screen reader gets
 * the same story in one sentence.
 */
const HEIGHT = 220, CURVE_TOP = 16, CURVE_BOTTOM = 150, BARS_TOP = 166, BARS_BOTTOM = 198, LEFT = 40, RIGHT = 8;

export function KarneCurve({ points }: { points: readonly KarnePoint[] }) {
  const [width, setWidth] = useState(0);
  const summary = curveSummary(points);
  const label = points.length
    ? `Birikimli net, ${shortDay(points[0]!.day)} ile ${shortDay(points.at(-1)!.day)} arası: ${signedUnits(summary.last)} birim. En yüksek ${signedUnits(summary.high)}, en düşük ${signedUnits(summary.low)}.`
    : "Henüz karar yok.";
  const plot = Math.max(0, width - LEFT - RIGHT);
  const span = Math.max(0.5, summary.high - summary.low);
  const y = (value: number) => CURVE_TOP + ((summary.high - value) / span) * (CURVE_BOTTOM - CURVE_TOP);
  const x = (index: number) => LEFT + (points.length > 1 ? (index / (points.length - 1)) * plot : plot / 2);
  const maxBar = Math.max(1, ...points.map((p) => Math.abs(p.net)));
  const barMid = (BARS_TOP + BARS_BOTTOM) / 2, barHalf = (BARS_BOTTOM - BARS_TOP) / 2;
  const barWidth = Math.max(1.5, Math.min(8, plot / Math.max(1, points.length) - 2));
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.cumulative).toFixed(1)}`).join(" ");
  const lineColor = summary.last >= 0 ? semantic.positive : semantic.negative;
  return (
    <View accessible accessibilityLabel={label} accessibilityRole="image" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.box}>
      {width > 0 && points.length ? (
        <Svg height={HEIGHT} width={width}>
          {/* Zero always; the high and low only where they clear its label. */}
          {[0, summary.high, summary.low].filter((v, i) => i === 0 || Math.abs(y(v) - y(0)) >= 16).map((value) => (
            <SvgText key={`y${value}`} fill={colors.textSubtle} fontFamily={fontFamilies.numeric} fontSize={12} textAnchor="end"
              x={LEFT - 6} y={y(value) + 4}>{signedUnits(value)}</SvgText>
          ))}
          <Line stroke={colors.border} strokeDasharray="4 4" strokeWidth={1} x1={LEFT} x2={width - RIGHT} y1={y(0)} y2={y(0)} />
          <Path d={path} fill="none" stroke={lineColor} strokeLinejoin="round" strokeWidth={2.5} />
          <Line stroke={colors.borderSoft} strokeWidth={1} x1={LEFT} x2={width - RIGHT} y1={barMid} y2={barMid} />
          {points.map((p, i) => p.net === 0 ? null : (
            <Rect key={p.day} fill={p.net > 0 ? semantic.positive : semantic.negative} height={(Math.abs(p.net) / maxBar) * barHalf}
              opacity={0.75} rx={1} width={barWidth} x={x(i) - barWidth / 2} y={p.net > 0 ? barMid - (p.net / maxBar) * barHalf : barMid} />
          ))}
          <SvgText fill={colors.textSubtle} fontFamily={fontFamilies.text} fontSize={11} textAnchor="start" x={LEFT} y={HEIGHT - 4}>
            {shortDay(points[0]!.day)}
          </SvgText>
          <SvgText fill={colors.textSubtle} fontFamily={fontFamilies.text} fontSize={11} textAnchor="end" x={width - RIGHT} y={HEIGHT - 4}>
            {shortDay(points.at(-1)!.day)}
          </SvgText>
          <SvgText fill={colors.textSubtle} fontFamily={fontFamilies.text} fontSize={11} textAnchor="end" x={LEFT - 6} y={barMid + 4}>gün</SvgText>
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { height: HEIGHT, width: "100%" } });
