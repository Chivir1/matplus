import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { formatNumber, solvePolynomial } from '../lib/math.js';
import { baseCalculate, distributionValue, linearRegression, matrixOperation, numberTable, parseNumberList, parsePairs, quadraticInequality, ratioSolution, solveSystem, statistics, vectorOperation } from '../lib/classwiz.js';
import { evaluateSheet } from '../lib/spreadsheet.js';

export const calculatorModes = [
  { id:'calculate', name:'Calculate', symbol:'ƒ', detail:'Scientific expressions' },
  { id:'complex', name:'Complex', symbol:'i', detail:'Complex arithmetic' },
  { id:'base', name:'Base-N', symbol:'01', detail:'Binary, octal, decimal, hex' },
  { id:'matrix', name:'Matrix', symbol:'▦', detail:'Matrix operations' },
  { id:'vector', name:'Vector', symbol:'↗', detail:'2D and 3D vectors' },
  { id:'statistics', name:'Statistics', symbol:'σ', detail:'Data and regression' },
  { id:'distribution', name:'Distribution', symbol:'∿', detail:'Probability distributions' },
  { id:'spreadsheet', name:'Spreadsheet', symbol:'▤', detail:'A small formula grid' },
  { id:'table', name:'Table', symbol:'▥', detail:'One or two functions' },
  { id:'equation', name:'Equation', symbol:'x²', detail:'Polynomial and systems' },
  { id:'inequality', name:'Inequality', symbol:'≤', detail:'Linear and quadratic' },
  { id:'ratio', name:'Ratio', symbol:'a:b', detail:'Find a missing term' },
];

