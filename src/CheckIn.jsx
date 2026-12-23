import React, { useRef, useState } from 'react';
import { Camera, ChevronDown, CloudOff, Cloud, Loader2, Plus, Trash2, ImageIcon, AlertTriangle } from 'lucide-react';
import { TYPES, digits, fmt, fmtPhone, dur } from './engine.js';
import { Btn, Capacity, Kpis, Panel, Photo, ReservedBadge, Tag, Badge, cx } from './ui.jsx';

const blank = () => ({ phone: '', claim: '', type: 'Road Bike', extra: [], photo: null, origin: '', resident: '', email: '', notes: '' });
const input = 'h-12 w-full rounded-lg border bg-white px-3 text-base text-slate-900 placeholder:text-slate-500';
const line = (bad) => (bad ? 'border-red-600' : 'border-slate-300');
const COLORS = ['#273c82', '#b91c1c', '#0f766e', '#a16207', '#475569', '#7e22ce'];

function Err({ id, children }) {
  return children ? <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-red-700">{children}</p> : null;
}
function ClaimInput({ code, value, onChange, bad, id, label, describedBy }) {
  const set = (v) => onChange(digits(v.toUpperCase().startsWith(code) ? v.slice(code.length) : v).slice(-4));
  return (
    <div className={cx('flex h-12 items-stretch overflow-hidden rounded-lg border bg-white focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-1 focus-within:outline-accent', line(bad))}>
      <span className="grid place-items-center border-r border-slate-200 bg-slate-100 px-3 font-cond text-xl font-bold text-slate-700">{code}-</span>
      <input id={id} aria-label={label} aria-invalid={!!bad} aria-describedby={describedBy} inputMode="numeric" autoComplete="off" placeholder="000" value={value} onChange={(e) => set(e.target.value)}
        className="min-w-0 flex-1 bg-transparent px-3 font-cond text-xl font-bold tabular-nums text-slate-900 outline-none placeholder:font-semibold placeholder:text-slate-500" />
    </div>
  );
}

