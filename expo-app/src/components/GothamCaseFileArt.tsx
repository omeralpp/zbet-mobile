import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Polygon, Stop } from "react-native-svg";
import { gothamBrandColors } from "@/src/theme/brand";
import { textFont } from "@/src/theme/typography";
import type { BeamGeometry, OpeningPrint } from "./gotham-opening";

/**
 * Shared pieces of the Gotham case-file opening (2026-12-10): the light that
 * finds the ball and the file the shield sits in. Original BTB art: the
 * shield, Jinx and the skyline carry the scene; no third-party emblem.
 */

/** Searchlight at night, desk lamp on paper; both are one cone of light. */
const beamColor: Record<OpeningPrint, { color: string; peak: number }> = {
  dark: { color: gothamBrandColors.signal, peak: 0.34 },
  light: { color: gothamBrandColors.signal, peak: 0.42 }
};

/**
 * An upward cone whose tip sits at the centre of a 2·length square, so a
 * rotation about the view's centre turns it around its own source.
 */
export function SearchBeam({ geometry, print, id }: { geometry: BeamGeometry; print: OpeningPrint; id: string }) {
  const size = Math.ceil(geometry.length * 2);
  const centre = size / 2;
  const { color, peak } = beamColor[print];
  return (
    <Svg aria-hidden height={size} width={size}>
      <Defs>
        <LinearGradient gradientUnits="userSpaceOnUse" id={id} x1={centre} x2={centre} y1={centre} y2={centre - geometry.length}>
          <Stop offset="0" stopColor={color} stopOpacity={peak} />
          <Stop offset="0.7" stopColor={color} stopOpacity={peak * 0.55} />
          <Stop offset="1" stopColor={color} stopOpacity={peak * 0.2} />
        </LinearGradient>
      </Defs>
      <Polygon
        fill={`url(#${id})`}
        points={`${centre},${centre} ${centre - geometry.spread},${centre - geometry.length} ${centre + geometry.spread},${centre - geometry.length}`}
      />
    </Svg>
  );
}

/** Where to place a SearchBeam so its source sits on the pivot. */
export function beamFrame(geometry: BeamGeometry) {
  const size = Math.ceil(geometry.length * 2);
  return { position: "absolute" as const, left: geometry.pivotX - size / 2, top: geometry.pivotY - size / 2, width: size, height: size };
}

const folderTone: Record<OpeningPrint, { fill: string; edge: string; label: string; tab: string }> = {
  dark: { fill: gothamBrandColors.charcoal, edge: gothamBrandColors.steel, label: gothamBrandColors.steelLight, tab: gothamBrandColors.charcoal },
  light: { fill: "#FBF9F4", edge: "#CBC2B2", label: "#4E5568", tab: "#F4EFE5" }
};

/** The night's match file: a folder with its tab, behind the shield. */
export function CaseFolder({ width, height, print, label = "GECE DOSYASI" }: {
  width: number;
  height: number;
  print: OpeningPrint;
  label?: string;
}) {
  const tone = folderTone[print];
  return (
    <View aria-hidden pointerEvents="none" style={{ width, height: height + tabHeight }}>
      <View style={[styles.tab, { backgroundColor: tone.tab, borderColor: tone.edge }]}>
        <Text numberOfLines={1} style={[styles.tabLabel, { color: tone.label }]}>{label}</Text>
      </View>
      <View style={[styles.folder, { backgroundColor: tone.fill, borderColor: tone.edge, height }, print === "light" && styles.paperShadow]} />
    </View>
  );
}

const tabHeight = 20;

const styles = StyleSheet.create({
  tab: {
    alignSelf: "flex-start",
    height: tabHeight + 1,
    marginBottom: -1,
    marginLeft: 14,
    paddingHorizontal: 10,
    justifyContent: "center",
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6
  },
  tabLabel: {
    ...textFont("800"),
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 1.6
  },
  folder: {
    borderWidth: 1,
    borderRadius: 12
  },
  paperShadow: {
    shadowColor: "#121A2B",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3
  }
});

export const caseFolderTabHeight = tabHeight;
