// BVDMV v3.1: operators, sample data and the client-side state engine.
// All times are seconds since midnight on the event date.
const t = (h, m, s = 0) => h * 3600 + m * 60 + s;

export const fmt = (s) => {
  const x = ((Math.floor(s) % 86400) + 86400) % 86400;
  const h = Math.floor(x / 3600);
  return `${h % 12 || 12}:${String(Math.floor((x % 3600) / 60)).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export const dur = (s) => {
  const m = Math.max(0, Math.round(s / 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};
export const digits = (s) => String(s || '').replace(/\D/g, '');
export const fmtPhone = (s) => {
  let d = digits(s);
  if (d.length > 10 && d[0] === '1') d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
};

export const TYPES = ['Road Bike', 'eBike', 'Cargo Bike', 'Scooter', 'Helmet', 'Bag'];
const TAKES_SPOT = new Set(['Road Bike', 'eBike', 'Cargo Bike', 'Scooter']);
export const spots = (r) => r.items.filter((i) => TAKES_SPOT.has(i.type)).length;

export const OPERATORS = {
  dmv: {
    id: 'dmv', mark: 'BVDMV', short: 'Bike Valet DMV', name: 'Bike Valet DMV (DC / VA / MD)',
    vars: { '--brand': '39 60 130', '--brand-deep': '27 43 97', '--accent': '20 139 169', '--accent-ink': '14 104 128', '--tint': '232 243 247', '--c1': '#3f58b0', '--c2': '#2aa7c4' },
    hub: 'EV-2026-1107', code: 'AF-1107', venue: 'Audi Field — SW Corner', site: 'Audi Field', gate: 'the SW Corner',
    date: 'Sat, Nov 7, 2026', capacity: 220, start: t(21, 14), close: t(22, 30),
    sponsor: 'Capital Bikeshare', shop: 'Local Bike Shop', coupon: 'AF1107', charity: 'Youth Bike Education Fund',
    area: '202', ownerId: 'r042', unclaimed: ['r064', 'r176'],
    base: { in: 184, out: 18, avgOut: t(2, 22), ebike: 71, standard: 123, scooter: 8, express: 11, donations: 486 },
    final: { avgOut: t(3, 4), express: 58 },
    origins: [['Capitol Hill', '20003', 41], ['Shaw / U Street', '20001', 34], ['Arlington, VA', '22201', 27], ['Columbia Heights', '20010', 24], ['H Street NE', '20002', 22], ['Alexandria, VA', '22314', 16], ['Silver Spring, MD', '20910', 14]],
    noOrigin: 24,
  },
  bay: {
    id: 'bay', mark: 'BABV', short: 'Bay Area Bike Valet', name: 'Bay Area Bike Valet (Sample US Licensee)',
    vars: { '--brand': '143 47 28', '--brand-deep': '104 32 18', '--accent': '196 96 40', '--accent-ink': '158 70 24', '--tint': '251 240 232', '--c1': '#8f2f1c', '--c2': '#cc7238' },
    hub: 'EV-2026-1114', code: 'CC-1114', venue: 'Chase Center — East Plaza', site: 'Chase Center', gate: 'the East Plaza',
    date: 'Sat, Nov 14, 2026', capacity: 180, start: t(21, 32), close: t(23, 0),
    sponsor: 'Bay Wheels', shop: 'Sample Bike Shop', coupon: 'CC1114', charity: 'Safe Routes to School Fund',
    area: '415', ownerId: 'r018', unclaimed: ['r051'],
    base: { in: 96, out: 22, avgOut: t(2, 5), ebike: 49, standard: 64, scooter: 5, express: 9, donations: 212 },
    final: { avgOut: t(2, 48), express: 37 },
    origins: [['Mission District', '94110', 31], ['SoMa', '94103', 28], ['Hayes Valley', '94102', 17], ['Oakland', '94607', 14], ['Inner Sunset', '94122', 12], ['Berkeley', '94704', 6]],
    noOrigin: 10,
  },
};

export const RULES = {
  claim: {
    title: 'Claim ticket', when: 'Sent on check-in', template: 'claim_ticket_v3', category: 'Utility',
    body: (c, r) => `${c.short}: you're checked in at ${c.site}. Claim ID ${r.items.map((i) => i.claim).join(' + ')}. Pick up by ${fmt(c.close)}. Show this message at pickup. Valet sponsored by ${c.sponsor}.`,
  },
  preclose: {
    title: 'Pre-close reminder', when: 'Sent 30 min before close', template: 'pre_close_reminder_v2', category: 'Utility',
    body: (c, r) => `${c.short}: the valet closes at ${fmt(c.close)}. ${r.items[0].claim} is waiting for you at ${c.gate}. Heading back? Tap "I'm Returning" on your ticket and we'll bring it to the front.`,
  },
  express: {
    title: 'Express pickup confirmation', when: 'Sent when a valet stages the bike', template: 'express_ready_v2', category: 'Utility',
    body: (c, r) => `Your bike is staged at the front. Show claim ID ${r.items[0].claim} to the valet at ${c.gate}, ${c.site}.`,
  },
  post: {
    title: 'Post-checkout sponsor and coupon', when: 'Sent 30 min after checkout', template: 'post_ride_offer_v1', category: 'Marketing',
    body: (c) => `Thanks for riding to ${c.site}. ${c.shop}: 10% off a tune-up with code ${c.coupon}. Valet sponsored by ${c.sponsor}. Reply STOP to opt out.`,
  },
};