export default function CheckIn({ op, c, m, dispatch, toast, go }) {
  const [f, setF] = useState(blank);
  const [err, setErr] = useState({});
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [more, setMore] = useState(false);
  const file = useRef(null), phoneRef = useRef(null), live = useRef(op);
  live.current = op;
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setErr((e) => ({ ...e, [k]: null })); };
  const setExtra = (i, p) => { set('extra', f.extra.map((x, j) => (j === i ? { ...x, ...p } : x))); };
  const pid = `${c.id}-ci`;
  const pad = (n) => `${c.code}-${n.padStart(3, '0')}`;
  const reservation = digits(f.phone).length === 10 ? op.records.find((r) => r.status === 'reserved' && digits(r.phone) === digits(f.phone)) : null;
  const arriving = op.records.filter((r) => r.status === 'reserved').sort((a, b) => a.reservedFor - b.reservedFor);
  const recent = op.records.filter((r) => r.status === 'in').sort((a, b) => b.inAt - a.inAt).slice(0, 4);

  const validate = () => {
    const e = {};
    if (digits(f.phone).length !== 10) e.phone = 'Enter a 10-digit phone number. The claim ticket goes here.';
    const used = new Set(op.records.filter((r) => r.status === 'in').flatMap((r) => r.items.map((i) => i.claim)));
    const mine = new Set();
    const check = (v) => {
      if (!v) return 'Enter the number on the seat cover or tag.';
      const id = pad(v);
      if (used.has(id)) return `${id} is already in the corral. Check the tag number.`;
      if (mine.has(id)) return `${id} is entered twice. Each item needs its own tag.`;
      mine.add(id);
      return null;
    };
    e.claim = check(f.claim);
    f.extra.forEach((x, i) => { const p = check(x.n); if (p) e[`x${i}`] = p; });
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) { e.email = 'This email looks incomplete. Fix it or leave it blank.'; setMore(true); }
    setErr(e);
    const first = ['phone', 'claim', ...f.extra.map((_, i) => `x${i}`), 'email'].find((k) => e[k]);
    if (first) setTimeout(() => document.getElementById(`${pid}-${first}`)?.focus(), 0);
    return !first;
  };
  const submit = (ev) => {
    ev.preventDefault();
    if (saving || op.closed || !validate()) return;
    setSaving(true);
    const draft = {
      phone: fmtPhone(f.phone), items: [{ claim: pad(f.claim), type: f.type }, ...f.extra.map((x) => ({ claim: pad(x.n), type: x.type }))],
      photo: f.photo, origin: f.origin.trim(), resident: f.resident, email: f.email.trim(), notes: f.notes.trim(),
    };
    const newId = `n${Date.now()}`;
    setTimeout(() => {
      const o = live.current, rule = o.rules.claim;
      dispatch({ type: 'CHECKIN', opId: c.id, newId, draft });
      setSaving(false); setF(blank()); setErr({}); setMore(false);
      toast({
        tone: o.offline ? 'amber' : 'green',
        title: o.offline ? `${draft.items[0].claim} saved on this device` : `${draft.items[0].claim} checked in`,
        body: o.offline ? 'It will sync and send the ticket when you are back online.' : rule.on ? `Saved to server. Ticket sent by ${rule.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} to ${draft.phone}.` : 'Saved to server. The claim ticket rule is off, so no message was sent.',
        action: ['View patron ticket', () => go('patron', newId)],
      });
      phoneRef.current?.focus({ preventScroll: true });
    }, 1000);
  };
  const toggleOffline = () => {
    if (syncing) return;
    if (!op.offline) { dispatch({ type: 'GO_OFFLINE', opId: c.id }); return; }
    const n = op.pending.length;
    if (!n) { dispatch({ type: 'SYNC', opId: c.id }); return; }
    setSyncing(true);
    setTimeout(() => {
      dispatch({ type: 'SYNC', opId: c.id }); setSyncing(false);
      toast({ tone: 'green', title: `${n} offline ${n === 1 ? 'action' : 'actions'} synced`, body: 'Held messages are now on their way.' });
    }, 1200);
  };
  const pick = (e) => {
    const x = e.target.files?.[0];
    if (x) set('photo', { url: URL.createObjectURL(x), type: f.type });
    e.target.value = '';
  };
  const start = (r) => {
    setF({ ...blank(), phone: r.phone, type: r.items[0].type }); setErr({});
    setTimeout(() => { const el = document.getElementById(`${pid}-claim`); el?.focus(); el?.scrollIntoView({ block: 'center' }); }, 0);
  };
  const offIcon = syncing ? Loader2 : op.offline ? CloudOff : Cloud;
  const OffIcon = offIcon;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
      <form onSubmit={submit} noValidate className="rounded-2xl border border-slate-300 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5">
          <h2 className="text-xl font-bold text-slate-900">Check in<span className="hidden sm:inline"> a bike</span></h2>
          <button type="button" aria-pressed={op.offline} onClick={toggleOffline} title={op.offline ? 'Go back online and sync' : 'Simulate losing signal'}
            className={cx('inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-sm font-semibold', op.offline ? 'border-amber-500 bg-amber-100 text-amber-900' : 'border-slate-300 text-slate-700 hover:bg-slate-50')}>
            <OffIcon size={17} className={syncing ? 'animate-spin' : ''} aria-hidden="true" />
            {syncing ? 'Syncing…' : `Offline Queue: ${op.pending.length} pending`}
          </button>
        </div>
        {op.offline && !syncing && <p className="bg-amber-50 px-4 py-2 text-sm text-amber-900">You're offline. Check-ins save on this device. Tap the badge to reconnect and sync.</p>}
        <div className="space-y-5 p-4">
          <div>
            <label htmlFor={`${pid}-phone`} className="mb-1.5 block font-semibold text-slate-900">Patron phone number <span className="font-normal text-slate-600">(required)</span></label>
            <input ref={phoneRef} id={`${pid}-phone`} type="tel" inputMode="tel" autoComplete="off" placeholder={`(${c.area}) 555-0100`} value={f.phone} aria-invalid={!!err.phone} aria-describedby={`${pid}-phone-e`}
              onChange={(e) => set('phone', fmtPhone(e.target.value))} className={cx(input, line(err.phone), 'text-lg font-semibold')} />
            <Err id={`${pid}-phone-e`}>{err.phone}</Err>
            {reservation && <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700"><ReservedBadge />Booked for {fmt(reservation.reservedFor)}, {reservation.items[0].type}</p>}
          </div>

          <div>
            <label htmlFor={`${pid}-claim`} className="mb-1.5 block font-semibold text-slate-900">Seat-cover or tag claim ID <span className="font-normal text-slate-600">(required)</span></label>
            <ClaimInput id={`${pid}-claim`} describedBy={`${pid}-claim-e`} code={c.code} value={f.claim} onChange={(v) => set('claim', v)} bad={err.claim} />
            <Err id={`${pid}-claim-e`}>{err.claim}</Err>
            {f.extra.map((x, i) => (
              <div key={x.k} className="mt-3">
                <div className="flex gap-2">
                  <div className="min-w-0 flex-1"><ClaimInput id={`${pid}-x${i}`} label={`Extra claim ID ${i + 1}`} code={c.code} value={x.n} bad={err[`x${i}`]} onChange={(n) => { setExtra(i, { n }); setErr((e) => ({ ...e, [`x${i}`]: null })); }} /></div>
                  <select aria-label={`Extra item ${i + 1} type`} value={x.type} onChange={(e) => setExtra(i, { type: e.target.value })} className="h-12 w-[104px] rounded-lg border border-slate-300 bg-white px-2 text-base">
                    {['Helmet', 'Bag', 'Scooter', 'Road Bike', 'eBike', 'Cargo Bike'].map((z) => <option key={z}>{z}</option>)}
                  </select>
                  <button type="button" aria-label={`Remove extra ID ${i + 1}`} onClick={() => { set('extra', f.extra.filter((_, j) => j !== i)); setErr({}); }} className="grid h-12 w-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"><Trash2 size={18} /></button>
                </div>
                <Err>{err[`x${i}`]}</Err>
              </div>
            ))}
            <Btn kind="quiet" className="-ml-2 mt-1 px-2" onClick={() => set('extra', [...f.extra, { k: Date.now(), n: '', type: 'Helmet' }])}><Plus size={18} aria-hidden="true" />Add Another ID</Btn>
          </div>

          <fieldset>
            <legend className="mb-1.5 font-semibold text-slate-900">Item type</legend>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map((x) => (
                <button key={x} type="button" aria-pressed={f.type === x} onClick={() => setF((s) => ({ ...s, type: x, photo: s.photo && !s.photo.url ? { ...s.photo, type: x } : s.photo }))}
                  className={cx('min-h-[48px] rounded-lg border px-1 text-[15px] font-semibold', f.type === x ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50')}>{x}</button>
              ))}
            </div>
          </fieldset>

          <div>
            <p className="mb-1.5 font-semibold text-slate-900">Check-in photo</p>
            <div className="flex gap-3">
              {f.photo ? <Photo photo={f.photo} className="h-[100px] w-[136px] shrink-0" /> : (
                <button type="button" onClick={() => file.current.click()} className="grid h-[100px] w-[136px] shrink-0 place-items-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 text-sm font-medium text-slate-700 hover:border-slate-400">
                  <span className="grid justify-items-center gap-1"><Camera size={24} aria-hidden="true" />Tap to capture</span>
                </button>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Btn className="px-2" onClick={() => file.current.click()}><Camera size={17} aria-hidden="true" />{f.photo ? 'Retake' : 'Take photo'}</Btn>
                {f.photo ? <Btn kind="quiet" className="px-2" onClick={() => set('photo', null)}>Remove</Btn>
                  : <Btn className="px-2" onClick={() => set('photo', { color: COLORS[op.records.length % COLORS.length], type: f.type })}><ImageIcon size={17} aria-hidden="true" />Use sample</Btn>}
              </div>
              <input ref={file} type="file" accept="image/*" capture="environment" onChange={pick} className="hidden" aria-label="Bike photo" tabIndex={-1} />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200">
            <button type="button" aria-expanded={more} aria-controls={`${pid}-more`} onClick={() => setMore(!more)} className="flex min-h-[48px] w-full items-center justify-between px-3 text-left font-semibold text-slate-800">
              More Details (Optional)<ChevronDown size={20} className={cx('transition-transform', more && 'rotate-180')} aria-hidden="true" />
            </button>
            <div id={`${pid}-more`} hidden={!more} className="space-y-4 border-t border-slate-200 p-3">
              <label className="block text-[15px] font-medium text-slate-800">Ride origin (ZIP or neighborhood)
                <input list={`${pid}-o`} value={f.origin} onChange={(e) => set('origin', e.target.value)} placeholder={`${c.origins[0][1]} or ${c.origins[0][0]}`} className={cx(input, 'mt-1 border-slate-300')} />
                <datalist id={`${pid}-o`}>{c.origins.map(([n, z]) => <option key={n} value={n}>{z}</option>)}</datalist>
              </label>
              <label className="block text-[15px] font-medium text-slate-800">Resident of
                <select value={f.resident} onChange={(e) => set('resident', e.target.value)} className={cx(input, 'mt-1 border-slate-300')}>
                  <option value="">Not given</option>{(c.id === 'dmv' ? ['DC', 'VA', 'MD', 'Other'] : ['San Francisco', 'East Bay', 'Peninsula', 'Other']).map((z) => <option key={z}>{z}</option>)}
                </select>
              </label>
              <div>
                <label className="block text-[15px] font-medium text-slate-800" htmlFor={`${pid}-email`}>Email</label>
                <input id={`${pid}-email`} type="email" autoComplete="off" value={f.email} onChange={(e) => set('email', e.target.value)} className={cx(input, 'mt-1', line(err.email))} />
                <Err>{err.email}</Err>
              </div>
              <label className="block text-[15px] font-medium text-slate-800">Notes
                <textarea rows={2} value={f.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Loose basket, child seat, flat tire" className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-base placeholder:text-slate-500" />
              </label>
            </div>
          </div>

          {op.closed && <p className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle size={18} className="shrink-0" aria-hidden="true" />This event closed at {fmt(c.close)}. Reset the demo to check in more bikes.</p>}
          <Btn kind="primary" type="submit" disabled={saving || op.closed} className="min-h-[56px] w-full text-lg">
            {saving ? <><Loader2 size={20} className="animate-spin" aria-hidden="true" />{op.offline ? 'Saving on device…' : 'Saving to server…'}</> : 'Check In & Send Ticket'}
          </Btn>
        </div>
      </form>

      <div className="space-y-5">
        <Panel title="Live corral" aside={<Btn kind="quiet" onClick={() => go('corral')}>Open corral</Btn>}>
          <Capacity m={m} c={c} /><div className="mt-5"><Kpis m={m} /></div>
        </Panel>
        <Panel title="Reserved and on the way">
          {arriving.length ? (
            <ul className="divide-y divide-slate-200">
              {arriving.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div><p className="flex flex-wrap items-center gap-2 font-semibold tabular-nums text-slate-900">{r.phone}<ReservedBadge /></p><p className="text-sm text-slate-600">{r.items[0].type}, booked for {fmt(r.reservedFor)}</p></div>
                  <Btn onClick={() => start(r)}>Start check-in</Btn>
                </li>
              ))}
            </ul>
          ) : <p className="text-slate-600">No reservations left to arrive.</p>}
        </Panel>
        <Panel title="Latest check-ins">
          <ul className="divide-y divide-slate-200">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <Photo photo={r.photo} label={false} className="h-12 w-16 shrink-0" />
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Tag>{r.items[0].claim}</Tag>{!r.synced && <Badge tone="amber" icon={CloudOff}>Waiting to sync</Badge>}</div><p className="mt-0.5 text-sm text-slate-600">{r.items[0].type}{r.items.length > 1 && ` + ${r.items.length - 1} more`}</p></div>
                <p className="text-right text-sm tabular-nums text-slate-600">{fmt(r.inAt)}<br />{dur(op.now - r.inAt)}</p>
              </li>
            ))}
            {!recent.length && <li className="text-slate-600">The corral is empty.</li>}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
