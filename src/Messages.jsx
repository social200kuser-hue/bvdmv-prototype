import React from 'react';
import { Check, CheckCheck, Info, Send, Ban, CloudOff } from 'lucide-react';
import { RULES, fmt } from './engine.js';
import { Badge, Body, Btn, Panel, Switch, cx } from './ui.jsx';

const DELIVERY = { Delivered: ['green', CheckCheck], Sent: ['slate', Check], 'Held offline': ['amber', CloudOff], 'Not sent': ['red', Ban] };

export default function Messages({ op, c, dispatch, toast }) {
  const sample = op.records.find((r) => r.id === c.ownerId);
  const log = [...op.msgs].sort((a, b) => b.at - a.at || Number(b.id.slice(1)) - Number(a.id.slice(1)));
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      <Panel title="Automated messages">
        <ul className="divide-y divide-slate-200">
          {Object.entries(RULES).map(([k, r]) => {
            const s = op.rules[k];
            const paused = r.category === 'Marketing' && s.channel === 'whatsapp';
            return (
              <li key={k} className="py-5 first:pt-0 last:pb-0" data-rule={k}>
                <div className="flex items-start justify-between gap-3">
                  <div><h3 className="text-[17px] font-bold text-slate-900">{r.title}</h3><p className="text-[15px] text-slate-600">{r.when}</p></div>
                  <Switch on={s.on} label={`${r.title} rule`} onChange={(on) => dispatch({ type: 'RULE', opId: c.id, rule: k, patch: { on } })} />
                </div>
                <p className={cx('mt-3 max-w-[60ch] rounded-lg bg-slate-100 p-3 text-[15px] leading-relaxed text-slate-800', !s.on && 'opacity-60')}><Body>{r.body(c, sample)}</Body></p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <div role="group" aria-label={`${r.title} channel`} className="inline-flex rounded-lg border border-slate-300 p-0.5">
                    {[['sms', 'SMS', 'Twilio'], ['whatsapp', 'WhatsApp', 'Meta Cloud API']].map(([v, a, b]) => (
                      <button key={v} type="button" aria-pressed={s.channel === v} title={`${a} via ${b}`} onClick={() => dispatch({ type: 'RULE', opId: c.id, rule: k, patch: { channel: v } })}
                        className={cx('min-h-[44px] rounded-md px-3 text-left text-sm leading-tight', s.channel === v ? 'bg-brand text-white' : 'text-slate-800 hover:bg-slate-100')}><span className="block font-semibold">{a}</span><span className="block text-xs">via {b}</span></button>
                    ))}
                  </div>
                  <Btn onClick={() => {
                    dispatch({ type: 'SIMULATE', opId: c.id, rule: k });
                    toast(s.on ? { tone: 'green', title: `${r.title} triggered`, body: 'See the newest entry in the messaging log.' } : { tone: 'amber', title: 'Rule is off, nothing was sent', body: 'The attempt is recorded in the log. Turn the rule on to deliver it.' });
                  }}><Send size={17} aria-hidden="true" />Simulate Trigger</Btn>
                </div>
                <p className="mt-2.5 flex flex-wrap items-center gap-2 text-sm text-slate-600"><span>Meta template <b className="font-semibold text-slate-800">{r.template}</b>, {r.category.toLowerCase()}</span><Badge tone="green" icon={Check}>Approved</Badge></p>
                {paused && <p className="mt-2.5 flex max-w-[60ch] gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><Info size={18} className="shrink-0" aria-hidden="true" />Meta has paused WhatsApp marketing templates to US (+1) numbers. Until that lifts, this rule falls back to SMS so patrons still get the coupon.</p>}
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Messaging log" aside={<span className="text-sm text-slate-600">{log.length} messages</span>} pad={false} className="xl:sticky xl:top-4">
        <ul className="mt-3 divide-y divide-slate-200 border-t border-slate-200 xl:max-h-[calc(100dvh-150px)] xl:overflow-y-auto" data-log tabIndex={0} aria-label="Messaging log entries">
          {log.map((x) => {
            const [tone, Icon] = DELIVERY[x.status];
            return (
              <li key={x.id} className="px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3"><p className="font-semibold text-slate-900">{RULES[x.rule].title}{x.test && <span className="font-normal text-slate-600"> (simulated)</span>}</p><p className="text-sm tabular-nums text-slate-600">{fmt(x.at)}</p></div>
                <p className="mt-0.5 line-clamp-2 text-sm text-slate-700"><Body>{x.body}</Body></p>
                <dl className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                  <div className="flex gap-1"><dt className="text-slate-600">To</dt><dd className="font-medium tabular-nums">{x.phone}</dd></div>
                  <div className="flex gap-1"><dt className="text-slate-600">Channel</dt><dd className="font-medium">{x.channel}{x.fallback && ' (fallback)'}</dd></div>
                  <div className="flex gap-1"><dt className="text-slate-600">Meta template</dt><dd className="font-medium">{x.viaMeta ? 'Approved' : 'Not used for SMS'}</dd></div>
                  <div className="flex items-center gap-1"><dt className="text-slate-600">Delivery</dt><dd><Badge tone={tone} icon={Icon}>{x.status}</Badge></dd></div>
                </dl>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
