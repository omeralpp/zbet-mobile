import Svg, { Circle, Path } from "react-native-svg";
import { btbBrandColors } from "@/src/theme/brand";

/** The football from btb-compact.svg, drawn separately for the landing. */
export function LaunchBall({ size }: { size: number }) {
  return (
    <Svg height={size} viewBox="23.7 33.7 16.6 16.6" width={size}>
      <Circle cx={32} cy={42} fill={btbBrandColors.ice} r={8.3} />
      <Path fill={btbBrandColors.ink} d="m32 36.8 4.7 3.4-1.8 5.4h-5.8l-1.8-5.4Z" />
      <Path
        fill="none"
        stroke={btbBrandColors.ink}
        strokeWidth={1.15}
        strokeLinecap="round"
        d="M32 37v-3m4.5 6.1 3-1m-4.7 6.3 1.9 2.6m-7.5-2.6L27.3 48m.2-7.9-3-1"
      />
    </Svg>
  );
}
