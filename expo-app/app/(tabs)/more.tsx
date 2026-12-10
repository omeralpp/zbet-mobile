import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PropsWithChildren } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { Screen } from "@/src/components/Screen";
import { SegmentedControl } from "@/src/components/FilterControls";
import { useAuth } from "@/src/auth/AuthProvider";
import { runtimeConfig } from "@/src/config/runtime";
import { designLabAvailable } from "@/src/design-lab/jinx-motion";
import { useListDensity } from "@/src/preferences/ListDensityProvider";
import { useJinxPreferences } from "@/src/mascot/JinxPreferencesProvider";
import { JinxAvatar } from "@/src/mascot/JinxAvatar";
import { useReducedMotion } from "@/src/theme/use-reduced-motion";
import { getCollapsedModules, hydrateModuleCollapse, resetModuleCollapse, restoreModuleCollapse } from "@/src/layout/module-collapse-store";
import { getModuleOrder, hydrateModuleLayouts, isModuleOrderCustomized, resetModuleOrder, restoreModuleOrder } from "@/src/layout/module-layout-store";
import type { ModuleLayoutSurface } from "@/src/layout/module-layout";
import { useBreakpoint } from "@/src/layout/use-breakpoint";
import { isAtLeast } from "@/src/layout/breakpoints";
import { openDeveloperMenu } from "@/src/devtools/developer-menu";
import {
  isPushRegistrationActive,
  registerPushDevice,
  unregisterPushDevice,
  useRegistrationState
} from "@/src/notifications/register";
import type {
  RegistrationErrorCode,
  RegistrationStage
} from "@/src/notifications/registration-machine";
import {
  getSuperNotificationMinimum,
  setSuperNotificationMinimum,
  superNotificationMinimumOptions,
  type SuperNotificationMinimum
} from "@/src/notifications/super-notification-preference";
import {
  applyThemeMode,
  applyThemeStyle,
  colors,
  gotham,
  iconSizes,
  interaction,
  radii,
  semantic,
  spacing,
  themeMode,
  typeScale
} from "@/src/theme/theme";
import { useDiscovery } from "@/src/mascot/DiscoveryProvider";
import { useTutorial } from "@/src/tutorial/TutorialProvider";
import { TutorialTarget } from "@/src/tutorial/TutorialTarget";
import { GothamOpeningReplay } from "@/src/components/GothamOpeningReplay";
import {
  getWidgetStatus,
  seedWidgetPreview
} from "@/src/widgets/btb-widget";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// The browser build (app.surklase.com) has no push or OS settings.
const isWeb = Platform.OS === "web";
const jinxModes = [
  { id: "LIVE", label: "Canlı" },
  { id: "CALM", label: "Sakin" },
  { id: "OFF", label: "Kapalı" }
] as const;
const layouts = [
  { surface: "overview", label: "Özet", icon: "view-dashboard-outline" },
  { surface: "liveDetail", label: "Canlı maç detayı", icon: "soccer" },
  { surface: "superDetail", label: "Super karar detayı", icon: "star-outline" }
] as const satisfies readonly { surface: ModuleLayoutSurface; label: string; icon: IconName }[];

type LayoutSnapshot = { order: readonly string[]; customized: boolean; collapsed: readonly string[] };
type LayoutFeedback = { message: string; failed: boolean; undo?: LayoutSnapshot };

function SettingsSection({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>{title}</Text>
      <View style={styles.group}>{children}</View>
    </View>
  );
}

function SettingsIcon({ icon, color = colors.blue }: { icon: IconName; color?: string }) {
  const { width, fontScale } = useWindowDimensions();
  if (width / Math.max(1, fontScale) < 285) return null;
  return (
    <View style={styles.rowIcon}>
      <MaterialCommunityIcons aria-hidden color={color} name={icon} size={iconSizes.control} />
    </View>
  );
}

