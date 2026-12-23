import React, { useEffect, useRef } from 'react';
import { Star, X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

const BTN = {
  primary: 'bg-brand text-white hover:bg-brand-deep',
  accent: 'bg-accent text-white hover:bg-accent-ink',
  outline: 'border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50',
  danger: 'border border-red-300 bg-white text-red-800 hover:bg-red-50',
  quiet: 'text-accent-ink hover:bg-tint',
};
export function Btn({ kind = 'outline', className, children, ...p }) {
  return (
    <button type="button" {...p} className={cx('inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-semibold leading-tight transition-colors [&>svg]:shrink-0 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-200 disabled:text-slate-500', BTN[kind], className)}>
      {children}
    </button>
  );
}

// Keeps claim IDs on one line inside message text.
export const Body = ({ children }) => String(children).split(/([A-Z]{2}-\d{4}-\d{3,4})/).map((x, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{x}</span> : x));

const TONE = {
  brand: 'bg-brand text-white', green: 'bg-green-100 text-green-900', amber: 'bg-amber-100 text-amber-900', red: 'bg-red-100 text-red-900', slate: 'bg-slate-100 text-slate-700', accent: 'bg-tint text-accent-ink',
};
export const Badge = ({ tone = 'slate', icon: Icon, children, className }) => (
  <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-[13px] font-semibold', TONE[tone], className)}>
    {Icon && <Icon size={13} aria-hidden="true" />}{children}
  </span>
);
export const ReservedBadge = () => <Badge tone="brand" icon={Star}>Reserved — Serve First</Badge>;

// A claim ID always looks like the punched tag hanging off the seat cover.
export const Tag = ({ children, size = 'md' }) => (
  <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-300 bg-white font-cond font-bold tabular-nums text-slate-900', size === 'lg' ? 'py-1 pl-2.5 pr-3 text-2xl' : 'py-0.5 pl-1.5 pr-2 text-[17px]')}>
    <span aria-hidden="true" className={cx('rounded-full border-[1.5px] border-slate-400 bg-slate-50', size === 'lg' ? 'h-2.5 w-2.5' : 'h-2 w-2')} />
    {children}
  </span>
);

export const Panel = ({ title, aside, children, className, pad = true }) => (
  <section className={cx('rounded-xl border border-slate-200 bg-white', className)}>
    {title && (
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 sm:px-5">
        <h2 className="text-lg font-bold leading-snug text-slate-900">{title}</h2>{aside}
      </header>
    )}
    <div className={pad ? 'p-4 sm:px-5' : ''}>{children}</div>
  </section>
);

export function Switch({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-1 text-sm font-semibold text-slate-700">
      <span className={cx('relative h-7 w-12 rounded-full transition-colors', on ? 'bg-accent' : 'bg-slate-400')}>
        <span className={cx('absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform', on && 'translate-x-5')} />
      </span>
      <span className="w-7 text-left">{on ? 'ON' : 'OFF'}</span>
    </button>
  );
}

export function Modal({ title, onClose, children, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(620px,calc(100vw-16px))] max-w-none rounded-xl bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-900/60">
      <div className="flex max-h-[calc(100dvh-32px)] flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 pl-5 pr-2">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"><X size={20} /></button>
        </header>
        <div className="overflow-y-auto p-4 sm:p-5">{children}</div>
        {footer && <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 p-4 sm:flex-row sm:justify-end sm:px-5">{footer}</footer>}
      </div>
    </dialog>
  );
}

const Wheel = ({ x, y, r }) => (
  <g><circle cx={x} cy={y} r={r} fill="none" stroke="#1f2937" strokeWidth="3.2" /><circle cx={x} cy={y} r={r - 3.4} fill="none" stroke="#94a3b8" strokeWidth=".8" /><circle cx={x} cy={y} r="2.4" fill="#1f2937" /></g>
);
function Art({ type, color }) {
  const f = { stroke: color, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
  const k = { ...f, stroke: '#1f2937', strokeWidth: 3.2 };
  if (type === 'Helmet') return <g><path d="M42 70c-4-30 16-46 42-46 24 0 38 18 38 40l-6 6H42z" fill={color} /><path d="M60 40c8-8 20-10 30-9M56 54c14-9 34-10 52-4" {...k} stroke="#fff" opacity=".75" /><path d="M52 71c4 12 14 16 24 17M104 71c-4 10-14 16-28 17" {...k} strokeWidth="2.2" /></g>;
  if (type === 'Bag') return <g><path d="M46 38h68l6 48H40z" fill={color} /><path d="M46 38h68l3 20H43z" fill="#000" opacity=".18" /><path d="M66 38c0-18 28-18 28 0" {...k} /><path d="M58 58v12M102 58v12" {...k} stroke="#fff" opacity=".8" /></g>;
  if (type === 'Scooter') return <g><Wheel x={44} y={80} r={9} /><Wheel x={118} y={80} r={9} /><path d="M46 77h56l10-8" {...f} strokeWidth="6" /><path d="M116 78 104 24" {...f} /><path d="M94 25h18" {...k} strokeWidth="4" /></g>;
  if (type === 'Cargo Bike') return <g><Wheel x={34} y={68} r={19} /><Wheel x={134} y={75} r={12} /><path d="M80 44h38l-5 25H84z" fill={color} opacity=".9" /><path d="M34 68 52 38l12 32zM52 38h22M64 70h52l18 5M74 38l-10 32M76 28l-2 42" {...f} /><path d="M50 38l-2-8M42 30h14M76 28l-9-2" {...k} /></g>;
  const e = type === 'eBike';
  return (
    <g>
      <Wheel x={40} y={66} r={21} /><Wheel x={120} y={66} r={21} />
      <path d="M40 66 64 37 73 67zM64 37l44-3M73 67l37-27M106 28l4 12 10 26" {...f} />
      {e && <path d="M82 60 102 45" stroke="#1f2937" strokeWidth="8" strokeLinecap="round" />}
      {e && <circle cx="40" cy="66" r="6" fill="#1f2937" />}
      <path d="M64 37l-3-9M53 28h15" {...k} />
      <path d={e ? 'M106 28l-2-7M104 21l-10 1' : 'M106 28l-1-5h10c6 0 6 9-1 9'} {...k} />
      <circle cx="73" cy="67" r="4.5" fill="#1f2937" />
    </g>
  );
}
// Check-in photo. Real captures show the image, seeded records show a labelled sample.
export function Photo({ photo, className, label = true }) {
  if (!photo) return <div className={cx('grid place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-1 text-center text-xs text-slate-600', className)}>No photo</div>;
  if (photo.url) return <img src={photo.url} alt="Check-in photo" className={cx('rounded-lg object-cover', className)} />;
  return (
    <div className={cx('relative overflow-hidden rounded-lg bg-slate-200', className)}>
      <svg viewBox="0 0 160 106" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" role="img" aria-label={`Sample photo: ${photo.type}`}>
        <rect width="160" height="106" fill="#dfe5ec" /><rect y="80" width="160" height="26" fill="#c3ccd6" />
        <Art type={photo.type} color={photo.color} />
      </svg>
      {label && <span className="absolute bottom-1 left-1 rounded bg-slate-900/75 px-1.5 text-xs font-medium text-white">Sample</span>}
    </div>
  );
}

export function Capacity({ m, c }) {
  const n = Math.ceil(c.capacity / 10);
  const left = c.capacity - m.inCorral;
  const lv = left <= 0 ? ['red', 'At Capacity'] : m.pct >= 80 ? ['amber', 'Near Capacity'] : ['green', 'Space Available'];
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="font-cond text-[40px] font-bold leading-none tabular-nums text-slate-900">{m.inCorral}<span className="text-2xl font-semibold text-slate-600"> / {c.capacity} spots</span></p>
        <Badge tone={lv[0]}>{m.pct}% {lv[1]}</Badge>
      </div>
      <div role="progressbar" aria-valuenow={m.inCorral} aria-valuemin={0} aria-valuemax={c.capacity} aria-label="Corral capacity" className="mt-3 flex gap-[2px]">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className="h-5 flex-1 overflow-hidden rounded-[2px] bg-slate-200"><span className={cx('block h-full transition-[width] duration-500', left <= 0 ? 'bg-red-700' : 'bg-accent')} style={{ width: `${Math.max(0, Math.min(1, (m.inCorral - i * 10) / 10)) * 100}%` }} /></span>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-600">{left > 0 ? `${left} spots open. Each block is a 10-bike rack.` : `${-left} over the contracted ${c.capacity}. Check-in stays open and the overage shows in the report.`}</p>
    </div>
  );
}

export function Kpis({ m }) {
  const rows = [['Reserved', m.reserved], ['Checked In', m.checkedIn], ['In Corral', m.inCorral], ['Express Pickups Waiting', m.waiting], ['Checked Out', m.out]];
  return (
    <dl className="grid grid-cols-6 gap-2 sm:grid-cols-5">
      {rows.map(([k, v], i) => (
        <div key={k} className={cx('flex flex-col-reverse justify-end rounded-lg border p-3 sm:col-span-1', i < 3 ? 'col-span-2' : 'col-span-3', i === 3 && v ? 'border-accent bg-tint' : 'border-slate-200 bg-white')}>
          <dt className="text-sm leading-tight text-slate-700">{k}</dt>
          <dd className="font-cond text-3xl font-bold leading-tight tabular-nums text-slate-900" data-kpi={k}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
