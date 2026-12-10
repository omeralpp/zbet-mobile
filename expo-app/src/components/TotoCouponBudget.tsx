import { useCallback, useMemo, useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { TotoProgram } from "@/src/api/schemas";
import { FilterChip } from "@/src/components/FilterChip";
import { StepSlider } from "@/src/components/StepSlider";
import { SurfaceMaterial } from "@/src/components/SurfaceMaterial";
import { colors, iconSizes, interaction, numericFont, radii, semantic, shadows, spacing, textFont, typeScale } from "@/src/theme/theme";
import { formatCost, formatTotoPrize } from "@/src/utils/toto-lifecycle";
import {
  budgetUnavailableText,
  buildBudgetPlan,
  reconcileBudgetSelection,
  scenarioPayout,
  scenarioStepOf,
  stepChanges,
  type BudgetPlan,
  type BudgetSelection,
  type BudgetStep,
  type TotoPick
} from "@/src/utils/toto-budget";
import { gotham } from "@/src/theme/theme-style";

type ReadyPlan = Extract<BudgetPlan, { kind: "READY" }>;

const count = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const picksText = (picks: readonly TotoPick[]) => picks.join(" · ");
const money = (cents: number, currency: string) => formatCost(cents / 100, currency);
const prize = (cents: number, currency: string) => formatTotoPrize(cents / 100, currency);
const signed = (cents: number, currency: string) => cents === 0 ? money(0, currency) : `${cents > 0 ? "+" : "−"}${money(Math.abs(cents), currency)}`;

export type CouponBudgetState = {
  plan: BudgetPlan;
  selection: BudgetSelection;
  /** The selected step when it is not the published model coupon. */
  scenario: BudgetStep | null;
  select: (index: number) => void;
};

/**
 * The slider's state, held by the program screen so its hit and coverage
 * chart follows the selected scenario. The plan is rebuilt only when the BFF
 * sends a different budget object; another program starts on its model coupon.
 */
export function useCouponBudget(programKey: string | null, budget: TotoProgram["couponBudget"]): CouponBudgetState {
  const plan = useMemo(() => buildBudgetPlan(budget), [budget]);
  const [stored, setStored] = useState<{ key: string | null; selection: BudgetSelection } | null>(null);
  const selection = reconcileBudgetSelection(stored?.key === programKey ? stored.selection : null, plan);
  if (!stored || stored.key !== programKey || stored.selection.runId !== selection.runId) setStored({ key: programKey, selection });
  const select = useCallback((index: number) => {
    if (plan.kind === "READY") setStored({ key: programKey, selection: { runId: plan.runId, index, updated: false } });
  }, [plan, programKey]);
  return { plan, selection, scenario: scenarioStepOf(plan, selection), select };
}

/**
 * Kupon bütçesi: what the same run's picks would cost and pay at every column
 * count the program allows. Read-only: the published model coupon stays the
 * only coupon in Karne, model history and learning. The steps are built once
 * per run from the DTO, so sliding makes no request.
 */
export function TotoCouponBudget({ program, state }: { program: TotoProgram; state: CouponBudgetState }) {
  const { plan, selection, select } = state;
  const budget = program.couponBudget;
  if (plan.kind !== "READY") return <BudgetUnavailable plan={plan} program={program} />;
  return <BudgetReady plan={plan} program={program} selection={selection} onSelect={select}
    payoutVerified={budget?.payoutVerified ?? false} recorded={budget?.recordedResult ?? null} />;
}

function BudgetCard({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <SurfaceMaterial radius={radii.xl} />
      <Text style={styles.eyebrow}>Senaryo · salt okunur</Text>
      <Text accessibilityRole="header" role="heading" aria-level={2} style={styles.title}>Kupon bütçesi</Text>
      {children}
    </View>
  );
}

function BudgetUnavailable({ plan, program }: { plan: Extract<BudgetPlan, { kind: "UNAVAILABLE" }>; program: TotoProgram }) {
  return (
    <BudgetCard>
      <Text style={styles.readoutLine}>Yayımlanan kupon gösteriliyor: {count.format(program.columns)} kolon · {formatCost(program.cost, program.costCurrency)}</Text>
      <View style={styles.notice}>
        <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="information-outline" size={iconSizes.small} />
        <Text style={styles.noticeText}>{budgetUnavailableText(plan.reason)} Bu yüzden kolon sayısı değiştirilemiyor.</Text>
      </View>
    </BudgetCard>
  );
}

function BudgetReady({ plan, program, selection, onSelect, payoutVerified, recorded }: {
  plan: ReadyPlan;
  program: TotoProgram;
  selection: BudgetSelection;
  onSelect: (index: number) => void;
  payoutVerified: boolean;
  recorded: { prize: number; net: number } | null;
}) {
  const [showAll, setShowAll] = useState(false);
  const [showTiers, setShowTiers] = useState(false);
  const steps = plan.steps;
  const index = Math.min(Math.max(selection.index, 0), steps.length - 1);
  const step = steps[index]!;
  const model = steps[plan.modelIndex]!;
  const names = useMemo(() => new Map(program.fixtures.map((fixture) => [fixture.matchNo, fixture.matchName])), [program.fixtures]);
  const changes = useMemo(() => stepChanges(plan, step), [plan, step]);
  const changed = new Set(changes.map((change) => change.matchNo));
  const select = useCallback((next: number) => onSelect(Math.min(Math.max(next, 0), steps.length - 1)), [onSelect, steps.length]);
  const valueText = `${count.format(step.columns)} kolon, ${money(step.costCents, plan.currency)}${step.isModel ? ", model kuponu" : ""}`;
  const afterKickoff = program.status === "WAITING_RESULT" || program.status === "RESULTED";
  const scenario = useMemo(() => afterKickoff ? scenarioPayout(plan, step, program.fixtures, program.payouts ?? null, payoutVerified) : null,
    [afterKickoff, plan, step, program.fixtures, program.payouts, payoutVerified]);
  const rows = showAll ? plan.matches.map((match, position) => ({ match, after: step.selection[position] ?? match.published }))
    : changes.map((change) => ({ match: plan.matches.find((match) => match.matchNo === change.matchNo)!, after: change.after }));

  return (
    <BudgetCard>
      {selection.updated ? (
        <View accessibilityLiveRegion="polite" style={styles.notice}>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name="refresh" size={iconSizes.small} />
          <Text style={styles.noticeText}>Model kuponu güncellendi. Kaydırıcı yeni model kuponuna taşındı.</Text>
        </View>
      ) : null}

      <View accessibilityLiveRegion="polite" style={styles.readout}>
        <View style={styles.readoutItem}>
          <Text style={styles.readoutValue}>{count.format(step.columns)}</Text>
          <Text style={styles.readoutLabel}>kolon</Text>
        </View>
        <View style={styles.readoutItem}>
          <Text style={styles.readoutValue}>{money(step.costCents, plan.currency)}</Text>
          <Text style={styles.readoutLabel}>kupon bedeli</Text>
        </View>
        <View style={styles.readoutItem}>
          <Text style={[styles.readoutValue, step.isModel ? styles.modelValue : null]}>
            {signed(step.costCents - model.costCents, plan.currency)}
          </Text>
          <Text style={styles.readoutLabel}>{step.isModel ? "model kuponu" : "modele göre fark"}</Text>
        </View>
      </View>

      {/* The track takes the full width: on a phone every one of the steps still gets a usable stretch. */}
      <View style={styles.sliderSlot}>
        <StepSlider count={steps.length} index={index} markIndex={plan.modelIndex} label="Kupon bütçesi, kolon sayısı"
          valueText={valueText} onChange={select} />
      </View>
      <View style={styles.stepRow}>
        <StepButton icon="minus" label="Bir basamak azalt" disabled={index === 0} onPress={() => select(index - 1)} />
        <View style={styles.stepCopy}>
          <Text style={styles.stepMeta}>Basamak {index + 1} / {steps.length}</Text>
          <Text style={styles.stepMeta}>{count.format(steps[0]!.columns)}–{count.format(steps[steps.length - 1]!.columns)} kolon · sınır {count.format(plan.columnLimit)}</Text>
        </View>
        <StepButton icon="plus" label="Bir basamak artır" disabled={index === steps.length - 1} onPress={() => select(index + 1)} />
      </View>

      <View style={styles.shortcuts}>
        <FilterChip compact label="Minimum" selected={index === 0} onPress={() => select(0)} />
        <FilterChip compact label="Model kuponu" selected={step.isModel} onPress={() => select(plan.modelIndex)} />
        <FilterChip compact label="Maksimum" selected={index === steps.length - 1} onPress={() => select(steps.length - 1)} />
      </View>

      {plan.noExtraOptions ? (
        <Text style={styles.note}>Ek seçenek yok: bu çalışmanın seçim izinde yayımlanan kupon dışında seçenek bulunmuyor. Basamaklar yalnızca kuponu daraltır.</Text>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{step.isModel ? "Yayımlanan kupon" : changes.length ? `${changes.length} maçta değişiklik` : "Değişiklik yok"}</Text>
        {rows.map(({ match, after }) => {
          const isChanged = changed.has(match.matchNo);
          const added = after.filter((pick) => !match.published.includes(pick));
          const removed = match.published.filter((pick) => !after.includes(pick));
          const name = names.get(match.matchNo) ?? `${match.matchNo}. maç`;
          return (
            <View accessible accessibilityLabel={`${match.matchNo}. ${name}, model ${picksText(match.published)}${isChanged ? `, senaryo ${picksText(after)}${added.length ? `, eklenen ${picksText(added)}` : ""}${removed.length ? `, çıkarılan ${picksText(removed)}` : ""}` : ", değişmedi"}${match.kura ? ", kura" : ""}`}
              key={match.matchNo} style={styles.matchRow}>
              <Text style={styles.matchNo}>{match.matchNo}</Text>
              <View style={styles.matchCopy}>
                <Text numberOfLines={1} style={styles.matchName}>{name}{match.kura ? " · KURA" : ""}</Text>
                <View style={styles.pickLine}>
                  <Text style={styles.pickBefore}>{picksText(match.published)}</Text>
                  {isChanged ? <>
                    <MaterialCommunityIcons aria-hidden color={colors.textSubtle} name="arrow-right" size={iconSizes.micro} />
                    <Text style={styles.pickAfter}>{picksText(after)}</Text>
                    {added.length ? <Text style={styles.added}>+{added.join("")}</Text> : null}
                    {removed.length ? <Text style={styles.removed}>−{removed.join("")}</Text> : null}
                  </> : null}
                </View>
              </View>
            </View>
          );
        })}
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAll }} aria-expanded={showAll}
          onPress={() => setShowAll(!showAll)} style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
          <Text style={styles.toggleLabel}>{showAll ? "Yalnızca değişen maçları göster" : `${plan.matches.length} maçın tamamını göster`}</Text>
          <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={showAll ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
        </Pressable>
      </View>

      {scenario ? (
        <View style={styles.section}>
          <View style={styles.prizeColumns}>
            {/* Brass solid edge: the published model coupon of record.
                Turquoise dashed edge: the scenario the slider selected,
                theoretical by construction. Text says the same. */}
            <View style={[styles.prizeColumn, gotham && styles.prizeModel]}>
              <Text style={styles.prizeEyebrow}>Model kuponu · Kayıtlı</Text>
              {recorded && payoutVerified ? <>
                <Text style={styles.prizeValue}>{formatTotoPrize(recorded.prize, plan.currency)}</Text>
                <Text style={styles.prizeLabel}>teorik ikramiye</Text>
                <Text style={[styles.prizeNet, recorded.net < 0 ? styles.removed : styles.added]}>Net {formatTotoPrize(recorded.net, plan.currency)}</Text>
              </> : <Text style={styles.prizeWaiting}>Resmî ikramiye bekleniyor</Text>}
            </View>
            <View style={[styles.prizeColumn, gotham && styles.prizeScenario]}>
              <Text style={[styles.prizeEyebrow, gotham && styles.scenarioEyebrow]}>Seçili senaryo · Teorik</Text>
              {scenario.kind === "READY" ? <>
                <Text style={styles.prizeValue}>{prize(scenario.prizeCents, plan.currency)}</Text>
                <Text style={styles.prizeLabel}>teorik ikramiye</Text>
                <Text style={[styles.prizeNet, scenario.netCents < 0 ? styles.removed : styles.added]}>Net {prize(scenario.netCents, plan.currency)}</Text>
              </> : <Text style={styles.prizeWaiting}>Resmî ikramiye bekleniyor</Text>}
            </View>
          </View>
          {scenario.kind === "READY" ? <>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showTiers }} aria-expanded={showTiers}
              onPress={() => setShowTiers(!showTiers)} style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
              <Text style={styles.toggleLabel}>Kademelere göre kazanan kolonlar</Text>
              <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={showTiers ? "chevron-up" : "chevron-down"} size={iconSizes.small} />
            </Pressable>
            {showTiers ? scenario.tiers.map((tier) => (
              <View accessible key={tier.correct} style={styles.tierRow}
                accessibilityLabel={`${tier.correct} bilen, ${count.format(tier.columns)} kolon, kolon başı ${prize(tier.amountCents, plan.currency)}, toplam ${prize(tier.totalCents, plan.currency)}`}>
                <Text style={[styles.tierLabel, tier.columns > 0 && tier.amountCents > 0 && styles.tierWon]}>{tier.correct} bilen</Text>
                <Text style={styles.tierDetail}>{count.format(tier.columns)} kolon × {prize(tier.amountCents, plan.currency)}</Text>
                <Text style={[styles.tierTotal, tier.totalCents > 0 && styles.tierWon]}>{prize(tier.totalCents, plan.currency)}</Text>
              </View>
            )) : null}
          </> : null}
          <Text style={styles.note}>Tutarlar teorik ikramiyedir: kuponun oynandığı varsayılır. Karne ve model geçmişi yalnızca yayımlanan model kuponunu sayar.</Text>
        </View>
      ) : null}

      <Text style={styles.note}>Ek seçenekler aynı çalışmanın kayıtlı seçim puanına göre eklenir. Bu puan kazanma olasılığı veya beklenen getiri değildir.</Text>
    </BudgetCard>
  );
}