/** A setting that is on or off, as a row with a switch (v40 board). */
function SwitchRow({
  icon,
  title,
  detail,
  value,
  onChange,
  disabled = false
}: {
  icon: IconName;
  title: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const descriptionId = useId();
  const [focused, setFocused] = useState(false);
  const toggle = () => { if (!disabled) onChange(!value); };
  const keyProps = isWeb ? {
    onKeyDown(event: KeyboardEvent) {
      if (event.key === " ") {
        event.preventDefault();
        if (!event.repeat) toggle();
      }
    }
  } : {};
  return (
    <Pressable accessibilityLabel={title} accessibilityHint={detail} accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }} aria-checked={value} aria-describedby={isWeb ? descriptionId : undefined}
      disabled={disabled} onBlur={() => setFocused(false)} onFocus={() => setFocused(true)} onPress={toggle} {...keyProps}
      style={({ hovered, pressed }) => [styles.row, hovered && !disabled && styles.hovered, isWeb && focused && styles.focused, pressed && styles.pressed]}>
      <SettingsIcon icon={icon} />
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text nativeID={descriptionId} style={styles.rowDetail}>{detail}</Text>
      </View>
      <View aria-hidden style={[styles.switchTrack, value && styles.switchTrackOn]}>
        <View style={[styles.switchThumb, value && styles.switchThumbOn]} />
      </View>
    </Pressable>
  );
}

function SettingsRow({
  icon,
  title,
  detail,
  onPress,
  nativeID,
  disabled = false
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
  nativeID?: string;
  disabled?: boolean;
}) {
  const descriptionId = useId();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityHint={detail}
      accessibilityRole="button"
      aria-describedby={isWeb && detail ? descriptionId : undefined}
      disabled={disabled}
      nativeID={nativeID}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={onPress}
      style={({ hovered, pressed }) => [styles.row, !detail && styles.rowSingle, hovered && !disabled && styles.hovered, isWeb && focused && styles.focused, pressed && styles.pressed]}
    >
      <SettingsIcon icon={icon} />
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        {detail ? <Text nativeID={descriptionId} style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      <MaterialCommunityIcons
        aria-hidden
        color={colors.textSubtle}
        name="chevron-right"
        size={iconSizes.control}
      />
    </Pressable>
  );
}

function ThemeSwitchRow({
  changing,
  onChange
}: {
  changing: boolean;
  onChange: (dark: boolean) => void;
}) {
  const dark = themeMode === "dark";
  const detail = isWeb ? "Tema değişince sayfa yeniden yüklenir." : "Uygulama ve widget’lar birlikte değişir.";
  return (
    <SwitchRow detail={detail} disabled={changing} icon={dark ? "weather-night" : "white-balance-sunny"}
      onChange={onChange} title="Koyu tema" value={dark} />
  );
}

/**
 * The Gotham redesign is an alternative style, off by default (owner,
 * 2026-12-10): the accepted look stays the app's own until it is chosen.
 */
function StyleSwitchRow({
  changing,
  onChange
}: {
  changing: boolean;
  onChange: (on: boolean) => void;
}) {
  const detail = isWeb
    ? "Gece şehri: gece mavisi, sinyal sarısı. Sayfa yeniden yüklenir."
    : "Gece şehri: gece mavisi, sinyal sarısı. Uygulama ve widget’lar birlikte değişir.";
  return (
    <SwitchRow detail={detail} disabled={changing} icon="bat"
      onChange={onChange} title="Gotham teması" value={gotham} />
  );
}

function registrationStageDetail(stage: RegistrationStage): string {
  switch (stage) {
    case "channels":
      return "Bildirim kanalları hazırlanıyor…";
    case "permission_check":
      return "Bildirim izni kontrol ediliyor…";
    case "permission_request":
      return "Bildirim izni isteniyor…";
    case "push_token":
      return "Bildirim bağlantısı hazırlanıyor…";
    case "device_registration":
      return "Cihaz bildirimlere bağlanıyor…";
    default:
      return "BTB maç ve karar bildirimlerini etkinleştir";
  }
}