const rec = (code, n, phone, type, inAt, o = {}) => ({
  id: `r${n}`, phone, items: [{ claim: `${code}-${n}`, type }, ...(o.extra || []).map(([k, ty]) => ({ claim: `${code}-${k}`, type: ty }))],
  origin: o.origin || '', resident: o.resident || '', email: o.email || '', notes: o.notes || '',
  photo: { color: o.color || '#334155', type }, reserved: !!o.reserved, reservedFor: o.reservedFor || null,
  status: 'in', inAt, outAt: null, returningAt: o.ret ?? null, eta: o.ret != null ? o.ret + 900 : null, stagedAt: null, synced: true,
});
const resv = (id, phone, type, at) => ({
  id, phone, items: [{ claim: '', type }], origin: '', resident: '', email: '', notes: '', photo: null, reserved: true, reservedFor: at,
  status: 'reserved', inAt: null, outAt: null, returningAt: null, eta: null, stagedAt: null, synced: true,
});

const SEED = {
  dmv: () => {
    const c = 'AF-1107', s = OPERATORS.dmv.start;
    return [
      rec(c, '017', '(202) 555-0163', 'Road Bike', t(17, 48), { origin: 'Capitol Hill', color: '#b91c1c', ret: s - 660, notes: 'Front light left on bike' }),
      rec(c, '023', '(703) 555-0128', 'eBike', t(17, 55), { origin: '22201', color: '#0f766e', resident: 'VA' }),
      rec(c, '042', '(202) 555-0142', 'eBike', t(18, 5), { origin: 'Shaw / U Street', color: '#273c82', reserved: true, reservedFor: t(18, 0), extra: [['043', 'Helmet']], resident: 'DC' }),
      rec(c, '056', '(202) 555-0187', 'Cargo Bike', t(18, 11), { origin: '20010', color: '#a16207', notes: 'Child seat attached' }),
      rec(c, '064', '(301) 555-0109', 'Road Bike', t(18, 14), { origin: 'Silver Spring, MD', color: '#475569', resident: 'MD' }),
      rec(c, '088', '(571) 555-0154', 'eBike', t(18, 26), { origin: '22314', color: '#7e22ce', ret: s - 360, extra: [['089', 'Bag']] }),
      rec(c, '109', '(202) 555-0115', 'Scooter', t(18, 37), { origin: '20002', color: '#0e7490' }),
      rec(c, '131', '(240) 555-0136', 'Road Bike', t(18, 44), { origin: '20910', color: '#15803d', ret: s - 90 }),
      rec(c, '150', '(202) 555-0171', 'Road Bike', t(18, 58), { origin: 'Capitol Hill', color: '#c2410c', reserved: true, reservedFor: t(19, 0) }),
      rec(c, '176', '(703) 555-0193', 'eBike', t(19, 9), { color: '#1e293b' }),
      resv('q1', '(202) 555-0177', 'eBike', t(21, 20)),
      resv('q2', '(571) 555-0119', 'Road Bike', t(21, 35)),
    ];
  },
  bay: () => {
    const c = 'CC-1114', s = OPERATORS.bay.start;
    return [
      rec(c, '005', '(415) 555-0122', 'eBike', t(18, 2), { origin: '94110', color: '#b45309', ret: s - 540 }),
      rec(c, '018', '(510) 555-0147', 'Road Bike', t(18, 16), { origin: 'Oakland', color: '#8f2f1c', reserved: true, reservedFor: t(18, 15), extra: [['019', 'Helmet']] }),
      rec(c, '027', '(415) 555-0168', 'Cargo Bike', t(18, 21), { origin: '94122', color: '#0f766e' }),
      rec(c, '034', '(628) 555-0103', 'Road Bike', t(18, 33), { origin: 'SoMa', color: '#1d4ed8', ret: s - 200 }),
      rec(c, '051', '(415) 555-0190', 'eBike', t(18, 40), { origin: '94103', color: '#475569' }),
      rec(c, '066', '(510) 555-0111', 'Scooter', t(18, 52), { origin: '94704', color: '#7e22ce' }),
      rec(c, '072', '(415) 555-0135', 'Road Bike', t(19, 1), { origin: '94102', color: '#15803d' }),
      rec(c, '090', '(650) 555-0180', 'eBike', t(19, 12), { color: '#334155' }),
      resv('q1', '(415) 555-0158', 'eBike', t(21, 45)),
    ];
  },
};

