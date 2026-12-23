import React, { useState } from 'react';
import { AlertTriangle, Check, CloudOff, Search, ShieldCheck, X } from 'lucide-react';
import { digits, fmt, fmtPhone, dur } from './engine.js';
import { Badge, Btn, Capacity, Kpis, Modal, Panel, Photo, ReservedBadge, Tag, cx } from './ui.jsx';

function Handover({ r, op, c, dispatch, toast, onClose }) {
  const [claim, setClaim] = useState(r.items[0].claim);
  const [phone, setPhone] = useState(r.phone);
  const [ok, setOk] = useState(false);
  const [reason, setReason] = useState('');
  const [who, setWho] = useState('');
  const mClaim = claim.trim().toUpperCase() === r.items[0].claim, mPhone = digits(phone) === digits(r.phone);
  const blocked = !mClaim || !mPhone;
  const ready = ok && reason && who.trim().length >= 2;
  const reset = () => { setClaim(r.items[0].claim); setPhone(r.phone); setOk(false); setReason(''); };
  const release = (override) => {
    dispatch({ type: 'HANDOVER', opId: c.id, recId: r.id, override, reason, initials: who.trim().toUpperCase() });
    toast({ tone: 'green', title: `${r.items[0].claim} handed over`, body: override ? 'Override recorded in the audit log.' : 'Claim ID and phone matched.' });
    onClose();
  };
  const row = (label, file, val, set, match, id) => (
    <div className="grid grid-cols-[1fr_24px] items-end gap-x-3 gap-y-1 border-t border-slate-200 py-3 first:border-t-0 first:pt-0 sm:grid-cols-[1fr_1fr_24px]">
      <div className="col-span-2 sm:col-span-1"><p className="text-sm text-slate-600">{label} on file</p><p className="font-cond text-2xl font-bold tabular-nums text-slate-900">{file}</p></div>
      <div><label htmlFor={id} className="text-sm text-slate-600">Patron shows</label>
        <input id={id} value={val} onChange={(e) => set(e.target.value)} placeholder="Nothing shown" className={cx('h-11 w-full rounded-lg border bg-white px-3 font-cond text-xl font-bold tabular-nums placeholder:font-semibold placeholder:text-slate-500', match ? 'border-green-700' : 'border-red-600')} /></div>
      <span className="grid h-11 place-items-center">{match ? <Check className="text-green-700" aria-label="Match" /> : <X className="text-red-700" aria-label="No match" />}</span>
    </div>
  );
  return (
    <Modal title={`Hand over ${r.items[0].claim}`} onClose={onClose}
      footer={blocked ? <><Btn onClick={reset}>Back to ticket check</Btn><Btn kind="primary" disabled={!ready} onClick={() => release(true)}><ShieldCheck size={18} aria-hidden="true" />Log Override & Release</Btn></>
        : <><Btn kind="danger" onClick={() => { setClaim(''); setReason('Lost SMS'); setOk(false); }}>Lost SMS / Mismatch</Btn><Btn kind="primary" onClick={() => release(false)}><Check size={18} aria-hidden="true" />Release Bike</Btn></>}>
      {!blocked && (
        <div className="mb-3 flex gap-3"><Photo photo={r.photo} className="h-[84px] w-[116px] shrink-0" />
          <div className="text-[15px]"><p className="font-semibold text-slate-900">{r.items.map((i) => i.type).join(' + ')}</p><p className="text-slate-600">In since {fmt(r.inAt)}, {dur(op.now - r.inAt)}</p>{r.items.length > 1 && <p className="text-slate-700">Also return {r.items.slice(1).map((i) => `${i.claim} (${i.type})`).join(', ')}</p>}{r.notes && <p className="text-slate-700">Note: {r.notes}</p>}</div></div>
      )}
      {row('Claim ID', r.items[0].claim, claim, setClaim, mClaim, 'ho-claim')}
      {row('Phone', r.phone, phone, (v) => setPhone(fmtPhone(v)), mPhone, 'ho-phone')}
      {blocked ? (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 sm:p-4">
          <p role="alert" className="flex gap-2 font-semibold text-red-900"><AlertTriangle size={20} className="shrink-0" aria-hidden="true" />Handover blocked. Verify the bike before releasing it.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-[200px_1fr]">
            <Photo photo={r.photo} className="h-[140px] w-full" />
            <div className="space-y-3 text-[15px]">
              <p className="text-slate-800">{r.photo ? 'Ask the patron to describe the bike, then compare it with this check-in photo.' : 'There is no photo on file. Ask for the bike make, color and lock, then compare with the bike.'} It is a {r.items[0].type}, in since {fmt(r.inAt)}.</p>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-semibold text-slate-900"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="h-6 w-6 shrink-0 accent-[rgb(var(--brand))]" />{r.photo ? 'The bike matches the check-in photo' : 'The description matches the bike'}</label>
            </div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_140px]">
            <label className="text-sm font-medium text-slate-800">Reason<select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base"><option value="">Choose a reason</option><option>Lost SMS</option><option>Phone battery died</option><option>Claim ID mismatch</option><option>Phone number mismatch</option></select></label>
            <label className="text-sm font-medium text-slate-800">Valet initials<input value={who} maxLength={4} onChange={(e) => setWho(e.target.value)} placeholder="e.g. KW" className="mt-1 h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base uppercase placeholder:normal-case placeholder:text-slate-500" /></label>
          </div>
        </div>
      ) : <p className="flex items-center gap-2 rounded-lg bg-green-50 p-3 font-semibold text-green-900"><Check size={18} aria-hidden="true" />Claim ID and phone match.</p>}
    </Modal>
  );
}

