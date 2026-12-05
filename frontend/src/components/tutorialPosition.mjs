const clamp=(n,min,max)=>Math.min(Math.max(n,min),Math.max(min,max));
/** Pure viewport collision avoidance. Oversized targets use a visible clipped
 * spotlight above the card; never overlap the real guide controls. */
export function tutorialPosition(target,panel,viewport,prefer='right'){
 const margin=12,gap=16,w=Math.min(panel.width,viewport.width-24),h=Math.min(panel.height,viewport.height-24);
 const r={left:Math.max(6,target.left-10),top:Math.max(6,target.top-10),right:Math.min(viewport.width-6,target.right+10),bottom:Math.min(viewport.height-6,target.bottom+10)};
 const cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;
 const candidates={
  bottom:{x:clamp(cx-w/2,margin,viewport.width-w-margin),y:r.bottom+gap},
  right:{x:r.right+gap,y:clamp(cy-h/2,margin,viewport.height-h-margin)},
  left:{x:r.left-gap-w,y:clamp(cy-h/2,margin,viewport.height-h-margin)},
  top:{x:clamp(cx-w/2,margin,viewport.width-w-margin),y:r.top-gap-h},
 };
 let side=[prefer,...['right','bottom','left','top'].filter(s=>s!==prefer)].find(s=>{
  const p=candidates[s];return p.x>=margin&&p.y>=margin&&p.x+w<=viewport.width-margin&&p.y+h<=viewport.height-margin;
 });
 let p;
 if(side)p=candidates[side];
 else{
  side='bottom';p={x:clamp(cx-w/2,margin,viewport.width-w-margin),y:viewport.height-h-margin};
  r.bottom=Math.min(r.bottom,p.y-gap);
 }
 const rect=r.bottom>r.top&&r.right>r.left?{left:r.left,top:r.top,width:r.right-r.left,height:r.bottom-r.top}:null;
 let arrow=null;
 if(rect){
  if(side==='bottom'||side==='top')arrow={left:clamp(cx,p.x+20,p.x+w-20)-6,top:(side==='bottom'?p.y:p.y+h)-6};
  else arrow={left:(side==='right'?p.x:p.x+w)-6,top:clamp(cy,p.y+20,p.y+h-20)-6};
 }
 return {rect,panel:{left:p.x,top:p.y,width:w},arrow,side};
}
