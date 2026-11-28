import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Keyboard } from 'lucide-react';
import { evaluateExpression, formatNumber, realNumber, storableAnswer } from '../lib/math.js';
import { exactFraction, numericalSolve, numericalTool } from '../lib/classwiz.js';
import ModeWorkspace, { CalculatorDialog, calculatorModes, ModePicker } from './ClasswizModes.jsx';

// Only implemented secondary functions are printed as SHIFT/ALPHA legends.
const scientificKeys = [
  { label:'a⁄b', value:' / ', aria:'Fraction division' },
  { label:'√', value:'sqrt(', shift:{label:'∛',value:'cbrt('} },
  { label:'x²', value:'^2', shift:{label:'x³',value:'^3'} },
  { label:'xʸ', value:'^' },
  { label:'log', value:'log10(', shift:{label:'10ˣ',value:'10^('} },
  { label:'ln', value:'ln(', shift:{label:'eˣ',value:'exp('} },
  { label:'(−)', value:'-', alpha:'A', aria:'Negative sign' },
  { label:'%', value:'%', alpha:'B' },
  { label:'x⁻¹', value:'^(-1)', shift:{label:'x!',value:'!'}, alpha:'C' },
  { label:'sin', value:'sin(', shift:{label:'sin⁻¹',value:'asin('}, alpha:'D' },
  { label:'cos', value:'cos(', shift:{label:'cos⁻¹',value:'acos('}, alpha:'E' },
  { label:'tan', value:'tan(', shift:{label:'tan⁻¹',value:'atan('}, alpha:'F' },
  { label:'STO', action:'store', shift:{label:'RCL',action:'recall'} },
  { label:'ENG', action:'engineering', shift:{label:'i',value:'i'} },
  { label:'(', value:'(' },
  { label:')', value:')', alpha:'x' },
  { label:'S⇔D', action:'fraction', alpha:'y', aria:'Toggle exact fraction and decimal' },
  { label:'M+', action:'memory-add', shift:{label:'M−',action:'memory-subtract'}, alpha:'M' },
];
const commandKeys = [
  { label:'CALC', action:'variables', shift:{label:'SOLVE',action:'solve'} },
  { label:'∫ dx', action:'integral', shift:{label:'d/dx',action:'derivative'} },
  { label:'Σ', action:'sum' },
  { label:'i', value:'i' },
  { label:'DEG', action:'degree' },
  { label:'RAD', action:'radian' },
];
const numberKeys = [
  { label:'7',value:'7' }, { label:'8',value:'8' }, { label:'9',value:'9' }, { label:'DEL',action:'delete',type:'delete' }, { label:'AC',action:'clear',type:'clear' },
  { label:'4',value:'4' }, { label:'5',value:'5' }, { label:'6',value:'6' }, { label:'×',value:' × ',type:'operator' }, { label:'÷',value:' ÷ ',type:'operator' },
  { label:'1',value:'1' }, { label:'2',value:'2' }, { label:'3',value:'3' }, { label:'+',value:' + ',type:'operator' }, { label:'−',value:' − ',type:'operator' },
  { label:'0',value:'0' }, { label:'.',value:'.' }, { label:'×10ˣ',value:'e',type:'utility',aria:'Scientific exponent',shift:{label:'π',value:'π'},alpha:'e',alphaAria:'Euler constant' }, { label:'Ans',value:'Ans',type:'utility' }, { label:'=',action:'equals',type:'equals' },
];
const variableNames=['A','B','C','D','E','F','x','y','M'];
function keyName(key) {
  if(key.action==='delete')return 'Delete last character';
  if(key.action==='clear')return 'Clear expression';
  if(key.action==='equals')return 'Calculate result';
  return key.aria||key.label;
}
function storedText(value) {
  if(value && typeof value==='object' && Number.isFinite(value.re) && Number.isFinite(value.im)) return `${value.re}${value.im<0?'':'+'}${value.im}i`;
  return String(typeof value==='number'&&Number.isFinite(value)?value:0);
}
function engineering(value) {
  const n=realNumber(value);
  if(!Number.isFinite(n))throw new Error('Engineering notation is available for real results only.');
  if(n===0)return '0';
  const exponent=Math.floor(Math.log10(Math.abs(n))/3)*3;
  if(exponent < -300 || exponent > 300) return formatNumber(n);
  return `${formatNumber(n / 10**exponent, 9)} × 10^${exponent}`;
}
function VariableDialog({variables,setVariables,angle,ans,onClose}) {
  const [draft,setDraft]=useState(()=>Object.fromEntries(variableNames.map(name=>[name,storedText(variables?.[name])])));
  const [error,setError]=useState('');
  function save(e){
    e.preventDefault();
    try {
      const next={};
      for(const name of variableNames){const text=String(draft[name]).trim()||'0';const value=evaluateExpression(text,{angleMode:angle,ans});const stored=storableAnswer(value);if(stored===null)throw new Error(`${name} must have a finite numeric value.`);next[name]=stored;}
      setVariables(next);onClose();
    } catch(err){setError(err.message);}
  }
  return <CalculatorDialog title="Variables" onClose={onClose}>
    <p className="fx-dialog-intro">Set values for ALPHA variables. Enter a number or a supported expression; complex values such as 2+3i are allowed.</p>
    <form onSubmit={save}><div className="fx-variable-grid">{variableNames.map(name=><label className="fx-field" key={name}><span>{name}</span><input value={draft[name]} onChange={e=>setDraft({...draft,[name]:e.target.value})} aria-label={`Variable ${name}`} autoComplete="off" spellCheck="false"/></label>)}</div>{error&&<p className="fx-inline-error" role="alert">{error}</p>}<button className="fx-primary-button" type="submit">Save variables</button></form>
  </CalculatorDialog>;
}
function VariablePicker({type,variables,onPick,onClose}) {
  return <CalculatorDialog title={type==='store'?'Store result':'Recall variable'} onClose={onClose}>
    <p className="fx-dialog-intro">{type==='store'?'Choose a variable to receive the current result.':'Choose a variable to insert into the expression.'}</p>
    <div className="fx-variable-choices">{variableNames.map(name=><button key={name} onClick={()=>onPick(name)}><strong>{name}</strong><span>{storedText(variables?.[name])}</span></button>)}</div>
  </CalculatorDialog>;
}
function NumericalDialog({kind,expression,angle,onClose,onUse}) {
  const [source,setSource]=useState(()=>/\bx\b/.test(expression)?expression:(kind==='solve'?'x^2 - 2 = 0':'x^2'));
  const [point,setPoint]=useState(kind==='solve'?'1':'2');
  const [lower,setLower]=useState('0'),[upper,setUpper]=useState(kind==='sum'?'5':'1');
  const [result,setResult]=useState(null);
  const title={integral:'Definite integral',derivative:'Numerical derivative',sum:'Summation',solve:'Solve for x'}[kind];
  function run(e){e.preventDefault();try{const value=kind==='solve'?numericalSolve(source,point,angle).root:numericalTool({kind,expression:source,point,lower,upper,angleMode:angle});setResult({value});}catch(err){setResult({error:err.message});}}
  return <CalculatorDialog title={title} onClose={onClose}>
    <p className="fx-dialog-intro">{kind==='solve'?'Numerically find one root near your initial guess. Convergence and other roots are not guaranteed.':'Numerical results are approximate. Check important results independently.'} Trigonometry uses {angle}.</p>
    <form onSubmit={run} className="fx-numerical-form"><label className="fx-field"><span>{kind==='solve'?'Expression or equation in x':'Function f(x)'}</span><input aria-label={kind==='solve'?'Expression or equation in x':'Function f(x)'} value={source} onChange={e=>{setSource(e.target.value);setResult(null);}} autoComplete="off" spellCheck="false"/></label><div className="fx-form-grid">{kind==='derivative'||kind==='solve'?<label className="fx-field"><span>{kind==='solve'?'Initial guess':'x'}</span><input inputMode="decimal" value={point} onChange={e=>{setPoint(e.target.value);setResult(null);}}/></label>:<><label className="fx-field"><span>{kind==='sum'?'Start (integer)':'Lower bound'}</span><input inputMode="decimal" value={lower} onChange={e=>{setLower(e.target.value);setResult(null);}}/></label><label className="fx-field"><span>{kind==='sum'?'End (integer)':'Upper bound'}</span><input inputMode="decimal" value={upper} onChange={e=>{setUpper(e.target.value);setResult(null);}}/></label></>}</div><button className="fx-primary-button" type="submit">Calculate</button></form>
    {result&&(result.error?<p className="fx-inline-error" role="alert">{result.error}</p>:<div className="fx-numerical-result"><div><small>APPROXIMATE RESULT</small><output>{formatNumber(result.value,10)}</output></div><button onClick={()=>onUse(result.value)}>Use result</button></div>)}
  </CalculatorDialog>;
}
function OptionsDialog({onClose,onInsert,onOpen}) {
  const options=[['Absolute value','abs('],['Imaginary unit','i'],['Conjugate','conj('],['Real part','re('],['Imaginary part','im('],['Argument','arg('],['sinh','sinh('],['cosh','cosh('],['tanh','tanh('],['π','π']];
  return <CalculatorDialog title="Calculator options" onClose={onClose}>
    <p className="fx-dialog-intro">Insert a function, or open a numerical tool.</p>
    <div className="fx-options-list">{options.map(([label,value])=><button key={label} onClick={()=>onInsert(value)}>{label}<span>＋</span></button>)}</div>
    <div className="fx-option-actions"><button onClick={()=>onOpen('variables')}>Variables</button><button onClick={()=>onOpen('derivative')}>Derivative</button><button onClick={()=>onOpen('integral')}>Integral</button><button onClick={()=>onOpen('sum')}>Summation</button><button onClick={()=>onOpen('solve')}>Solve for x</button></div>
  </CalculatorDialog>;
}

