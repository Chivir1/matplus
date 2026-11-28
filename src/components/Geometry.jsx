import React, { useEffect, useMemo, useState } from 'react';
import { Box, Circle, Cone, Cuboid, Cylinder, DraftingCompass, Grid2X2, Info, Rotate3D, Ruler, Square, Triangle } from 'lucide-react';
import { shapes, defaultDimensions, calculateShape } from '../lib/geometry.js';
import { formatNumber } from '../lib/math.js';
import { convertUnit } from '../lib/units.js';
const ThreeScene = React.lazy(() => import('./ThreeScene.jsx'));

const shapeIcons={circle:Circle,rectangle:Square,triangle:Triangle,sphere:Circle,cuboid:Box,cylinder:Cylinder,cone:Cone};
function unitPower(unit,power){return `${unit}${power===2?'²':power===3?'³':''}`;}
function Diagram({shape,values,unit}){
  const positive=n=>Math.max(Number(n)||1,0.001);
  const w=positive(values.w),h=positive(values.h),b=positive(values.b);
  const rectScale=Math.min(260/w,185/h),rectW=shape==='rectangle'?w*rectScale:0,rectH=shape==='rectangle'?h*rectScale:0;
  const triScale=Math.min(260/b,190/h);const triW=b*triScale,triH=h*triScale;
  const left=280-rectW/2,top=170-rectH/2;
  return <svg className="shape-svg" viewBox="0 0 560 350" role="img" aria-label={`${shape} diagram with dimensions`}>
    <defs><pattern id="shape-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#291b20" strokeWidth="1"/></pattern><marker id="arrowStart" markerWidth="5" markerHeight="5" refX="2" refY="2.5" orient="auto"><path d="M5 0L0 2.5L5 5" fill="none" stroke="#b58f98"/></marker><marker id="arrowEnd" markerWidth="5" markerHeight="5" refX="3" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5" fill="none" stroke="#b58f98"/></marker></defs>
    <rect width="560" height="350" fill="#050304"/><rect width="560" height="350" fill="url(#shape-grid)"/>
    {shape==='circle'&&<g><circle cx="280" cy="170" r="100" fill="#421820" fillOpacity=".75" stroke="#ed8392" strokeWidth="2.5"/><circle cx="280" cy="170" r="3.5" fill="#ed8392"/><path d="M280 170H380" stroke="#ed8392" strokeWidth="1.8" strokeDasharray="4 4"/><rect x="285" y="134" width="100" height="31" rx="6" fill="#2b1018"/><text x="335" y="155" textAnchor="middle">r = {values.r || '—'} {unit}</text></g>}
    {shape==='rectangle'&&<g><rect x={left} y={top} width={rectW} height={rectH} rx="2" fill="#421820" fillOpacity=".75" stroke="#ed8392" strokeWidth="2.5"/><path d={`M${left} ${top+rectH+22}H${left+rectW}`} stroke="#b58f98" markerStart="url(#arrowStart)" markerEnd="url(#arrowEnd)"/><path d={`M${left-22} ${top}V${top+rectH}`} stroke="#b58f98" markerStart="url(#arrowStart)" markerEnd="url(#arrowEnd)"/><text x="280" y={top+rectH+42} textAnchor="middle">w = {values.w || '—'} {unit}</text><text x={left-30} y={top+rectH/2} textAnchor="end">{values.h || '—'} {unit}</text></g>}
    {shape==='triangle'&&<g><path d={`M${280-triW/2} ${170+triH/2}L${280+triW/2} ${170+triH/2}L${280-triW/2} ${170-triH/2}Z`} fill="#421820" fillOpacity=".75" stroke="#ed8392" strokeWidth="2.5"/><path d={`M${280-triW/2} ${170+triH/2-18}h18v18`} fill="none" stroke="#ed8392" strokeWidth="1.3"/><path d={`M${280-triW/2} ${170+triH/2+22}H${280+triW/2}`} stroke="#b58f98" markerStart="url(#arrowStart)" markerEnd="url(#arrowEnd)"/><text x="280" y={170+triH/2+42} textAnchor="middle">b = {values.b || '—'} {unit}</text><text x={280-triW/2-16} y="170" textAnchor="end">h = {values.h || '—'} {unit}</text></g>}
  </svg>;
}

