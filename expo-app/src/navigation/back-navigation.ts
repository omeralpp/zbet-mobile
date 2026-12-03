const rootTabPaths = new Set(["/", "/live", "/super", "/toto", "/more"]);

export type AndroidBackAction = "back" | "home" | "confirm-exit";

export function resolveAndroidBackAction(
  pathname: string,
  canGoBack: boolean
): AndroidBackAction {
  if (rootTabPaths.has(pathname) && pathname !== "/") {
    return "home";
  }

  if (canGoBack) {
    return "back";
  }

  if (pathname !== "/" && pathname !== "/sign-in") {
    return "home";
  }

  return "confirm-exit";
}

export function detailFallbackPath(
  pathname: string,
  origin: string
): "/" | "/live" | "/super" | "/toto" | "/more" | "/daily-coupons" {
  if (
    pathname.startsWith("/match/") &&
    rootTabPaths.has(origin)
  ) {
    return origin as "/" | "/live" | "/super" | "/toto" | "/more";
  }
  if (pathname.startsWith("/super/")) return "/super";
  if (pathname.startsWith("/coupon-match/")) return origin === "/" ? "/" : "/daily-coupons";
  if (pathname.startsWith("/toto/")) {
    return "/toto";
  }
  if (pathname === "/design-lab" || pathname === "/adaptations" || pathname === "/jinx" || pathname === "/ai") return "/more";
  return "/";
}