function initOp(id) {
  const c = OPERATORS[id];
  const records = SEED[id]();
  const op = {
    id, now: c.start, records, base: { ...c.base }, closed: false, precloseDone: false, offline: false, pending: [], jobs: [], seq: 1, simN: 0,
    rules: { claim: { on: true, channel: 'whatsapp' }, preclose: { on: true, channel: 'whatsapp' }, express: { on: true, channel: 'sms' }, post: { on: true, channel: 'sms' } },
    msgs: [], audit: [], tips: 0, hub: null, tickets: {},
  };
  const inRecs = records.filter((r) => r.status === 'in');
  let o = op;
  for (const r of inRecs.slice(-5)) o = send(o, c, 'claim', r, r.inAt, { server: true });
  const own = inRecs.find((r) => r.id === c.ownerId);
  o = send(o, c, 'claim', own, own.inAt, { server: true });
  o.msgs = o.msgs.map((m) => ({ ...m, status: 'Delivered' }));
  o.audit = [{ id: 'a0', at: c.start - 1500, claim: `${c.code}-012`, kind: 'Override', detail: 'Lost SMS. Bike matched to check-in photo.', by: 'KW' }];
  return o;
}
export const initState = () => ({ dmv: initOp('dmv'), bay: initOp('bay') });

// The engine sends through one function so rule toggles, channels and offline holds always apply.
function send(op, c, rule, r, at, { server = false, test = false } = {}) {
  const cfg = op.rules[rule];
  if (!cfg.on && !test) return op;
  const wa = cfg.channel === 'whatsapp';
  // Meta does not deliver marketing templates to US (+1) numbers, so those fall back to SMS.
  const fallback = wa && RULES[rule].category === 'Marketing';
  const m = {
    id: `m${op.seq}`, at, rule, recId: r.id, phone: r.phone, test,
    channel: wa && !fallback ? 'WhatsApp' : 'SMS', fallback, viaMeta: wa,
    status: !cfg.on ? 'Not sent' : op.offline && !server ? 'Held offline' : 'Sent',
    body: RULES[rule].body(c, r),
  };
  return { ...op, seq: op.seq + 1, msgs: [m, ...op.msgs] };
}
const patch = (op, id, p) => ({ ...op, records: op.records.map((r) => (r.id === id ? { ...r, ...p } : r)) });
const log = (op, e) => ({ ...op, seq: op.seq + 1, audit: [{ id: `a${op.seq}`, at: op.now, by: 'System', ...e }, ...op.audit] });
const queueOffline = (op, label) => (op.offline ? { ...op, pending: [...op.pending, label] } : op);

