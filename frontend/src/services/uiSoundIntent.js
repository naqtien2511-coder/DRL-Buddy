/** Semantic cues first; stable, tiny timbre differences second. No content leaves
 * the browser. Explicit data-ui-sound always wins over label/icon inference. */
export function controlVariant(target){
 const key=target.dataset.uiSoundKey||target.dataset.navId||target.dataset.mobileNav||target.dataset.mobileMenu||target.getAttribute('aria-label')||target.getAttribute('title')||target.id||target.textContent||target.className||'control';
 let hash=2166136261;for(const char of String(key).trim())hash=Math.imul(hash^char.codePointAt(0),16777619);return hash>>>0;
}
export function uiSoundIntent(target){
 const explicit=target.dataset.uiSound;
 if(explicit)return explicit;
 const label=(target.getAttribute('aria-label')||target.getAttribute('title')||target.textContent||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
 const icon=name=>Boolean(target.querySelector(`.lucide-${name}`));
 if(target.matches('summary'))return target.closest('details')?.open?'close':'open';
 if(target.matches('input[type="checkbox"]'))return target.checked?'toggle-on':'toggle-off'; // Native click pre-activation already happened.
 if(target.matches('[role="switch"],[role="checkbox"]'))return target.getAttribute('aria-checked')==='true'?'toggle-off':'toggle-on';
 if(target.matches('input[type="radio"],[role="tab"],[aria-pressed]'))return 'select';
 if(target.hasAttribute('aria-expanded'))return target.getAttribute('aria-expanded')==='true'?'close':'open';
 if(target.matches('[data-nav-id],[data-mobile-nav],[data-mobile-menu]')||target.closest('.sidebar-shell,.mobile-navigation'))return 'nav';
 if(/^(dong|huy|bo qua|dung cho|dang xuat)\b/.test(label)||icon('x')||icon('square'))return 'close';
 if(/^(quay lai|tro lai|truoc|trang truoc|hoan tac|thu gon)\b/.test(label)||icon('arrow-left')||icon('chevron-left'))return 'back';
 if(/^(tiep|trang sau)\b/.test(label)||icon('chevron-right'))return 'next';
 if(/^(xoa|bo thay doi)\b/.test(label)||icon('trash-2'))return 'delete';
 if(/^(tai lai|thu lai|quet|ngau hung|lam moi)\b/.test(label)||icon('refresh-cw')||icon('shuffle')||icon('rotate-cw'))return 'refresh';
 if(/^(luu|cap nhat|dong bo|nhap json)\b/.test(label)||icon('save')||icon('download')||icon('upload'))return 'save';
 if(/^(gui|dang nhap|dang ky)\b/.test(label)||icon('send')||target.matches('[type="submit"]'))return 'send';
 if(/^(mo|xem|tao|chinh sua|hoi song|doc|gap lai)\b/.test(label)||target.hasAttribute('aria-haspopup'))return 'open';
 if(target.matches('a[href]'))return 'nav';
 return 'tap';
}