function StepButton({ icon, label, disabled, onPress }: { icon: "minus" | "plus"; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" accessibilityState={{ disabled }} aria-disabled={disabled}
      disabled={disabled} hitSlop={4} onPress={onPress}
      style={({ pressed }) => [styles.stepButton, disabled && styles.disabled, pressed && styles.pressed]}>
      <MaterialCommunityIcons aria-hidden color={semantic.intelligence} name={icon} size={iconSizes.control} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card
  },
  eyebrow: { color: colors.bronze, ...typeScale.eyebrow },
  title: { ...textFont("800"), color: colors.text, fontSize: 20, marginTop: spacing.xs },
  notice: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, marginTop: spacing.md, padding: spacing.md,
    borderRadius: radii.md, backgroundColor: colors.surfaceStrong },
  noticeText: { flex: 1, minWidth: 0, color: colors.text, ...typeScale.bodyCompact },
  readoutLine: { color: colors.textMuted, ...typeScale.bodyCompact, marginTop: spacing.md },
  readout: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.lg, paddingTop: spacing.md,
    borderTopWidth: 1, borderTopColor: colors.borderSoft },
  readoutItem: { flexBasis: "28%", flexGrow: 1, minWidth: 0 },
  readoutValue: { color: colors.text, ...typeScale.metric },
  modelValue: { color: gotham ? colors.bronze : colors.gold },
  readoutLabel: { color: colors.textSubtle, ...typeScale.label, marginTop: spacing.xs },
  sliderSlot: { marginTop: spacing.md },
  stepRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xs },
  stepCopy: { flex: 1, minWidth: 0, alignItems: "center" },
  stepButton: { width: interaction.minTouchTarget, height: interaction.minTouchTarget, alignItems: "center", justifyContent: "center",
    borderRadius: radii.round, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.backgroundElevated },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.76 },
  stepMeta: { color: colors.textSubtle, ...typeScale.label, textAlign: "center" },
  shortcuts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.sm, marginTop: spacing.md },
  note: { color: colors.textSubtle, ...typeScale.label, marginTop: spacing.md },
  section: { marginTop: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  sectionTitle: { ...textFont("800"), color: colors.text, fontSize: 13, marginBottom: spacing.sm },
  matchRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.xs },
  matchNo: { ...numericFont("800"), color: colors.blue, fontSize: 13, width: 22, textAlign: "right" },
  matchCopy: { flex: 1, minWidth: 0 },
  matchName: { ...textFont("700"), color: colors.text, fontSize: 13 },
  pickLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs, marginTop: 2 },
  pickBefore: { ...numericFont("700"), color: colors.textMuted, fontSize: 12 },
  pickAfter: { ...numericFont("800"), color: colors.text, fontSize: 12 },
  added: { ...numericFont("800"), color: semantic.positive, fontSize: 12 },
  removed: { ...numericFont("800"), color: semantic.negative, fontSize: 12 },
  toggle: { minHeight: interaction.minTouchTarget, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  toggleLabel: { flexShrink: 1, ...typeScale.bodyCompact, fontWeight: "700", color: semantic.intelligence },
  prizeColumns: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  prizeColumn: { flexBasis: "45%", flexGrow: 1, minWidth: 0, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surfaceStrong },
  prizeModel: { borderLeftWidth: 3, borderLeftColor: colors.bronze, borderTopLeftRadius: 2, borderBottomLeftRadius: 2 },
  prizeScenario: { borderWidth: 1.5, borderStyle: "dashed", borderColor: semantic.actionFill, backgroundColor: colors.tealSoft },
  prizeEyebrow: { color: colors.bronze, ...typeScale.eyebrow },
  scenarioEyebrow: { color: colors.text },
  prizeValue: { ...numericFont("800"), color: colors.text, fontSize: 17, marginTop: spacing.sm },
  prizeLabel: { color: colors.textSubtle, ...typeScale.label },
  prizeNet: { ...numericFont("700"), fontSize: 13, marginTop: spacing.xs },
  prizeWaiting: { color: colors.textMuted, ...typeScale.bodyCompact, marginTop: spacing.sm },
  tierRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.md, paddingVertical: 2 },
  tierLabel: { ...typeScale.metricCompact, fontSize: 13, lineHeight: 18, color: colors.textMuted, width: 64 },
  tierDetail: { flex: 1, minWidth: 0, color: colors.textSubtle, ...typeScale.label, letterSpacing: 0 },
  tierTotal: { ...numericFont("700"), color: colors.textMuted, fontSize: 12 },
  tierWon: { color: colors.gold }
});
