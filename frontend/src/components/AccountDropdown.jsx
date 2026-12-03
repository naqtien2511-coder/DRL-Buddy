import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, UserRound, LogOut } from 'lucide-react';
import { api } from '../services/api.js';
import AccountIdentity from './AccountIdentity.jsx';

export default function AccountDropdown({ user, onAccount, onLogout, onError }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const id = useId();
  const root = useRef(null);
  const trigger = useRef(null);
  const menu = useRef(null);
  const first = useRef(0);
  const close = (restore = false) => {
    setOpen(false);
    if (restore) trigger.current?.focus({ preventScroll:true });
  };
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelectorAll('[role="menuitem"]')[first.current]?.focus({preventScroll:true});
    const outside = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const keydown = event => {
    const items = [...(menu.current?.querySelectorAll('[role="menuitem"]') || [])];
    const current = items.indexOf(document.activeElement);
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
    if (event.key === 'Tab') { close(true); }
    if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
  };
  const logout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await api.post('/auth/logout', {});
      close(); onLogout();
    } catch (error) { onError(error.message); }
    finally { setBusy(false); }
  };
  return <div className="account-dropdown" ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button type="button" ref={trigger} className="account-menu-trigger" aria-label="Mở menu tài khoản" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => { first.current = 0; setOpen(v => !v); }}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault(); first.current = event.key === 'ArrowUp' ? 1 : 0; setOpen(true);
        }
      }}><ChevronDown size={16} aria-hidden="true" /></button>
    {open && <div className="account-dropdown-menu" id={id} role="menu" aria-label="Tài khoản" ref={menu} onKeyDown={keydown}>
      <div className="account-menu-identity" role="presentation"><AccountIdentity user={user} compact /></div>
      <button type="button" role="menuitem" aria-label="Tài khoản của bạn" tabIndex={-1} disabled={busy} onClick={() => { close(); onAccount(); }}><span className="account-menu-action-icon"><UserRound size={18} aria-hidden="true" /></span><span className="account-menu-action-copy">Tài khoản của bạn<small>Hồ sơ, bảo mật và dữ liệu</small></span></button>
      <div className="account-menu-separator" role="separator" />
      <button type="button" role="menuitem" className="account-menu-logout" tabIndex={-1} disabled={busy} onClick={logout}><span className="account-menu-action-icon"><LogOut size={18} aria-hidden="true" /></span>{busy ? 'Đang đăng xuất…' : 'Đăng xuất'}</button>
    </div>}
  </div>;
}