export default function Corral({ op, c, m, dispatch, toast }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const live = op.records.filter((r) => r.status === 'in');
  const queue = live.filter((r) => r.returningAt != null).sort((a, b) => a.eta - b.eta);
  const s = q.trim().toLowerCase(), d = digits(q);
  const code = c.code.toLowerCase();
  // "AF-1107-042", "042", "1107-042" and any part of a phone number all find the bike.
  const list = live.filter((r) => !s || r.items.some((i) => i.claim.toLowerCase().includes(s)) || (d && !s.startsWith(code.slice(0, 2)) && digits(r.phone).includes(d))).sort((a, b) => b.inAt - a.inAt);
  const target = open && live.find((r) => r.id === open);
  const eta = (r) => { const x = Math.ceil((r.eta - op.now) / 60); return x > 0 ? [`${x} min`, `ETA ${fmt(r.eta)}`] : ['Due now', `ETA was ${fmt(r.eta)}`]; };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
        <Panel><Capacity m={m} c={c} /></Panel>
        <Kpis m={m} />
      </div>

      <Panel title="I'm Returning — Express Pickup Queue" className="border-accent" aside={<p className="text-sm text-slate-600">Patrons give 15 minutes' notice. Soonest first.</p>}>
        {queue.length ? (
          <ol className="divide-y divide-slate-200" data-queue>
            {queue.map((r) => {
              const [a, b] = eta(r);
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3 first:pt-0 last:pb-0">
                  <div className="w-[104px] shrink-0"><p className={cx('font-cond text-3xl font-bold leading-none tabular-nums', a === 'Due now' ? 'text-red-800' : 'text-slate-900')}>{a}</p><p className="mt-1 text-sm tabular-nums text-slate-600">{b}</p></div>
                  <Photo photo={r.photo} label={false} className="hidden h-14 w-[76px] shrink-0 sm:block" />
                  <div className="min-w-[190px] flex-1"><div className="flex flex-wrap items-center gap-2"><Tag>{r.items[0].claim}</Tag>{r.stagedAt != null && <Badge tone="green" icon={Check}>Staged at front</Badge>}{r.reserved && <ReservedBadge />}</div><p className="mt-1 text-[15px] tabular-nums text-slate-700">{r.phone}, {r.items.map((i) => i.type).join(' + ')}</p></div>
                  <div className="flex w-full gap-2 sm:w-auto">
                    {r.stagedAt == null && <Btn className="flex-1 sm:flex-none" onClick={() => {
                      dispatch({ type: 'STAGE', opId: c.id, recId: r.id });
                      toast({ tone: 'green', title: `${r.items[0].claim} staged at the front`, body: !op.rules.express.on ? 'The express confirmation rule is off, so no message was sent.' : op.offline ? 'Confirmation is held until you are back online.' : 'Pickup confirmation sent to the patron.' });
                    }}>Stage bike</Btn>}
                    <Btn kind="primary" className="flex-1 sm:flex-none" onClick={() => setOpen(r.id)}>Complete Handover</Btn>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : <p className="text-slate-600">Nobody is on the way back. Patrons join when they tap "I'm Returning" on their ticket.</p>}
      </Panel>

      <Panel title="Bikes in the corral" pad={false} aside={
        <div className="relative w-full sm:w-80">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input aria-label="Search by phone number or claim ID" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Phone or claim ID" className="h-12 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-11 text-base placeholder:text-slate-500" />
          {q && <button type="button" aria-label="Clear search" onClick={() => setQ('')} className="absolute right-0.5 top-0.5 grid h-11 w-11 place-items-center text-slate-600"><X size={18} /></button>}
        </div>}>
        <ul className="mt-3 divide-y divide-slate-200 border-t border-slate-200" data-bikes>
          {list.map((r) => (
            <li key={r.id} className="grid grid-cols-[64px_1fr] items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-5 md:grid-cols-[64px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
              <Photo photo={r.photo} label={false} className="h-12 w-16" />
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-1.5">{r.items.map((i) => <Tag key={i.claim}>{i.claim}</Tag>)}</div><div className="mt-1 flex flex-wrap gap-1.5 empty:hidden">{r.reserved && <ReservedBadge />}{r.returningAt != null && <Badge tone="accent">Returning</Badge>}{!r.synced && <Badge tone="amber" icon={CloudOff}>Waiting to sync</Badge>}{op.closed && <Badge tone="red" icon={AlertTriangle}>$100 hold</Badge>}</div></div>
              <p className="col-span-2 flex justify-between text-[15px] tabular-nums text-slate-800 md:col-span-1 md:block">{r.phone}<span className="text-slate-600 md:block">{r.items.map((i) => i.type).join(' + ')}</span></p>
              <p className="hidden text-[15px] tabular-nums text-slate-600 md:block">In {fmt(r.inAt)}<br />{dur(op.now - r.inAt)}</p>
              <Btn className="col-span-2 md:col-span-1" onClick={() => setOpen(r.id)}>Hand over</Btn>
            </li>
          ))}
          {!list.length && <li className="px-5 py-8 text-center text-slate-700">{s ? <>No bike matches "{q}". Try the last 4 digits of the phone.</> : 'Every listed bike has been picked up.'}</li>}
        </ul>
        {op.base.in > 0 && <p className="border-t border-slate-200 px-4 py-3 text-sm text-slate-600 sm:px-5">Showing {list.length} of {live.length} bikes with full sample records. The other {op.base.in} count toward the totals only.</p>}
      </Panel>

      <Panel title="Audit log">
        <ul className="divide-y divide-slate-200" data-audit>
          {op.audit.map((a) => (
            <li key={a.id} className="grid grid-cols-[72px_1fr] gap-x-3 gap-y-1 py-2.5 text-[15px] first:pt-0 last:pb-0 sm:grid-cols-[80px_120px_110px_1fr_60px] sm:items-center">
              <span className="tabular-nums text-slate-600">{fmt(a.at)}</span><span className="font-cond text-lg font-bold">{a.claim}</span>
              <span className="col-start-2 sm:col-start-auto"><Badge tone={a.kind === 'Override' ? 'amber' : 'slate'}>{a.kind}</Badge></span>
              <span className="col-start-2 text-slate-800 sm:col-start-auto">{a.detail}</span><span className="col-start-2 text-slate-600 sm:col-start-auto">{a.by}</span>
            </li>
          ))}
        </ul>
      </Panel>
      {target && <Handover key={target.id} r={target} op={op} c={c} dispatch={dispatch} toast={toast} onClose={() => setOpen(null)} />}
    </div>
  );
}
