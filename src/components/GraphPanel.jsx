import React, { useMemo, useRef } from 'react';
import { ArrowUpRight, ChartSpline, Eye, EyeOff, Maximize2, Minus, Move, Plus, Rotate3D, RotateCcw, Sparkles } from 'lucide-react';
import { cleanGraphExpression, compileExpression } from '../lib/math.js';
import Graph2D from './Graph2D.jsx';
const ThreeScene = React.lazy(() => import('./ThreeScene.jsx'));

export default function GraphPanel({functions,setFunctions,surface,setSurface,mode,setMode,large=false,onExpand}){
  const graphRef=useRef(null);
  const error=useMemo(()=>{
    const list=mode==='2D'?functions.filter(f=>f.visible!==false && f.expression.trim()).map(f=>({expr:f.expression,name:f.name,dimension:2})): [{expr:surface,name:'z',dimension:3}];
    for(const item of list){
      if(!item.expr.trim())return 'Enter a function to draw.';
      try{compileExpression(cleanGraphExpression(item.expr,item.dimension),{variables:item.dimension===3?['x','y']:['x']});}
      catch(e){return `${item.name}: ${e.message}`;}
    }
    return '';
  },[functions,surface,mode]);
  function update(id,changes){setFunctions(prev=>prev.map(f=>f.id===id?{...f,...changes}:f));}
  return <section className={`card graph-card ${large?'graph-card-large':''}`} aria-label="Graph studio">
    <div className="card-heading graph-heading">
      <div className="heading-icon peach"><ChartSpline size={18} strokeWidth={1.8}/></div>
      <div className="heading-copy"><h2>Graph studio</h2><p>See what your numbers are saying.</p></div>
      <div className="graph-heading-actions"><div className="segment-control" aria-label="Graph dimension"><button className={mode==='2D'?'selected':''} onClick={()=>setMode('2D')} aria-pressed={mode==='2D'}>2D</button><button className={mode==='3D'?'selected':''} onClick={()=>setMode('3D')} aria-pressed={mode==='3D'}>3D</button></div>{onExpand&&<button className="icon-button graph-expand" onClick={onExpand} aria-label="Open graph studio" title="Open graph studio"><ArrowUpRight size={17}/></button>}</div>
    </div>
    <div className="graph-equations">
      {mode==='2D'?functions.map((f)=><div className={`equation-input ${f.visible===false?'equation-muted':''}`} key={f.id}>
        <button className="curve-toggle" onClick={()=>update(f.id,{visible:f.visible===false})} aria-label={`${f.visible===false?'Show':'Hide'} ${f.name}(x)`} title={`${f.visible===false?'Show':'Hide'} curve`}><span style={{backgroundColor:f.color}}/></button>
        <label htmlFor={`graph-${large?'full':'mini'}-${f.id}`}>{f.name}(x) <span>=</span></label>
        <input id={`graph-${large?'full':'mini'}-${f.id}`} aria-label={`${f.name} of x`} value={f.expression} onChange={e=>update(f.id,{expression:e.target.value})} spellCheck="false" autoComplete="off" placeholder="Type a function"/>
      </div>):<div className="equation-input surface-input"><span className="surface-dot"/><label htmlFor={`surface-${large?'full':'mini'}`}>z <span>=</span></label><input id={`surface-${large?'full':'mini'}`} aria-label="3D surface function z" value={surface} onChange={e=>setSurface(e.target.value)} spellCheck="false" autoComplete="off" placeholder="sin(x) * cos(y)"/></div>}
    </div>
    {error&&<div className="graph-error" role="status">{error}</div>}
    <div className="graph-plot-shell">
      <div className="graph-overlay-label">{mode==='2D'?'COORDINATE PLANE':'SURFACE VIEW'} <span>·</span> RAD</div>
      {mode==='2D'?<Graph2D ref={graphRef} functions={functions} large={large}/>:<React.Suspense fallback={<div className="three-loading">Preparing your 3D view…</div>}><ThreeScene mode="surface" expression={surface} large={large}/></React.Suspense>}
      {mode==='2D'&&<div className="graph-zoom"><button onClick={()=>graphRef.current?.zoomOut()} aria-label="Zoom out"><Minus size={15}/></button><button onClick={()=>graphRef.current?.zoomIn()} aria-label="Zoom in"><Plus size={15}/></button><button onClick={()=>graphRef.current?.reset()} aria-label="Reset graph view"><RotateCcw size={14}/></button></div>}
      <div className="graph-axis-tag">{mode==='2D'?<>x <span>→</span> y <span>↑</span></>:<>x <span>·</span> y <span>·</span> z</>}</div>
    </div>
    <div className="graph-foot"><span>{mode==='2D'?<><Move size={14}/> Drag to pan <span className="foot-sep">·</span> Scroll to zoom</>:<><Rotate3D size={15}/> Drag to rotate <span className="foot-sep">·</span> Scroll to zoom</>}</span><span className="graph-foot-right">{mode==='2D'?'EXPLICIT FUNCTIONS':'x, y: −5 TO 5'}</span></div>
    {large&&<div className="graph-examples"><div className="graph-example-title"><Sparkles size={15}/><span>Try an idea</span></div>{(mode==='2D'?[['Wave','2*sin(x)'],['Parabola','0.15*x^2 - 2'],['Root curve','sqrt(abs(x))'],['Reciprocal','1/x']]:[['Waves','sin(x)*cos(y)'],['Saddle','(x^2-y^2)/4'],['Ripple','sin(sqrt(x^2+y^2))'],['Bowl','(x^2+y^2)/8']]).map(([label,expression])=><button key={label} onClick={()=>mode==='2D'?setFunctions(prev=>prev.map((f,i)=>i===0?{...f,expression,visible:true}:f)):setSurface(expression)}>{label}<ArrowUpRight size={12}/></button>)}</div>}
  </section>;
}
