import {useEffect,useLayoutEffect,useId,useRef,useState} from 'react';
import {ArrowLeft,ArrowUpRight,BookOpen,Check,ChevronRight,Maximize2,Minimize2,Send,Sparkles,Square,Trash2,X} from 'lucide-react';
import {api} from '../services/api.js';
import ChatWhale from './ChatWhale.jsx';

function safeLink(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username?u.href:null;}catch{return null;}}
function Text({value}){return String(value).split(/(\*\*[^*]+\*\*)/g).map((p,i)=>p.startsWith('**')?<strong key={i}>{p.slice(2,-2)}</strong>:p);}
function ChatText({value}){
 return String(value).replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/).map((paragraph,i)=><p key={i}><Text value={paragraph}/></p>);
}
const SCOPES={guide:{title:'Làm quen ĐRL Buddy',subtitle:'Hỏi cách tìm hoạt động, dùng tính năng và đọc điểm dự kiến.',prompts:['Mình nên bắt đầu từ đâu?','Điểm dự kiến có phải điểm chính thức không?']},activities:{title:'Hỏi từ kho hoạt động',subtitle:'Đọc trích đoạn công khai trong kho, kèm tài liệu tham khảo.',prompts:['Có hoạt động học thuật nào trong kho?','Mình cần kiểm tra gì trước khi đăng ký?']}};

