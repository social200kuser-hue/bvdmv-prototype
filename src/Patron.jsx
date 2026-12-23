import React, { useState } from 'react';
import { Check, Copy, Heart, Loader2, Navigation } from 'lucide-react';
import { RULES, fmt } from './engine.js';
import { Body, Btn, Modal, Panel, cx } from './ui.jsx';

export default function Patron({ op, c, dispatch, toast, go, patronId, setPatronId }) {
  const [gift, setGift] = useState(5);
  const [hideGift, setHideGift] = useState({});
  const [tipOpen, setTipOpen] = useState(false);
  const [tip, setTip] = useState(5);
  const [copied, setCopied] = useState(false);
  const [tipping, setTipping] = useState(false);
  const r = op.records.find((x) => x.id === patronId) || op.records.find((x) => x.id === c.ownerId);
  const tk = op.tickets[r.id] || {};
  const claim = r.items[0].claim;
  const state = r.status !== 'in' ? r.status : r.stagedAt != null ? 'ready' : r.returningAt != null ? 'coming' : 'in';
  const step = { reserved: 0, noshow: 0, in: 1, coming: 1, ready: 2, out: 3 }[state];
  const mins = Math.max(0, Math.ceil(((r.eta || 0) - op.now) / 60));
  const thread = op.msgs.filter((x) => digitsEq(x.phone, r.phone) && x.status !== 'Not sent' && x.status !== 'Held offline').sort((a, b) => b.at - a.at).slice(0, 4);
  const steps = [
    [r.reserved ? 'Reserved' : 'Walk-up', r.reservedFor ? fmt(r.reservedFor) : 'No booking'],
    ['Checked In', r.inAt ? fmt(r.inAt) : 'At the valet'],
    [state === 'out' ? 'Picked Up' : 'Ready for Pickup', r.outAt ? fmt(r.outAt) : r.stagedAt != null ? fmt(r.stagedAt) : 'When you return'],
  ];
  const copy = async () => {
    try { await navigator.clipboard.writeText(c.coupon); } catch {
      const x = document.createElement('textarea'); x.value = c.coupon; document.body.append(x); x.select(); document.execCommand('copy'); x.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  const sendTip = () => {
    setTipping(true);
    setTimeout(() => { dispatch({ type: 'TIP', opId: c.id, recId: r.id, amount: tip }); setTipping(false); setTipOpen(false); toast({ tone: 'green', title: `$${tip} tip sent with Tippy`, body: 'Demo only. No payment was taken.' }); }, 900);
  };
  const Amounts = ({ v, set, opts }) => (
    <div className="grid grid-cols-3 gap-2">{opts.map((a) => <button key={a} type="button" aria-pressed={v === a} onClick={() => set(a)} className={cx('min-h-[44px] rounded-lg border font-semibold', v === a ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-800')}>${a}</button>)}</div>
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[440px_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[412px] sm:rounded-[48px] sm:bg-slate-900 sm:p-3 sm:shadow-xl">
        <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-50 sm:rounded-[37px] sm:border-0">
          <div className="bg-brand text-white">
            <div className="relative hidden h-11 items-center justify-between px-7 text-[15px] font-semibold tabular-nums sm:flex" aria-hidden="true"><span>{fmt(op.now).replace(/ .M/, '')}</span><span className="absolute left-1/2 top-2.5 h-6 w-24 -translate-x-1/2 rounded-full bg-slate-900" /><span>5G</span></div>
            <div className="flex items-baseline justify-between px-5 pb-4 pt-3"><p className="font-cond text-3xl font-bold leading-none">{c.mark}</p><p className="text-sm">{c.site}</p></div>
          </div>

          <div className="space-y-4 p-4">
            <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
              <div className="px-5 pb-4 pt-5 text-center">
                <p className="text-[15px] text-slate-600">{claim ? 'Seat Cover' : 'Your reservation'}</p>
                <p className="font-cond text-[46px] font-bold leading-[1.05] tabular-nums text-brand" data-ticket>{claim ? `#${claim}` : fmt(r.reservedFor)}</p>
                <p className="mt-1 text-[15px] text-slate-700">{r.items.map((i) => (i !== r.items[0] && i.claim ? `${i.type} ${i.claim.split('-').pop()}` : i.type)).join(' + ')}, {r.phone}</p>
              </div>
              <div className="relative border-t-2 border-dashed border-slate-300" aria-hidden="true"><span className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full bg-slate-50 ring-1 ring-slate-200 [clip-path:inset(0_0_0_50%)]" /><span className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full bg-slate-50 ring-1 ring-slate-200 [clip-path:inset(0_50%_0_0)]" /></div>
              <ol className="isolate grid grid-cols-3 px-2 pb-4 pt-5" aria-label="Status">
                {steps.map(([a, b], i) => (
                  <li key={i} aria-current={i === step ? 'step' : undefined} className="relative text-center">
                    {i > 0 && <span className={cx('absolute right-1/2 top-3 -z-10 h-1 w-full', i <= step ? 'bg-accent' : 'bg-slate-200')} aria-hidden="true" />}
                    <span className={cx('relative mx-auto grid h-7 w-7 place-items-center rounded-full border-2', i <= step ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white')}>{i <= step && <Check size={16} strokeWidth={3} aria-hidden="true" />}</span>
                    <span className={cx('mt-1.5 block text-[15px] leading-tight', i <= step ? 'font-bold text-slate-900' : 'text-slate-600')}>{a}</span><span className="block text-[13px] tabular-nums text-slate-600">{b}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div aria-live="polite">
              {state === 'in' && !op.closed && <><Btn kind="accent" className="min-h-[72px] w-full rounded-xl text-xl font-bold" onClick={() => {
                dispatch({ type: 'RETURNING', opId: c.id, recId: r.id });
                toast({ tone: 'green', title: `${claim} joined the Express Queue`, body: `The valet expects this patron at ${fmt(op.now + 900)}.`, action: ['See the queue', () => go('corral')] });
              }}><Navigation size={24} aria-hidden="true" />I'm Returning (15 min)</Btn><p className="mt-2 text-center text-[15px] text-slate-600">Tap when you head back. We'll have your bike at the front.</p></>}
              {state === 'in' && op.closed && <p className="rounded-xl bg-red-50 p-4 text-red-900"><b>The valet closed at {fmt(c.close)}.</b> Your bike is safe with us. A $100 hold applies until you collect it.</p>}
              {state === 'coming' && <div className="rounded-xl bg-tint p-4 text-center"><p className="font-cond text-3xl font-bold tabular-nums text-slate-900">{mins ? `${mins} min` : 'Any moment now'}</p><p className="text-[15px] text-slate-700">You're in the express queue, expected {fmt(r.eta)}.</p><Btn className="mt-3 w-full" onClick={() => dispatch({ type: 'CANCEL_RETURN', opId: c.id, recId: r.id })}>I'm not coming back yet</Btn></div>}
              {state === 'ready' && <p className="rounded-xl bg-green-100 p-4 text-center text-[17px] text-green-950"><b>Your bike is staged at the front.</b><br />Show this ticket to the valet.</p>}
              {state === 'out' && <p className="rounded-xl bg-green-100 p-4 text-center text-[17px] text-green-950"><b>Picked up. Ride safe!</b></p>}
              {state === 'reserved' && <p className="rounded-xl bg-tint p-4 text-center text-[17px] text-slate-900"><b>Your spot is held.</b><br />Bring your bike to {c.gate} and give your phone number.</p>}
              {state === 'noshow' && <p className="rounded-xl bg-slate-200 p-4 text-center text-slate-800">This reservation ended when the valet closed.</p>}
            </div>

            <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
              <p className="text-sm text-slate-600">Tonight's valet is sponsored by</p><p className="text-lg font-bold text-slate-900">{c.sponsor}</p>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3"><p className="text-[15px] text-slate-800"><b>{c.shop}</b><br />10% off a tune-up</p><Btn onClick={copy} className="font-cond text-lg">{copied ? <><Check size={17} aria-hidden="true" />Copied</> : <>{c.coupon}<Copy size={16} aria-label="Copy code" /></>}</Btn></div>
            </div>

            {!hideGift[r.id] && (
              <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                {tk.gave ? <p className="flex items-center gap-2 text-[17px] font-semibold text-slate-900"><Heart size={20} className="shrink-0 text-accent" aria-hidden="true" />Thank you for giving ${tk.gave}.</p> : <>
                  <p className="font-bold text-slate-900">{c.charity}</p><p className="mb-3 text-[15px] text-slate-600">The valet is free. Add a donation if you'd like.</p>
                  <Amounts v={gift} set={setGift} opts={[2, 5, 10]} />
                  <div className="mt-2 grid grid-cols-2 gap-2"><Btn kind="quiet" onClick={() => setHideGift({ ...hideGift, [r.id]: true })}>No thanks</Btn><Btn kind="primary" onClick={() => { dispatch({ type: 'DONATE', opId: c.id, recId: r.id, amount: gift }); toast({ tone: 'green', title: `$${gift} donation added`, body: 'The organizer report is updated. Demo only, no payment was taken.' }); }}>Donate ${gift}</Btn></div></>}
              </div>
            )}
            <Btn className="min-h-[52px] w-full" disabled={!!tk.tip} onClick={() => setTipOpen(true)}>{tk.tip ? `You tipped $${tk.tip}. Thank you!` : 'Tip Your Valet (Tippy)'}</Btn>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <Panel title="Viewing as">
          <label className="block text-[15px] text-slate-700">Pick any patron to see their live ticket.
            <select value={r.id} onChange={(e) => setPatronId(e.target.value)} className="mt-2 h-12 w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900">
              {op.records.map((x) => <option key={x.id} value={x.id}>{x.items[0].claim || 'Reservation'}, {x.phone}{x.status === 'out' ? ' (picked up)' : ''}</option>)}
            </select>
          </label>
          <Btn kind="quiet" className="-ml-2 mt-2 px-2" onClick={() => go('corral')}>Open the staff Express Queue</Btn>
        </Panel>
        <Panel title="Messages this patron received">
          {thread.length ? <ul className="space-y-4">{thread.map((x) => (
            <li key={x.id} className="max-w-[56ch]"><p className="text-sm text-slate-600">{RULES[x.rule].title}, {x.channel}, {fmt(x.at)}</p><p className="mt-1 rounded-2xl rounded-tl-sm bg-slate-100 p-3 text-[15px] leading-relaxed text-slate-900"><Body>{x.body}</Body></p></li>
          ))}</ul> : <p className="text-slate-600">No messages in the log for this patron yet. Tap "I'm Returning", then stage the bike in the corral to send one.</p>}
        </Panel>
      </div>

      {tipOpen && <Modal title="Tip your valet with Tippy" onClose={() => !tipping && setTipOpen(false)} footer={<><Btn onClick={() => setTipOpen(false)} disabled={tipping}>Cancel</Btn><Btn kind="primary" disabled={tipping} onClick={sendTip}>{tipping ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" />Sending…</> : `Send $${tip} tip`}</Btn></>}>
        <p className="mb-3 text-slate-700">Tips are shared by tonight's crew at {c.site}. In the live product this opens Tippy. No payment is taken here.</p><Amounts v={tip} set={setTip} opts={[3, 5, 10]} />
      </Modal>}
    </div>
  );
}
const digitsEq = (a, b) => a.replace(/\D/g, '') === b.replace(/\D/g, '');