function closeOut(op, c, from) {
  const keep = new Set(c.unclaimed);
  let i = 0, jobs = [...op.jobs];
  const records = op.records.map((r) => {
    if (r.status === 'reserved') return { ...r, status: 'noshow' };
    if (r.status !== 'in' || keep.has(r.id)) return r;
    const outAt = Math.min(c.close - 30, Math.max(from, r.inAt + 60, c.close - 1680) + i++ * 100);
    jobs.push({ at: outAt + 1800, recId: r.id });
    return { ...r, status: 'out', outAt };
  });
  const b = op.base;
  const left = records.filter((r) => r.status === 'in').length;
  return log(
    { ...op, closed: true, records, jobs, base: { ...b, in: 0, out: b.in + b.out, avgOut: c.final.avgOut, express: c.final.express } },
    { at: c.close, claim: c.code, kind: 'Event closed', detail: `${left} unclaimed ${left === 1 ? 'bike' : 'bikes'} flagged with a $100 hold.` },
  );
}

function advance(op, c, to) {
  const from = op.now;
  let o = { ...op, now: to };
  if (!o.precloseDone && to >= c.close - 1800) {
    o.precloseDone = true;
    for (const r of o.records) if (r.status === 'in') o = send(o, c, 'preclose', r, c.close - 1800, { server: true });
  }
  if (!o.closed && to >= c.close) o = closeOut(o, c, from);
  if (o.jobs.some((j) => j.at <= to)) {
    const due = o.jobs.filter((j) => j.at <= to);
    o.jobs = o.jobs.filter((j) => j.at > to);
    for (const j of due) o = send(o, c, 'post', o.records.find((r) => r.id === j.recId), j.at, { server: true });
  }
  if (o.msgs.some((m) => m.status === 'Sent' && to - m.at >= 2)) {
    o.msgs = o.msgs.map((m) => (m.status === 'Sent' && to - m.at >= 2 ? { ...m, status: 'Delivered' } : m));
  }
  return o;
}

export function reducer(state, a) {
  if (a.type === 'RESET') return initState();
  if (a.type === 'TICK') {
    return Object.fromEntries(Object.entries(state).map(([k, op]) => [k, advance(op, OPERATORS[k], op.now + 1)]));
  }
  const c = OPERATORS[a.opId];
  const next = reduceOp(state[a.opId], c, a);
  return next === state[a.opId] ? state : { ...state, [a.opId]: next };
}