export default function Geometry({shapeId,setShapeId}){
  const shape=shapes.find(s=>s.id===shapeId)||shapes[0];
  const [dimensions,setDimensions]=useState(()=>defaultDimensions(shapeId));
  const [unit,setUnit]=useState('cm');
  useEffect(()=>setDimensions(defaultDimensions(shapeId)),[shapeId]);
  const calculation=useMemo(()=>{try{return {results:calculateShape(shapeId,dimensions)}}catch(e){return {error:e.message}}},[shapeId,dimensions]);
  function changeUnit(nextUnit){
    setDimensions(current=>Object.fromEntries(Object.entries(current).map(([key,value])=>{
      if (value === '' || !Number.isFinite(Number(value))) return [key,value];
      const converted=convertUnit('Length',value,unit,nextUnit);
      return [key,String(Number(converted.toPrecision(12)))];
    })));
    setUnit(nextUnit);
  }

  return <div className="page-content geometry-page">
    <div className="page-intro"><div><div className="eyebrow"><span className="eyebrow-dot"/> THE SHAPE STUDIO <span className="eyebrow-divider">/</span> 03</div><h1>Give numbers a shape<span className="title-dot">.</span></h1><p>From flat sketches to solids in space. Pick a shape and make it yours.</p></div><div className="page-intro-note"><DraftingCompass size={17}/><span>GEOMETRY, MADE VISUAL</span></div></div>
    <div className="shape-picker card"><div className="section-label-row"><div><span className="small-label">01 / CHOOSE A SHAPE</span><h3>What are we exploring?</h3></div><span className="subtle-label">2D + 3D</span></div><div className="shape-buttons">{shapes.map(s=>{const Icon=shapeIcons[s.id];return <button key={s.id} className={`shape-option ${shape.id===s.id?'active':''}`} onClick={()=>setShapeId(s.id)}><Icon size={18} strokeWidth={1.6}/><span>{s.label}</span><small>{s.dim}</small></button>})}</div></div>
    <div className="geometry-grid">
      <section className="card shape-preview-card"><div className="section-label-row"><div><span className="small-label">02 / YOUR MODEL</span><h3>{shape.label}</h3></div><span className="pill subtle-pill">{shape.dim} VIEW</span></div><div className="shape-stage">{calculation.error?<div className="invalid-model"><strong>Let’s finish the dimensions.</strong><span>{calculation.error}</span></div>:shape.dim==='2D'?<Diagram shape={shape.id} values={dimensions} unit={unit}/>:<React.Suspense fallback={<div className="three-loading">Preparing your 3D model…</div>}><ThreeScene mode="shape" shape={shape.id} dimensions={dimensions} large/></React.Suspense>}<div className="stage-hint">{shape.dim==='3D'?<><Rotate3D size={14}/> Drag to rotate your model</>:<><Grid2X2 size={14}/> Diagram updates with your dimensions</>}</div></div><div className="shape-description"><span className="green-dot"/> {shape.description} <span>·</span> {shape.dim==='2D'?'Flat geometry':'Solid geometry'}</div></section>
      <section className="card dimensions-card"><div className="section-label-row"><div><span className="small-label">03 / MAKE IT YOURS</span><h3>Measurements</h3></div><Ruler size={18} className="muted-icon"/></div><p className="dimension-help">Enter dimensions in the same unit and we’ll do the rest.</p><div className="unit-selector"><label htmlFor="shape-unit">Unit of measurement</label><select id="shape-unit" value={unit} onChange={e=>changeUnit(e.target.value)}>{['mm','cm','m','km','in','ft'].map(u=><option key={u} value={u}>{u}</option>)}</select></div><div className="dimension-fields">{shape.fields.map(([key,label])=><label className="dimension-field" key={key}><span>{label} <small>{key}</small></span><div><input type="number" min="0" step="any" value={dimensions[key]??''} onChange={e=>setDimensions(prev=>({...prev,[key]:e.target.value}))} aria-label={`${label} in ${unit}`}/><span>{unit}</span></div></label>)}</div><div className="result-separator"/><div className="results-heading"><span className="small-label">THE RESULTS</span><span className="live-badge"><i/> LIVE</span></div>{calculation.error?<div className="dimension-error">{calculation.error}</div>:<div className="shape-results">{calculation.results.map(result=><div className="shape-result" key={result.label}><div><strong>{result.label}</strong><span>{result.formula}</span></div><output>{formatNumber(result.value,8)} <small>{unitPower(unit,result.power)}</small></output></div>)}</div>}<div className="dimensions-note"><Info size={14}/><span>Changing units converts your dimensions.</span></div></section>
    </div>
  </div>;
}
