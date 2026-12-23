import React, { useState } from 'react';
import { Check, Download, Loader2, RefreshCw } from 'lucide-react';
import { dur, fmt } from './engine.js';
import { Badge, Btn, Panel, Tag, cx } from './ui.jsx';

const mask = (p) => `(***) ***-${p.slice(-4)}`;

export default function Report({ op, c, m, dispatch, toast }) {
  const [busy, setBusy] = useState(false);
  const [tip, setTip] = useState(null);
  const bikes = m.ebike + m.standard;
  const ePct = Math.round((m.ebike / bikes) * 100);
  const sig = JSON.stringify([m.checkedIn, m.out, m.express, m.donations, m.unclaimed.length, m.origins, op.closed]);
  const stale = op.hub && op.hub.sig !== sig;
  const top = m.origins.slice(0, 8), max = top[0].count;
  const sync = () => {
    setBusy(true);
    setTimeout(() => { dispatch({ type: 'HUB', opId: c.id, sig }); setBusy(false); toast({ tone: 'green', title: 'Report synced to HubSpot', body: `Event #${c.hub} now has the latest figures.` }); }, 1200);
  };
  const csv = () => {
    const rows = [
      ['BVDMV event report'], ['Operator', c.name], ['HubSpot event', c.hub], ['Event code', c.code], ['Venue', c.venue], ['Date', c.date], ['Sponsors', `${c.sponsor} / ${c.shop}`], ['Status', op.closed ? 'Final' : `Live at ${fmt(op.now)}`], [],
      ['Metric', 'Value'], ['Total bikes valeted', m.checkedIn], ['Contracted capacity', c.capacity], ['Average stay (minutes)', Math.round(m.avgStay / 60)], ['eBikes', m.ebike], ['Standard bikes', m.standard], ['Scooters', m.scooter], ['Express pickups', m.express], ['Charity donations (USD)', m.donations], ['Unclaimed bikes', m.unclaimed.length], ['Unclaimed holds (USD)', m.unclaimed.length * 100], [],
      ['Ride origin', 'Bikes'], ...m.origins.map((o) => [o.name, o.count]), ['Not given', m.noOrigin], [],
      ['Sample records'], ['Claim IDs', 'Phone (masked)', 'Items', 'Status', 'Checked in', 'Checked out', 'Origin', '$100 hold'],
      ...op.records.filter((r) => r.inAt).map((r) => [r.items.map((i) => i.claim).join(' + '), mask(r.phone), r.items.map((i) => i.type).join(' + '), r.status === 'out' ? 'Checked out' : op.closed ? 'Unclaimed' : 'In corral', fmt(r.inAt), r.outAt ? fmt(r.outAt) : '', r.origin, op.closed && r.status === 'in' ? 'Yes' : '']),
    ];
    const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `${c.code}-event-report.csv`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ tone: 'green', title: 'CSV downloaded', body: `${c.code}-event-report.csv. Phone numbers are masked for sponsors.` });
  };
  const Stat = ({ k, v, sub }) => <div className="border-t border-slate-200 py-4"><dt className="text-[15px] text-slate-700">{k}</dt><dd className="font-cond text-[34px] font-bold leading-tight tabular-nums text-slate-900" data-stat={k}>{v}</dd><dd className="text-sm text-slate-600">{sub}</dd></div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-2xl font-bold leading-tight text-slate-900">{c.site} bike valet report</h2><p className="mt-1 text-slate-700">{c.date}. Prepared for {c.site}, {c.sponsor} and {c.shop}.</p></div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Btn className="flex-1 sm:flex-none" onClick={csv}><Download size={18} aria-hidden="true" />Download CSV</Btn>
          <Btn kind="primary" className="flex-1 sm:flex-none" disabled={busy} onClick={sync}>{busy ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" />Syncing…</> : <><RefreshCw size={18} aria-hidden="true" />Sync Report to HubSpot Event</>}</Btn>
        </div>
      </div>
      {op.hub && <p role="status" className={cx('flex items-center gap-2 rounded-lg px-4 py-3 font-medium', stale ? 'bg-amber-50 text-amber-900' : 'bg-green-50 text-green-900')}><Check size={18} aria-hidden="true" />Synced to HubSpot Event #{c.hub} at {fmt(op.hub.at)}.{stale && ' Figures have changed since, so sync again.'}</p>}
      {op.closed ? <p className="rounded-lg bg-tint px-4 py-3 text-slate-900"><b>Final report.</b> The valet closed at {fmt(c.close)}.</p>
        : <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-tint px-4 py-3"><p className="max-w-[70ch] text-slate-900"><b>The event is still open.</b> Figures are live as of {fmt(op.now)}. Run the close-out to see the final post-event report.</p>
          <Btn onClick={() => { dispatch({ type: 'CLOSE_OUT', opId: c.id }); toast({ tone: 'green', title: `Event closed at ${fmt(c.close)}`, body: 'Remaining pickups were simulated. Reset the demo to reopen it.' }); }}>Simulate close-out</Btn></div>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Panel>
          <p className="text-[15px] text-slate-700">Total bikes valeted</p>
          <p className="font-cond text-[84px] font-bold leading-[.95] tabular-nums text-brand" data-stat="total">{m.checkedIn}</p>
          <p className="mb-4 mt-1 text-slate-700">Checked in across the night, against {c.capacity} contracted spots at any one time.</p>
          <dl className="grid grid-cols-2 gap-x-6">
            <Stat k="Average stay" v={dur(m.avgStay)} sub={`Across ${m.out} completed pickups`} />
            <Stat k="Express pickups" v={m.express} sub={'Used "I\'m Returning"'} />
            <Stat k="Charity donations" v={`$${m.donations}`} sub={c.charity} />
            <Stat k="Unclaimed bikes" v={m.unclaimed.length} sub={op.closed ? `$${m.unclaimed.length * 100} in holds` : `Flagged after ${fmt(c.close)}, $100 hold`} />
          </dl>
        </Panel>

        <div className="space-y-5">
          <Panel title="eBike vs. standard bike">
            <div className="flex h-9 gap-[2px]" role="img" aria-label={`${m.ebike} eBikes, ${m.standard} standard bikes`}>
              <span className="rounded-l" style={{ width: `${ePct}%`, background: 'var(--c2)' }} title={`eBike: ${m.ebike}`} /><span className="flex-1 rounded-r" style={{ background: 'var(--c1)' }} title={`Standard: ${m.standard}`} />
            </div>
            <div className="mt-3 flex justify-between gap-4 text-[15px] text-slate-800">
              <p><i className="mr-2 inline-block h-3 w-3 rounded-sm" style={{ background: 'var(--c2)' }} />eBike<br /><b className="font-cond text-2xl tabular-nums text-slate-900">{ePct}%</b> <span className="text-slate-600">{m.ebike} bikes</span></p>
              <p className="text-right"><i className="mr-2 inline-block h-3 w-3 rounded-sm" style={{ background: 'var(--c1)' }} />Standard<br /><b className="font-cond text-2xl tabular-nums text-slate-900">{100 - ePct}%</b> <span className="text-slate-600">{m.standard} bikes</span></p>
            </div>
            <p className="mt-3 text-sm text-slate-600">Standard includes cargo bikes. {m.scooter} scooters are counted in the total only.</p>
          </Panel>
          <Panel title="Top ride origins">
            <ul className="space-y-1" data-origins onMouseLeave={() => setTip(null)}>
              {top.map((o) => (
                <li key={o.name} onMouseEnter={() => setTip(o.name)} className="relative grid grid-cols-[132px_1fr] items-center gap-3 rounded py-1 text-[15px] hover:bg-slate-50">
                  <span className="truncate text-slate-800" title={o.name}>{o.name}</span>
                  <span className="flex items-center gap-2"><span className="h-5 rounded-r" style={{ width: `calc((100% - 40px) * ${o.count / max})`, minWidth: 3, background: 'var(--c1)' }} /><b className="tabular-nums text-slate-900">{o.count}</b></span>
                  {tip === o.name && <span role="tooltip" className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 rounded bg-slate-900 px-2 py-1 text-sm font-medium text-white">{o.count} bikes, {Math.round((o.count / m.checkedIn) * 100)}% of total</span>}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate-600">{m.noOrigin} riders gave no origin.</p>
          </Panel>
        </div>
      </div>

      {op.closed && <Panel title="Unclaimed bikes">
        {m.unclaimed.length ? <ul className="divide-y divide-slate-200">{m.unclaimed.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="flex flex-wrap items-center gap-3"><Tag>{r.items[0].claim}</Tag><span className="text-[15px] text-slate-800">{r.items[0].type}, {mask(r.phone)}, in since {fmt(r.inAt)}</span></div><Badge tone="red">$100 hold</Badge></li>
        ))}</ul> : <p className="text-slate-700">Every bike went home.</p>}
        {m.unclaimed.length > 0 && <p className="mt-3 text-sm text-slate-600">Complete the handover in the corral to release a hold.</p>}
      </Panel>}
    </div>
  );
}
