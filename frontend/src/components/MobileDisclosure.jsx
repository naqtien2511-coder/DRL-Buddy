import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** Secondary tools stay available on mobile, without preceding the main task. */
export default function MobileDisclosure({ label, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className={`mobile-disclosure ${open ? 'is-expanded' : ''}`}>
    <button type="button" className="btn btn-ghost mobile-disclosure-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}>{label}<ChevronDown size={16} aria-hidden="true" /></button>
    <div id={id} className="mobile-disclosure-content">{children}</div>
  </div>;
}
