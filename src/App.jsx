import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, BookOpen, Calculator as CalculatorIcon, ChartSpline,
  Check, ChevronRight, CircleHelp, Clock3, FunctionSquare, History, Lightbulb,
  ListChecks, Menu, Ruler, Shapes, Sparkles, Trash2, X,
} from 'lucide-react';
import Calculator from './components/Calculator.jsx';
import GraphPanel from './components/GraphPanel.jsx';
import Geometry from './components/Geometry.jsx';
import { Challenge, EquationSolver, FormulaLibrary, PageIntro, UnitConverter } from './components/Tools.jsx';
import { roadmap } from './lib/roadmap.js';
import { readLocalState, writeLocalState } from './lib/storage.js';

const defaultFunctions = [
  { id: 'f', name: 'f', expression: '2*sin(x)', color: '#ef7487', visible: true },
  { id: 'g', name: 'g', expression: '0.15*x^2 - 2', color: '#e8c2a4', visible: true },
];
const navItems = [
  { id: 'calculator', label: 'Calculator', detail: 'Scientific calculator', icon: CalculatorIcon },
  { id: 'graph', label: 'Graph studio', detail: '2D & 3D graphs', icon: ChartSpline },
  { id: 'geometry', label: 'Shape studio', detail: 'Shapes & measurements', icon: Shapes },
  { id: 'solver', label: 'Equation solver', detail: 'Find the unknown', icon: FunctionSquare },
  { id: 'converter', label: 'Unit converter', detail: 'Convert measurements', icon: Ruler },
  { id: 'library', label: 'Formula library', detail: 'Your reference shelf', icon: BookOpen },
  { id: 'challenge', label: 'Challenges', detail: 'A little practice', icon: Sparkles },
];