export default function Calculator({ expression,setExpression,angle,setAngle,ans,setAns,onSave,history,variables,setVariables,mode,setMode,modeData,setModeData }) {
  const inputRef=useRef(null), workspaceHeadingRef=useRef(null), calculatorMenuRef=useRef(null);
  const [copied,setCopied]=useState(false), [shift,setShift]=useState(false), [alpha,setAlpha]=useState(false);
  const [frozen,setFrozen]=useState(null), [format,setFormat]=useState('decimal'), [notice,setNotice]=useState('');
  const [dialog,setDialog]=useState(null), [menuOpen,setMenuOpen]=useState(false), [replayIndex,setReplayIndex]=useState(-1);
  const activeMode=calculatorModes.some(m=>m.id===mode)?mode:'calculate';
  const activeInfo=calculatorModes.find(m=>m.id===activeMode);
  const isCalculator=activeMode==='calculate'||activeMode==='complex';
  // Every ALPHA register exists from the outset and starts at zero.
  const variableSet=useMemo(()=>Object.assign(Object.fromEntries(variableNames.map(name=>[name,0])), variables&&typeof variables==='object'?variables:{}),[variables]);
  const calculated=useMemo(()=>{
    if(!expression.trim())return {display:'0',value:0,empty:true};
    try{const value=evaluateExpression(expression,{angleMode:angle,ans,variables:variableSet});return {display:formatNumber(value),value};}
    catch(error){return {display:'—',error:error.message};}
  },[expression,angle,ans,variableSet]);
  const result=frozen?.expression===expression&&frozen?.angle===angle&&frozen?.variables===variableSet?frozen.result:calculated;
  let displayed=result.display;
  if(!result.error&&!result.empty){
    try{if(format==='fraction')displayed=exactFraction(expression);else if(format==='engineering')displayed=engineering(result.value);}catch{displayed=result.display;}
  }
  function restoreCursor(pos,focus){requestAnimationFrame(()=>{if(focus)inputRef.current?.focus();inputRef.current?.setSelectionRange(pos,pos);});}
  function calculate(){
    if(result.error||result.empty)return;
    const answer=storableAnswer(result.value);
    setFrozen({expression,angle,variables:variableSet,result});
    if(answer!==null)setAns(answer);
    onSave({expression,result:displayed,angle,id:Date.now()});
    setReplayIndex(-1);setNotice('RESULT SAVED');
  }
  function insert(value){
    const input=inputRef.current, focused=document.activeElement===input;
    const start=focused?(input.selectionStart??expression.length):expression.length;
    const end=focused?(input.selectionEnd??start):expression.length;
    setFrozen(null);setFormat('decimal');setNotice('');
    setExpression(expression.slice(0,start)+value+expression.slice(end));restoreCursor(start+value.length,focused);
  }
  function setAngleMode(value){setFrozen(null);setAngle(value);setNotice('');}
  function handle(key){
    const input=inputRef.current, focused=document.activeElement===input;
    let start=focused?(input.selectionStart??expression.length):expression.length;
    let end=focused?(input.selectionEnd??start):expression.length;
    if(key.action==='equals'){calculate();return;}
    if(key.action==='degree'||key.action==='radian'){setAngleMode(key.action==='degree'?'DEG':'RAD');return;}
    if(key.action==='variables'||key.action==='integral'||key.action==='derivative'||key.action==='sum'||key.action==='solve'){setDialog(key.action);return;}
    if(key.action==='store'||key.action==='recall'){
      if(key.action==='store'&&(result.error||result.empty||storableAnswer(result.value)===null)){setNotice('CALCULATE A FINITE RESULT FIRST');return;}
      setDialog(key.action);return;
    }
    if(key.action==='fraction'){
      if(result.error||result.empty)return;
      if(format==='fraction'){setFormat('decimal');setNotice('DECIMAL');return;}
      try{exactFraction(expression);setFormat('fraction');setNotice('EXACT RATIONAL');}catch(error){setNotice(error.message.toUpperCase());}
      return;
    }
    if(key.action==='engineering'){
      if(result.error||result.empty)return;
      try{engineering(result.value);setFormat(format==='engineering'?'decimal':'engineering');setNotice(format==='engineering'?'DECIMAL':'ENGINEERING NOTATION');}catch(error){setNotice(error.message.toUpperCase());}
      return;
    }
    if(key.action==='memory-add'||key.action==='memory-subtract'){
      if(result.error||result.empty){setNotice('CALCULATE A FINITE RESULT FIRST');return;}
      try{
        const value=evaluateExpression(key.action==='memory-add'?'M+Ans':'M-Ans',{angleMode:angle,ans:storableAnswer(result.value),variables:variableSet});
        const next=storableAnswer(value);if(next===null)throw new Error('Memory result is not finite.');
        setVariables(prev=>({...prev,M:next}));setNotice(`M = ${storedText(next)}`);
      }catch(error){setNotice(error.message.toUpperCase());}
      return;
    }
    setFrozen(null);setFormat('decimal');setNotice('');
    if(key.action==='clear'){setExpression('');restoreCursor(0,focused);setReplayIndex(-1);return;}
    if(key.action==='delete'){
      if(start===end&&start>0)start--;
      setExpression(expression.slice(0,start)+expression.slice(end));restoreCursor(start,focused);return;
    }
    let value=key.value;
    if((key.label==='−'||key.label==='+')&&/\d[eE]$/.test(expression.slice(0,start)))value=key.label==='−'?'-':'+';
    if(value!==undefined){setExpression(expression.slice(0,start)+value+expression.slice(end));restoreCursor(start+value.length,focused);}
  }
  function press(original){
    if(alpha){setAlpha(false);setShift(false);if(original.alpha)handle({value:original.alpha,label:original.alpha});else setNotice('NO ALPHA FUNCTION ON THIS KEY');return;}
    if(shift){setShift(false);if(original.shift)handle({...original,...original.shift,action:original.shift.action,value:original.shift.value,aria:original.shift.aria});else setNotice('NO SHIFT FUNCTION ON THIS KEY');return;}
    handle(original);
  }
  function moveCursor(delta){const input=inputRef.current;if(!input)return;const position=(document.activeElement===input?input.selectionStart:expression.length)??expression.length;input.focus({preventScroll:true});input.setSelectionRange(Math.max(0,Math.min(expression.length,position+delta)),Math.max(0,Math.min(expression.length,position+delta)));}
  function replay(direction){
    if(!history?.length){setNotice('NO CALCULATION HISTORY');return;}
    const next=Math.max(-1,Math.min(history.length-1,replayIndex+direction));setReplayIndex(next);
    const entry=next<0?null:history[next];setExpression(entry?.expression||'');if(entry?.angle)setAngle(entry.angle);setFrozen(null);setFormat('decimal');setNotice(entry?'HISTORY REPLAY':'READY');
  }
  async function copy(){if(result.error||result.empty)return;try{await navigator.clipboard.writeText(displayed);setCopied(true);setTimeout(()=>setCopied(false),1600);}catch{setNotice('COPY UNAVAILABLE IN THIS PREVIEW');}}
  function selectMode(value){
    const nextIsCalculator=value==='calculate'||value==='complex';
    setMode(value);setMenuOpen(false);setShift(false);setAlpha(false);setNotice('');setFormat('decimal');
    // When the old mode's opener unmounts, put focus somewhere useful in the
    // new mode instead of leaving it on the document body.
    if(isCalculator!==nextIsCalculator) requestAnimationFrame(()=>{(nextIsCalculator?calculatorMenuRef.current:workspaceHeadingRef.current)?.focus({preventScroll:true});});
  }
  function chooseVariable(name){
    if(dialog==='store'){
      const value=storableAnswer(result.value);if(value!==null){setVariables(prev=>({...prev,[name]:value}));setNotice(`${name} = ${storedText(value)}`);}
    } else insert(name);
    setDialog(null);
  }
  return <section className="calculator-card fx-calculator" aria-label="Scientific calculator">
    {isCalculator?<>
      <div className="calculator-display fx-display">
        <div className="display-top"><div><span>{activeMode==='complex'?'COMPLEX':'CALCULATE'}</span><span>LINE</span>{shift&&<span className="shift-status">SHIFT</span>}{alpha&&<span className="alpha-status">ALPHA</span>}</div><span className="display-status">{angle}</span></div>
        <label htmlFor="calculator-expression" className="sr-only">Calculator expression</label>
        <input ref={inputRef} id="calculator-expression" aria-label="Calculator expression" autoComplete="off" autoCorrect="off" spellCheck="false" value={expression} onChange={e=>{setFrozen(null);setFormat('decimal');setNotice('');setExpression(e.target.value);}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();calculate();}}} placeholder="0"/>
        <div className={`display-result ${result.empty?'is-empty':''}`}><span className="equals-sign">=</span><output aria-live="polite" title={result.error||displayed}>{displayed}</output><button className="copy-display" onClick={copy} aria-label="Copy result" title={copied?'Copied':'Copy result'}>{copied?<Check size={17}/>:<Copy size={17}/>}</button></div>
        <div className="display-bottom"><span title={result.error||notice}>{result.error?result.error:notice||'READY'}</span><span>{result.error?'CHECK EXPRESSION':'MaT+ SCIENTIFIC'}</span></div>
      </div>
      <div className="fx-primary-keys">
        <button className={`fx-modifier shift-key ${shift?'selected':''}`} onPointerDown={e=>e.preventDefault()} onClick={()=>{setShift(!shift);setAlpha(false);setNotice('');}} aria-pressed={shift}>SHIFT</button>
        <button className={`fx-modifier alpha-key ${alpha?'selected':''}`} onPointerDown={e=>e.preventDefault()} onClick={()=>{setAlpha(!alpha);setShift(false);setNotice('');}} aria-pressed={alpha}>ALPHA</button>
        <div className="fx-arrows" aria-label="Cursor and history controls"><button aria-label="Previous calculation" onPointerDown={e=>e.preventDefault()} onClick={()=>replay(1)}>▲</button><button aria-label="Move cursor left" onPointerDown={e=>e.preventDefault()} onClick={()=>moveCursor(-1)}>◀</button><button aria-label="Move cursor right" onPointerDown={e=>e.preventDefault()} onClick={()=>moveCursor(1)}>▶</button><button aria-label="Next calculation" onPointerDown={e=>e.preventDefault()} onClick={()=>replay(-1)}>▼</button></div>
        <button ref={calculatorMenuRef} className="fx-mode-key" onClick={()=>{setShift(false);setAlpha(false);setMenuOpen(true);}} aria-label="Open calculator mode menu"><small>MODES</small>MENU</button>
        <button className="fx-mode-key" onClick={()=>{setShift(false);setAlpha(false);setDialog('options');}}><small>TOOLS</small>OPTN</button>
      </div>
      <div className="fx-command-grid" aria-label="Calculator tools">{commandKeys.map((key,i)=><div className="fx-key-wrap" key={i}><div className="fx-key-legends"><span className={shift?'active':''}>{key.shift?.label||' '}</span><span> </span></div><button type="button" className={`calc-key fx-command ${key.action==='degree'&&angle==='DEG'||key.action==='radian'&&angle==='RAD'?'angle-active':''}`} aria-label={shift&&key.shift?`SHIFT ${key.shift.label}`:keyName(key)} onPointerDown={e=>e.preventDefault()} aria-pressed={key.action==='degree'?angle==='DEG':key.action==='radian'?angle==='RAD':undefined} onClick={()=>press(key)}>{key.label}</button></div>)}</div>
      <div className="scientific-keypad fx-scientific" aria-label="Scientific functions">{scientificKeys.map((key,i)=><div className="fx-key-wrap" key={i}><div className="fx-key-legends"><span className={shift?'active':''}>{key.shift?.label||' '}</span><span className={alpha?'active':''}>{key.alpha||' '}</span></div><button type="button" className="calc-key function" aria-label={alpha&&key.alpha?`ALPHA ${key.alpha}`:shift&&key.shift?`SHIFT ${key.shift.label}`:keyName(key)} onPointerDown={e=>e.preventDefault()} onClick={()=>press(key)}>{key.label}</button></div>)}</div>
      <div className="number-keypad" aria-label="Calculator keypad">{numberKeys.map((key,i)=><button key={i} type="button" className={`calc-key ${key.type||'number'} ${key.shift||key.alpha?'fx-number-layered':''}`} aria-label={alpha&&key.alpha?`ALPHA ${key.alphaAria||key.alpha}`:shift&&key.shift?`SHIFT ${key.shift.label}`:keyName(key)} onPointerDown={e=>e.preventDefault()} onClick={()=>press(key)}>{key.shift&&<span className="fx-number-shift" aria-hidden="true">{key.shift.label}</span>}{key.alpha&&<span className="fx-number-alpha" aria-hidden="true">{key.alpha}</span>}<span>{key.label}</span></button>)}</div>
      <div className="calculator-foot"><span><Keyboard size={14}/> Keyboard friendly</span><span>SHIFT + KEY FOR ALTERNATES</span></div>
    </>:<>
      <div className="fx-workspace-header"><div><small>CALCULATOR MODE / {String(calculatorModes.findIndex(m=>m.id===activeMode)+1).padStart(2,'0')}</small><h1 ref={workspaceHeadingRef} tabIndex={-1}>{activeInfo.name}</h1><p>{activeInfo.detail}</p></div><span>{angle}</span></div>
      <div className="fx-workspace-toolbar"><button onClick={()=>setMenuOpen(true)} aria-label="Open calculator mode menu">MENU <span>All modes</span></button><button onClick={()=>selectMode('calculate')}>← Calculate</button><div className="fx-angle-mini"><button className={angle==='DEG'?'selected':''} aria-pressed={angle==='DEG'} onClick={()=>setAngleMode('DEG')}>DEG</button><button className={angle==='RAD'?'selected':''} aria-pressed={angle==='RAD'} onClick={()=>setAngleMode('RAD')}>RAD</button></div></div>
      <ModeWorkspace mode={activeMode} store={modeData} setStore={setModeData} angle={angle}/>
    </>}
    {menuOpen&&<ModePicker selected={activeMode} onSelect={selectMode} onClose={()=>setMenuOpen(false)}/>}
    {dialog==='options'&&<OptionsDialog onClose={()=>setDialog(null)} onInsert={value=>{setDialog(null);insert(value);}} onOpen={setDialog}/>}
    {dialog==='variables'&&<VariableDialog variables={variableSet} setVariables={setVariables} angle={angle} ans={ans} onClose={()=>setDialog(null)}/>}
    {(dialog==='store'||dialog==='recall')&&<VariablePicker type={dialog} variables={variableSet} onPick={chooseVariable} onClose={()=>setDialog(null)}/>}
    {['integral','derivative','sum','solve'].includes(dialog)&&<NumericalDialog key={dialog} kind={dialog} expression={expression} angle={angle} onClose={()=>setDialog(null)} onUse={value=>{setExpression(String(value));setFrozen(null);setFormat('decimal');setNotice('APPROXIMATE RESULT');setDialog(null);}}/>}
  </section>;
}
