/**
 * The script the Android in-app Bilyoner screen injects into bilyoner.com
 * (owner 2026-12-01). It is the desktop extension's page logic adapted to
 * Bilyoner's mobile site: it empties the betslip, adds each Daily Coupon leg
 * by its Bilyoner odd id and reports every step to the app. It never plays:
 * safeClick clicks only an odd, the betslip bar, the betslip bin, the bin's
 * "SİL" confirm and the theme notice's "Anladım", and refuses any play,
 * confirm or payment control first. Kept as text because Hermes does not keep
 * function source; bilyoner-fill-script.test.ts guards it statically and runs
 * it against a scripted page.
 */
const FILL_SCRIPT = String.raw`(function () {
  var legs = __BTB_LEGS__;
  function post(message) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(message)); } catch (error) { /* not in the app */ }
  }
  if (location.hostname !== "www.bilyoner.com") { post({ type: "done", state: "FAILED", reason: "PAGE_NOT_READY", legs: [] }); return; }
  if (window.__btbFillRunning) { return; }
  window.__btbFillRunning = true;
  var sleep = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); };
  var lower = function (value) { return String(value || "").trim().toLocaleLowerCase("tr-TR"); };
  // Bilyoner's mobile betslip is position: fixed, so offsetParent is null even when it is open.
  var shown = function (element) { return Boolean(element) && element.getClientRects().length > 0; };

  function safeClick(element, kind) {
    var text = lower(element.innerText || element.textContent);
    for (var node = element; node; node = node.parentElement) {
      if (/play-button/.test(String(node.className || ""))) { throw new Error("REFUSED_PLAY_CONTROL"); }
    }
    if (/oyna|onayla|ödeme|para yat/.test(text)) { throw new Error("REFUSED_PLAY_CONTROL"); }
    var modal = element.closest(".ReactModal__Content");
    var allowed =
      (kind === "odd" && element.matches(".odd") && !element.closest(".betslip")) ||
      (kind === "bar" && element.matches(".sticky-navigation__betslip")) ||
      (kind === "bin" && element.matches(".betslip__header__delete")) ||
      (kind === "confirmClear" && element.matches("button") && text === "sil" && modal &&
        /tüm maçları silmek/.test(lower(modal.innerText))) ||
      (kind === "dismissTheme" && element.matches("button") && text === "anladım" &&
        element.closest(".theme-auto-dark-popup__content"));
    if (!allowed) { throw new Error("REFUSED_CONTROL"); }
    element.click();
  }

  function oddId(element) {
    var key = Object.keys(element).find(function (name) {
      return name.indexOf("__reactInternalInstance") === 0 || name.indexOf("__reactFiber") === 0;
    });
    var fiber = key ? element[key] : null;
    for (var depth = 0; depth < 5 && fiber; depth += 1) {
      if (fiber.memoizedProps && fiber.memoizedProps.odd) { return fiber.memoizedProps.odd.id; }
      fiber = fiber.return;
    }
    return null;
  }

  function findOdd(id) {
    var odds = document.querySelectorAll(".odd");
    for (var index = 0; index < odds.length; index += 1) {
      if (oddId(odds[index]) === id) {
        var element = odds[index];
        var price = String((element.querySelector(".odd__value") || {}).textContent || "").trim().replace(",", ".");
        return {
          element: element,
          active: /--active\b/.test(String(element.className)),
          suspended: /suspend|lock|disabled|passive/i.test(String(element.className)) || !price || price === "-",
          price: /^\d{1,4}(?:\.\d{1,2})?$/.test(price) ? price : null
        };
      }
    }
    return null;
  }

  function selections() {
    var slip = document.querySelector(".betslip");
    if (shown(slip)) { return slip.querySelectorAll(".betslip-row__delete").length; }
    var bar = document.querySelector(".sticky-navigation__betslip--top");
    var match = bar ? /(\d+)\s*Maç/.exec(bar.innerText || "") : null;
    return match ? Number(match[1]) : 0;
  }

  // Signed out, the mobile header carries "Giriş Yap" (a.btn-login); an open
  // full-screen betslip can hide it, so presence counts, not visibility.
  function signedIn() {
    return document.querySelector('a.btn-login, a[href="/giris-yap"]') === null;
  }

  async function openSlip() {
    var slip = document.querySelector(".betslip");
    if (shown(slip)) { return true; }
    var bar = document.querySelector(".sticky-navigation__betslip");
    if (!bar) { return false; }
    safeClick(bar, "bar");
    for (var tries = 0; tries < 20; tries += 1) {
      await sleep(150);
      slip = document.querySelector(".betslip");
      if (shown(slip)) { return true; }
    }
    return false;
  }

  async function clear() {
    if (selections() === 0) { return true; }
    document.querySelectorAll(".theme-auto-dark-popup__content button").forEach(function (button) {
      if (String(button.innerText).trim() === "Anladım") { safeClick(button, "dismissTheme"); }
    });
    if (!(await openSlip())) { return false; }
    var bin = document.querySelector(".betslip__header__delete");
    if (!bin) { return false; }
    safeClick(bin, "bin");
    for (var tries = 0; tries < 20; tries += 1) {
      await sleep(150);
      var confirm = Array.prototype.find.call(document.querySelectorAll(".ReactModal__Content button"), function (button) {
        return String(button.innerText).trim().toLocaleUpperCase("tr-TR") === "SİL";
      });
      if (confirm) { safeClick(confirm, "confirmClear"); break; }
    }
    for (var wait = 0; wait < 20 && selections() > 0; wait += 1) { await sleep(150); }
    return selections() === 0;
  }

  // Added once the odd shows active or the betslip gained a selection.
  async function waitAdded(id, before) {
    for (var check = 0; check < 40; check += 1) {
      await sleep(150);
      var again = findOdd(id);
      if ((again && again.active) || selections() > before) { return true; }
    }
    return false;
  }

  async function add(leg) {
    var path = "/mac-karti/futbol/" + leg.bilyonerOddId.split(":")[0] + "/oranlar";
    if (location.pathname.indexOf(path) !== 0) {
      history.pushState({}, "", path + (leg.live ? "" : "?isprematch=true"));
      dispatchEvent(new PopStateEvent("popstate"));
    }
    var found = null;
    for (var tries = 0; tries < 75 && !found; tries += 1) { await sleep(200); found = findOdd(leg.bilyonerOddId); }
    if (!found) { return { bilyonerOddId: leg.bilyonerOddId, status: "NOT_FOUND", observedOdds: null }; }
    // A slow phone can still be swapping the previous match's markets for
    // this one; clicking that outgoing element does nothing. Let it settle and
    // use the element the page shows now.
    await sleep(600);
    found = findOdd(leg.bilyonerOddId) || found;
    var changed = found.price !== null && Math.abs(Number(found.price) - Number(leg.odds)) >= 0.005;
    if (found.active) { return { bilyonerOddId: leg.bilyonerOddId, status: changed ? "ODDS_CHANGED" : "ALREADY_ADDED", observedOdds: found.price }; }
    if (found.suspended) { return { bilyonerOddId: leg.bilyonerOddId, status: "SUSPENDED", observedOdds: found.price }; }
    var before = selections();
    safeClick(found.element, "odd");
    if (await waitAdded(leg.bilyonerOddId, before)) {
      return { bilyonerOddId: leg.bilyonerOddId, status: changed ? "ODDS_CHANGED" : "ADDED", observedOdds: found.price };
    }
    // One retry, and only when the odd is provably still off and the betslip
    // did not grow: a click on an active odd would take it off again.
    var retry = findOdd(leg.bilyonerOddId);
    if (retry && !retry.active && !retry.suspended && selections() === before) {
      safeClick(retry.element, "odd");
      if (await waitAdded(leg.bilyonerOddId, before)) {
        return { bilyonerOddId: leg.bilyonerOddId, status: changed ? "ODDS_CHANGED" : "ADDED", observedOdds: found.price };
      }
    }
    return { bilyonerOddId: leg.bilyonerOddId, status: "FAILED", observedOdds: found.price };
  }

  (async function run() {
    var results = [];
    var reason = "";
    try {
      var ready = false;
      for (var tries = 0; tries < 60 && !ready; tries += 1) {
        ready = Boolean(document.querySelector(".odd") || document.querySelector(".sticky-navigation__betslip"));
        if (!ready) { await sleep(250); }
      }
      if (!ready) { post({ type: "done", state: "FAILED", reason: "PAGE_NOT_READY", legs: results }); return; }
      reason = signedIn() ? "" : "NOT_SIGNED_IN";
      if (!(await clear())) { post({ type: "done", state: "FAILED", reason: "BETSLIP_NOT_CLEARED", legs: results }); return; }
      for (var index = 0; index < legs.length; index += 1) {
        var result;
        try { result = await add(legs[index]); } catch (error) {
          result = { bilyonerOddId: legs[index].bilyonerOddId, status: "FAILED", observedOdds: null };
        }
        results.push(result);
        post({ type: "progress", reason: reason, legs: results });
      }
      var added = results.filter(function (row) {
        return row.status === "ADDED" || row.status === "ALREADY_ADDED" || row.status === "ODDS_CHANGED";
      }).length;
      // The header's "Giriş Yap" can render after the odds; check again at the end.
      if (!signedIn()) { reason = "NOT_SIGNED_IN"; }
      await openSlip();
      post({ type: "done", state: added === legs.length ? "READY" : added > 0 ? "PARTIAL" : "FAILED", reason: reason, legs: results });
    } catch (error) {
      post({ type: "done", state: "FAILED", reason: "AGENT_ERROR", legs: results });
    } finally {
      window.__btbFillRunning = false;
    }
  })();
})();
true;`;

/** `live` opens the match's live card (Super) instead of its pre-match card. */
export type InAppFillLeg = { bilyonerOddId: string; odds: number; live?: boolean | undefined };

/** The fill script for these legs; the legs are the only data it carries. */
export function buildBilyonerFillScript(legs: readonly InAppFillLeg[]): string {
  const payload = JSON.stringify(legs.map(({ bilyonerOddId, odds, live }) => ({ bilyonerOddId, odds, live: live === true })))
    .replace(/</g, "\\u003c");
  return FILL_SCRIPT.replace("__BTB_LEGS__", payload);
}

/** Only Bilyoner's own pages open inside the in-app screen. */
export function isBilyonerPage(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && (parsed.hostname === "www.bilyoner.com" || parsed.hostname.endsWith(".bilyoner.com"));
  } catch {
    return false;
  }
}

export const BILYONER_FILL_START_URL = "https://www.bilyoner.com/iddaa";