function pageFromHash() {
  const id = window.location.hash.replace(/^#\/?/, '');
  return navItems.some(item => item.id === id) ? id : 'calculator';
}
function canPersist() {
  try {
    const key = 'matplus.storage-check';
    localStorage.setItem(key, '1');
    localStorage.removeItem(key);
    return true;
  } catch { return false; }
}
function useLocalState(key, initial) {
  const [value, setValue] = useState(() => { try { return readLocalState(localStorage, key, initial); } catch { return initial; } });
  useEffect(() => { try { writeLocalState(localStorage, key, value); } catch {} }, [key, value]);
  return [value, setValue];
}
// Keep keyboard focus inside an open overlay and return it to the opener.
function useDialogFocus(onClose) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const closeAction = useRef(onClose);
  closeAction.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); closeAction.current(); return; }
      if (e.key !== 'Tab') return;
      const dialog = dialogRef.current;
      const focusable = [...(dialog?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || [])];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (!dialog.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = oldOverflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return { dialogRef, closeRef };
}
function Brand({ onHome, compact = false }) {
  return <button className={`brand ${compact ? 'brand-compact' : ''}`} onClick={onHome} aria-label="MaT+ calculator home">
    <span className="brand-name"><span className="brand-m">M</span>aT<span className="brand-plus">+</span></span>
    {!compact && <span className="brand-subtitle">SCIENTIFIC · MATH STUDIO</span>}
  </button>;
}
function Header({ page, onMenu, onHome, onHistory, onHelp, menuOpen, menuButtonRef, persistent }) {
  const current = navItems.find(item => item.id === page)?.label || 'Calculator';
  return <header className="topbar">
    <button ref={menuButtonRef} className="menu-toggle" onClick={onMenu} aria-label="Open navigation menu" aria-expanded={menuOpen} aria-controls="app-navigation" title="Open menu"><Menu size={25}/></button>
    <Brand onHome={onHome}/>
    <div className="topbar-path"><span>MaT+ / </span><strong>{current.toUpperCase()}</strong></div>
    <div className="topbar-actions">
      <span className="local-status"><i/> {persistent ? 'Saved on this browser' : 'Temporary session'}</span>
      <button className="top-history" onClick={onHistory} aria-label="Open calculation history" title="History"><History size={20}/><span>History</span></button>
      <button className="top-help" onClick={onHelp} aria-label="Open help" title="Help"><CircleHelp size={20}/></button>
    </div>
  </header>;
}
function NavigationDrawer({ open, page, onNavigate, onClose, onRoadmap, onHelp }) {
  const drawerRef = useRef(null);
  const closeRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const focusable = [...(drawerRef.current?.querySelectorAll('button:not([disabled]), a[href], input, select, [tabindex]:not([tabindex="-1"])') || [])];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (!drawerRef.current.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = oldOverflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open, onClose]);
  return <>
    <div className={`nav-scrim ${open ? 'open' : ''}`} onClick={onClose} aria-hidden="true"/>
    <aside id="app-navigation" ref={drawerRef} className={`navigation-drawer ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="Navigation menu" aria-hidden={!open} inert={!open}>
      <div className="drawer-brand-row"><Brand compact onHome={() => onNavigate('calculator')}/><button ref={closeRef} className="nav-close" onClick={onClose} aria-label="Close navigation menu"><X size={21}/></button></div>
      <div className="nav-section-title"><span>YOUR TOOLS</span><span>01 — 07</span></div>
      <nav className="drawer-nav" aria-label="Main navigation">
        {navItems.map(({ id, label, detail, icon: Icon }) => <button key={id} className={`drawer-nav-item ${page === id ? 'active' : ''}`} aria-current={page === id ? 'page' : undefined} onClick={() => onNavigate(id)}>
          <Icon size={19} strokeWidth={1.7}/><span><strong>{label}</strong><small>{detail}</small></span><ChevronRight className="nav-chevron" size={16}/>
        </button>)}
      </nav>
      <div className="drawer-bottom">
        <button onClick={onRoadmap}><ListChecks size={18}/><span>30-step journey</span><ArrowUpRight size={15}/></button>
        <button onClick={onHelp}><CircleHelp size={18}/><span>Help & shortcuts</span><ArrowUpRight size={15}/></button>
        <p>MADE FOR CURIOUS MINDS <span>✦</span></p>
      </div>
    </aside>
  </>;
}
function Modal({ title, onClose, children, className = '' }) {
  const { dialogRef, closeRef } = useDialogFocus(onClose);
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section ref={dialogRef} className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><div><span className="small-label">MaT+ / MATH STUDIO</span><h2>{title}</h2></div><button ref={closeRef} className="icon-button" onClick={onClose} aria-label={`Close ${title}`}><X size={19}/></button></div>{children}</section></div>;
}
function HistoryDrawer({ history, onClose, onUse, onClear, persistent }) {
  const [confirmClear, setConfirmClear] = useState(false);
  const { dialogRef, closeRef } = useDialogFocus(onClose);
  return <div className="drawer-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><aside ref={dialogRef} className="history-drawer" role="dialog" aria-modal="true" aria-label="Calculation history"><div className="drawer-heading"><div><span className="small-label">YOUR RECENT THINKING</span><h2>History<span className="title-dot">.</span></h2></div><button ref={closeRef} className="icon-button" onClick={onClose} aria-label="Close history"><X size={19}/></button></div><p>{persistent ? 'Calculations are saved on this browser, just for you.' : 'Calculations are kept only while this preview is open.'}</p>{history.length ? <><div className="history-list">{history.map((h, i) => <button key={`${h.id}-${i}`} className="history-item" onClick={() => onUse(h)}><span>{h.expression}</span><strong>= {h.result}</strong><small>{h.angle} <ArrowUpRight size={13}/></small></button>)}</div>{confirmClear ? <div className="history-confirm"><span>Clear all calculation history?</span><button onClick={() => { onClear(); setConfirmClear(false); }}>Confirm clear</button><button onClick={() => setConfirmClear(false)}>Cancel</button></div> : <button className="clear-history" onClick={() => setConfirmClear(true)}><Trash2 size={15}/> Clear history</button>}</> : <div className="history-empty"><Clock3 size={25}/><h3>A fresh start.</h3><p>Press = or Enter on the calculator and your recent work will appear here.</p></div>}</aside></div>;
}
function HelpModal({ onClose, persistent }) {
  return <Modal title="A quick tour" onClose={onClose}><div className="help-content"><p>Welcome to MaT+. The top-left menu opens the other MaT+ tools; the calculator’s MENU chooses a calculation mode.</p><div className="help-item"><span>01</span><div><strong>Calculate your way</strong><p>Type or use the keypad. Try <code>sqrt(144)</code>, <code>sin(30)</code>, <code>2^8</code> or <code>ln(2)</code>. Choose DEG or RAD; press Enter or = to save. SHIFT and ALPHA activate the labelled secondary keys; π is SHIFT + ×10ˣ. S⇔D shows exact fractions only for rational arithmetic. OPTN opens extra tools.</p></div></div><div className="help-item"><span>02</span><div><strong>Bring a function to life</strong><p>Graph explicit <code>y = f(x)</code> in 2D or <code>z = f(x,y)</code> in 3D. Graph trigonometry uses radians. Drag to explore; use the buttons or scroll to zoom.</p></div></div><div className="help-item"><span>03</span><div><strong>Go beyond the calculator</strong><p>Use the menu for preset shapes, unit conversions, a linear or quadratic equation, and the formula library.</p></div></div><div className="help-item"><span>04</span><div><strong>Keep it yours</strong><p>{persistent ? 'Your history and saved formulas stay in this browser. They do not sync between devices yet.' : 'This preview keeps history and favorites only for the current session.'} No account is needed.</p></div></div></div></Modal>;
}
function RoadmapModal({ onClose }) {
  const complete = roadmap.filter(s => s[2] === 'done').length;
  return <Modal title="The 30-step journey" onClose={onClose} className="roadmap-modal"><p className="roadmap-intro">Built means an initial prototype, not a finished product. Later milestones may take more work than the foundations.</p><div className="roadmap-progress"><div><strong>{complete} <span>/ 30</span></strong><small>PROTOTYPE MILESTONES BUILT</small></div><div className="progress-track"><span style={{ width: `${complete / 30 * 100}%` }}/></div></div><div className="roadmap-list">{roadmap.map(([title, description, status], index) => <div className="roadmap-row" key={title}><span className={`roadmap-number ${status}`}>{status === 'done' ? <Check size={15}/> : String(index + 1).padStart(2, '0')}</span><div><strong>{title}</strong><p>{description}</p></div><small>{status === 'done' ? 'BUILT' : status === 'progress' ? 'PARTIAL' : 'NEXT'}</small></div>)}</div></Modal>;
}

export default function App() {
  const [page, setPage] = useState(pageFromHash);
  const [expression, setExpression] = useLocalState('expression', '');
  const [angle, setAngle] = useLocalState('angle', 'DEG');
  const [ans, setAns] = useLocalState('ans', 0);
  const [history, setHistory] = useLocalState('history', []);
  const [calcMode, setCalcMode] = useLocalState('calculator-mode', 'calculate');
  const [calcVariables, setCalcVariables] = useLocalState('calculator-variables', {});
  const [modeData, setModeData] = useLocalState('calculator-mode-data', {});
  const [functions, setFunctions] = useLocalState('functions', defaultFunctions);
  const [surface, setSurface] = useLocalState('surface', 'sin(x)*cos(y)');
  const [favorites, setFavorites] = useLocalState('favorites', []);
  const [graphMode, setGraphMode] = useState('2D');
  const [shapeId, setShapeId] = useState('circle');
  const [equation, setEquation] = useState('x^2 - 5x + 6 = 0');
  const [menuOpen, setMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [persistent] = useState(canPersist);
  const menuButtonRef = useRef(null);

  useEffect(() => { const onHash = () => setPage(pageFromHash()); window.addEventListener('hashchange', onHash); return () => window.removeEventListener('hashchange', onHash); }, []);
  // A stable callback avoids restarting the drawer's focus management on each render.
  const closeMenu = React.useCallback(() => setMenuOpen(false), []);
  function goTo(id) {
    setPage(id);
    setMenuOpen(false);
    try { if (window.location.hash !== `#/${id}`) window.location.hash = `/${id}`; } catch {}
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function saveCalculation(item) { setHistory(prev => [item, ...prev].slice(0, 50)); }
  function useHistory(item) { setExpression(item.expression); setAngle(item.angle || 'DEG'); setCalcMode('calculate'); setHistoryOpen(false); goTo('calculator'); }
  function onTry(item) {
    if (item.action === 'geometry') { setShapeId(item.shape || 'circle'); goTo('geometry'); }
    else if (item.action === 'solver') { setEquation(item.example || 'x^2 - 5x + 6 = 0'); goTo('solver'); }
    else if (item.action === 'graph') { setFunctions(prev => prev.map((f, i) => i === 0 ? { ...f, expression: item.example, visible: true } : { ...f, visible: false })); setGraphMode('2D'); goTo('graph'); }
    else { setCalcMode('calculate'); setExpression(item.example || 'sin(30)'); if ((item.example || '').includes('sin(')) setAngle('DEG'); goTo('calculator'); }
  }
  function graphEquation(expr) { setFunctions(prev => prev.map((f, i) => i === 0 ? { ...f, expression: expr, visible: true } : { ...f, visible: false })); setGraphMode('2D'); goTo('graph'); }
  const calculatorProps = { expression, setExpression, angle, setAngle, ans, setAns, onSave: saveCalculation, history, variables: calcVariables, setVariables: setCalcVariables, mode: calcMode, setMode: setCalcMode, modeData, setModeData };
  const graphProps = { functions, setFunctions, surface, setSurface, mode: graphMode, setMode: setGraphMode };

  return <div className="app-shell">
    <Header page={page} onMenu={() => setMenuOpen(true)} onHome={() => goTo('calculator')} onHistory={() => setHistoryOpen(true)} onHelp={() => setHelpOpen(true)} menuOpen={menuOpen} menuButtonRef={menuButtonRef} persistent={persistent}/>
    <NavigationDrawer open={menuOpen} page={page} onNavigate={goTo} onClose={closeMenu} onRoadmap={() => { closeMenu(); setRoadmapOpen(true); }} onHelp={() => { closeMenu(); setHelpOpen(true); }}/>
    <main className="main-content" id="main-content">
      {page === 'calculator' && <div className="calculator-home-page"><Calculator {...calculatorProps}/></div>}
      {page === 'graph' && <div className="page-content graph-page"><PageIntro eyebrow="THE GRAPH STUDIO" number="02" title="See the bigger picture" subtitle="Turn functions into something you can explore." note="A CHANGE OF PERSPECTIVE"/><GraphPanel {...graphProps} large/><div className="little-note graph-note"><Lightbulb size={17}/><div><strong>Made for exploring</strong><p>Plot explicit 2D functions in x or 3D surfaces in x and y. In 3D, values outside ±6 are omitted. Graph trigonometry is in radians.</p></div></div></div>}
      {page === 'geometry' && <Geometry shapeId={shapeId} setShapeId={setShapeId}/>}
      {page === 'solver' && <EquationSolver equation={equation} setEquation={setEquation} onGraph={graphEquation}/>}
      {page === 'converter' && <UnitConverter/>}
      {page === 'library' && <FormulaLibrary favorites={favorites} setFavorites={setFavorites} onTry={onTry}/>}
      {page === 'challenge' && <div className="page-content challenge-page"><PageIntro eyebrow="A LITTLE PRACTICE" number="07" title="Curious for a minute" subtitle="A few little questions to keep your mind moving." note="JUST FOR FUN"/><Challenge onTry={onTry}/></div>}
    </main>
    {historyOpen && <HistoryDrawer history={history} onClose={() => setHistoryOpen(false)} onUse={useHistory} onClear={() => setHistory([])} persistent={persistent}/>}
    {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} persistent={persistent}/>}
    {roadmapOpen && <RoadmapModal onClose={() => setRoadmapOpen(false)}/>}
  </div>;
}
