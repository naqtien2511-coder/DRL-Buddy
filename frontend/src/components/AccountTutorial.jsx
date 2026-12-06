import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { tutorialPosition } from './tutorialPosition.mjs';
import { accountTutorialSteps } from './accountTutorialSteps.mjs';

/** Opt-in, view-only walkthrough. Native modal keeps focus in its real controls;
 * the highlighted underlying form is inert until Skip/Finish. No auth/write API. */
export default function AccountTutorial({ step, onStep, onClose, signedIn }) {
  const dialog = useRef(null), panel = useRef(null);
  const [googleStatus, setGoogleStatus] = useState('loading');
  const [rect, setRect] = useState(null);
  const [placement, setPlacement] = useState(null);
  const steps = accountTutorialSteps({ signedIn, googleStatus });
  const descriptor = steps[step];
  const close = () => { dialog.current?.close(); onClose(); };
  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    return () => { modal.close(); };
  }, []);
  useLayoutEffect(() => {
    let frame = 0, lastTarget = null;
    setRect(null);
    const measure = () => {
      frame = 0;
      const status = document.querySelector('[data-tutorial="auth-card"]')?.dataset.googleReady;
      if (status) setGoogleStatus(previous => previous === status ? previous : status);
      const target = document.querySelector(descriptor.target);
      if (!target || !target.getBoundingClientRect().height) {
        setRect(null);
        const width=Math.min(370,innerWidth-24),height=panel.current?.offsetHeight || 330;
        setPlacement({panel:{left:(innerWidth-width)/2,top:Math.max(12,(innerHeight-height)/2),width},arrow:null,side:'fallback'});
        return;
      }
      let box = target.getBoundingClientRect();
      if ((lastTarget !== target && step !== 0) || box.top < 6 || box.top > innerHeight - 70) {
        window.scrollTo({ top: Math.max(0, scrollY + box.top - (step === 0 ? 12 : 28)), behavior: 'instant' });
        box = target.getBoundingClientRect();
      }
      lastTarget = target;
      let next = tutorialPosition(box,{width:Math.min(370,innerWidth-24),height:panel.current?.offsetHeight || 330},{width:innerWidth,height:innerHeight},step === 0 ? 'bottom' : 'right');
      // A responsive reflow (including taller saved-data guidance) can leave
      // the target between the viewport middle and the caption, with no room
      // for a spotlight. Bring it back above the caption before measuring.
      if (!next.rect && step !== 0) {
        window.scrollTo({top:Math.max(0,scrollY+box.top-28),behavior:'instant'});
        box=target.getBoundingClientRect();
        next=tutorialPosition(box,{width:Math.min(370,innerWidth-24),height:panel.current?.offsetHeight || 330},{width:innerWidth,height:innerHeight},'right');
      }
      setRect(previous => JSON.stringify(previous) === JSON.stringify(next.rect) ? previous : next.rect);
      setPlacement(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);

    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    // Auth config and tab content can arrive after Account mounts. Observe only
    // child changes and the explicit ready attribute, not ring/style mutations.
    const observer = new MutationObserver(schedule);
    observer.observe(document.querySelector('main'), { subtree: true, childList: true, attributes: true, attributeFilter: ['data-google-ready'] });
    const resize = new ResizeObserver(schedule);
    if (panel.current) resize.observe(panel.current);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    schedule();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); window.removeEventListener('resize', schedule); window.removeEventListener('scroll', schedule); };
  }, [step, descriptor.target]);
  const move = direction => { const next = step + direction; if (next >= 0 && next < steps.length) onStep(next); else if (next === steps.length) close(); };
  return <dialog ref={dialog} className="account-tutorial" aria-labelledby="account-tutorial-title" aria-describedby="account-tutorial-description" onCancel={event => { event.preventDefault(); close(); }} onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (event.key === 'Tab') {
      const controls = [...dialog.current.querySelectorAll('button:not(:disabled)')];
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) { event.preventDefault(); first?.focus(); }
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1); }
  }}>
    <div className={`tutorial-shade ${rect ? 'has-spotlight' : ''}`} aria-hidden="true" />
    {rect && <div className="tutorial-spotlight" style={rect} aria-hidden="true" />}
    {placement?.arrow && <div className="tutorial-arrow" style={placement.arrow} aria-hidden="true" />}
    <section className="tutorial-caption" ref={panel} data-placement={placement?.side} style={placement ? {...placement.panel,right:'auto',bottom:'auto'} : {visibility:'hidden'}}>
      <div key={step} className="tutorial-copy" aria-live="polite" aria-atomic="true">
        <div className="tutorial-label">BẮT ĐẦU VỚI ĐRL BUDDY · BƯỚC {step + 1}/{steps.length}</div>
        <h2 id="account-tutorial-title">{descriptor.title}</h2>
        <p id="account-tutorial-description">{descriptor.body}</p>
      </div>
      <div className="tutorial-footer">
        <p className="tutorial-tip">Mẹo: Nhấn ← → để chuyển bước hoặc Esc để thoát.</p>
        <div className="tutorial-navigation">
          <div className="tutorial-controls">
            <button type="button" className="tutorial-skip" onClick={close}>Bỏ qua</button>
            <button type="button" className="tutorial-prev" disabled={step === 0} onClick={() => move(-1)}><ChevronLeft size={16} aria-hidden="true" />Trước</button>
            <button type="button" className="tutorial-next" onClick={() => move(1)}>{step === steps.length - 1 ? <>Hoàn tất<Check size={16} aria-hidden="true" /></> : <>Tiếp theo<ChevronRight size={16} aria-hidden="true" /></>}</button>
          </div>
          <ol className="tutorial-progress" aria-label="Tiến độ hướng dẫn">{steps.map((_,index) => <li key={index} aria-label={`Bước ${index+1}`} aria-current={index === step ? 'step' : undefined} className={index <= step ? 'is-reached' : ''} />)}</ol>
        </div>
      </div>
    </section>
  </dialog>;
}
