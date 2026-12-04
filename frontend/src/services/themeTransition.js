// CSS animations belong to transient snapshots, never to the document root.
// This prevents a finished circular mask from affecting later theme changes.
let active = null;
let generation = 0;
export function revealTheme(apply, origin, nextTheme) {
  const root = document.documentElement;
  const version = ++generation;
  active?.skipTransition();
  active = null;
  const clear = () => {
    root.classList.remove("theme-reveal");
    delete root.dataset.themeReveal;
    ["--theme-reveal-x", "--theme-reveal-y", "--theme-reveal-radius"].forEach(p => root.style.removeProperty(p));
  };
  clear();
  // Clean up masks from the previous implementation in an already open tab.
  root.getAnimations().filter(a => a.effect?.pseudoElement?.includes("view-transition") && a.constructor.name !== "CSSAnimation").forEach(a => a.cancel());
  const commit = () => { if (version === generation) apply(); };
  if (document.querySelector('[data-buddy-motion="off"]') || !origin || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof document.startViewTransition !== "function") {
    commit(); return;
  }
  const x = Math.max(0, Math.min(innerWidth, origin.x));
  const y = Math.max(0, Math.min(innerHeight, origin.y));
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 2;
  root.style.setProperty("--theme-reveal-x", `${x}px`);
  root.style.setProperty("--theme-reveal-y", `${y}px`);
  root.style.setProperty("--theme-reveal-radius", `${radius}px`);
  root.dataset.themeReveal = nextTheme === "dark" ? "dark" : "light";
  root.classList.add("theme-reveal");
  let transition;
  try { transition = document.startViewTransition(commit); }
  catch { clear(); commit(); return; }
  active = transition;
  const watchdog = setTimeout(() => transition.skipTransition(), 1200);
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).finally(() => {
    clearTimeout(watchdog);
    if (version === generation) { active = null; clear(); }
  });
}
