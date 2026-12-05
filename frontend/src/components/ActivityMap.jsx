import {useId,useRef,useState} from 'react';
import {MapPin,ArrowUpRight,Navigation,X} from 'lucide-react';
import {activityMap} from './activityMap.mjs';

export default function ActivityMap({location}){
  const map=activityMap(location);
  const dialog=useRef(null),titleId=useId();
  const [loaded,setLoaded]=useState(false);
  if(!map)return null;
  const open=()=>{setLoaded(true);dialog.current?.showModal();};
  return <div className="activity-map">
    <div className="activity-map-links">
      <button type="button" onClick={open} aria-label="Xem bản đồ địa điểm"><MapPin size={14} aria-hidden="true"/>Bản đồ</button>
      <a href={map.search} target="_blank" rel="noopener noreferrer">Google Maps<ArrowUpRight size={13} aria-hidden="true"/></a>
    </div>
    <dialog ref={dialog} className="activity-map-dialog" aria-labelledby={titleId} onClose={()=>setLoaded(false)} onClick={e=>{
      if(e.target!==dialog.current)return;
      const r=e.target.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
    }}>
      <header><div><h3 id={titleId}>Bản đồ địa điểm hoạt động</h3><p>{map.query}</p></div><button type="button" className="btn btn-ghost" aria-label="Đóng bản đồ" onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
      {loaded&&<iframe title={`Google Maps: ${map.query}`} src={map.embed} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-forms"/>}
      <footer><p>Tìm theo địa điểm ghi trong bài đăng, không phải vị trí đã xác minh. Hãy đối chiếu phòng/tầng với thông báo gốc. Nếu bản đồ không tải, mở Google Maps bên dưới.</p><div><a className="btn btn-primary" href={map.search} target="_blank" rel="noopener noreferrer">Mở Google Maps<ArrowUpRight size={15}/></a><a className="btn btn-ghost" href={map.directions} target="_blank" rel="noopener noreferrer"><Navigation size={15}/>Chỉ đường</a></div></footer>
    </dialog>
  </div>;
}
