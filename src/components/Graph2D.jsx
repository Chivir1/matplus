import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { cleanGraphExpression, compileExpression, realNumber } from '../lib/math.js';

function chooseStep(scale) {
  const raw = 65/scale;
  const mag = 10**Math.floor(Math.log10(raw));
  const norm = raw/mag;
  return (norm>5?10:norm>2?5:norm>1?2:1)*mag;
}
function tickLabel(v,step) {
  const num = Math.abs(v)<1e-10?0:v;
  return Number(num.toFixed(Math.max(0,Math.min(5,-Math.floor(Math.log10(step))+1)))).toString();
}
const DEFAULT_VIEW={x:0,y:0,scale:48};

const Graph2D = forwardRef(function Graph2D({functions,large=false},ref) {
  const canvasRef=useRef(null);
  const containerRef=useRef(null);
  const drag=useRef(null);
  const [view,setView]=useState(DEFAULT_VIEW);
  const [size,setSize]=useState({width:600,height:340});
  const compiled=useMemo(()=>functions.filter(f=>f.visible!==false && f.expression.trim()).map(f=>{
    try { return {...f, fn:compileExpression(cleanGraphExpression(f.expression,2),{variables:['x'],angleMode:'RAD'})}; }
    catch { return {...f, fn:null}; }
  }),[functions]);
  useImperativeHandle(ref,()=>({
    zoomIn:()=>setView(v=>({...v,scale:Math.min(v.scale*1.3,500)})),
    zoomOut:()=>setView(v=>({...v,scale:Math.max(v.scale/1.3,8)})),
    reset:()=>setView(DEFAULT_VIEW)
  }),[]);
  useEffect(()=>{
    if (!containerRef.current) return;
    const observer=new ResizeObserver(entries=>{
      const rect=entries[0].contentRect;
      setSize({width:Math.max(rect.width,1),height:Math.max(rect.height,1)});
    });
    observer.observe(containerRef.current); return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const canvas=canvasRef.current;
    if(!canvas) return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(size.width*dpr); canvas.height=Math.round(size.height*dpr);
    const ctx=canvas.getContext('2d'); if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const {width:w,height:h}=size; const {x:cx,y:cy,scale}=view;
    const px=x=>w/2+(x-cx)*scale; const py=y=>h/2-(y-cy)*scale;
    const xmin=cx-w/(2*scale),xmax=cx+w/(2*scale),ymin=cy-h/(2*scale),ymax=cy+h/(2*scale);
    ctx.clearRect(0,0,w,h); ctx.fillStyle='#050304'; ctx.fillRect(0,0,w,h);
    const step=chooseStep(scale);
    ctx.lineWidth=1; ctx.strokeStyle='#2a1b20'; ctx.beginPath();
    for(let x=Math.ceil(xmin/step)*step;x<=xmax;x+=step){let p=Math.round(px(x))+.5;ctx.moveTo(p,0);ctx.lineTo(p,h);}
    for(let y=Math.ceil(ymin/step)*step;y<=ymax;y+=step){let p=Math.round(py(y))+.5;ctx.moveTo(0,p);ctx.lineTo(w,p);}
    ctx.stroke();
    const axisX=px(0),axisY=py(0);
    ctx.strokeStyle='#85545e'; ctx.lineWidth=1.1; ctx.beginPath();
    if(axisX>=0&&axisX<=w){ctx.moveTo(Math.round(axisX)+.5,0);ctx.lineTo(Math.round(axisX)+.5,h);}
    if(axisY>=0&&axisY<=h){ctx.moveTo(0,Math.round(axisY)+.5);ctx.lineTo(w,Math.round(axisY)+.5);}
    ctx.stroke();
    ctx.font='12px "STIX Two Text", Georgia, serif';ctx.fillStyle='#c2a6ac';
    const labelY=Math.min(Math.max(axisY+15,14),h-5);
    const labelX=Math.min(Math.max(axisX+6,4),w-28);
    for(let x=Math.ceil(xmin/step)*step;x<=xmax;x+=step){if(Math.abs(x)<step*1e-7)continue;ctx.fillText(tickLabel(x,step),px(x)+3,labelY);}
    for(let y=Math.ceil(ymin/step)*step;y<=ymax;y+=step){if(Math.abs(y)<step*1e-7)continue;ctx.fillText(tickLabel(y,step),labelX,py(y)-4);}
    if(axisX>=0&&axisX<=w&&axisY>=0&&axisY<=h)ctx.fillText('0',axisX+6,axisY+14);
    // Explicit functions only. Break strokes at discontinuities to avoid connecting across asymptotes.
    compiled.forEach(curve=>{
      if(!curve.fn)return;
      ctx.strokeStyle=curve.color;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
      let previous=null;
      for(let sx=0;sx<=w;sx+=1.5){
        const x=cx+(sx-w/2)/scale; let y;
        try {y=realNumber(curve.fn({x}));}catch{y=NaN;}
        const sy=py(y);
        if(!Number.isFinite(y)||!Number.isFinite(sy)||Math.abs(sy)>h*8){previous=null;continue;}
        if(previous && Math.abs(sy-previous.y)<h*0.75)ctx.lineTo(sx,sy);else ctx.moveTo(sx,sy);
        previous={x:sx,y:sy};
      }
      ctx.stroke();
    });
  },[view,size,compiled]);
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    const wheel=e=>{
      e.preventDefault();
      const factor=e.deltaY<0?1.12:1/1.12;
      setView(v=>({...v,scale:Math.max(8,Math.min(500,v.scale*factor))}));
    };
    canvas.addEventListener('wheel',wheel,{passive:false});
    return ()=>canvas.removeEventListener('wheel',wheel);
  },[]);
  function onDown(e){drag.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}
  function onMove(e){if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;drag.current={x:e.clientX,y:e.clientY};setView(v=>({...v,x:v.x-dx/v.scale,y:v.y+dy/v.scale}));}
  return <div className={`graph-canvas-wrap ${large?'graph-canvas-large':''}`} ref={containerRef}><canvas ref={canvasRef} aria-label="Interactive 2D function graph. Drag to pan; scroll to zoom." onPointerDown={onDown} onPointerMove={onMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}/></div>;
});
export default Graph2D;