function reduceOp(op, c, a) {
  const r = a.recId ? op.records.find((x) => x.id === a.recId) : null;
  switch (a.type) {
    case 'SKIP': return advance(op, c, op.now + a.secs);
    case 'CLOSE_OUT': return op.closed ? op : advance(op, c, c.close);
    case 'CHECKIN': {
      const held = op.records.find((x) => x.status === 'reserved' && digits(x.phone) === digits(a.draft.phone));
      const row = {
        id: a.newId, reserved: !!held, reservedFor: held ? held.reservedFor : null, outAt: null, returningAt: null, eta: null, stagedAt: null,
        ...a.draft, status: 'in', inAt: op.now, synced: !op.offline,
      };
      let o = { ...op, records: [...op.records.filter((x) => x !== held), row] };
      o = queueOffline(o, `Check-in ${row.items[0].claim}`);
      return send(o, c, 'claim', row, op.now);
    }
    case 'GO_OFFLINE': return { ...op, offline: true };
    case 'SYNC':
      return {
        ...op, offline: false, pending: [], records: op.records.map((x) => (x.synced ? x : { ...x, synced: true })),
        msgs: op.msgs.map((m) => (m.status === 'Held offline' ? { ...m, status: 'Sent', at: op.now } : m)),
      };
    case 'RETURNING':
      return r.status !== 'in' || r.returningAt != null ? op : patch(op, r.id, { returningAt: op.now, eta: op.now + 900 });
    case 'CANCEL_RETURN': return r.status !== 'in' ? op : patch(op, r.id, { returningAt: null, eta: null, stagedAt: null });
    case 'STAGE': {
      if (r.status !== 'in' || r.stagedAt != null) return op;
      const o = queueOffline(patch(op, r.id, { stagedAt: op.now }), `Staged ${r.items[0].claim}`);
      return send(o, c, 'express', r, op.now);
    }
    case 'HANDOVER': {
      if (r.status !== 'in') return op;
      let o = patch(op, r.id, { status: 'out', outAt: op.now });
      o = { ...o, jobs: [...o.jobs, { at: op.now + 1800, recId: r.id }] };
      o = queueOffline(o, `Handover ${r.items[0].claim}`);
      const late = op.closed ? ' $100 hold released.' : '';
      return a.override
        ? log(o, { claim: r.items[0].claim, kind: 'Override', detail: `${a.reason}. ${r.photo ? 'Bike matched to check-in photo.' : 'No photo on file, rider described the bike.'}${late}`, by: a.initials })
        : log(o, { claim: r.items[0].claim, kind: 'Handover', detail: `Claim ID and phone matched.${late}`, by: 'Valet' });
    }
    case 'RULE': return { ...op, rules: { ...op.rules, [a.rule]: { ...op.rules[a.rule], ...a.patch } } };
    case 'SIMULATE': {
      const pool = op.records.filter((x) => x.items[0].claim);
      return send({ ...op, simN: op.simN + 1 }, c, a.rule, pool[op.simN % pool.length], op.now, { server: true, test: true });
    }
    case 'DONATE': return { ...op, base: { ...op.base, donations: op.base.donations + a.amount }, tickets: { ...op.tickets, [r.id]: { ...op.tickets[r.id], gave: a.amount } } };
    case 'TIP': return { ...op, tips: op.tips + a.amount, tickets: { ...op.tickets, [r.id]: { ...op.tickets[r.id], tip: a.amount } } };
    case 'HUB': return { ...op, hub: { at: op.now, sig: a.sig } };
    default: return op;
  }
}

function originKey(c, text) {
  const q = text.trim().toLowerCase();
  if (!q) return null;
  const hit = c.origins.find(([name, zip]) => q.includes(zip) || q.includes(name.toLowerCase()) || (q.length > 3 && name.toLowerCase().includes(q)));
  return hit ? hit[0] : text.trim();
}

export function metrics(op, c) {
  const b = op.base;
  const act = op.records.filter((r) => r.status === 'in');
  const out = op.records.filter((r) => r.status === 'out');
  const n = (list, f = () => true) => list.reduce((s, r) => s + r.items.filter((i) => TAKES_SPOT.has(i.type) && f(i.type)).length, 0);
  const all = [...act, ...out];
  const outN = b.out + n(out);
  const orig = new Map(c.origins.map(([name, , k]) => [name, k]));
  let noOrigin = c.noOrigin;
  for (const r of all) {
    const k = originKey(c, r.origin), s = spots(r);
    if (!s) continue;
    if (k) orig.set(k, (orig.get(k) || 0) + s); else noOrigin += s;
  }
  const inCorral = b.in + n(act);
  return {
    reserved: op.records.filter((r) => r.status === 'reserved').length,
    checkedIn: inCorral + outN, inCorral, out: outN,
    waiting: act.filter((r) => r.returningAt != null).length,
    pct: Math.round((inCorral / c.capacity) * 100),
    avgStay: outN ? (b.out * b.avgOut + out.reduce((s, r) => s + spots(r) * (r.outAt - r.inAt), 0)) / outN : 0,
    ebike: b.ebike + n(all, (x) => x === 'eBike'),
    standard: b.standard + n(all, (x) => x === 'Road Bike' || x === 'Cargo Bike'),
    scooter: b.scooter + n(all, (x) => x === 'Scooter'),
    express: b.express + all.filter((r) => r.returningAt != null).length,
    donations: b.donations,
    unclaimed: op.closed ? act : [],
    origins: [...orig].map(([name, count]) => ({ name, count })).sort((x, y) => y.count - x.count),
    noOrigin,
  };
}
