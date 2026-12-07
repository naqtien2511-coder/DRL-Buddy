import RegulationReference from '../components/RegulationReference.jsx';
import useStickyTools from '../components/useStickyTools.js';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SummaryStats from '../components/SummaryStats.jsx';
import { BookOpen, RefreshCw, Search, Layers, CircleMinus } from 'lucide-react';

export default function Criteria() {
  const stickyTools=useStickyTools(),toast=useToast();
  const [data,setData]=useState(null),[query,setQuery]=useState(''),[group,setGroup]=useState(''),[error,setError]=useState('');
  const load=useCallback(()=>{setError('');api.get('/criteria').then(setData).catch(e=>{setError(e.message);toast(e.message,'err');});},[toast]);
  useEffect(load,[load]);
  const regulation=data?.regulation;
  const groups=regulation?.groups||data?.items||[];
  const ruleCount=regulation?.groups?.reduce((sum,g)=>sum+g.rules.length,0);
  return <div className="studio-page criteria-studio space-y-5">
    <PageHeader variant="criteria" title="Quy chế ĐRL" subtitle="Tra cứu điểm, điều kiện và minh chứng — trong một danh mục." icon={BookOpen}/>
    <SummaryStats label="Tổng quan quy chế" items={[
      {title:'Nhóm nội dung',sticker:'layers',value:data?groups.length:null,Icon:Layers,tone:'sky'},
      {title:'Mục cộng điểm',sticker:'criteria',value:ruleCount,Icon:BookOpen,tone:'violet'},
      {title:'Mục điểm trừ',sticker:'verified',value:regulation?.deductions?.length,Icon:CircleMinus,tone:'mint'},
    ]}/>
    <section ref={stickyTools} className="card studio-panel criteria-search-panel space-y-4" aria-label="Tìm kiếm tiêu chí">
      <div className="flex items-center gap-3"><label className="relative min-w-0 flex-1"><span className="sr-only">Tìm tiêu chí</span><Search size={17} className="absolute left-3 top-3 text-violet-500"/><input className="input pl-10" placeholder="Tìm mã, tên tiêu chí hoặc minh chứng…" value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="btn btn-ghost" onClick={load} aria-label="Tải lại tiêu chí"><RefreshCw size={16}/><span className="hidden sm:inline">Tải lại</span></button></div>
      <div className="flex flex-wrap gap-2" aria-label="Lọc theo nhóm">{[['','Tất cả'],...groups.map((g,i)=>[g.code,`Nhóm ${i+1}`]),['deductions','Điểm trừ']].map(([code,label])=><button key={code} aria-pressed={group===code} className={`criteria-filter ${group===code?'active':''}`} onClick={()=>setGroup(code)}>{label}</button>)}</div>
    </section>
    {error?<div className="card p-5 text-sm text-red-600" role="alert">Không tải được quy chế. {error}<button className="btn btn-ghost ml-2" onClick={load}>Thử lại</button></div>:!data?<TableSkeleton rows={5} cols={3}/>:<RegulationReference regulation={regulation||{groups:groups.map(g=>({...g,rules:[]})),deductions:[],classifications:[],notes:[]}} items={data.items||[]} query={query} group={group}/>}
  </div>;
}
