import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

const NAMES = [['surface', null], ['title', '[data-morph-part="title"]'], ['score', '[data-morph-part="score"]']];
const motionAllowed = () => {
  let preference = true;
  try { preference = JSON.parse(localStorage.getItem('drl_settings') || '{}').pageAnim !== false; } catch { /* default on */ }
  return preference && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.querySelector('[data-buddy-motion]')?.dataset.buddyMotion !== 'off';
};
function nameParts(root, cleanups) {
  if (!root) return;
  for (const [part, selector] of NAMES) {
    const node = selector ? root.querySelector(selector) : root;
    if (!node) continue;
    const previous = node.style.viewTransitionName;
    node.style.viewTransitionName = `activity-morph-${part}`;
    cleanups.push(() => { node.style.viewTransitionName = previous; });
  }
}

/** One selected card shares its surface, title and score with the detail view.
 * No data fetching/writes here. Commit runs once, with layout/focus/scroll
 * restoration inside React's layout effect before the destination is captured. */
export default function useActivityMorph() {
  const active = useRef(null);
  const mounted = useRef(true);
  const busy = () => !!active.current;
  const stop = () => {
    const task = active.current;
    if (!task) return;
    if (task.transition) {
      task.transition.skipTransition();
      // skipTransition still runs its DOM update. Keep the re-entry lock until
      // finished, unless unmounting (then the mounted guard suppresses it).
      if (!mounted.current) task.finish();
      return;
    }
    task.animation?.cancel(); task.finish();
  };
  useEffect(() => {
    mounted.current = true;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const preference = () => { if (!motionAllowed()) stop(); };
    const escape = e => { if (e.key === 'Escape') stop(); };
    const resized = () => stop();
    media.addEventListener('change', preference);
    window.addEventListener('settings:changed', preference);
    window.addEventListener('keydown', escape);
    window.addEventListener('resize', resized);
    return () => {
      mounted.current = false; stop();
      media.removeEventListener('change', preference);
      window.removeEventListener('settings:changed', preference);
      window.removeEventListener('keydown', escape);
      window.removeEventListener('resize', resized);
    };
  }, []);

  const run = (commit, { from, to, direction = 'open' }) => {
    if (busy() || !mounted.current) return false;
    if (!motionAllowed() || !from) { commit(); return true; }
    const cleanups = [];
    const task = { transition: null, animation: null, finish: () => {
      if (active.current !== task) return;
      cleanups.splice(0).forEach(cleanup => cleanup());
      document.documentElement.removeAttribute('data-activity-morph');
      active.current = null;
    } };
    active.current = task;
    document.documentElement.dataset.activityMorph = direction;
    let committed = false;
    const update = () => {
      if (committed || !mounted.current) return;
      committed = true;
      flushSync(commit);
    };
    if (typeof document.startViewTransition === 'function') {
      nameParts(from, cleanups);
      try {
        task.transition = document.startViewTransition(() => {
          update();
          if (active.current === task) nameParts(to(), cleanups);
        });
        // A skipped snapshot is not a failed navigation; suppress the browser's
        // ready rejection while still waiting for its single DOM update.
        task.transition.ready.catch(() => {});
        task.transition.finished.catch(() => {}).finally(task.finish);
      } catch {
        update(); task.finish();
      }
      return true;
    }
    // Geometry fallback for browsers without native shared-element snapshots.
    // A noninteractive visual clone expands/contracts, then reveals the real UI.
    try {
      const start = from.getBoundingClientRect();
      const clone = from.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true'); clone.inert = true;
      clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      clone.querySelectorAll('dialog').forEach(node => node.remove());
      const computed = getComputedStyle(from);
      clone.classList.add('activity-morph-fallback');
      Object.assign(clone.style, {
        position: 'fixed', top: `${start.top}px`, left: `${start.left}px`,
        width: `${start.width}px`, height: `${start.height}px`, margin: '0',
        background: computed.backgroundColor, color: computed.color,
        border: computed.border, borderRadius: computed.borderRadius,
        pointerEvents: 'none', overflow: 'hidden', zIndex: '110',
      });
      const overlay = document.createElement('div');
      overlay.className = 'ocean-app warehouse-page activity-morph-overlay';
      overlay.setAttribute('aria-hidden', 'true'); overlay.inert = true;
      overlay.appendChild(clone); document.body.appendChild(overlay);
      cleanups.push(() => overlay.remove());
      update();
      const destination = to();
      if (!destination || active.current !== task) { task.finish(); return true; }
      const end = destination.getBoundingClientRect();
      task.animation = clone.animate([
        { top: `${start.top}px`, left: `${start.left}px`, width: `${start.width}px`, height: `${start.height}px`, opacity: 1 },
        { top: `${end.top}px`, left: `${end.left}px`, width: `${end.width}px`, height: `${end.height}px`, opacity: 0 },
      ], { duration: 420, easing: 'cubic-bezier(.22,.8,.25,1)', fill: 'both' });
      task.animation.finished.catch(() => {}).finally(task.finish);
    } catch { update(); task.finish(); }
    return true;
  };
  return { run, busy };
}
