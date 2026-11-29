export type EntryAuthMode = "preview" | "pilot" | "oauth" | "edge";

export type ImmediateAuthStatus =
  | "preview"
  | "authenticated"
  | "unauthenticated"
  | null;

export type AuthEntryPresentation = {
  description: string;
  buttonText: string;
};

export function resolveImmediateAuthStatus(
  authMode: EntryAuthMode
): ImmediateAuthStatus {
  if (authMode === "preview") {
    return "preview";
  }
  if (authMode === "pilot") {
    // The pilot key still authorizes every API request. The former entry
    // button only opened the app shell; it did not establish an identity.
    return "authenticated";
  }
  // Cloudflare Access has already authenticated the owner before the page
  // loaded; there is no in-app sign-in step to show.
  if (authMode === "edge") {
    return "authenticated";
  }
  return null;
}

export function resolveAuthEntryPresentation(
  authMode: EntryAuthMode
): AuthEntryPresentation {
  if (authMode === "pilot") {
    return {
      description: "Bu pilot sürüm kullanıcı adı veya parola istemez.",
      buttonText: "Pilot uygulamasına gir"
    };
  }

  return {
    description: "Kurumsal giriş tarayıcıda açılır. Doğrulama bitince BTB’ye dönersin.",
    buttonText: "Güvenli giriş yap"
  };
}
