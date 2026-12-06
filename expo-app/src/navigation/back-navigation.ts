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
): "/" | "/live" | "/super" | "/toto" | "/more" | "/daily-coupons" | `/toto/${number}/${number}` {
  if (
    pathname.startsWith("/match/") &&
    rootTabPaths.has(origin)
  ) {
    return origin as "/" | "/live" | "/super" | "/toto" | "/more";
  }
  if (pathname.startsWith("/super/")) return "/super";
  if (pathname.startsWith("/coupon-match/")) return origin === "/" ? "/" : "/daily-coupons";
  if (pathname.startsWith("/toto/")) {
    const pick = /^\/toto\/([1-9]\d*)\/([1-9]\d*)\/match\/[^/]+$/.exec(pathname);
    if (pick) return `/toto/${Number(pick[1])}/${Number(pick[2])}`;
    return "/toto";
  }
  if (pathname === "/design-lab" || pathname === "/adaptations" || pathname === "/jinx" || pathname === "/ai") return "/more";
  return "/";
}