function registrationErrorDetail(code: RegistrationErrorCode | undefined): string {
  switch (code) {
    case "PUSH_CHANNEL_SETUP_TIMEOUT":
      return "Bildirim kanalları zaman aşımına uğradı.";
    case "PUSH_CHANNEL_SETUP_FAILED":
      return "Bildirim kanalları hazırlanamadı.";
    case "PUSH_PERMISSION_CHECK_TIMEOUT":
      return "Bildirim izni kontrolü zaman aşımına uğradı.";
    case "PUSH_PERMISSION_CHECK_FAILED":
      return "Bildirim izni kontrol edilemedi.";
    case "PUSH_PERMISSION_REQUEST_FAILED":
      return "Bildirim izni istemi başarısız oldu.";
    case "PUSH_PERMISSION_TIMEOUT":
      return "Bildirim izni zaman aşımına uğradı.";
    case "PUSH_PERMISSION_DENIED":
      return "Bildirim izni verilmedi.";
    case "PUSH_TOKEN_TIMEOUT":
      return "Bildirim bağlantısı zaman aşımına uğradı.";
    case "PUSH_TOKEN_FAILED":
      return "Bildirim bağlantısı kurulamadı.";
    case "DEVICE_REGISTER_TIMEOUT":
      return "Cihaz kaydı zaman aşımına uğradı.";
    case "DEVICE_REGISTER_FAILED":
      return "Cihaz kaydı başarısız oldu.";
    case "REGISTRATION_WATCHDOG_TIMEOUT":
      return "Bildirim kaydı zaman aşımına uğradı.";
    default:
      return "Bilinmeyen hata.";
  }
}

