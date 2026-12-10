/* The launch ground before the bundle loads, from the saved BTB style and print (same-origin script, CSP script-src 'self'). */
try {
  if (localStorage.getItem("btb-mobile-next-style-v1") === "gotham") {
    document.documentElement.className = localStorage.getItem("btb-mobile-next-theme-v1") === "light" ? "btb-gotham btb-day" : "btb-gotham";
  }
} catch (_error) { /* storage blocked: keep the accepted night ground */ }
