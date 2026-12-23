import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertTriangle, BarChart3, Bike, Check, CheckCircle2, ChevronDown, ClipboardPlus, FastForward, MessageSquare, RotateCcw, Smartphone, X } from 'lucide-react';
import { OPERATORS, fmt, initState, metrics, reducer } from './engine.js';
import { cx } from './ui.jsx';
import CheckIn from './CheckIn.jsx';
import Corral from './Corral.jsx';
import Messages from './Messages.jsx';
import Patron from './Patron.jsx';
import Report from './Report.jsx';

const TABS = [
  ['checkin', 'Staff Check-In', 'Check-In', ClipboardPlus, CheckIn],
  ['corral', 'Live Corral & Express Queue', 'Corral', Bike, Corral],
  ['messages', 'SMS & WhatsApp Engine', 'Messages', MessageSquare, Messages],
  ['patron', 'Patron Mobile View', 'Patron', Smartphone, Patron],
  ['report', 'Organizer & Sponsor Report', 'Report', BarChart3, Report],
];

function Operators({ c, onPick }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', away);
    box.current.querySelector('[aria-checked=true]')?.focus();
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const keys = (e) => {
    if (e.key === 'Escape') { setOpen(false); box.current.querySelector('button').focus(); }
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const l = [...box.current.querySelectorAll('[role=menuitemradio]')];
      l[(l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus();
    }
  };
  return (
    <div ref={box} className="relative min-w-0" onKeyDown={keys}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Operator: ${c.name}`} onClick={() => setOpen(!open)} className="flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-white/40 px-3 text-left text-[15px] font-semibold text-white hover:bg-white/10">
        <span className="truncate">{c.name}</span><ChevronDown size={18} className="shrink-0" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" aria-label="Switch operator" className="absolute right-0 z-40 mt-1 w-[min(360px,calc(100vw-24px))] rounded-lg border border-slate-200 bg-white p-1 shadow-xl">
          {Object.values(OPERATORS).map((o) => (
            <button key={o.id} type="button" role="menuitemradio" aria-checked={o.id === c.id} onClick={() => { setOpen(false); onPick(o.id); }} className="flex min-h-[56px] w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-slate-100">
              <span className="h-8 w-8 shrink-0 rounded" style={{ background: `rgb(${o.vars['--brand']})` }} aria-hidden="true" />
              <span className="flex-1"><span className="block text-[15px] font-semibold text-slate-900">{o.name}</span><span className="block text-sm text-slate-600">{o.site}, {o.code}</span></span>
              {o.id === c.id && <Check size={18} className="text-slate-700" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function App() {
  const [state, dispatch] = useReducer(reducer, null, initState);
  const [opId, setOpId] = useState('dmv');
  const [tab, setTab] = useState('checkin');
  const [patrons, setPatrons] = useState({ dmv: OPERATORS.dmv.ownerId, bay: OPERATORS.bay.ownerId });
  const [toasts, setToasts] = useState([]);
  const [strip, setStrip] = useState(false);
  const [run, setRun] = useState(0);
  const c = OPERATORS[opId], op = state[opId], m = metrics(op, c);

  useEffect(() => { const i = setInterval(() => dispatch({ type: 'TICK' }), 1000); return () => clearInterval(i); }, []);
  const drop = (id) => setToasts((l) => l.filter((x) => x.id !== id));
  const toast = useCallback((x) => {
    const id = Math.random();
    setToasts((l) => [...l.slice(-1), { ...x, id }]);
    setTimeout(() => drop(id), 6000);
  }, []);
  const go = useCallback((name, patron) => {
    if (patron) setPatrons((p) => ({ ...p, [opId]: patron }));
    setTab(name); window.scrollTo(0, 0);
  }, [opId]);
  const pick = (id) => { if (id === opId) return; setOpId(id); toast({ tone: 'green', title: `Switched to ${OPERATORS[id].short}`, body: `${OPERATORS[id].venue}, event ${OPERATORS[id].code}.` }); };
  const reset = () => { dispatch({ type: 'RESET' }); setPatrons({ dmv: OPERATORS.dmv.ownerId, bay: OPERATORS.bay.ownerId }); setRun((x) => x + 1); toast({ tone: 'green', title: 'Demo reset', body: 'All sample data is back to the start.' }); };
  const tabKeys = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = (TABS.findIndex((x) => x[0] === tab) + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[i][0]); e.currentTarget.children[i].focus();
  };
  const facts = [['Event Code', c.code], ['Venue', c.venue], ['Contracted Capacity', `${c.capacity} spots`], ['Scheduled Close', fmt(c.close)], ['Sponsor', `${c.sponsor} / ${c.shop}`]];

  return (
    <div style={c.vars} className="min-h-[100dvh] bg-[#f8fafc] pb-24 text-slate-800 lg:pb-10">
      <header className="bg-brand text-white">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <h1 className="flex shrink-0 items-baseline gap-2 font-cond text-[30px] font-bold leading-none">{c.mark}<span className="text-base font-semibold">v3.1</span></h1>
          <Operators c={c} onPick={pick} />
        </div>
      </header>

      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 px-4 py-1 sm:px-6 md:gap-y-1 md:py-2">
          <button type="button" onClick={() => setStrip(!strip)} aria-expanded={strip} className="flex min-h-[44px] w-full items-center gap-2 text-left md:w-auto text-sm font-medium text-slate-700 md:pointer-events-none md:flex-none" tabIndex={0}>
            <CheckCircle2 size={17} className="shrink-0 text-green-700" aria-hidden="true" /><span>Synced from HubSpot Event #{c.hub}</span><ChevronDown size={17} className={cx('shrink-0 md:hidden', strip && 'rotate-180')} aria-hidden="true" />
          </button>
          <dl className={cx('w-full flex-wrap md:order-last gap-x-7 gap-y-2 pb-3 text-sm md:flex md:pb-2', strip ? 'flex' : 'hidden')} data-strip>
            {facts.map(([k, v]) => <div key={k}><dt className="text-slate-600">{k}</dt><dd className="font-semibold text-slate-900">{v}</dd></div>)}
          </dl>
          <div className="flex w-full items-center gap-1 border-t border-slate-200 text-sm md:w-auto md:border-t-0">
            <span className="mr-auto md:mr-1 font-semibold tabular-nums text-slate-800" title="Simulated event clock" data-clock><span className="font-normal text-slate-600">Event clock </span>{fmt(op.now)}</span>
            <button type="button" onClick={() => dispatch({ type: 'SKIP', opId, secs: 900 })} title="Move the demo clock forward 15 minutes" className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 font-semibold text-accent-ink hover:bg-tint"><FastForward size={16} aria-hidden="true" />15 min</button>
            <button type="button" onClick={reset} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg px-2 font-semibold text-accent-ink hover:bg-tint" aria-label="Reset demo"><RotateCcw size={16} aria-hidden="true" /><span className="hidden sm:inline">Reset demo</span></button>
          </div>
        </div>
      </div>

      <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:static lg:pb-0 lg:border-b lg:border-t-0">
        <div role="tablist" onKeyDown={tabKeys} className="mx-auto grid max-w-[1240px] grid-cols-5 lg:flex lg:px-2 xl:gap-1 xl:px-3">
          {TABS.map(([id, long, short, Icon]) => (
            <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls={`panel-${id}`} tabIndex={tab === id ? 0 : -1} aria-label={long} onClick={() => go(id)}
              className={cx('relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[13px] font-semibold lg:min-h-[52px] lg:flex-row lg:gap-2 lg:whitespace-nowrap lg:px-2.5 lg:text-[15px] xl:px-4 xl:text-base', tab === id ? 'text-brand shadow-[inset_0_3px_0_rgb(var(--brand))] lg:shadow-[inset_0_-3px_0_rgb(var(--brand))]' : 'text-slate-600 hover:text-slate-900')}>
              <Icon size={20} className="lg:hidden xl:block" aria-hidden="true" /><span className="lg:hidden">{short}</span><span className="hidden lg:inline">{long}</span>
              {id === 'corral' && m.waiting > 0 && <span className="absolute left-1/2 top-1.5 ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-accent-ink px-1 text-xs tabular-nums text-white lg:static lg:ml-0" aria-label={`${m.waiting} waiting`}>{m.waiting}</span>}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-[1240px] px-3 py-5 sm:px-6">
        {TABS.map(([id, , , , View]) => (
          <div key={`${id}-${opId}-${run}`} id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={tab !== id}>
            <View op={op} c={c} m={m} dispatch={dispatch} toast={toast} go={go} patronId={patrons[opId]} setPatronId={(p) => setPatrons((x) => ({ ...x, [opId]: p }))} />
          </div>
        ))}
      </main>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[76px] z-50 flex flex-col gap-2 sm:left-auto sm:right-6 sm:w-[380px] lg:bottom-6" data-toasts>
        {toasts.map((x) => (
          <div key={x.id} className={cx('toast pointer-events-auto flex items-start gap-3 rounded-xl p-3 pl-4 text-white shadow-lg', x.tone === 'amber' ? 'bg-amber-800' : 'bg-green-800')}>
            {x.tone === 'amber' ? <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CheckCircle2 size={20} className="mt-0.5 shrink-0" aria-hidden="true" />}
            <div className="min-w-0 flex-1"><p className="font-semibold">{x.title}</p>{x.body && <p className="text-sm">{x.body}</p>}{x.action && <button type="button" onClick={() => { x.action[1](); drop(x.id); }} className="-mb-1 min-h-[44px] text-sm font-bold underline underline-offset-4">{x.action[0]}</button>}</div>
            <button type="button" aria-label="Dismiss" onClick={() => drop(x.id)} className="-my-1.5 -mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-black/15"><X size={18} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