export default function MoreScreen() {
  const router = useRouter();
  const jinx = useJinxPreferences();
  const listDensity = useListDensity();
  const systemReducedMotion = useReducedMotion();
  const registration = useRegistrationState();
  const breakpoint = useBreakpoint();
  const columns = isWeb && isAtLeast(breakpoint, "wide");
  const [updatingWidgets, setUpdatingWidgets] = useState(false);
  const [themeChanging, setThemeChanging] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [notificationMinimumOpen, setNotificationMinimumOpen] = useState(false);
  const [notificationMinimum, setNotificationMinimumState] =
    useState<SuperNotificationMinimum>(1);
  const [layoutFeedback, setLayoutFeedback] = useState<Partial<Record<ModuleLayoutSurface, LayoutFeedback>>>({});
  const updatingLayout = useRef(false);
  const auth = useAuth();
  const tutorial = useTutorial();
  const discovery = useDiscovery();

  useEffect(() => {
    getSuperNotificationMinimum()
      .then(setNotificationMinimumState)
      .catch(() => setNotificationMinimumState(1));
  }, []);

  const changeTheme = (dark: boolean) => {
    setThemeChanging(true);
    applyThemeMode(dark ? "dark" : "light")
      .catch((error: unknown) => {
        Alert.alert(
          "Tema değiştirilemedi",
          error instanceof Error ? error.message : "Bilinmeyen hata."
        );
        setThemeChanging(false);
      });
  };

  const changeStyle = (on: boolean) => {
    setThemeChanging(true);
    applyThemeStyle(on ? "gotham" : "classic")
      .catch((error: unknown) => {
        Alert.alert(
          "Tema değiştirilemedi",
          error instanceof Error ? error.message : "Bilinmeyen hata."
        );
        setThemeChanging(false);
      });
  };

  const changeNotificationMinimum = async (
    minimum: SuperNotificationMinimum
  ) => {
    try {
      await setSuperNotificationMinimum(minimum);
      setNotificationMinimumState(minimum);
      setNotificationMinimumOpen(false);
    } catch (error: unknown) {
      Alert.alert(
        "Bildirim tercihi kaydedilemedi",
        error instanceof Error ? error.message : "Bilinmeyen hata."
      );
    }
  };

  const registerNotifications = async () => {
    if (isPushRegistrationActive()) {
      return;
    }
    try {
      const result = await registerPushDevice();
      if (result.ok) {
        Alert.alert("Bildirimler hazır", "Bu cihaz BTB bildirimlerine kaydedildi.");
      } else {
        Alert.alert("Bildirim kaydı tamamlanamadı", registrationErrorDetail(result.code));
      }
    } catch (error) {
      Alert.alert(
        "Bildirim kaydı tamamlanamadı",
        error instanceof Error ? error.message : "Bilinmeyen hata."
      );
    }
  };

  const updateLayout = async (surface: ModuleLayoutSurface, label: string, undo?: LayoutSnapshot) => {
    if (updatingLayout.current) return;
    updatingLayout.current = true;
    try {
      if (undo) {
        await Promise.all([restoreModuleOrder(surface, undo.order, undo.customized), restoreModuleCollapse(surface, undo.collapsed)]);
        setLayoutFeedback((current) => ({ ...current, [surface]: { message: `${label} düzeni geri alındı.`, failed: false } }));
        if (isWeb) document.getElementById(`reset-${surface}`)?.focus();
      } else {
        await Promise.all([hydrateModuleLayouts(), hydrateModuleCollapse()]);
        const previous = { order: getModuleOrder(surface), customized: isModuleOrderCustomized(surface), collapsed: getCollapsedModules(surface) };
        await Promise.all([resetModuleOrder(surface), resetModuleCollapse(surface)]);
        const defaults = getCollapsedModules(surface);
        const changed = previous.customized || previous.collapsed.length !== defaults.length || previous.collapsed.some((id) => !defaults.includes(id));
        setLayoutFeedback((current) => {
          const snapshot = changed ? previous : current[surface]?.undo;
          return { ...current, [surface]: {
            message: changed ? `${label} varsayılan düzenine döndü.` : `${label} zaten varsayılan düzende.`,
            failed: false,
            ...(snapshot ? { undo: snapshot } : {})
          } };
        });
      }
    } catch {
      setLayoutFeedback((current) => ({ ...current, [surface]: { ...current[surface], message: "Düzen güncellenemedi. Tekrar deneyebilirsin.", failed: true } }));
    } finally {
      updatingLayout.current = false;
    }
  };

  const refreshWidgetPreview = async () => {
    setUpdatingWidgets(true);
    try {
      await seedWidgetPreview();
      const status = await getWidgetStatus();
      Alert.alert(
        "Widgetlar güncellendi",
        `Son Super: ${status.notificationWidgetCount} · Performans: ${status.performanceWidgetCount}`
      );
    } catch (error) {
      Alert.alert(
        "Widget güncellemesi tamamlanamadı",
        error instanceof Error ? error.message : "Bilinmeyen hata."
      );
    } finally {
      setUpdatingWidgets(false);
    }
  };

  return (
    <Screen brand eyebrow="BTB" title="Ayarlar ve yardım" wide={columns}>
      <View style={[styles.settings, columns && styles.settingsWide]}>
        <View style={styles.settingsColumn}>
          <SettingsSection title="Görünüm">
            <ThemeSwitchRow changing={themeChanging} onChange={changeTheme} />
            <StyleSwitchRow changing={themeChanging} onChange={changeStyle} />
            {gotham ? (
              <SettingsRow
                detail="Yaklaşık üç saniye, sessiz. Jinx gecenin dosyasını açar."
                icon="play-circle-outline"
                onPress={() => setReplayOpen(true)}
                title="Gotham açılışını izle"
              />
            ) : null}
            <SwitchRow
              detail="Canlı ve Super’in dar ekran listelerinde daha fazla kart gösterir."
              icon="view-agenda-outline"
              onChange={(compact) => listDensity.setDensity(compact ? "COMPACT" : "COMFORTABLE")}
              title="Kompakt liste görünümü"
              value={listDensity.density === "COMPACT"}
            />
          </SettingsSection>

          {!isWeb ? (
            <SettingsSection title="Bildirimler ve izinler">
              <SettingsRow
                detail={
                  registration.stage === "failed"
                    ? `Bildirim kaydı tamamlanamadı: ${registrationErrorDetail(registration.code)}`
                    : registration.stage === "complete" ? "Bu oturumda cihaz kaydı tamamlandı." : registrationStageDetail(registration.stage)
                }
                icon="bell-ring-outline"
                onPress={registerNotifications}
                disabled={isPushRegistrationActive()}
                title={registration.stage === "complete" ? "Bildirim kaydını yenile" : "Bildirimleri etkinleştir"}
              />
              <Pressable
                accessibilityLabel={`Super bildirim eşiği ${notificationMinimum} yıldız ve üzeri`}
                accessibilityRole="button"
                accessibilityState={{ expanded: notificationMinimumOpen }}
                aria-expanded={notificationMinimumOpen}
                onPress={() => setNotificationMinimumOpen((open) => !open)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <SettingsIcon color={colors.gold} icon="star-outline" />
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>Super bildirim eşiği</Text>
                  <Text style={styles.rowDetail}>
                    {notificationMinimum} yıldız ve üzeri Super kararları
                  </Text>
                </View>
                <MaterialCommunityIcons
                  color={colors.textSubtle}
                  name={notificationMinimumOpen ? "chevron-up" : "chevron-down"}
                  size={iconSizes.control}
                />
              </Pressable>
              {notificationMinimumOpen ? (
                <View accessibilityLabel="En az yıldız" accessibilityRole="radiogroup" style={styles.preferenceMenu}>
                  {superNotificationMinimumOptions.map((minimum) => {
                    const selected = minimum === notificationMinimum;
                    return (
                      <Pressable
                        accessibilityLabel={`${minimum} yıldız ve üzeri`}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        key={minimum}
                        onPress={() => changeNotificationMinimum(minimum)}
                        style={({ pressed }) => [
                          styles.preferenceOption,
                          selected && styles.preferenceOptionSelected,
                          pressed && styles.pressed
                        ]}
                      >
                        <Text
                          accessible={false}
                          style={[
                            styles.preferenceStars,
                            selected && styles.preferenceOptionTextSelected
                          ]}
                        >
                          {"★".repeat(minimum)}
                        </Text>
                        <Text
                          style={[
                            styles.preferenceOptionText,
                            selected && styles.preferenceOptionTextSelected
                          ]}
                        >
                          {minimum === 5 ? "5 yıldız" : `${minimum}+ yıldız`}
                        </Text>
                        {selected ? (
                          <MaterialCommunityIcons
                            color={colors.onAction}
                            name="check"
                            size={iconSizes.inline}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              <SettingsRow
                detail="Android/iOS uygulama izinlerini yönet"
                icon="cog-outline"
                onPress={() => Linking.openSettings()}
                title="Sistem ayarları"
              />
            </SettingsSection>
          ) : null}

          <SettingsSection title="Jinx">
            <SwitchRow
              detail="Ekran köşesindeki karakteri gösterir. Maç yorumu ve rehber ayrı çalışır."
              icon="eye-outline"
              onChange={(visible) => jinx.setHidden(!visible)}
              title="Jinx karakterini göster"
              value={!jinx.hidden}
            />
            <View style={styles.jinxPreference}>
              <View style={styles.jinxHead}>
                <JinxAvatar size={40} />
                <View style={styles.rowCopy}>
                  <Text accessibilityRole="header" aria-level={3} style={styles.rowTitle}>Jinx hareketi</Text>
                  <Text style={styles.rowDetail}>Canlı mod futbol sahneleri oynatır. Sakin mod hareketi azaltır.</Text>
                </View>
              </View>
              <SegmentedControl fill roomy wrap label="Jinx hareketi" onChange={jinx.setMode} options={jinxModes} value={jinx.mode} />
              {systemReducedMotion ? <Text style={styles.rowDetail}>Sistemde hareket azaltma açık. Dekoratif hareketler kapalı.</Text> : null}
              {jinx.saveFailed ? <Text accessibilityLiveRegion="polite" style={styles.rowDetail}>Tercih bu oturumda uygulanıyor, cihazda kaydedilemedi.</Text> : null}
            </View>
            <SwitchRow
              detail="Ara sıra kısa özellik ipuçları gösterir."
              icon="lightbulb-on-outline"
              onChange={(enabled) => discovery.setPace(enabled ? "NORMAL" : "QUIET")}
              title="Jinx ipuçları"
              value={discovery.pace !== "QUIET"}
            />
            <TutorialTarget id="more-tutorial-restart" radius={0}>
              <SettingsRow
                detail="Tamamlanan adımları sıfırlar ve rehberi baştan açar."
                icon="restart"
                onPress={() => {
                  tutorial.restart();
                  Alert.alert("Jinx rehberi baştan başladı", "Ekranları açtıkça kısa anlatımlar yeniden gösterilecek.");
                }}
                title="Jinx rehberini baştan başlat"
              />
            </TutorialTarget>
          </SettingsSection>
        </View>

        <View style={styles.settingsColumn}>
          <SettingsSection title="Ekran düzenleri">
            <Text style={styles.layoutHint}>Sıfırlama, bölümlerin sırasını ve açık ya da kapalı durumlarını varsayılana döndürür.</Text>
            {layouts.map(({ surface, label, icon }) => {
              const feedback = layoutFeedback[surface];
              return (
                <View key={surface}>
                  <SettingsRow
                    icon={icon}
                    nativeID={`reset-${surface}`}
                    onPress={() => { void updateLayout(surface, label); }}
                    title={`${label} düzenini sıfırla`}
                  />
                  {feedback ? (
                    <View style={styles.resetFeedback}>
                      <Text accessibilityLiveRegion="polite" role="status" style={[styles.feedbackText, feedback.failed && styles.feedbackError]}>{feedback.message}</Text>
                      {feedback.undo ? (
                        <Pressable accessibilityLabel={`${label} düzenini geri al`} accessibilityRole="button"
                          onPress={() => { void updateLayout(surface, label, feedback.undo); }}
                          style={({ pressed }) => [styles.undoButton, pressed && styles.pressed]}>
                          <Text style={styles.undoText}>Geri al</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </SettingsSection>

          {/* Karne and Bugün neler oldu (owner 2026-12-05): both surfaces reach them here. */}
          <SettingsSection title="Performans">
            <SettingsRow icon="chart-line" title="Karne"
              detail="Model başladığından beri birikimli net, yıldızların oranlara göre tutma payı, pazarlar, kuponlar ve Toto."
              onPress={() => router.push("/karne" as never)} />
            <SettingsRow icon="bell-outline" title="Bugün neler oldu"
              detail="Bugün yayımlanan kararlar, sonuçlar, kuponlar ve Toto tek akışta."
              onPress={() => router.push("/today" as never)} />
          </SettingsSection>

          {/* Jinx's AI (owner 2026-12-03, NXT-OBS-268): both surfaces reach it here. */}
          <SettingsSection title="Jinx yapay zekâ">
            <SettingsRow icon="chat-question-outline" title="Jinx'e sor"
              detail="Kararları, kuponları, Toto'yu ve canlı maçları sor; cevap uygulamadaki kayıtlardan gelir."
              onPress={() => router.push("/jinx" as never)} />
            <SettingsRow icon="shield-check-outline" title="Yapay zekâ nasıl çalışıyor"
              detail="Kullanılan modeller, günlük bütçe, kurallar ve her özelliğin sayaçları."
              onPress={() => router.push("/ai" as never)} />
          </SettingsSection>

          <SettingsSection title="Uyarlamalar">
            <SettingsRow icon="tune-variant" title="Sapma bantları"
              detail={isWeb ? "Maç yükleme ve tahmin bantlarının sayaç ve aktiflik ayarları." : "Bant ayarlarını gör. Düzenleme web’de yapılır."}
              onPress={() => router.push("/adaptations" as never)} />
          </SettingsSection>

          <SettingsSection title="Bağlantılar">
            <SettingsRow detail="Bilyoner uygulamasını veya web sitesini açar."
              icon="open-in-new" onPress={() => Linking.openURL("https://www.bilyoner.com/")} title="Bilyoner" />
          </SettingsSection>

          {designLabAvailable(runtimeConfig) || (__DEV__ && !isWeb) ? (
            <SettingsSection title="Geliştirme ve önizleme">
              {designLabAvailable(runtimeConfig) ? (
                <SettingsRow icon="palette-outline" title="Tasarım atölyesi"
                  detail="Ekranları ve Jinx görünümlerini örnek verilerle karşılaştır."
                  onPress={() => router.push("/design-lab" as never)} />
              ) : null}
              {__DEV__ && Platform.OS === "android" ? (
                <SettingsRow
                  detail={
                    updatingWidgets
                      ? "İki widget güncelleniyor…"
                      : "Son Super ve Performans widgetlarını test verisiyle yenile"
                  }
                  icon="widgets-outline"
                  onPress={refreshWidgetPreview}
                  title="Widget önizlemesini yenile"
                />
              ) : null}
              {__DEV__ && !isWeb ? (
                <SettingsRow
                  detail="Gizlendikten sonra Expo geliştirme araçlarını yeniden aç"
                  icon="tools"
                  onPress={() => {
                    openDeveloperMenu().catch((error: unknown) => {
                      Alert.alert(
                        "Geliştirici araçları açılamadı",
                        error instanceof Error ? error.message : "Bilinmeyen hata."
                      );
                    });
                  }}
                  title="Geliştirici araçları"
                />
              ) : null}
            </SettingsSection>
          ) : null}

          {!runtimeConfig.useMocks && !runtimeConfig.pilotAccessKey ? (
            <SettingsSection title="Oturum">
                <SettingsRow
                  detail={
                    isWeb
                      ? "Cloudflare Access oturumunu bu tarayıcıda kapat"
                      : "Bu cihazdaki güvenli oturum verisini temizle"
                  }
                  icon="logout"
                  onPress={() => {
                    unregisterPushDevice()
                      .catch(() => undefined)
                      .then(() => auth.signOut())
                      .catch((error: unknown) => {
                        Alert.alert(
                          "Oturum kapatılamadı",
                          error instanceof Error
                            ? error.message
                            : "Bilinmeyen hata."
                        );
                      });
                  }}
                  title="Oturumu kapat"
                />
            </SettingsSection>
          ) : null}
        </View>
      </View>
      <GothamOpeningReplay onClose={() => setReplayOpen(false)} visible={replayOpen} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  settings: { gap: spacing.xl },
  settingsWide: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xxl },
  settingsColumn: { flex: 1, minWidth: 0, gap: spacing.xl },
  section: { gap: spacing.sm },
  jinxPreference: {
    gap: spacing.md,
    backgroundColor: colors.backgroundElevated,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  jinxHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  sectionTitle: {
    color: colors.text,
    ...typeScale.identity,
    fontWeight: "800"
  },
  group: {
    borderRadius: radii.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.borderSoft
  },
  row: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.backgroundElevated,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  rowSingle: { minHeight: 60 },
  switchTrack: { width: 40, height: 22, justifyContent: "center", paddingHorizontal: 3, borderRadius: radii.round, backgroundColor: colors.surfaceStrong, borderWidth: 1, borderColor: colors.border },
  switchTrackOn: { backgroundColor: colors.actionFill, borderColor: colors.actionFill },
  switchThumb: { width: 14, height: 14, borderRadius: radii.round, backgroundColor: colors.textMuted },
  switchThumbOn: { alignSelf: "flex-end", backgroundColor: colors.onAction },
  pressed: {
    opacity: 0.7
  },
  hovered: { backgroundColor: colors.surface },
  focused: { outlineColor: semantic.intelligence, outlineOffset: -2, outlineStyle: "solid", outlineWidth: 2 },
  resetFeedback: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, backgroundColor: colors.surface },
  feedbackText: { flex: 1, minWidth: 0, color: colors.text, ...typeScale.bodyCompact },
  feedbackError: { color: semantic.warning },
  undoButton: { justifyContent: "center", minHeight: interaction.minTouchTarget, paddingHorizontal: spacing.sm },
  undoText: { ...typeScale.bodyCompact, color: semantic.intelligence, fontWeight: "800" },
  layoutHint: { color: colors.textMuted, ...typeScale.bodyCompact, padding: spacing.lg, backgroundColor: colors.surface },
  preferenceMenu: {
    padding: spacing.sm,
    gap: spacing.xs,
    backgroundColor: colors.surface
  },
  preferenceOption: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md
  },
  preferenceOptionSelected: {
    backgroundColor: colors.actionFill
  },
  preferenceStars: {
    width: 72,
    color: colors.gold,
    ...typeScale.label
  },
  preferenceOptionText: {
    flex: 1,
    color: colors.textMuted,
    ...typeScale.bodyCompact
  },
  preferenceOptionTextSelected: {
    color: colors.onAction
  },
  rowIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    backgroundColor: colors.surfaceStrong
  },
  rowCopy: {
    flex: 1,
    minWidth: 0
  },
  rowTitle: {
    color: colors.text,
    ...typeScale.identity,
    fontWeight: "700"
  },
  rowDetail: {
    color: colors.textSubtle,
    ...typeScale.bodyCompact,
    marginTop: spacing.xs
  }
});