export default function BuddyChat(){
 const id=useId(),launcher=useRef(null),input=useRef(null),panel=useRef(null),bottom=useRef(null),flight=useRef(null),sequence=useRef(0),closing=useRef(null),restoreFocus=useRef(false);
 const [open,setOpen]=useState(false),[expanded,setExpanded]=useState(false),[scope,setScope]=useState(null),[messages,setMessages]=useState([]),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[aiStatus,setAIStatus]=useState(null);
 useEffect(()=>{if(!open)return;let active=true;api.get('/chat/config').then(value=>{if(active)setAIStatus(value);}).catch(()=>{if(active)setAIStatus({unavailable:true});});return()=>{active=false;};},[open]);
 useEffect(()=>()=>{flight.current?.abort();closing.current?.cancel();},[]);
 useLayoutEffect(()=>{
  // Cancel the filled exit only AFTER React removed its surface, never before
  // the commit (which would expose the fully opaque panel for one frame).
  if(!open){closing.current?.cancel();closing.current=null;
   if(restoreFocus.current){restoreFocus.current=false;launcher.current?.focus({preventScroll:true});}
  }
 },[open]);
 useEffect(()=>{if(!open)return;const frame=requestAnimationFrame(()=>{if(!closing.current)panel.current?.querySelector('button')?.focus({preventScroll:true});});return()=>cancelAnimationFrame(frame);},[open]);
 useEffect(()=>{if(open)bottom.current?.scrollIntoView({block:'nearest',behavior:'instant'});},[messages,busy,open]);
 const close=()=>{
  if(closing.current)return;
  restoreFocus.current=true;
  const finish=()=>setOpen(false);
  const motion=document.querySelector('[data-buddy-motion]')?.dataset.buddyMotion!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const node=panel.current;
  if(!motion||!node?.animate){finish();return;}
  // Sample an interrupted entrance/resize instead of jumping to a forced 1/1.
  const current=getComputedStyle(node);
  const from={opacity:current.opacity,transform:current.transform};
  node.style.width=current.width;node.style.height=current.height;
  node.classList.add('is-closing');
  const anim=node.animate([from,{opacity:0,transform:'translateY(8px) scale(.98)'}],{duration:170,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
  closing.current=anim;
  anim.finished.then(finish).catch(()=>{});
 };
 const stop=e=>{e?.preventDefault();e?.stopPropagation();sequence.current++;flight.current?.abort();flight.current=null;setBusy(false);setError('Đã dừng chờ phản hồi. Bạn có thể sửa câu hỏi và gửi lại.');};
 const choose=key=>{setScope(key);setMessages([]);setDraft('');setError('');requestAnimationFrame(()=>input.current?.focus());};
 const send=async e=>{
  e?.preventDefault();if(flight.current||!draft.trim()||!scope)return;
  if(aiStatus?.ready===false){setError('Sóng chưa được quản trị viên kết nối AI trên máy chủ. Bạn không cần cài đặt gì; hãy thử lại sau nhé.');return;}
  const controller=new AbortController(),token=++sequence.current;flight.current=controller;setBusy(true);setError('');
  const question=draft.trim(),history=[...messages,{role:'user',content:question}];
  try{
   const response=await fetch('/api/v1/chat',{method:'POST',credentials:'include',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({scope,messages:history.slice(-11).map(m=>({role:m.role,content:m.content.slice(0,4000)}))})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(typeof result.detail==='string'?result.detail:'Chưa nhận được câu trả lời. Bạn thử lại nhé.');
   if(typeof result.reply!=='string'||!result.reply.trim())throw new Error('AI chưa trả nội dung. Câu hỏi vẫn được giữ để bạn thử lại.');
   if(token!==sequence.current)return;
   setMessages([...history,{role:'assistant',content:result.reply,sources:result.sources||[],mode:result.mode}]);setDraft('');
  }catch(err){if(token===sequence.current&&err.name!=='AbortError')setError(err.message||'Chưa kết nối được AI. Bạn thử lại nhé.');}
  finally{if(token===sequence.current){flight.current=null;setBusy(false);requestAnimationFrame(()=>input.current?.focus());}}
 };
 return <div className="buddy-chat-root">
  {!open&&<button ref={launcher} className="buddy-chat-launcher" data-ui-sound="open" type="button" aria-label="Hỏi Sóng — trợ lý AI" aria-haspopup="dialog" aria-controls={id} onClick={()=>setOpen(true)}><span className="chat-mascot"><ChatWhale/><i/></span><span>Hỏi Sóng<small>Buddy AI</small></span><Sparkles size={15}/></button>}
  {open&&<section ref={panel} id={id} role="dialog" aria-modal="false" aria-labelledby={`${id}-title`} className={`buddy-chat-panel ${expanded?'is-expanded':''}`} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}}}>
   <header className="buddy-chat-header"><span className="chat-mascot"><ChatWhale/><i/></span><div><h2 id={`${id}-title`}>Hỏi Sóng <span>AI</span></h2><p>{scope?SCOPES[scope].title:'Bạn muốn khám phá điều gì?'}</p></div><div className="chat-header-tools">{scope&&<button type="button" title="Đổi chủ đề" data-ui-sound="back" aria-label="Đổi chủ đề chat" disabled={busy} onClick={()=>{setScope(null);setError('');}}><BookOpen size={17}/></button>}<button type="button" data-ui-sound={expanded?"close":"open"} aria-label={expanded?'Thu gọn khung chat':'Mở rộng khung chat'} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button><button type="button" data-ui-sound="close" aria-label="Đóng chat" onClick={close}><X size={19}/></button></div></header>
   {!scope?<div className="chat-start"><span className="chat-eyebrow"><Sparkles size={14}/> Một chút tò mò, nhiều khám phá</span><h3>Chào bạn, mình là Sóng.</h3><p>Cùng gỡ rối chuyện hoạt động và điểm rèn luyện nhé. Bạn chọn một chủ đề để bắt đầu.</p><div className="chat-scope-list">{Object.entries(SCOPES).map(([key,item])=><button type="button" key={key} data-ui-sound="select" onClick={()=>choose(key)}><span className={`chat-scope-icon scope-${key}`}>{key==='guide'?<Sparkles size={23}/>:<BookOpen size={23}/>}</span><span><strong>{item.title}</strong><small>{item.subtitle}</small></span><ChevronRight size={18}/></button>)}</div><div className="chat-privacy"><Check size={16}/><p>Chỉ gửi khi bạn bấm Gửi. Không tự gửi hồ sơ, ghi chú hay dữ liệu HCMUS. AI được quản trị viên kết nối trên máy chủ. App chỉ giữ lịch sử trong tab này; nhà cung cấp AI có chính sách xử lý riêng.</p></div></div>:<>
    <div className="chat-context-bar"><button type="button" disabled={busy} onClick={()=>{setScope(null);setError('');}}><ArrowLeft size={14}/>Chủ đề</button><span>{!aiStatus?'Đang kiểm tra AI…':aiStatus.unavailable?'Chưa kiểm tra được AI':aiStatus.mode==='LOCAL_LOOKUP'?'Tra cứu cục bộ · không phải AI':aiStatus.ready?'AI do máy chủ quản lý':'Máy chủ chưa kết nối AI'}</span><button type="button" aria-label="Xóa cuộc trò chuyện" title="Xóa cuộc trò chuyện" disabled={busy||!messages.length} onClick={()=>{setMessages([]);setError('');input.current?.focus();}}><Trash2 size={15}/></button></div>
    <div className="chat-messages" role="log" aria-label="Cuộc trò chuyện với Sóng" aria-live="polite" aria-relevant="additions">
     {!messages.length&&<div className="chat-welcome"><div className="chat-welcome-whale"><ChatWhale/></div><h3>{SCOPES[scope].title}</h3><p>{scope==='activities'?'Khi gửi, câu hỏi và tối đa 5 trích đoạn công khai liên quan trong kho sẽ được gửi tới AI do máy chủ quản lý.':'Mình hỗ trợ cách dùng ĐRL Buddy. Chỉ câu hỏi, lịch sử chat và hướng dẫn ứng dụng được gửi tới AI do máy chủ quản lý.'}</p><div className="chat-prompts">{SCOPES[scope].prompts.map(q=><button key={q} type="button" data-ui-sound="select" onClick={()=>{setDraft(q);input.current?.focus();}}>{q}<ChevronRight size={14}/></button>)}</div></div>}
     {messages.map((m,i)=><article key={i} className={`chat-message is-${m.role}`}><span className="chat-speaker">{m.role==='user'?'Bạn':m.mode==='LOCAL_LOOKUP'?'Sóng · Tra cứu cục bộ':'Sóng · AI'}</span><div className="chat-bubble"><ChatText value={m.content}/></div>{m.sources?.length>0&&<details className="chat-sources"><summary>Tài liệu đã gửi kèm · {m.sources.length}</summary><ul>{m.sources.map(s=><li key={s.number}>{safeLink(s.url)?<a href={safeLink(s.url)} target="_blank" rel="noopener noreferrer">[{s.number}] {s.title}<ArrowUpRight size={12}/></a>:<span>[{s.number}] {s.title} · chưa có liên kết gốc</span>}</li>)}</ul></details>}</article>)}
     {busy&&<p className="chat-thinking" role="status"><span/><span/><span/> Sóng đang đọc câu hỏi…</p>}<div ref={bottom}/>
    </div>
    {error&&<div className="chat-error" role="alert">{error}</div>}
    <form className="chat-composer" onSubmit={send}><label className="sr-only" htmlFor={`${id}-input`}>Nhắn cho Sóng</label><div className="chat-input-wrap"><textarea ref={input} id={`${id}-input`} value={draft} onChange={e=>setDraft(e.target.value)} maxLength={2000} rows={2} placeholder="Hỏi Sóng điều bạn đang băn khoăn…" disabled={busy} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send();}}}/>{busy?<button key="stop" type="button" aria-label="Dừng chờ AI" onClick={stop}><Square size={17}/></button>:<button key="send" type="submit" aria-label="Gửi câu hỏi" disabled={!draft.trim()}><Send size={18}/></button>}</div><p>AI có thể sai · Đối chiếu bài gốc và quy chế. {busy?'Đóng chat không hủy yêu cầu đã gửi.':'Enter để gửi · Shift + Enter xuống dòng.'}</p></form>
   </>}
  </section>}
 </div>;
}
