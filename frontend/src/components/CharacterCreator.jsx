import {forwardRef,useImperativeHandle,useEffect,useId,useRef,useState} from 'react';
import {ArrowRight,Check,ChevronLeft,ChevronRight,Palette,RotateCcw,Save,Shuffle,X} from 'lucide-react';
import CharacterAvatar from './CharacterAvatar.jsx';
import {CHARACTER_GROUPS,CHARACTER_OPTIONS,DEFAULT_CHARACTER,normalizeCharacter} from './characterCatalog.js';
import {api} from '../services/api.js';
import {useToast} from '../context/ToastContext.jsx';

export default forwardRef(function CharacterCreator({user,onSaved,onOpenLogin},ref){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(()=>normalizeCharacter(user?.character)),[group,setGroup]=useState('skin'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const returnFocus=useRef(null),dialog=useRef(null),trigger=useRef(null),lock=useRef(false),alive=useRef(true),baseline=useRef(''),panel=useRef(null),heading=useId(),toast=useToast();
 const groups=CHARACTER_GROUPS[draft.kind],current=groups.some(([id])=>id===group)?group:groups[0][0];
 const dirty=JSON.stringify(draft)!==baseline.current;
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{if(!open)return;const node=dialog.current,previous=document.body.style.overflow;node.showModal();document.body.style.overflow='hidden';return()=>{node.close();document.body.style.overflow=previous;};},[open]);
 // Refresh protection reads the current draft without restarting the native dialog.
 const dirtyRef=useRef(false);dirtyRef.current=dirty;
 useEffect(()=>{if(!open)return;const unload=e=>{if(dirtyRef.current){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',unload);return()=>window.removeEventListener('beforeunload',unload);},[open]);
 const launch=()=>{returnFocus.current=document.activeElement;const next=normalizeCharacter(user?.character);baseline.current=JSON.stringify(next);setDraft(next);setGroup(next.kind==='human'?'skin':'whale_color');setError('');setOpen(true);};
 const close=(force=false)=>{if(lock.current&&!force)return;if(!force&&dirty&&!window.confirm('Bỏ những thay đổi nhân vật chưa lưu?'))return;setOpen(false);requestAnimationFrame(()=>{const node=returnFocus.current?.isConnected?returnFocus.current:trigger.current;node?.focus({preventScroll:true});});};
 useImperativeHandle(ref,()=>({open:launch}));
 const choose=(key,value)=>setDraft(previous=>({...previous,[key]:value}));
 const save=async()=>{
  if(lock.current||!user)return;lock.current=true;setBusy(true);setError('');
  try{const result=await api.put('/auth/character',{character:draft});if(!alive.current)return;if(result?.user?.id!==user.id||!result.user.character)throw new Error('Máy chủ chưa xác nhận nhân vật. Hãy thử lưu lại.');onSaved(result.user);baseline.current=JSON.stringify(draft);close(true);toast('Đã lưu nhân vật vào tài khoản của bạn.','ok');}
  catch(e){if(alive.current)setError(e.message);}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 const randomize=()=>{const next={...draft};for(const [key] of groups){const options=CHARACTER_OPTIONS[key];next[key]=options[Math.floor(Math.random()*options.length)][0];}setDraft(next);};
 const switchGroup=id=>{setGroup(id);panel.current?.scrollTo({top:0,behavior:'instant'});};
 return <section id="account-character" tabIndex={-1} className="account-character-room" aria-labelledby="character-room-title">
  <div className="character-room-preview"><CharacterAvatar animated character={user?.character||DEFAULT_CHARACTER} label="Nhân vật đại diện"/><span className="character-room-mark"><Palette size={17}/></span></div>
  <div className="character-room-copy"><span className="account-room-eyebrow">MỘT CHÚT RIÊNG BẠN · KHÔNG BẮT BUỘC</span><h2 id="character-room-title">Một diện mạo, thật là bạn.</h2><p>Tạo bạn hoạt hình hoặc Buddy cá voi. Màu tóc, nụ cười, chiếc áo — bạn chọn.</p><small>{user?'Nhân vật lưu riêng theo tài khoản, dùng lại khi đăng nhập trên thiết bị khác.':'Bạn có thể thử tạo nhân vật. Đăng nhập để lưu và dùng trên thiết bị khác.'}</small><button ref={trigger} type="button" className="btn btn-primary character-launch" onClick={launch}>{user?.character?'Chỉnh sửa nhân vật':'Tạo nhân vật của bạn'}<ArrowRight size={16}/></button></div>
  {open&&<dialog ref={dialog} className="character-editor" aria-labelledby={heading} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}}}>
   <header className="character-editor-header"><div><span className="account-room-eyebrow">GÓC SÁNG TẠO CỦA BẠN</span><h2 id={heading}>Tạo một phiên bản thật vui</h2></div><button type="button" className="character-icon-button" aria-label="Đóng trình tạo nhân vật" disabled={busy} onClick={()=>close()}><X size={21}/></button></header>
   <div className="character-editor-body">
    <div className="character-stage"><CharacterAvatar animated character={draft} label="Xem trước nhân vật"/><div className="character-stage-name"><strong>{user?.display_name||user?.username||'Bạn và Buddy'}</strong><span>{draft.kind==='human'?'Bạn hoạt hình':'Buddy cá voi'} · xem trước trực tiếp</span></div><div className="character-stage-tools"><button type="button" disabled={busy} onClick={randomize}><Shuffle size={16}/>Ngẫu hứng</button><button type="button" disabled={busy||!dirty} onClick={()=>setDraft(JSON.parse(baseline.current))}><RotateCcw size={15}/>Hoàn tác</button></div></div>
    <div className="character-controls">
     <div className="character-kind-switch" role="group" aria-label="Kiểu nhân vật">{CHARACTER_OPTIONS.kind.map(([id,label])=><button type="button" key={id} aria-pressed={draft.kind===id} disabled={busy} onClick={()=>{choose('kind',id);switchGroup(id==='human'?'skin':'whale_color');}}>{label}{draft.kind===id&&<Check size={14}/>}</button>)}</div>
     <div className="character-groups" role="group" aria-label="Nhóm tùy chỉnh">{groups.map(([id,label])=><button type="button" key={id} disabled={busy} aria-pressed={id===current} aria-controls={`${heading}-choices`} onClick={()=>switchGroup(id)}>{label}</button>)}</div>
     <div ref={panel} id={`${heading}-choices`} className="character-option-panel" aria-labelledby={`${heading}-group`}><div className="character-options-title"><h3 id={`${heading}-group`}>{groups.find(([id])=>id===current)?.[1]}</h3><span>{CHARACTER_OPTIONS[current].length} lựa chọn</span></div><div className={`character-options ${CHARACTER_OPTIONS[current][0][2]?'is-colors':''}`} role="group" aria-label={groups.find(([id])=>id===current)?.[1]}>{CHARACTER_OPTIONS[current].map(([id,label,swatch])=><button type="button" key={id} disabled={busy} aria-pressed={draft[current]===id} aria-label={label} className="character-option" onClick={()=>choose(current,id)}>{swatch?<span className="character-swatch" style={{background:swatch}}/>:<CharacterAvatar character={{...draft,[current]:id}}/>}<span>{label}</span>{draft[current]===id&&<i><Check size={13}/></i>}</button>)}</div></div>
     <div className="character-stepper"><button type="button" disabled={busy||groups[0][0]===current} onClick={()=>switchGroup(groups[groups.findIndex(([id])=>id===current)-1][0])}><ChevronLeft size={16}/>Trước</button><span>{groups.findIndex(([id])=>id===current)+1}/{groups.length}</span><button type="button" disabled={busy||groups.at(-1)[0]===current} onClick={()=>switchGroup(groups[groups.findIndex(([id])=>id===current)+1][0])}>Tiếp<ChevronRight size={16}/></button></div>
    </div>
   </div>
   {error&&<p className="character-save-error" role="alert">{error} Bản xem trước của bạn vẫn được giữ.</p>}
   <footer className="character-editor-footer"><p role="status">{busy?'Đang lưu nhân vật…':user?dirty||!user.character?'Chỉ lưu khi bạn bấm “Lưu nhân vật”.':'Nhân vật đã được lưu.':'Bản xem thử sẽ đặt lại khi đăng nhập.'}</p><div><button type="button" className="btn btn-ghost" disabled={busy} onClick={()=>close()}>Hủy</button>{user?<button type="button" className="btn btn-primary" disabled={busy||(!dirty&&!!user.character)} onClick={save}><Save size={16}/>{busy?'Đang lưu…':'Lưu nhân vật'}</button>:<button type="button" className="btn btn-primary" onClick={()=>{if(dirty&&!window.confirm('Đăng nhập sẽ mở lại trình tạo nhân vật từ đầu. Tiếp tục?'))return;setOpen(false);onOpenLogin();}}>Đăng nhập để lưu<ArrowRight size={16}/></button>}</div></footer>
  </dialog>}
 </section>;
});