export function CalculatorDialog({ title, onClose, children, wide=false }) {
  const dialogRef=useRef(null), closeRef=useRef(null), closeAction=useRef(onClose);
  closeAction.current=onClose;
  useEffect(() => {
    const previous=document.activeElement, overflow=document.body.style.overflow;
    document.body.style.overflow='hidden'; closeRef.current?.focus();
    const key=e=>{
      if(e.key==='Escape'){e.preventDefault();closeAction.current();return;}
      if(e.key!=='Tab')return;
      const root=dialogRef.current;
      const items=[...(root?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')||[])];
      if(!items.length)return;
      const first=items[0], last=items.at(-1);
      if(!root.contains(document.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus();}
      else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',key);
    return ()=>{document.removeEventListener('keydown',key);document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[]);
  return <div className="fx-dialog-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section ref={dialogRef} className={`fx-dialog ${wide?'fx-dialog-wide':''}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="fx-dialog-head"><div><small>MaT+ / CALCULATOR</small><h2>{title}</h2></div><button ref={closeRef} className="fx-icon-close" onClick={onClose} aria-label={`Close ${title}`}><X size={19}/></button></div>
      {children}
    </section>
  </div>;
}

export function ModePicker({ selected, onSelect, onClose }) {
  return <CalculatorDialog title="Calculation modes" onClose={onClose} wide>
    <p className="fx-dialog-intro">Choose a mode. Each is an initial working subset; more functions are coming in later phases.</p>
    <div className="fx-mode-grid">{calculatorModes.map((mode,i)=><button key={mode.id} className={`fx-mode-choice ${selected===mode.id?'selected':''}`} aria-pressed={selected===mode.id} onClick={()=>onSelect(mode.id)}>
      <span className="fx-mode-symbol" aria-hidden="true">{mode.symbol}</span><span className="fx-mode-copy"><strong>{mode.name}</strong><small>{mode.detail}</small></span><span className="fx-mode-index">{String(i+1).padStart(2,'0')}</span>
    </button>)}</div>
    <p className="fx-dialog-foot">MaT+ is inspired by the fx-991EX, not a complete emulation.</p>
  </CalculatorDialog>;
}

const defaults = {
  base:{a:'1010',b:'11',base:'2',operation:'+'},
  matrix:{size:2,a:[['1','2'],['3','4']],b:[['2','0'],['1','2']],operation:'add'},
  vector:{size:3,a:['1','2','3'],b:['4','5','6'],operation:'dot'},
  statistics:{kind:'one',numbers:'1, 2, 3, 4, 5',pairs:'1, 3\n2, 5\n3, 7'},
  distribution:{type:'normal-pd',x:'0',mean:'0',sigma:'1',lower:'-1',upper:'1',p:'0.5',n:'10',k:'3',lambda:'2'},
  spreadsheet:{cells:{A1:'10',A2:'20',A3:'=SUM(A1:A2)',B1:'=A3/2'}},
  table:{f:'x^2',g:'',start:'-2',end:'2',step:'1'},
  equation:{kind:'polynomial',equation:'x^2 - 5x + 6 = 0',size:2,rows:[['2','1','5'],['1','-1','1']]},
  inequality:{a:'1',b:'0',c:'-4',relation:'>='},
  ratio:{form:'A:B=C:X',a:'2',b:'3',c:'4',d:'6'},
};
function useModeData(mode, store, setStore) {
  const existing=store && typeof store==='object' && store[mode] && typeof store[mode]==='object' ? store[mode] : {};
  const data={...defaults[mode],...existing};
  const set=patch=>setStore(prev=>({...(prev && typeof prev==='object'?prev:{}),[mode]:{...defaults[mode],...(prev?.[mode]||{}),...patch}}));
  return [data,set];
}
function safe(fn){try{return {value:fn()};}catch(error){return {error:error.message||'Check your input.'};}}
function valueText(v){return v===null||v===undefined ? '—' : formatNumber(v,10);}
function Field({label,value,onChange,placeholder,inputMode='decimal',type='text'}) {
  return <label className="fx-field"><span>{label}</span><input type={type} inputMode={inputMode} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)} autoComplete="off" spellCheck="false"/></label>;
}
function Select({label,value,onChange,options}) {
  return <label className="fx-field"><span>{label}</span><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(([v,name])=><option value={v} key={v}>{name}</option>)}</select></label>;
}
function ErrorOr({result,children}) {
  return result.error ? <div className="fx-result fx-error" role="status">{result.error}</div> : children(result.value);
}
function Output({label='RESULT',children}) {
  return <div className="fx-result"><span>{label}</span><output aria-live="polite">{children}</output></div>;
}
function Panel({title,note,children}) {
  return <div className="fx-panel"><div className="fx-panel-title"><span>{title}</span><small>PROTOTYPE</small></div>{children}{note&&<p className="fx-panel-note">{note}</p>}</div>;
}
function resizeSquare(matrix,n){return Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>String(matrix?.[r]?.[c]??(r===c?'1':'0'))));}
function updateCell(matrix,row,col,value){return matrix.map((line,r)=>line.map((v,c)=>r===row&&c===col?value:v));}
function MatrixInputs({title,matrix,onChange}) {
  return <div className="fx-matrix-block"><strong>{title}</strong><div className="fx-matrix-grid" style={{gridTemplateColumns:`repeat(${matrix.length}, minmax(0,1fr))`}}>{matrix.flatMap((row,r)=>row.map((value,c)=><input key={`${r}-${c}`} aria-label={`${title} row ${r+1} column ${c+1}`} inputMode="decimal" value={value} onChange={e=>onChange(updateCell(matrix,r,c,e.target.value))}/>))}</div></div>;
}
function MatrixResult({value}) {
  if(!Array.isArray(value))return <Output>{valueText(value)}</Output>;
  return <div className="fx-result"><span>RESULT</span><div className="fx-output-matrix" role="status">{value.map((row,i)=><div key={i}>{row.map((v,j)=><strong key={j}>{valueText(v)}</strong>)}</div>)}</div></div>;
}
function BaseMode({data,set}) {
  const result=safe(()=>baseCalculate(data));
  return <Panel title="Base-N calculation" note="Signed integer arithmetic; division truncates toward zero. Bitwise operations use unbounded two’s complement, and negatives are displayed with a minus sign—not the device’s 32-bit display.">
    <div className="fx-form-grid"><Select label="Input base" value={data.base} onChange={base=>set({base})} options={[[2,'Binary'],[8,'Octal'],[10,'Decimal'],[16,'Hexadecimal']]}/><Select label="Operation" value={data.operation} onChange={operation=>set({operation})} options={[["+","A + B"],["-","A − B"],["*","A × B"],["/","A ÷ B (integer)"],["AND","A AND B"],["OR","A OR B"],["XOR","A XOR B"]]}/><Field label="Value A" value={data.a} onChange={a=>set({a})} inputMode="text"/><Field label="Value B" value={data.b} onChange={b=>set({b})} inputMode="text"/></div>
    <ErrorOr result={result}>{v=><div className="fx-result-list" role="status">{[['BIN',v.bin],['OCT',v.oct],['DEC',v.dec],['HEX',v.hex]].map(([k,n])=><div key={k}><span>{k}</span><strong>{n}</strong></div>)}</div>}</ErrorOr>
  </Panel>;
}
function MatrixMode({data,set}) {
  const result=safe(()=>matrixOperation(data.a,data.b,data.operation));
  const size=Number(data.size), setSize=value=>{const n=Number(value);set({size:n,a:resizeSquare(data.a,n),b:resizeSquare(data.b,n)});};
  return <Panel title="Matrix" note="Square 2×2 to 4×4 matrices. Results use floating-point arithmetic; rectangular matrices and additional operations are planned.">
    <div className="fx-form-grid"><Select label="Matrix size" value={size} onChange={setSize} options={[[2,'2 × 2'],[3,'3 × 3'],[4,'4 × 4']]}/><Select label="Operation" value={data.operation} onChange={operation=>set({operation})} options={[["add","A + B"],["subtract","A − B"],["multiply","A × B"],["determinant","det(A)"],["inverse","A⁻¹"],["transpose","Transpose A"]]}/></div>
    <div className="fx-matrices"><MatrixInputs title="Matrix A" matrix={data.a} onChange={a=>set({a})}/><MatrixInputs title="Matrix B" matrix={data.b} onChange={b=>set({b})}/></div>
    <ErrorOr result={result}>{v=><MatrixResult value={v}/>}</ErrorOr>
  </Panel>;
}
function VectorMode({data,set,angle}) {
  const result=safe(()=>vectorOperation(data.a,data.b,data.operation,angle));
  const resize=value=>{const n=Number(value), fit=arr=>Array.from({length:n},(_,i)=>String(arr?.[i]??'0'));set({size:n,a:fit(data.a),b:fit(data.b)});};
  return <Panel title="Vector" note={`Vectors have 2 or 3 components. Angles use ${angle}.`}>
    <div className="fx-form-grid"><Select label="Dimensions" value={data.size} onChange={resize} options={[[2,'2D'],[3,'3D']]}/><Select label="Operation" value={data.operation} onChange={operation=>set({operation})} options={[["add","A + B"],["subtract","A − B"],["dot","A · B"],["cross","A × B (3D)"],["magnitude","|A|"],["angle","Angle between A and B"]]}/></div>
    <div className="fx-matrices">{['a','b'].map(which=><div className="fx-matrix-block" key={which}><strong>Vector {which.toUpperCase()}</strong><div className="fx-vector-grid" style={{gridTemplateColumns:`repeat(${data[which].length}, minmax(0,1fr))`}}>{data[which].map((v,i)=><input key={i} aria-label={`Vector ${which.toUpperCase()} component ${i+1}`} inputMode="decimal" value={v} onChange={e=>set({[which]:data[which].map((x,j)=>j===i?e.target.value:x)})}/>)}</div></div>)}</div>
    <ErrorOr result={result}>{v=><Output>{Array.isArray(v)?`(${v.map(valueText).join(', ')})`:`${valueText(v)}${data.operation==='angle'?(angle==='DEG'?'°':' rad'):''}`}</Output>}</ErrorOr>
  </Panel>;
}
function StatisticsMode({data,set}) {
  const result=safe(()=>data.kind==='one'?statistics(parseNumberList(data.numbers)):linearRegression(parsePairs(data.pairs)));
  return <Panel title="Statistics" note="One-variable summary and linear regression are available. Additional regression models are planned.">
    <Select label="Analysis" value={data.kind} onChange={kind=>set({kind})} options={[["one","1-variable"],["linear","Linear regression"]]}/>
    <label className="fx-field fx-textarea"><span>{data.kind==='one'?'Values (comma or line separated)':'x, y pairs (one pair per line)'}</span><textarea value={data.kind==='one'?data.numbers:data.pairs} onChange={e=>set(data.kind==='one'?{numbers:e.target.value}:{pairs:e.target.value})}/></label>
    <ErrorOr result={result}>{v=><div className="fx-result-list" role="status">{(data.kind==='one'?[['n',v.n],['Σx',v.sum],['Mean x̄',v.mean],['Population σ',v.populationSD],['Sample s',v.sampleSD],['Median',v.median],['Minimum',v.min],['Maximum',v.max]]:[['n',v.n],['Slope b',v.slope],['Intercept a',v.intercept],['Correlation r',v.correlation]]).map(([k,n])=><div key={k}><span>{k}</span><strong>{valueText(n)}</strong></div>)}</div>}</ErrorOr>
  </Panel>;
}
function DistributionMode({data,set}) {
  const result=safe(()=>distributionValue(data.type,data));
  const fields=[];
  if(data.type==='normal-pd')fields.push(['x','x']);
  if(data.type==='normal-cd')fields.push(['lower','Lower'],['upper','Upper']);
  if(data.type==='inverse-normal')fields.push(['p','Cumulative probability']);
  if(data.type.startsWith('normal')||data.type==='inverse-normal')fields.push(['mean','Mean μ'],['sigma','Standard deviation σ']);
  if(data.type.startsWith('binomial'))fields.push(['n','Trials n'],['k','x'],['p','Probability p']);
  if(data.type.startsWith('poisson'))fields.push(['lambda','Mean λ'],['k','x']);
  return <Panel title="Distribution" note="Cumulative binomial and Poisson results mean P(X ≤ x). Values are numerical approximations.">
    <Select label="Distribution type" value={data.type} onChange={type=>set({type})} options={[["normal-pd","Normal probability density"],["normal-cd","Normal cumulative probability"],["inverse-normal","Inverse normal cumulative"],["binomial-pd","Binomial probability"],["binomial-cd","Binomial cumulative"],["poisson-pd","Poisson probability"],["poisson-cd","Poisson cumulative"]]}/>
    <div className="fx-form-grid">{fields.map(([key,label])=><Field key={key} label={label} value={data[key]} onChange={value=>set({[key]:value})}/>)}</div>
    <ErrorOr result={result}>{v=><Output label="APPROXIMATE RESULT">{valueText(v)}</Output>}</ErrorOr>
  </Panel>;
}
function SpreadsheetMode({data,set,angle}) {
  const [selected,setSelected]=useState('A1');
  const cells=data.cells && typeof data.cells==='object'?data.cells:{};
  const results=useMemo(()=>evaluateSheet(cells,angle),[cells,angle]);
  const selectedResult=results[selected];
  return <Panel title="Spreadsheet" note="A1:E10; scroll sideways to see the whole grid. Use numbers or formulas beginning with =; references and SUM(A1:B2) / MEAN(A1:B2) work. This is a limited prototype, not a full spreadsheet.">
    <div className="fx-sheet-scroll"><table className="fx-sheet"><thead><tr><th scope="col">#</th>{['A','B','C','D','E'].map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{Array.from({length:10},(_,i)=><tr key={i}><th scope="row">{i+1}</th>{['A','B','C','D','E'].map(col=>{const id=`${col}${i+1}`, result=results[id], raw=cells[id]??'';return <td key={id} className={selected===id?'selected':''}><input aria-label={`Cell ${id}`} value={raw} onFocus={()=>setSelected(id)} onChange={e=>set({cells:{...cells,[id]:e.target.value}})} autoComplete="off" spellCheck="false"/><small title={result?.error||''}>{String(raw).trim().startsWith('=')?(result?.error?'#ERROR':valueText(result?.value)):' '}</small></td>;})}</tr>)}</tbody></table></div>
    <div className={`fx-sheet-status ${selectedResult?.error?'is-error':''}`} role="status"><strong>{selected}</strong><span>{selectedResult?.error || (selectedResult?.empty?'Empty cell':`= ${valueText(selectedResult?.value)}`)}</span></div>
  </Panel>;
}
function TableMode({data,set,angle}) {
  const result=safe(()=>numberTable({...data,angleMode:angle}));
  return <Panel title="Function table" note={`Up to 100 rows. Trigonometry uses ${angle}; — means a function is undefined at that point.`}>
    <div className="fx-form-grid"><Field label="f(x)" value={data.f} onChange={f=>set({f})} inputMode="text"/><Field label="g(x) (optional)" value={data.g} onChange={g=>set({g})} inputMode="text"/><Field label="Start" value={data.start} onChange={start=>set({start})}/><Field label="End" value={data.end} onChange={end=>set({end})}/><Field label="Step" value={data.step} onChange={step=>set({step})}/></div>
    <ErrorOr result={result}>{rows=><div className="fx-table-scroll"><table className="fx-table"><thead><tr><th>x</th><th>f(x)</th>{data.g.trim()&&<th>g(x)</th>}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}><td>{valueText(row.x)}</td><td>{valueText(row.f)}</td>{data.g.trim()&&<td>{valueText(row.g)}</td>}</tr>)}</tbody></table></div>}</ErrorOr>
  </Panel>;
}
function resizeSystem(rows,n){return Array.from({length:n},(_,r)=>Array.from({length:n+1},(_,c)=>{const old=rows?.[r];if(c===n)return String(old?.at(-1)??'0');return String(old && c<old.length-1?old[c]:(r===c?'1':'0'));}));}
function EquationMode({data,set}) {
  const result=safe(()=>data.kind==='polynomial'?solvePolynomial(data.equation):solveSystem(data.rows));
  return <Panel title="Equation / function" note="Polynomials up to degree 2 and systems of 2–4 linear equations. Higher-degree polynomials are planned.">
    <Select label="Equation type" value={data.kind} onChange={kind=>set({kind})} options={[["polynomial","Linear or quadratic in x"],["system","Simultaneous linear equations"]]}/>
    {data.kind==='polynomial'?<Field label="Equation" value={data.equation} onChange={equation=>set({equation})} inputMode="text"/>:<><Select label="Number of unknowns" value={data.size} onChange={value=>{const n=Number(value);set({size:n,rows:resizeSystem(data.rows,n)});}} options={[[2,'2 unknowns'],[3,'3 unknowns'],[4,'4 unknowns']]}/><div className="fx-system"><div className="fx-system-labels" style={{gridTemplateColumns:`repeat(${Number(data.size)+1},minmax(0,1fr))`}}>{['x','y','z','w'].slice(0,Number(data.size)).map(v=><span key={v}>{v}</span>)}<span>=</span></div>{data.rows.map((row,r)=><div className="fx-system-row" style={{gridTemplateColumns:`repeat(${row.length},minmax(0,1fr))`}} key={r}>{row.map((value,c)=><input key={c} aria-label={`Equation ${r+1} ${c===row.length-1?'right hand side':`coefficient ${['x','y','z','w'][c]}`}`} inputMode="decimal" value={value} onChange={e=>set({rows:updateCell(data.rows,r,c,e.target.value)})}/>)}</div>)}</div></>}
    <ErrorOr result={result}>{v=>data.kind==='polynomial'?<div className="fx-result"><span>{v.summary}</span><output>{v.roots.length?v.roots.map((root,i)=><div key={i}>x{v.roots.length>1?i+1:''} = {root}</div>):v.detail}</output></div>:<div className="fx-result-list" role="status">{v.map((root,i)=><div key={i}><span>{['x','y','z','w'][i]}</span><strong>{valueText(root)}</strong></div>)}</div>}</ErrorOr>
  </Panel>;
}
function InequalityMode({data,set}) {
  const result=safe(()=>quadraticInequality(data));
  return <Panel title="Inequality" note="Solves ax² + bx + c compared with zero. Only real solutions to linear and quadratic inequalities are supported; endpoints are rounded.">
    <div className="fx-form-grid"><Field label="a" value={data.a} onChange={a=>set({a})}/><Field label="b" value={data.b} onChange={b=>set({b})}/><Field label="c" value={data.c} onChange={c=>set({c})}/><Select label="Relation to zero" value={data.relation} onChange={relation=>set({relation})} options={[[">","> 0"],[">=","≥ 0"],["<","< 0"],["<=","≤ 0"]]}/></div>
    <ErrorOr result={result}>{v=><Output label="REAL SOLUTION SET">{v}</Output>}</ErrorOr>
  </Panel>;
}
function RatioMode({data,set}) {
  const result=safe(()=>ratioSolution(data));
  return <Panel title="Ratio" note="The denominator of each ratio must be nonzero. Solutions use floating-point arithmetic.">
    <Select label="Form" value={data.form} onChange={form=>set({form})} options={[["A:B=C:X","A : B = C : X"],["A:B=X:D","A : B = X : D"]]}/>
    <div className="fx-form-grid"><Field label="A" value={data.a} onChange={a=>set({a})}/><Field label="B" value={data.b} onChange={b=>set({b})}/>{data.form==='A:B=C:X'?<Field label="C" value={data.c} onChange={c=>set({c})}/>:<Field label="D" value={data.d} onChange={d=>set({d})}/>}</div>
    <ErrorOr result={result}>{v=><Output label="MISSING TERM">X = {valueText(v)}</Output>}</ErrorOr>
  </Panel>;
}

export default function ModeWorkspace({ mode, store, setStore, angle }) {
  const [data,set]=useModeData(mode,store,setStore);
  if(mode==='base')return <BaseMode data={data} set={set}/>;
  if(mode==='matrix')return <MatrixMode data={data} set={set}/>;
  if(mode==='vector')return <VectorMode data={data} set={set} angle={angle}/>;
  if(mode==='statistics')return <StatisticsMode data={data} set={set}/>;
  if(mode==='distribution')return <DistributionMode data={data} set={set}/>;
  if(mode==='spreadsheet')return <SpreadsheetMode data={data} set={set} angle={angle}/>;
  if(mode==='table')return <TableMode data={data} set={set} angle={angle}/>;
  if(mode==='equation')return <EquationMode data={data} set={set}/>;
  if(mode==='inequality')return <InequalityMode data={data} set={set}/>;
  if(mode==='ratio')return <RatioMode data={data} set={set}/>;
  return null;
}
