/** One coordinator per app, not per route. All network/timer/storage effects are injectable. */
export function createAutoCollection({api, storage, changed = () => {}, schedule = setTimeout, cancel = clearTimeout}) {
  let state = {phase:'idle', job:null, count:null, error:''};
  let initialized = false, busy = false, timer = null, failures = 0;
  const listeners = new Set();
  const publish = patch => { state = {...state,...patch}; listeners.forEach(fn => fn()); };
  const remember = id => { try { if(id) storage?.setItem('drl_crawl_job',id); else storage?.removeItem('drl_crawl_job'); } catch {} };
  const recalled = () => { try { return storage?.getItem('drl_crawl_job'); } catch { return null; } };
  const countInventory = async () => {
    const r = await api.get('/activities?limit=1');
    if (!Array.isArray(r?.items)) throw new Error('Chưa xác nhận được dữ liệu trong kho.');
    return r.items.length ? Math.max(r.total || 0, r.items.length) : 0;
  };
  const accept = async job => {
    if (!job?.id || !['running','done','error'].includes(job.state)) throw new Error('Máy chủ chưa trả về lượt thu thập hợp lệ.');
    failures=0;
    if(job.state==='running') {
      const sourceFinished = job.id !== state.job?.id ? job.completed > 0 : job.completed > (state.job?.completed || 0);
      remember(job.id); publish({phase:'running',job,error:''});
      if(sourceFinished)changed(job);
      timer=schedule(poll,1800);return;
    }
    remember(null);
    // Publish completion even when the inventory read fails; never start a second job.
    let count=null, error='';
    try { count=await countInventory(); } catch(e) { error=e.message; }
    publish({phase:job.state==='error'?'error':'done',job,count,error:job.error||error});
    changed(job);
  };
  const poll = async () => {
    timer=null;
    try { await accept(await api.get(`/crawler/jobs/${state.job.id}`)); }
    catch(e) {
      failures++;
      if(e.status===404 || failures>=5) {
        if(e.status===404)remember(null);
        publish({phase:'paused',error:e.status===404?'Máy chủ đã khởi động lại hoặc lượt quét không còn trong bộ nhớ. Dữ liệu đã lưu vẫn được giữ.':'Chưa lấy được tiến độ. Lượt quét có thể vẫn chạy; không gửi thêm lượt mới.'});
      } else {
        publish({error:'Mất kết nối tiến độ. Đang thử kết nối lại, không tạo lượt quét mới.'});
        timer=schedule(poll,Math.min(15000,1800*2**failures));
      }
    }
  };
  const bootstrap = async () => {
    const count=await countInventory();
    if(count){publish({phase:'idle',count});return;}
    publish({phase:'starting',count:0,error:''});
    const r=await api.post('/crawler/bootstrap');
    if(r.state==='has_activities'){publish({phase:'idle',count:r.activity_count});changed();return;}
    if(r.job){await accept(r.job);return;}
    if(r.state==='cooldown'){publish({phase:'cooldown',job:null,retryAt:r.retry_at,error:''});return;}
    throw new Error('Chưa thể bắt đầu thu thập.');
  };
  return {
    dismiss(){ if(!['running','starting'].includes(state.phase))publish({phase:'idle'}); },
    getSnapshot:()=>state,
    subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},
    async ensure(){
      if(initialized)return;
      initialized=true;busy=true;
      try {
        const id=recalled();
        if(id){
          try { await accept(await api.get(`/crawler/jobs/${id}`));return; }
          catch(e){if(e.status!==404)throw e;remember(null);}
        }
        await bootstrap();
      }catch(e){publish({phase:'error',error:e.message});}finally{busy=false;}
    },
    async retry(){
      if(busy||state.phase==='running')return;
      busy=true;if(timer)cancel(timer);timer=null;
      try {
        // A connectivity interruption resumes the same ID. A 404 falls back to
        // the server-guarded bootstrap, never an unguarded automatic new scan.
        if(state.phase==='paused'&&state.job?.id){
          try{await accept(await api.get(`/crawler/jobs/${state.job.id}`));return;}
          catch(e){if(e.status!==404)throw e;remember(null);await bootstrap();return;}
        }
        publish({phase:'starting',error:''});
        await accept(await api.post('/crawler/jobs')); // Explicit user retry, not automatic.
      }catch(e){publish({phase:'error',error:e.message});}finally{busy=false;}
    },
  };
}
