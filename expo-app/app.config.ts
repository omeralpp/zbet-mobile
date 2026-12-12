import type { ExpoConfig, ConfigContext } from "expo/config";
import { withAppBuildGradle } from "expo/config-plugins";
import {
  btbAdaptiveIconBackground,
  btbAdaptiveIconForegroundPath,
  btbAdaptiveIconMonochromePath,
  btbBrandColors,
  btbCompactMarkPath,
  btbLaunchMarkSize
} from "./src/theme/brand.ts";
import {
  productionOAuthRedirectUri,
  resolveMobileAuthMode,
  validateNoPublicOAuthSecrets,
  validateOAuthPublicConfiguration
} from "./src/config/auth-mode.ts";
import { resolveMobileIntelligenceMode, resolveTeamFormMode, resolveMatchPathMode } from "./src/config/mobile-intelligence.ts";

const previewPackage = "com.btb.mobile.next";

export default function resolveAppConfig({
  config
}: ConfigContext): ExpoConfig {
  const googleServicesFile = process.env.BTB_GOOGLE_SERVICES_FILE;
  // The browser build served at app.surklase.com. Its API is the same origin,
  // Cloudflare Access authenticates the owner, and resolveMobileAuthMode
  // refuses any pilot key because a web bundle is public.
  const webBuild = process.env.BTB_WEB_BUILD === "1";
  const pilotAccessKey =
    process.env.EXPO_PUBLIC_MOBILE_PILOT_KEY?.trim() ?? "";
  const useMocks = process.env.EXPO_PUBLIC_USE_MOCKS !== "false";
  // M15 Mobile Intelligence Foundation surfaces.
  //
  // Off, fixture-backed, or BFF-backed. Declared here rather than inferred at
  // runtime so a build always states where these numbers came from.
  const mobileIntelligence = resolveMobileIntelligenceMode({
    useMocks,
    configured: process.env.EXPO_PUBLIC_MOBILE_INTELLIGENCE
  });
  const teamFormIntelligence = resolveTeamFormMode({
    useMocks,
    inherited: mobileIntelligence,
    configured: process.env.EXPO_PUBLIC_TEAM_FORM_INTELLIGENCE
  });
  const matchPathIntelligence = resolveMatchPathMode({
    useMocks,
    inherited: mobileIntelligence,
    configured: process.env.EXPO_PUBLIC_MATCH_PATH_INTELLIGENCE
  });
  const mobileAuthMode = resolveMobileAuthMode({
    useMocks,
    configuredMode: process.env.EXPO_PUBLIC_MOBILE_AUTH_MODE,
    pilotAccessKey,
    webBuild
  });
  const usesPilotAccess = mobileAuthMode === "pilot";
  const usesOAuth = mobileAuthMode === "oauth";
  const oauthScopes =
    process.env.EXPO_PUBLIC_AUTH_SCOPES ??
    "openid offline_access mobile.read mobile.device.write";
  const oauthPublicConfiguration = {
    clientId: process.env.EXPO_PUBLIC_AUTH_CLIENT_ID ?? "",
    issuer: process.env.EXPO_PUBLIC_AUTH_ISSUER ?? "",
    authorizationEndpoint:
      process.env.EXPO_PUBLIC_AUTH_AUTHORIZATION_ENDPOINT ?? "",
    tokenEndpoint: process.env.EXPO_PUBLIC_AUTH_TOKEN_ENDPOINT ?? "",
    revocationEndpoint:
      process.env.EXPO_PUBLIC_AUTH_REVOCATION_ENDPOINT ?? "",
    endSessionEndpoint:
      process.env.EXPO_PUBLIC_AUTH_END_SESSION_ENDPOINT ?? "",
    redirectUri:
      process.env.EXPO_PUBLIC_AUTH_REDIRECT_URI ??
      productionOAuthRedirectUri,
    scopes: oauthScopes
  };

  if (usesOAuth) {
    validateNoPublicOAuthSecrets(process.env);
    validateOAuthPublicConfiguration(oauthPublicConfiguration);
  }

  const appConfig: ExpoConfig = {
  ...config,
  name: "BTB Mobile Next",
  slug: "btb-mobile-next",
  version: "0.1.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  scheme: "btbmobile",
  icon: btbCompactMarkPath,
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-status-bar",
    // Bundled type (src/theme/typography.ts). XML font families give Android
    // one family name per typeface that resolves `fontWeight` to the right
    // file; the web build registers the same names itself (fonts.web.ts).
    [
      "expo-font",
      {
        android: {
          fonts: [
            {
              fontFamily: "Manrope",
              fontDefinitions: [
                { path: "./assets/fonts/Manrope-Regular.ttf", weight: 400 },
                { path: "./assets/fonts/Manrope-Medium.ttf", weight: 500 },
                { path: "./assets/fonts/Manrope-Bold.ttf", weight: 700 },
                { path: "./assets/fonts/Manrope-ExtraBold.ttf", weight: 800 }
              ]
            },
            {
              fontFamily: "BarlowCondensed",
              fontDefinitions: [
                { path: "./assets/fonts/BarlowCondensed-Medium.ttf", weight: 500 },
                { path: "./assets/fonts/BarlowCondensed-Bold.ttf", weight: 700 },
                { path: "./assets/fonts/BarlowCondensed-ExtraBold.ttf", weight: 800 }
              ]
            }
          ]
        }
      }
    ],
    [
      "expo-notifications",
      {
        color: "#1597E5",
        sounds: [
          "./assets/sounds/btb_super_goal.wav",
          "./assets/sounds/btb_referee_whistle.wav"
        ]
      }
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: btbBrandColors.night,
        image: btbCompactMarkPath,
        imageWidth: btbLaunchMarkSize
      }
    ]
  ],
  android: {
    package: previewPackage,
    adaptiveIcon: {
      foregroundImage: btbAdaptiveIconForegroundPath,
      monochromeImage: btbAdaptiveIconMonochromePath,
      backgroundColor: btbAdaptiveIconBackground
    },
    ...(googleServicesFile ? { googleServicesFile } : {}),
    predictiveBackGestureEnabled: false,
    permissions: ["android.permission.POST_NOTIFICATIONS"],
    intentFilters: usesPilotAccess
      ? []
      : [
          {
            action: "VIEW",
            autoVerify: true,
            data: [
              {
                scheme: "https",
                host: "api.surklase.com",
                pathPrefix: "/auth/callback"
              }
            ],
            category: ["BROWSABLE", "DEFAULT"]
          },
          {
            action: "VIEW",
            autoVerify: false,
            data: [
              {
                scheme: "btbmobile"
              }
            ],
            category: ["BROWSABLE", "DEFAULT"]
          }
        ]
  },
  ios: {
    bundleIdentifier: previewPackage,
    supportsTablet: true
  },
  web: {
    bundler: "metro",
    output: "single",
    favicon: btbCompactMarkPath,
    name: "BTB",
    shortName: "BTB",
    lang: "tr",
    backgroundColor: btbBrandColors.night,
    themeColor: "#030B16"
  },
  experiments: {
    typedRoutes: true
  },
  extra: {
    // Empty in a web build: requests stay relative to the page's own origin.
    mobileApiUrl: webBuild ? "" : process.env.EXPO_PUBLIC_MOBILE_API_URL ?? "",
    authMode: mobileAuthMode,
    pilotAccessKey: usesPilotAccess ? pilotAccessKey : "",
    useMocks,
    mobileIntelligence,
    teamFormIntelligence,
    matchPathIntelligence,
    authClientId: usesOAuth ? oauthPublicConfiguration.clientId : "",
    authIssuer: usesOAuth ? oauthPublicConfiguration.issuer : "",
    authAuthorizationEndpoint:
      usesOAuth ? oauthPublicConfiguration.authorizationEndpoint : "",
    authTokenEndpoint: usesOAuth ? oauthPublicConfiguration.tokenEndpoint : "",
    authRedirectUri:
      usesOAuth ? oauthPublicConfiguration.redirectUri : "",
    authRevocationEndpoint:
      !usesOAuth
        ? ""
        : process.env.EXPO_PUBLIC_AUTH_REVOCATION_ENDPOINT ?? "",
    authEndSessionEndpoint:
      !usesOAuth
        ? ""
        : process.env.EXPO_PUBLIC_AUTH_END_SESSION_ENDPOINT ?? "",
    authScopes:
      !usesOAuth
        ? ""
        : oauthScopes
  }
  };

  if (webBuild || process.platform !== "win32") return appConfig;

  return withAppBuildGradle(appConfig, (android) => {
    const argument = "-DCMAKE_OBJECT_PATH_MAX=250";
    const defaultConfig = /^([ \t]*)defaultConfig \{/m;
    const { contents } = android.modResults;
    if (contents.includes(argument)) return android;
    if (android.modResults.language !== "groovy" || !defaultConfig.test(contents)) {
      throw new Error("Could not configure the Windows Android CMake object path limit.");
    }
    // React Native's generated C++ paths can exceed Ninja's Windows path limit.
    android.modResults.contents = contents.replace(defaultConfig, (line: string, indent: string) => [
      line,
      `${indent}    externalNativeBuild {`,
      `${indent}        cmake {`,
      `${indent}            arguments "${argument}"`,
      `${indent}        }`,
      `${indent}    }`
    ].join("\n"));
    return android;
  });
}
