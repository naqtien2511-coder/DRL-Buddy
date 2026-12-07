import {useState} from 'react';
import {Newspaper} from 'lucide-react';
import {articleImageUrl} from './articleMedia.mjs';

export default function ActivityCover({url,Icon=Newspaper,label='Bản tin hoạt động',detail=false}){
 const src=articleImageUrl(url),[failed,setFailed]=useState(''),[poster,setPoster]=useState('');
 const hasImage=src&&failed!==src;
 if(detail&&!hasImage)return null;
 return <span className={`activity-cover ${poster===src?'is-poster':''} ${hasImage?'has-image':'is-placeholder'} ${detail?'is-detail':''}`} aria-hidden="true">
  {hasImage?<img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onLoad={e=>{if(e.currentTarget.naturalHeight>e.currentTarget.naturalWidth*1.18)setPoster(src);}} onError={()=>setFailed(src)}/>:<><span className="activity-cover-lines"/><Icon size={36} strokeWidth={1.35}/><span className="activity-cover-label">{label}</span></>}
 </span>;
}
