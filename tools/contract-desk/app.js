{
const L = window.AA_LIB;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const clone = o => JSON.parse(JSON.stringify(o));
const INR = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const num = v => { const n = parseFloat(String(v ?? '').replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };

/* ---------------- Aadhaar / PAN ---------------- */
const VD = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const VP = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
const VINV = [0,4,3,2,1,5,6,7,8,9];
const verhoeff = s => { let c = 0; [...s].reverse().forEach((d, i) => { c = VD[c][VP[i % 8][+d]]; }); return c === 0; };
const withCheck = s => { let c = 0; [...s].reverse().forEach((d, i) => { c = VD[c][VP[(i + 1) % 8][+d]]; }); return s + VINV[c]; };
function idInfo(raw) {
  const s = String(raw || '').toUpperCase().replace(/[\s.-]/g, '');
  if (!s) return { kind: 'none', ok: false, v: '', msg: 'missing' };
  if (/^[A-Z]{5}\d{4}[A-Z]$/.test(s)) return { kind: 'pan', ok: true, v: s };
  if (/^\d+$/.test(s)) {
    if (s.length !== 12) return { kind: 'aadhaar', ok: false, v: s, msg: `has ${s.length} digits — Aadhaar must have 12` };
    if (/^[01]/.test(s)) return { kind: 'aadhaar', ok: false, v: s, msg: 'cannot start with 0 or 1' };
    if (!verhoeff(s)) return { kind: 'aadhaar', ok: false, v: s, msg: 'fails the Aadhaar check digit — one digit is probably mistyped' };
    return { kind: 'aadhaar', ok: true, v: s };
  }
  return { kind: '?', ok: false, v: s, msg: 'is not a valid Aadhaar or PAN' };
}
function fmtId(raw, mask) {
  const i = idInfo(raw);
  if (i.kind === 'aadhaar' && i.v.length === 12) return mask ? 'XXXX XXXX ' + i.v.slice(8) : i.v.replace(/(\d{4})(?=\d)/g, '$1 ');
  return i.v;
}
const phoneOk = p => /^[6-9]\d{9}$/.test(String(p || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''));
const titleCase = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());

/* ---------------- Dates ---------------- */
const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const toD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th','st','nd','rd'][n % 10] || 'th');
const longD = d => `${ord(d.getDate())} ${MON[d.getMonth()]} ${d.getFullYear()}`;
const shortD = d => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
const dayD = d => `${DAYN[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MON[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
function holidays() { return new Set((S.settings.holidays || '').split(/[\s,;]+/).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x))); }
function isOff(d, H) { return (S.settings.weeklyOff >= 0 && d.getDay() === +S.settings.weeklyOff) || H.has(iso(d)); }
function nthWork(start, n) { const H = holidays(); const d = new Date(start); let g = 0; while (isOff(d, H) && g++ < 60) d.setDate(d.getDate() + 1); let c = 1; while (c < n) { d.setDate(d.getDate() + 1); if (!isOff(d, H)) c++; } return d; }
function nextWork(d0, k) { const H = holidays(); const d = new Date(d0); let c = 0; while (c < k) { d.setDate(d.getDate() + 1); if (!isOff(d, H)) c++; } return d; }

/* ---------------- Amount in words (Indian system) ---------------- */
const ONES = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const TENS = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
const two = x => x < 20 ? ONES[x] : TENS[Math.floor(x / 10)] + (x % 10 ? ' ' + ONES[x % 10] : '');
const three = x => x >= 100 ? ONES[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + two(x % 100) : '') : two(x);
function words(n) {
  n = Math.round(n || 0); if (!n) return 'Zero';
  const p = []; const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1000); n %= 1000;
  if (cr) p.push(words(cr) + ' Crore'); if (lk) p.push(two(lk) + ' Lakh'); if (th) p.push(two(th) + ' Thousand'); if (n) p.push(three(n));
  return p.join(' ');
}
const rupeeWords = n => `Rupees ${words(n)} Only`;

/* largest-remainder split of total into integer parts proportional to weights */
function split(total, weights) {
  const W = weights.reduce((a, b) => a + b, 0); if (!W) return weights.map(() => 0);
  const raw = weights.map(w => total * w / W); const fl = raw.map(Math.floor); let rest = total - fl.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0 && weights[i] > 0) { fl[i]++; rest--; } });
  return fl;
}

/* ---------------- Settings ---------------- */
// inside AirUP the studio's own details come from the app; opened on its own it starts blank
const HOST = (() => { try { const w = window.parent !== window ? window.parent : window.opener; return w && typeof w.__airupHost === 'function' ? (w.__airupHost() || {}) : {}; } catch (e) { return {}; } })();
const DEFAULT_SETTINGS = {
  company: HOST.company || 'Your Studio', short: HOST.short || String(HOST.company || 'Your Studio').toUpperCase(),
  tagline: HOST.tagline || 'Interior Design & Execution', place: HOST.place || '',
  signatory: HOST.signatory || '', signRole: HOST.signRole || 'Founder or Co-founder', jurisdiction: HOST.jurisdiction || (HOST.city ? HOST.city : ''), city: HOST.city || '',
  from: '9:00 AM', to: '7:00 PM', lock: '7:15 PM', noisy: '10:00 AM – 1:00 PM and 3:00 PM – 6:00 PM', report: '6:30 PM',
  weeklyOff: 0, holidays: '', buffer: 50, ld: 1, ldCap: 5, penalty: 1000, payDays: 3, termDays: 3,
  nextContract: HOST.nextContract || 1, nextWO: 1, mask: false, lang: 'Hindi / Marathi',
  cpOnsiteRate: 15, cpFactoryLead: 18, cpInstallRate: 80, cpRates: {},
  sched: clone(L.SCHEDULES)
};
const ROLE = { DM: 'Helper', CV: 'Mason', WP: 'Applicator', PL: 'Plumber', EL: 'Electrician', FC: 'POP / Gypsum Fitter', TL: 'Tiler', CP: 'Carpenter', PT: 'Painter', FB: 'Welder / Fabricator', AG: 'Fitter', AC: 'AC Technician', CL: 'Cleaning Staff' };
const ROLE_WORDS = ['head mistri','mistri','carpenter','helper','mason','electrician','plumber','painter','polisher','tiler','fitter','welder','fabricator','labour','labor','supervisor','pop','gypsum','technician','applicator','cleaner','driver'];

/* ---------------- State ---------------- */
const S = { settings: clone(DEFAULT_SETTINGS), doc: null, reg: { contractors: {}, projects: {}, issued: {} }, view: 'contract' };

function today() { return iso(new Date()); }
function newDoc(keep) {
  const t = keep?.trade || 'EL';
  const d = {
    id: uid(), issued: false, contractNo: null, woNo: null,
    contractor: { name: '', firm: '', id: '', phone: '', address: '' }, workers: [], onSite: true,
    project: keep?.project ? clone(keep.project) : { name: '', owner: '', loc: '', bhk: '2 BHK', rooms: clone(L.BHK['2 BHK']) },
    issue: today(), start: keep?.start || iso(nextWork(new Date(), 1)),
    trade: t, type: L.TRADES[t].type, docs: {}, items: [], mode: 'lumpsum', value: '', gst: '0', days: '', notes: '', showCo: true
  };
  setTradeDefaults(d, true);
  return d;
}
function setTradeDefaults(d, full) {
  const t = L.TRADES[d.trade];
  d.docs = {}; Object.keys(L.DOCS).forEach(k => { d.docs[k] = t.docs.includes(k) && (k !== 'boq' || d.type === 'service'); });
  if (d.type === 'service') d.docs.boq = true;
  if (full && d.trade === 'CP') { d.mode = 'rate'; d.cpTag = d.cpTag || 'onsite'; }
  d.items = buildItems(d.trade, d.project.rooms, d);
  if (full || !d.daysTouched) d.days = String(suggestDays(d));
}
const rebuildForRooms = d => { if (d.trade !== 'CP') d.items = buildItems(d.trade, d.project.rooms, d); if (!d.daysTouched) d.days = String(suggestDays(d)); };
const sqftOf = it => num(it.qty);
/* feet-inch reader: 3'4  3'4"  3' 4"  3ft 4in  3-4  3.5  40" (inches)  all understood */
function ftv(s) {
  s = String(s ?? '').trim().toLowerCase().replace(/[’′]/g, "'").replace(/[”″]|''/g, '"'); if (!s) return 0; let m;
  if ((m = s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft|feet)\s*-?\s*(\d+(?:\.\d+)?)?\s*(?:"|in|inch|inches)?$/))) return +m[1] + (m[2] ? +m[2] / 12 : 0);
  if ((m = s.match(/^(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)$/))) return +m[1] / 12;
  if ((m = s.match(/^(\d+)\s*-\s*(\d+(?:\.\d+)?)$/))) return +m[1] + +m[2] / 12;
  if (/^\d*\.?\d+$/.test(s)) return +s;
  return NaN;
}
const area = (w, h) => Math.round(ftv(w) * ftv(h) * 100) / 100;
const ftIn = x => { x = typeof x === 'number' ? x : ftv(x); let f = Math.floor(x), i = Math.round((x - f) * 12); if (i === 12) { f++; i = 0; } return i ? `${f}'-${i}"` : `${f}'`; };
function furnUnit(preset, tag, label) {
  const p = L.CP_UNITS.find(u => u.name === preset) || L.CP_UNITS[L.CP_UNITS.length - 1];
  const r = (S.settings.cpRates || {})[`${p.name}|${tag}`] || '';
  return { id: uid(), furn: true, preset: p.name, work: label || p.name, tag, wd: '', ht: '', qty: '', rate: String(r), unit: 'Sq.ft', lines: p.lines.slice(), w: 0, on: true, custom: true };
}
function suggestUnits(d) {
  const out = []; const tag = d.cpTag || 'onsite';
  L.CP_UNITS.filter(u => u.room).forEach(u => { const n = +d.project.rooms[u.room] || 0; for (let k = 1; k <= n; k++) out.push(furnUnit(u.name, tag, n > 1 ? `${u.name} – ${L.ROOMS[u.room].split(' /')[0]} ${k}` : u.name)); });
  return out;
}
function cpStats(items) {
  const f = items.filter(i => i.on && i.furn); const on = f.filter(i => (i.tag || 'onsite') === 'onsite'); const fac = f.filter(i => i.tag === 'factory');
  const sum = a => Math.round(a.reduce((s, i) => s + sqftOf(i), 0) * 100) / 100;
  const tags = [...new Set(f.map(i => i.tag || 'onsite'))];
  return { units: f.length, on: sum(on), fac: sum(fac), total: sum(f), tags, combo: tags.length > 1 ? 'mixed' : (tags[0] || 'onsite') };
}
function effTrade(d) {
  const t = L.TRADES[d.trade]; if (d.trade !== 'CP') return t;
  const cs = cpStats(d.items); const tags = cs.tags.length ? cs.tags : ['onsite']; const T = L.CP_TAG; const m = { ...t };
  ['instructions', 'safety', 'cleaning', 'precautions', 'notes', 'hidden', 'qc', 'before', 'materials'].forEach(k => { m[k] = t[k].concat(...tags.map(g => T[g][k] || [])); });
  const combo = tags.length > 1 ? 'mixed' : tags[0];
  m.phases = T.phases[combo]; m.ms = T.ms[combo]; m.sequence = T.sequence[combo]; m.cp = cs;
  return m;
}
function suggestDays(d) {
  if (d.trade === 'CP') {
    const cs = cpStats(d.items || []); const st = S.settings;
    if (cs.total > 0) {
      const crew = Math.max(1, (d.workers || []).filter(w => w.name.trim()).length + (d.onSite ? 1 : 0));
      const on = cs.on ? Math.ceil(cs.on / (num(st.cpOnsiteRate) || 15) / crew) + 2 : 0;
      const fac = cs.fac ? (num(st.cpFactoryLead) || 18) + Math.ceil(cs.fac / (num(st.cpInstallRate) || 80)) + 1 : 0;
      return Math.max(on, fac, 1);
    }
  }
  const t = L.TRADES[d.trade]; const b = d.project.bhk; if (t.days[b]) {
    const base = L.BHK[b]; const r = d.project.rooms; let extra = 0;
    ['bedroom', 'bathroom'].forEach(k => { extra += Math.max(0, (r[k] || 0) - (base[k] || 0)); });
    return t.days[b] + Math.ceil(extra * t.days['1 BHK'] / 4);
  }
  return t.days['2 BHK'];
}
function buildItems(code, rooms, d) {
  const t = L.TRADES[code]; const out = code === 'CP' && d ? suggestUnits(d) : [];
  Object.entries(L.ROOMS).forEach(([k, label]) => {
    const r = t.rooms[k]; const n = +rooms[k] || 0; if (!r || !n) return;
    const one = label.split(' /')[0].toLowerCase();
    out.push({ id: uid(), work: n > 1 ? `${label} - ${n} Nos` : label, lines: (n > 1 ? [`For each ${one}:`] : []).concat(r.lines), unit: 'Lumpsum', qty: String(n), rate: '', w: r.w * n, on: true });
  });
  t.general.forEach(g => out.push({ id: uid(), work: g.work, lines: g.lines.slice(), unit: 'Lumpsum', qty: '1', rate: '', w: g.w, on: true }));
  out.push({ id: uid(), work: 'Cleaning', lines: t.cleaning.slice(), unit: 'Lumpsum', qty: '1', rate: '', w: 5, on: true });
  out.push({ id: uid(), work: 'Quality Checks', lines: ['Designer/Architect will quality-check and audit all areas.'].concat(t.qc), unit: 'Lumpsum', qty: '1', rate: '', w: 5, on: true });
  out.push({ id: uid(), work: 'Contractor Responsibilities', lines: L.COMMON_RESP.concat(t.resp), unit: '—', qty: '', rate: '', w: 0, on: true, fixed: true });
  return out;
}

/* ---------------- Compute everything the documents need ---------------- */
function compute() {
  const d = S.doc, st = S.settings, t = effTrade(d);
  const issue = toD(d.issue || today()); const start = toD(d.start || today());
  const days = Math.max(1, Math.round(num(d.days)) || 1);
  const end = nthWork(start, days); const startW = nthWork(start, 1);
  const coDays = Math.ceil(days * (1 + num(st.buffer) / 100)); const coEnd = nthWork(start, coDays);
  const snagEnd = nextWork(end, t.snag);
  const act = d.items.filter(i => i.on);
  let value, amts, pct;
  if (d.mode === 'rate') {
    amts = act.map(i => Math.round(num(i.qty) * num(i.rate))); value = amts.reduce((a, b) => a + b, 0);
    pct = split(100, amts);
  } else {
    value = Math.round(num(d.value)); const ws = act.map(i => i.furn ? sqftOf(i) : num(i.w)); amts = split(value, ws); pct = split(100, ws);
  }
  const gst = Math.round(value * num(d.gst) / 100); const grand = value + gst;
  const sched = st.sched[d.type]; const mAmt = split(grand, sched.map(m => num(m.pct)));
  const ms = sched.map((m, i) => {
    let date, when;
    if (m.at === 0) { date = issue; when = 'On signing'; }
    else if (m.at === 'snag') { date = snagEnd; when = `Within ${t.snag} working day${t.snag > 1 ? 's' : ''} after completion`; }
    else { date = m.at >= 100 ? end : nthWork(start, Math.max(1, Math.ceil(m.at / 100 * days))); when = m.at >= 100 ? 'Completion date' : `Working day ${Math.max(1, Math.ceil(m.at / 100 * days))}`; }
    const ev = (d.msEv && d.msEv[m.key]) || t.ms[m.key];
    return { ...m, amt: mAmt[i], date, when, cond: m.cond + (ev ? ` Evidence: ${ev}` : '') };
  });
  let cum = 0;
  const phases = (d.phases && d.phases.length ? d.phases : t.phases).map(([name, p]) => {
    const a = Math.min(days, Math.floor(cum / 100 * days) + 1); cum += p; const b = Math.max(a, Math.min(days, Math.round(cum / 100 * days)));
    return { name, a, b, from: nthWork(start, a), to: nthWork(start, b) };
  });
  const wcount = d.workers.filter(w => w.name.trim()).length + (d.onSite ? 1 : 0);
  const yy = String(start.getFullYear()).slice(2);
  const nx = nextNumbers(d.trade, yy);
  const contractNo = d.contractNo ?? nx.contract; const woNo = d.woNo ?? nx.wo;
  const ref = `AA/${d.type === 'labour' ? 'LC' : 'SC'}/${start.getFullYear()}/${String(contractNo).padStart(3, '0')}`;
  const dlp = t.dlp[d.type];
  return { d, st, t, issue, start, startW, days, end, coDays, coEnd, snagEnd, act, amts, pct, value, gst, grand, ms, phases, wcount, contractNo, woNo, ref, dlp,
    ldWeek: Math.round(grand * num(st.ld) / 100), ldMax: Math.round(grand * num(st.ldCap) / 100), labour: d.type === 'labour', noisy: (d.project.noisy || '').trim() || st.noisy };
}
function nextNumbers(code, yy) {
  const iss = Object.values(S.reg.issued); const st = S.settings;
  const c = Math.max(num(st.nextContract), ...iss.map(x => num(x.contractNo) + 1));
  const seqs = iss.filter(x => String(x.woNo || '').slice(2, 4) === yy).map(x => num(String(x.woNo).slice(4)) + 1);
  const w = Math.max(num(st.nextWO), ...seqs);
  return { contract: c, wo: `${code}${yy}${String(w).padStart(3, '0')}` };
}

/* ---------------- Checks ---------------- */
function checks(c) {
  const d = S.doc, E = [], W = [];
  if (!d.contractor.name.trim()) E.push('Contractor name is missing.');
  const ci = idInfo(d.contractor.id);
  if (ci.kind === 'none') E.push('Contractor Aadhaar/PAN is missing.'); else if (!ci.ok) E.push(`Contractor ID ${ci.msg}.`);
  if (d.contractor.phone && !phoneOk(d.contractor.phone)) W.push('Contractor phone is not a valid 10-digit Indian mobile number.');
  const seen = {}; if (ci.v) seen[ci.v] = d.contractor.name || 'Contractor';
  d.workers.forEach((w, i) => {
    const n = w.name.trim() || `Worker ${i + 1}`; if (!w.name.trim() && !w.id) return;
    const wi = idInfo(w.id);
    if (wi.kind === 'none') E.push(`${n}: Aadhaar is missing.`); else if (wi.kind !== 'aadhaar') E.push(`${n}: workers need an Aadhaar number.`); else if (!wi.ok) E.push(`${n}: Aadhaar ${wi.msg}.`);
    if (wi.v) { if (seen[wi.v]) E.push(`${n} has the same Aadhaar as ${seen[wi.v]}.`); else seen[wi.v] = n; }
  });
  if (!c.wcount) E.push('No one is authorised on site — add workers or tick “Contractor works on site”.');
  if (!d.project.name.trim()) E.push('Site / project name is missing.');
  if (!c.value) E.push(d.mode === 'rate' ? 'Enter quantities and rates for the scope items.' : 'Contract value is missing.');
  if (!c.act.length) E.push('No scope items are selected.');
  c.act.filter(i => i.furn).forEach(i => { ['wd', 'ht'].forEach(k => { if (String(i[k] || '').trim() && !(ftv(i[k]) > 0)) E.push(`${i.work}: can't read the ${k === 'wd' ? 'width' : 'height'} “${i[k]}” — use feet-inches like 3'4 or decimals like 3.5.`); }); if (!sqftOf(i)) E.push(`${i.work}: sq.ft is missing.`); if (d.mode === 'rate' && !num(i.rate)) E.push(`${i.work}: rate per sq.ft is missing.`); });
  if (c.t.cp && c.t.cp.fac && d.type === 'labour') W.push('Modular factory units usually come with materials — consider the “Service with materials” contract.');
  if (toD(d.start) < toD(d.issue)) W.push('Work start date is before the agreement date.');
  if (isOff(toD(d.start), holidays())) W.push(`Start date is a weekly off/holiday; work is scheduled from ${longD(c.startW)}.`);
  const sug = suggestDays(d); if (num(d.days) && num(d.days) < Math.ceil(sug * 0.6)) W.push(`${num(d.days)} days is tight for this scope (library suggests ${sug}).`);
  const sp = S.settings.sched[d.type].reduce((a, m) => a + num(m.pct), 0); if (sp !== 100) E.push(`Payment milestones total ${sp}%, not 100% (Settings).`);
  if (c.t.before.length) W.push(`Before start, confirm: ${c.t.before.join(' ')}`);
  return { E, W };
}

/* ---------------- Document model (rendered to HTML, PDF and DOCX) ---------------- */
const P = (text, o = {}) => ({ t: 'p', text, ...o });
const H2 = text => ({ t: 'h2', text });
const H3 = text => ({ t: 'h3', text });
const UL = (items, o = {}) => ({ t: 'list', items, ...o });
const TB = (cols, head, rows, o = {}) => ({ t: 'table', cols, head, rows, style: 'grid', ...o });
const cell = (v, o = {}) => ({ v, ...o });

function contractBlocks(c) {
  const { d, st, t } = c; const L_ = c.labour; const B = [];
  const who = d.contractor.firm ? `${d.contractor.name} (${d.contractor.firm})` : d.contractor.name;
  const site = [d.project.name, d.project.loc].filter(Boolean).join(', ');
  const offTxt = st.weeklyOff >= 0 ? `${DAYN[st.weeklyOff]} weekly off` : 'no weekly off';
  B.push({ t: 'title', text: `CONTRACT ${c.contractNo}: ${L_ ? 'LABOUR-ONLY AGREEMENT' : 'SERVICE WITH MATERIALS AGREEMENT'}` });
  B.push({ t: 'sub', text: `Ref. ${c.ref}   ·   Work Order No. ${c.woNo}   ·   Trade: ${t.name}` });
  B.push(P(`This Agreement is made effective as of ${longD(c.issue)}, by and between **${st.company}** (referred to as “the Client”) and the Contractor identified below.`));

  B.push(H2('1. Parties & Project Details'));
  const kv = [['Contractor Name & Company', who || '—'], ['National Identity (Aadhaar/PAN)', fmtId(d.contractor.id, st.mask) || '—']];
  if (d.contractor.phone) kv.push(['Phone', d.contractor.phone]);
  kv.push(['Registered Address', d.contractor.address || '—'], ['Site Name / Location', site || '—']);
  if (d.project.owner) kv.push(['Site Owner', d.project.owner]);
  kv.push(['Trade & Contract Type', `${t.name} — ${L_ ? 'Labour only (materials by Client)' : 'Materials, transport and labour by Contractor'}`], ['Total Number of Workers', cell(String(c.wcount), { al: 'r' })]);
  B.push(TB([40, 60], ['Category', 'Details'], kv, { style: 'kv' }));
  B.push(P('**Authorized Workforce Details:**', { keep: true }));
  B.push(P('(Only listed individuals are permitted on site. Contractor must provide a copy of Aadhaar for each worker before site entry.)', { i: true }));
  const wr = []; let n = 1;
  if (d.onSite) wr.push([String(n++), d.contractor.name + ' (Contractor)', cell(fmtId(d.contractor.id, st.mask), { al: 'r' }), 'Contractor / Supervisor']);
  d.workers.filter(w => w.name.trim()).forEach(w => wr.push([String(n++), w.name, cell(fmtId(w.id, st.mask), { al: 'r' }), w.role || ROLE[d.trade]]));
  B.push(TB([8, 34, 28, 30], ['Sr.', 'Worker Name', 'National Identity / Aadhaar', 'Role / Trade'], wr.length ? wr : [['', '', '', '']]));

  B.push(H2('2. Received Documents & References'));
  B.push(P(`The Contractor acknowledges receipt and understanding of the following documents, which form an integral part of this agreement. Execution${L_ ? '' : ' and material procurement'} must strictly follow these references:`));
  B.push(UL(Object.entries(L.DOCS).filter(([k]) => L_ ? k !== 'boq' || d.docs.boq : true).map(([k, v]) => `[ ${d.docs[k] ? '✓' : '  '} ] **${v}**${k === 'wo' ? ` — No. ${c.woNo} (Annexure A)` : ''}`)));

  B.push(H2(L_ ? '3. Scope of Work & Sequential Execution' : '3. Scope of Work & Material Custody'));
  B.push(P(`The Contractor agrees to provide ${L_ ? 'skilled and unskilled labour' : 'both materials and labour'} for **${L_ ? t.phrase : t.svc}** at ${site || 'the site'}, as detailed item-wise in Work Order No. ${c.woNo}.`));
  B.push(P(`**Scope covered:** ${c.act.filter(i => !i.fixed).map(i => i.furn ? `${i.work} (${sqftOf(i)} sq.ft, ${L.CP_TAG[i.tag || 'onsite'].short})` : i.work).join('; ')}.`));
  if (t.cp && t.cp.units) {
    const cs = t.cp; const parts = [];
    if (cs.on) parts.push(`**${L.CP_TAG.onsite.label}** for ${cs.on} sq.ft — units are fabricated at the site by the Contractor's carpenters`);
    if (cs.fac) parts.push(`**${L.CP_TAG.factory.label}** for ${cs.fac} sq.ft — units are produced in the factory after written shop-drawing approval, delivered packed and installed at the site`);
    B.push(P(`**Execution method:** ${parts.join('; ')}. Total area ${cs.total} sq.ft.`));
    B.push(P('**Measurement basis:** Sq.ft of each unit is its front elevation (width × height) as listed in the Work Order. Any change in size must be approved in writing before fabrication or production, and the amount then changes at the same sq.ft rate.'));
  }
  if (!L_) {
    B.push(P('**Material Specifications:** All materials must match the pre-approved BOQ. Any deviation in brand, grade, or thickness without written consent constitutes a material breach, and the Contractor must replace it at their own cost.'));
    B.push(P(`**Approved Materials:** ${(d.materials || t.materials).join(' ')} Invoices/batch details to be shown on request before use.`));
    B.push(P('**Transit & Storage Risk:** The Contractor bears all risk of loss, theft, or damage to materials during transit and while stored on-site until the final handover.'));
  }
  B.push(P(`**Sequential Compliance:** The Contractor must strictly follow the Designer's sequence. ${t.sequence}`));
  B.push(P(`**Before starting:** ${t.before.join(' ')} **Next trade after this work:** ${t.after}`));
  B.push(P(`**Tools & Equipment:** The Contractor is solely responsible for bringing and maintaining all necessary tools, machinery, and safety equipment required for the work (${t.tools.join(' ').replace(/\.$/, '')}).`));

  B.push(H2(L_ ? '4. Payment Terms & Conditions' : '4. Payment Terms'));
  const gstTxt = c.gst ? ` plus GST @ ${num(d.gst)}% of ${INR(c.gst)}, i.e. ${INR(c.grand)}/- in total (${rupeeWords(c.grand)})` : ` (${rupeeWords(c.grand)})`;
  B.push(P(`Total agreed ${L_ ? 'labour cost' : 'cost (inclusive of materials, transport, and labour)'} is **${INR(c.value)}/-**${gstTxt}. Payments are strictly tied to verified milestones.`));
  B.push(TB([23, 11, 13, 15, 38], ['Milestone', 'Payment %', 'Amount (₹)', 'Target Date', 'Conditions for Release & Evidence'],
    c.ms.map(m => [cell(m.name, { b: true }), cell(m.pct + '%', { al: 'c' }), cell(m.amt ? m.amt.toLocaleString('en-IN') : '—', { al: 'r' }), cell(shortD(m.date) + '\n' + m.when, { sm: true }), cell(m.cond, { sm: true })])
      .concat([[cell('Total', { b: true }), cell('100%', { al: 'c', b: true }), cell(c.grand.toLocaleString('en-IN'), { al: 'r', b: true }), '', '']])));
  B.push(UL([
    `Payments are released within ${st.payDays} working days of milestone verification by the site supervisor, by bank transfer/UPI to the Contractor's own account only.`,
    'Statutory deductions (TDS, if applicable) will be made as per prevailing income-tax law.',
    'Penalties and deductions under this Agreement are adjusted against the next due milestone.',
    'No payment is due for work outside the approved scope unless covered by a written Change Order.'
  ]));

  B.push(H2('5. Timeline, Working Hours & Milestones'));
  B.push(TB([40, 60], null, [
    ['Work start date', longD(c.startW)],
    ['Contractor timeline', `${c.days} working days (${offTxt}${st.holidays ? '; listed holidays excluded' : ''})`],
    ['Agreed completion date', cell(longD(c.end), { b: true })],
    ['Snag rectification by', longD(c.snagEnd)],
    ['Daily working hours', `${st.from} to ${st.to}; site vacated and locked by ${st.lock}`],
    ['Noisy work allowed', `${c.noisy} (or as per society rules, whichever is stricter)`],
    ['Daily progress report', `Photos of the day's work shared with the site supervisor by ${st.report}`]
  ], { style: 'kv' }));
  B.push(P('**Phase schedule:**', { keep: true }));
  B.push(TB([8, 44, 16, 16, 16], ['#', 'Phase', 'Working days', 'From', 'To'], c.phases.map((p, i) => [String(i + 1), p.name, cell(p.a === p.b ? `Day ${p.a}` : `Day ${p.a}–${p.b}`, { al: 'c' }), cell(shortD(p.from), { nw: true }), cell(shortD(p.to), { nw: true })])));

  B.push(H2('6. Site Rules, Evidence & Liability'));
  const rules = [
    `**Working Hours & Access:** ${st.from} to ${st.to}. Site must be vacated and locked by ${st.lock} daily. No overnight stays, cooking or sleeping on site. Unauthorized site access outside these hours is considered a breach of contract.`,
    `**Noisy Work:** Hacking, drilling, cutting and other noisy work only between ${c.noisy}, or as per society rules, whichever is stricter.`,
    '**Site Entry & Identity:** Only the workers listed above may enter the site. Additional or replacement workers require prior written approval and a copy of their Aadhaar. No person below 18 years of age shall be engaged on site.',
    `**Photographic Evidence:** The Contractor must capture and share photos/videos of hidden works before covering them${(d.hidden || t.hidden).length ? ` — for this trade: ${(d.hidden || t.hidden).join(' ').replace(/\.$/, '')}` : ''}. Failure to do so may require the Contractor to dismantle the work at their own cost for inspection.`
  ];
  if (L_ && t.wastage) rules.push(`**Material Wastage Penalty:** Client-provided materials are issued against a written record. Wastage exceeding ${t.wastage}% will be deducted from the final payout at full retail cost.`);
  rules.push('**Protection of Property:** The Contractor must use protective coverings (e.g., floor masking) before commencing heavy work. Any damage to existing site property (scratching floors, breaking fixtures) will be repaired at the Contractor’s expense.',
    '**Site Cleanliness:** Debris and empty packaging must be cleared daily. The 100% completion milestone is invalid until the site is professionally cleared of all construction dust and waste.',
    '**Society Rules:** Lift to be used only with protection and during permitted hours; no debris or material in common areas; courteous behaviour with residents and society staff.',
    '**Utilities:** Electricity and water to be used responsibly; all points switched off and taps closed before leaving the site.',
    '**Indemnification:** The Contractor holds the Client harmless against any claims, damages, or injuries occurring to their workers on site. The Client is not liable for medical expenses or loss of wages. Wages, statutory compliance (including minimum wages) and accident cover for workers are the Contractor’s responsibility.',
    `**Conduct:** Strict ban on alcohol, tobacco, and gutkha. Spitting or damaging existing finishes will incur a minimum ${INR(st.penalty)}/- penalty per incident, deducted instantly from the next milestone.`);
  B.push(UL(rules));

  B.push(H2(`7. Trade Rules — ${t.name}: Safety, Cleaning & Precautions`));
  B.push(H3('Safety & PPE')); B.push(UL(t.safety));
  B.push(H3('Cleaning')); B.push(UL(t.cleaning));
  B.push(H3('Precautions')); B.push(UL(t.precautions));
  B.push(H3('Quality standards for audit')); B.push(UL(d.qc || t.qc));

  B.push(H2('8. Dispute Resolution & Termination'));
  const dlpTxt = c.dlp ? `**Defect Liability Period (Warranty):** The Contractor guarantees all ${L_ ? 'workmanship' : 'materials and workmanship'} for a period of ${c.dlp} months from the date of snag completion. Any defects (e.g., ${t.code === 'WP' ? 'leakage or dampness' : 'peeling laminates, plumbing leaks, electrical faults'}) must be rectified within 48 hours of written notice at zero cost to the Client.`
    : '**Defect Liability:** No warranty period applies to this trade; however, any damage caused by the Contractor’s work must be rectified within 48 hours of written notice at zero cost to the Client.';
  B.push(UL([
    `**Liquidated Damages (Delay):** Time is of the essence. The agreed completion date is ${longD(c.end)}. Delays caused by the Contractor will incur a penalty of ${st.ld}% of the total contract value (${INR(c.ldWeek)}) per week of delay, capped at ${st.ldCap}% (${INR(c.ldMax)}).`,
    '**Force Majeure:** Neither party shall be liable for delays caused by unforeseeable events beyond their control (e.g., natural disasters, state-wide strikes).',
    dlpTxt,
    '**Change Orders:** Any extra work outside the initial scope must be agreed upon in writing (Change Order) before execution. Verbal agreements are void.',
    `**Termination for Default:** If the Contractor abandons the site for ${st.termDays} consecutive days or fails to meet quality standards, the Client may terminate this agreement with 24 hours written notice, seizing the unpaid balance to hire a replacement.`,
    `**Jurisdiction:** Any disputes arising from this contract shall be subject to the exclusive jurisdiction of the courts in ${st.jurisdiction}.`
  ]));

  B.push(H2('9. Notes'));
  const notes = t.notes.concat(String(d.notes || '').split('\n').map(s => s.trim()).filter(Boolean)).concat([
    `This Agreement, Work Order No. ${c.woNo} and the documents ticked in Section 2 together form the complete agreement.`,
    'Aadhaar copies collected under this Agreement are used only for site security and records, and are not shared further.',
    `The contents of this Agreement have been explained to the Contractor in a language he understands (${st.lang}).`]);
  B.push(UL(notes));

  B.push(TB([50, 50], null, [
    [cell('Signatures:', { b: true, span: 2 })],
    [`For ${st.company}\n${st.signRole}: ${st.signatory}`, `Contractor: ${who}`],
    ['\n\nSignature: ______________________\nDate:', '\n\nSignature: ______________________\nDate:'],
    ['Witness 1: ______________________', 'Witness 2: ______________________'],
    [`Place: ${st.city}`, '']
  ], { style: 'sig', cls: 'keep' }));
  return B;
}

function woBlocks(c) {
  const { d, st, t } = c; const B = []; const rate = d.mode === 'rate';
  const who = d.contractor.firm ? `${d.contractor.name} (${d.contractor.firm})` : d.contractor.name;
  B.push(TB([62, 38], null, [
    [cell(st.short, { b: true, size: 20 }), cell('WORK ORDER', { b: true, size: 20, color: '2E75B6', al: 'r' })],
    [cell(`${st.tagline}\n${st.place}`, { i: true, sm: true, color: '666666' }), cell(`${t.name} · ${c.labour ? 'Labour only' : 'Service with materials'}`, { al: 'r', sm: true, b: true })]
  ], { style: 'plain', cls: 'woh' }));
  B.push(TB([55, 45], null, [
    [cell('CONTRACTOR DETAILS:', { b: true }), cell('WORK ORDER DETAILS:', { b: true })],
    [`Name / Firm: ${who}`, `WO Number: **${c.woNo}**`],
    [`Address: ${d.contractor.address}`, `Date of Issue: ${shortD(c.issue)}`],
    [`ID (Aadhaar/PAN): ${fmtId(d.contractor.id, st.mask)}`, `Project / Site Name: ${d.project.name}`],
    [`Phone: ${d.contractor.phone}`, `Site Address: ${d.project.loc}`],
    [`Trade: ${t.name}`, `Linked Contract: Contract ${c.contractNo} (${c.ref})`],
    [`Workforce on site: ${c.wcount} person${c.wcount === 1 ? '' : 's'}`, `Start Date: ${shortD(c.startW)}`],
    ['', cell(`Target Completion Date: ${shortD(c.end)}`, { b: true })]
  ], { style: 'plain' }));
  const rows = c.act.map((it, i) => {
    const fixed = !it.measured && !it.furn && (it.fixed || (rate && !num(it.rate))); const showQ = rate || it.unit !== 'Lumpsum' || it.furn;
    const tg = it.furn ? L.CP_TAG[it.tag || 'onsite'] : null;
    const lines = it.furn ? [ftv(it.wd) > 0 && ftv(it.ht) > 0 ? `Size: ${ftIn(it.wd)} W × ${ftIn(it.ht)} H = ${sqftOf(it)} sq.ft` : `Area: ${sqftOf(it)} sq.ft`].concat(it.lines, tg.unitLines) : it.lines;
    return [cell(String(i + 1), { al: 'c' }), cell(it.furn ? `${it.work}\n(${tg.short})` : it.work, { b: true, al: 'c' }), cell(lines.map(l => /:$/.test(l) ? l : '- ' + l).join('\n')), cell(it.unit, { al: 'c' }),
      cell(fixed || !showQ ? '' : it.qty, { al: 'c' }), cell(fixed || !rate ? '' : num(it.rate).toLocaleString('en-IN'), { al: 'r' }),
      cell(it.measured ? 'As measured' : fixed ? 'Included' : c.amts[i].toLocaleString('en-IN'), { al: 'r' }), cell(fixed || it.measured ? '—' : c.pct[i] + '%', { al: 'r' })];
  });
  B.push(TB([5, 15, 42, 9, 5, 8, 10, 6], ['Sr.', 'Work', 'Description of Work', 'Unit', 'Qty', 'Rate (₹)', 'Amount (₹)', '%'], rows, { style: 'wo' }));
  const cs = c.t.cp;
  B.push(TB([60, 40], null, [
    ...(cs && cs.total ? [[`Total area${cs.on && cs.fac ? ` (Onsite ${cs.on} · Modular ${cs.fac})` : ''}:`, cell(`${cs.total} sq.ft`, { al: 'r', b: true })]] : []),
    ['Subtotal:', cell(c.value.toLocaleString('en-IN'), { al: 'r', b: true })],
    [`Tax / GST (${num(d.gst)}%):`, cell(c.gst.toLocaleString('en-IN'), { al: 'r' })],
    [cell('GRAND TOTAL:', { b: true }), cell(INR(c.grand), { al: 'r', b: true, color: 'C00000' })],
    [cell(rupeeWords(c.grand), { span: 2, i: true, sm: true })]
  ], { style: 'tot', cls: 'keep' }));
  B.push(TB([50, 50], null, [[d.showCo ? `Company Timeline: **${c.coDays}** working days (by ${shortD(c.coEnd)})` : '', cell(`Contractor Timeline: **${c.days}** working days (by ${shortD(c.end)})`, { al: 'r' })]], { style: 'plain' }));

  B.push(H3('SCHEDULE & DEADLINES'));
  B.push(TB([7, 45, 16, 16, 16], ['#', 'Phase', 'Days', 'From', 'To'], c.phases.map((p, i) => [cell(String(i + 1), { al: 'c' }), p.name, cell(p.a === p.b ? `Day ${p.a}` : `Day ${p.a}–${p.b}`, { al: 'c' }), cell(shortD(p.from), { nw: true }), cell(shortD(p.to), { nw: true })])));
  B.push(H3('PAYMENT MILESTONES'));
  B.push(TB([24, 7, 12, 14, 43], ['Milestone', '%', 'Amount (₹)', 'Target', 'Release condition & evidence'], c.ms.map(m => [cell(m.name, { b: true }), cell(m.pct + '%', { al: 'c' }), cell(m.amt ? m.amt.toLocaleString('en-IN') : '—', { al: 'r' }), cell(shortD(m.date), { nw: true }), cell(m.cond, { sm: true })])));
  B.push(H3('GENERAL INSTRUCTIONS')); B.push(UL(t.instructions, { ol: true }));
  B.push(H3('SITE TIMINGS'));
  B.push(UL([`Working hours ${st.from} – ${st.to}; site vacated and locked by ${st.lock}.`, `Noisy work only ${c.noisy}, or as per society rules.`, st.weeklyOff >= 0 ? `${DAYN[st.weeklyOff]} is a weekly off unless approved in writing.` : 'Work continues all seven days unless the society restricts it.', `Daily progress photos to the site supervisor by ${st.report}.`, 'No overnight stay, cooking or sleeping on site.']));
  B.push(H3('SAFETY & PPE')); B.push(UL(t.safety));
  B.push(H3('CLEANING PROTOCOL')); B.push(UL(t.cleaning));
  B.push(H3('PRECAUTIONS')); B.push(UL(t.precautions));
  if ((d.hidden || t.hidden).length) { B.push(H3('PHOTO EVIDENCE REQUIRED BEFORE COVERING')); B.push(UL((d.hidden || t.hidden))); }
  B.push(H3('SEQUENCE')); B.push(UL([`Before starting: ${t.before.join(' ')}`, `After completion, next trade: ${t.after}`, t.sequence]));
  const notes = t.notes.concat(String(d.notes || '').split('\n').map(s => s.trim()).filter(Boolean)).concat(['Only workers listed in the linked contract may enter the site.', 'Strict ban on alcohol, tobacco and gutkha on site.', `Delay penalty ${st.ld}% of total value per week (max ${st.ldCap}%) as per the linked contract.`]);
  B.push(H3('NOTES')); B.push(UL(notes));
  B.push(TB([50, 50], null, [
    [cell(`Authorized Signatory ${st.short.replace(/\b\w+/g, w => w[0] + w.slice(1).toLowerCase())}`, { b: true }), cell('Contractor Acceptance', { b: true })],
    ['\n\n(Signature, Date & Stamp)', '\n\n(Signature, Date & Stamp)']
  ], { style: 'sig', cls: 'keep' }));
  return B;
}

/* ---------------- HTML renderer ---------------- */
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
function cellHTML(x, tag) {
  const o = typeof x === 'object' && x ? x : { v: x };
  const st = []; if (o.size) st.push(`font-size:${o.size}px`); if (o.color) st.push(`color:#${o.color}`); if (o.b) st.push('font-weight:700'); if (o.i) st.push('font-style:italic'); if (o.sm) st.push('font-size:' + (o.size || 10.5) + 'px'); if (o.nw) st.push('white-space:nowrap');
  const cls = [o.al === 'r' ? 'r' : o.al === 'c' ? 'c' : ''].filter(Boolean).join(' ');
  return `<${tag}${o.span ? ` colspan="${o.span}"` : ''}${cls ? ` class="${cls}"` : ''}${st.length ? ` style="${st.join(';')}"` : ''}>${rich(o.v ?? '')}</${tag}>`;
}
function toHTML(B) {
  return B.map(b => {
    if (b.t === 'title') return `<div class="dt">${esc(b.text)}</div>`;
    if (b.t === 'sub') return `<div class="ds">${esc(b.text)}</div>`;
    if (b.t === 'h2') return `<h2>${esc(b.text)}</h2>`;
    if (b.t === 'h3') return `<h3>${esc(b.text)}</h3>`;
    if (b.t === 'p') return `<p class="${b.i ? 'it' : ''}">${rich(b.text)}</p>`;
    if (b.t === 'pb') return '<div class="pb html2pdf__page-break"></div>';
    if (b.t === 'list') { const tg = b.ol ? 'ol' : 'ul'; return `<${tg}>${b.items.map(i => `<li>${rich(i)}</li>`).join('')}</${tg}>`; }
    if (b.t === 'table') {
      return `<table class="${b.style} ${b.cls || ''}"><colgroup>${b.cols.map(w => `<col style="width:${w}%">`).join('')}</colgroup>${b.head ? `<thead><tr>${b.head.map(h => cellHTML(h, 'th')).join('')}</tr></thead>` : ''}<tbody>${b.rows.map(r => `<tr>${r.map(x => cellHTML(x, 'td')).join('')}</tr>`).join('')}</tbody></table>`;
    }
    return '';
  }).join('');
}

/* ---------------- DOCX writer (WordprocessingML) ---------------- */
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function runsXML(text, o = {}) {
  const parts = String(text ?? '').split(/(\*\*.+?\*\*)/g).filter(x => x !== '');
  return parts.map(p => {
    const bold = /^\*\*.+\*\*$/.test(p); const tx = bold ? p.slice(2, -2) : p;
    const pr = [(bold || o.b) ? '<w:b/>' : '', o.i ? '<w:i/>' : '', o.color ? `<w:color w:val="${o.color}"/>` : '', o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ''].join('');
    return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${xe(tx)}</w:t></w:r>`;
  }).join('');
}
const para = (text, o = {}) => String(text ?? '').split('\n').map(line => `<w:p><w:pPr>${o.keep ? '<w:keepNext/>' : ''}<w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 80}"/>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}${o.ind ? `<w:ind w:left="${o.ind}" w:hanging="${o.hang || 0}"/>` : ''}</w:pPr>${runsXML(line, o)}</w:p>`).join('');
function toDOCX(B) {
  const TW = 10206; // A4 width minus 2 × 850 twips
  return B.map(b => {
    if (b.t === 'title') return para(b.text, { b: true, sz: 34, jc: 'center', after: 60, before: 120 });
    if (b.t === 'sub') return para(b.text, { sz: 17, jc: 'center', after: 220, color: '444444' });
    if (b.t === 'h2') return para(b.text, { b: true, sz: 28, before: 260, after: 100, keep: true });
    if (b.t === 'h3') return para(b.text, { b: true, sz: 20, before: 180, after: 60, keep: true });
    if (b.t === 'p') return para(b.text, { i: b.i, keep: b.keep });
    if (b.t === 'pb') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    if (b.t === 'list') return b.items.map((it, i) => para((b.ol ? `${i + 1}. ` : '•  ') + it, { ind: 360, hang: 300 })).join('');
    if (b.t === 'table') {
      const grid = b.cols.map(w => Math.round(TW * w / 100));
      const border = ['grid', 'kv', 'wo', 'tot'].includes(b.style) ? 'single' : 'nil';
      const bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="${border}" w:sz="4" w:space="0" w:color="BFBFBF"/>`).join('');
      const head = b.head ? `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${b.head.map((h, i) => tc(h, grid[i], b.style === 'wo' ? '3A4556' : '', true, b.style === 'wo' ? 'FFFFFF' : '', 'center')).join('')}</w:tr>` : '';
      const body = b.rows.map((r, ri) => {
        let gi = 0; const shade = (b.style === 'grid' || b.style === 'kv') && ri % 2 === 1 ? 'F3F3F3' : '';
        return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((x, ci) => { const o = typeof x === 'object' && x ? x : { v: x }; const span = o.span || 1; const w = grid.slice(gi, gi + span).reduce((a, c2) => a + c2, 0); gi += span; return tc(b.style === 'wo' ? { ...o, sm: true } : o, w, shade, b.style === 'kv' && ci === 0, '', '', span); }).join('')}</w:tr>`;
      }).join('');
      const tw = b.style === 'tot' ? Math.round(TW * 0.55) : TW;
      return `<w:tbl><w:tblPr><w:tblW w:w="${tw}" w:type="dxa"/>${b.style === 'tot' ? '<w:jc w:val="right"/>' : ''}<w:tblBorders>${bd}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid.map(g => `<w:gridCol w:w="${b.style === 'tot' ? Math.round(g * 0.55) : g}"/>`).join('')}</w:tblGrid>${head}${body}</w:tbl>${para('', { after: 60 })}`;
    }
    return '';
  }).join('');
  function tc(x, w, fill, bold, color, jc, span) {
    const o = typeof x === 'object' && x ? x : { v: x };
    const al = jc || (o.al === 'r' ? 'right' : o.al === 'c' ? 'center' : '');
    const sz = o.size ? Math.round(o.size * 1.5) : (o.sm ? 17 : 19);
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}</w:tcPr>${para(o.v ?? '', { b: bold || o.b, i: o.i, sz, color: color || o.color, jc: al, after: 20 })}</w:tc>`;
  }
}
async function buildDocx(B) {
  const JSZip = await need('JSZip', 'vendor/jszip.min.js');
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  z.file('word/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>');
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${toDOCX(B)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* ---------------- PDF ---------------- */
const loaded = {};
function need(global, src) {
  if (window[global]) return Promise.resolve(window[global]);
  return loaded[src] || (loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(window[global]); s.onerror = () => { delete loaded[src]; rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); }));
}
async function buildPdf(html, footer) {
  const h2p = await need('html2pdf', 'vendor/html2pdf.bundle.min.js');
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:718px;z-index:-1;background:#fff';
  host.innerHTML = `<div class="paper" style="width:718px;padding:0;box-shadow:none">${html}</div>`; document.body.appendChild(host);
  const sy = window.scrollY; window.scrollTo(0, 0);
  try {
    return await h2p().set({ margin: [12, 10, 14, 10], image: { type: 'jpeg', quality: 0.96 }, html2canvas: { scale: 2, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['legacy'], avoid: ['tr', 'li', 'h2', 'h3', '.keep'] } })
      .from(host.firstChild).toPdf().get('pdf').then(pdf => {
        const n = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= n; i++) { pdf.setPage(i); pdf.setFontSize(7.5); pdf.setTextColor(130); pdf.text(footer, 10, 291); pdf.text(`Page ${i} of ${n}`, 200, 291, { align: 'right' }); }
      }).outputPdf('blob');
  } finally { host.remove(); window.scrollTo(0, sy); }
}

/* ---------------- Storage (artifact db, or this browser) ---------------- */
const HOSTWIN = (() => { try { if (window.parent !== window && window.parent.__airupDesk) return window.parent; } catch (e) {} try { if (window.opener && window.opener.__airupDesk) return window.opener; } catch (e) {} return null; })();
const HOSTDB = HOSTWIN ? HOSTWIN.__airupDesk : null;
const LS = {
  get(k) { try { if (HOSTDB) { const v = HOSTDB.get(k); if (v != null) return clone(v); } } catch (e) {} try { return JSON.parse(localStorage.getItem('aa_' + k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { if (HOSTDB) HOSTDB.set(k, clone(v)); } catch (e) {} try { localStorage.setItem('aa_' + k, JSON.stringify(v)); } catch (e) {} }
};
let DB = null;
const Store = {
  async put(coll, id, obj) { S.reg[coll][id] = obj; if (DB) { try { await DB.collection(coll).doc(id).set(obj); return; } catch (e) { toast('Could not save to shared storage — kept in this browser.'); } } LS.set('reg', S.reg); },
  async del(coll, id) { delete S.reg[coll][id]; if (DB) { try { await DB.collection(coll).doc(id).delete(); return; } catch (e) {} } LS.set('reg', S.reg); },
  async saveSettings() { if (DB) { try { await DB.doc('config/settings').set(S.settings); return true; } catch (e) { toast('Only editors can change shared settings — saved in this browser.'); } } LS.set('settings', S.settings); return true; }
};
function setStore(on, txt) { const el = $('#store'); el.classList.toggle('on', on); $('span', el).textContent = txt; }
async function connect() {
  const lsReg = LS.get('reg'); if (lsReg) S.reg = Object.assign(S.reg, lsReg);
  const lsSet = LS.get('settings'); if (lsSet) S.settings = Object.assign(clone(DEFAULT_SETTINGS), lsSet);
  applyTrades(); refreshTradeSelect();
  setStore(!!HOSTDB, HOSTDB ? 'Synced with your AirUP studio' : 'Saved in this browser'); renderAll();
  let db = null; try { db = await (window.claude?.use ? window.claude.use('db') : null); } catch (e) { db = null; }
  if (!db) { if (HOSTDB) setStore(true, 'Synced with your AirUP studio'); else setStore(false, 'Saved in this browser only'); return; }
  DB = db; setStore(false, 'Loading register…');
  const timer = setTimeout(() => setStore(false, 'Register not reachable yet'), 10000);
  ['contractors', 'projects', 'issued'].forEach(coll => {
    DB.collection(coll).onSnapshot(snap => {
      clearTimeout(timer); const o = {}; snap.docs.forEach(x => { o[x.id] = x.data(); }); S.reg[coll] = o;
      setStore(true, 'Register synced'); renderRegister(); fillSaved(); render();
    }, () => setStore(false, 'Register unavailable — saving in this browser'));
  });
  DB.collection('drafts').where('from', '==', 'claude').onSnapshot(snap => { S.inbox = snap.docs.map(x => ({ id: x.id, ...x.data() })); renderInbox(); }, () => {});
  if (!S.hadDraft) { try { const q = await DB.collection('drafts').where('from', '==', 'desk').orderBy('updatedAt', 'desc').limit(1).get(); const x = q.docs[0]?.data(); if (x?.doc?.items) { S.doc = migrate(clone(x.doc)); S.hadDraft = true; renderForm(); render(); toast('Restored your last draft.'); } } catch (e) {} }
  saveDraft();
  DB.doc('config/settings').onSnapshot(snap => { if (snap.exists) { S.settings = Object.assign(clone(DEFAULT_SETTINGS), clone(snap.data())); applyTrades(); refreshTradeSelect(); renderSettings(); render(); } }, () => {});
}

/* ---------------- Issue (number + log) ---------------- */
const keyOf = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || uid();
async function issue() {
  const c = compute();
  if (!S.doc.issued) { S.doc.contractNo = c.contractNo; S.doc.woNo = c.woNo; S.doc.issued = true; S.doc.issuedAt = new Date().toISOString(); }
  const d = S.doc; const ci = idInfo(d.contractor.id);
  const rec = { contractNo: d.contractNo, woNo: d.woNo, type: d.type, trade: d.trade, contractor: d.contractor.name, contractorId: ci.v, site: d.project.name, value: c.grand, start: iso(c.startW), end: iso(c.end), issuedAt: d.issuedAt, updatedAt: new Date().toISOString(), doc: clone(d) };
  await Store.put('issued', 'c' + d.contractNo, rec);
  await Store.put('contractors', keyOf(ci.v || d.contractor.name), { ...clone(d.contractor), workers: clone(d.workers), onSite: d.onSite, trade: d.trade, updatedAt: rec.updatedAt });
  if (d.project.name) await Store.put('projects', keyOf(d.project.name), { ...clone(d.project), updatedAt: rec.updatedAt });
  const fr = d.items.filter(i => i.furn && num(i.rate));
  if (fr.length) { S.settings.cpRates = S.settings.cpRates || {}; let ch = false; fr.forEach(i => { const k = `${i.preset}|${i.tag || 'onsite'}`; if (S.settings.cpRates[k] !== num(i.rate)) { S.settings.cpRates[k] = num(i.rate); ch = true; } }); if (ch) Store.saveSettings(); }
  saveDraft(); renderRegister(); fillSaved();
}

/* ---------------- UI ---------------- */
let tmr = 0;
function changed(rebuild) { if (rebuild) renderForm(); clearTimeout(tmr); tmr = setTimeout(() => { render(); saveDraft(); }, 120); }
let dtm = 0;
const saveDraft = () => {
  LS.set('draft', S.doc); if (!DB || !S.doc) return; clearTimeout(dtm);
  dtm = setTimeout(() => { DB.collection('drafts').doc(S.doc.id).set({ from: 'desk', updatedAt: new Date().toISOString(), contractor: S.doc.contractor.name || '', doc: clone(S.doc) }).catch(() => {}); }, 1500);
};
function renderInbox() {
  const el = $('#inbox'); if (!el) return; const list = S.inbox || [];
  el.innerHTML = list.map(x => `<div class="checks" style="margin:0 0 10px;border-color:var(--ink)"><b>Prepared by Claude:</b> ${esc(x.title || 'document')} <div class="btns" style="margin-top:6px"><button class="btn dark sm" type="button" data-inbox="${esc(x.id)}">Load into desk</button></div></div>`).join('');
}
function getK(o, k) { return k.split('.').reduce((a, p) => a?.[p], o); }
function setK(o, k, v) { const p = k.split('.'); const last = p.pop(); p.reduce((a, x) => a[x], o)[last] = v; }

function renderForm() {
  const d = S.doc;
  $$('[data-k]').forEach(el => { const v = getK(d, el.dataset.k); if (document.activeElement !== el) el.value = v ?? ''; });
  $('#onSite').checked = !!d.onSite; $('#showCo').checked = !!d.showCo;
  $('#trade').value = d.trade; $('#p_bhk').value = d.project.bhk;
  $$('#ctype button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === d.type)));
  $$('#mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === d.mode)));
  $('#valWrap').style.opacity = d.mode === 'rate' ? .5 : 1; $('#val').disabled = d.mode === 'rate';
  $('#wk').innerHTML = d.workers.map((w, i) => `<tr><td style="width:38%"><input aria-label="Worker ${i + 1} name" data-w="${i}" data-f="name" value="${esc(w.name)}" placeholder="Name"></td><td style="width:32%"><input aria-label="Worker ${i + 1} Aadhaar" data-w="${i}" data-f="id" value="${esc(w.id)}" placeholder="Aadhaar" inputmode="numeric" class="${w.id && !idInfo(w.id).ok ? 'err' : ''}"></td><td><input aria-label="Worker ${i + 1} role" data-w="${i}" data-f="role" value="${esc(w.role)}" placeholder="${esc(ROLE[d.trade])}" list="roles"></td><td style="width:36px"><button class="x" data-delw="${i}" type="button" aria-label="Remove worker">×</button></td></tr>`).join('') + `<datalist id="roles">${[...new Set(Object.values(ROLE))].map(r => `<option value="${esc(r)}">`).join('')}</datalist>`;
  $('#rooms').innerHTML = Object.entries(L.ROOMS).map(([k, lab]) => `<div class="room"><span>${esc(lab.split(' /')[0])}</span><span style="display:flex;align-items:center;gap:4px"><button type="button" data-room="${k}" data-dir="-1" aria-label="Fewer ${esc(lab)}">−</button><b>${d.project.rooms[k] || 0}</b><button type="button" data-room="${k}" data-dir="1" aria-label="More ${esc(lab)}">+</button></span></div>`).join('');
  $('#docs').innerHTML = Object.entries(L.DOCS).map(([k, v]) => `<label class="room" style="margin:0;color:var(--ink);font-weight:500;justify-content:flex-start;gap:8px;padding:8px 10px"><input type="checkbox" data-doc="${k}" ${d.docs[k] ? 'checked' : ''} style="width:20px;min-height:20px">${esc(v)}</label>`).join('');
  const rate = d.mode === 'rate';
  const cp = d.trade === 'CP'; $('#furnBar').style.display = cp ? '' : 'none';
  if (cp) { $$('#furnTag button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ft === (d.cpTag || 'onsite')))); }
  $('#items').innerHTML = d.items.map((it, i) => it.furn ? furnHTML(it, i, rate) : `<div class="item ${it.on ? '' : 'off'}"><div class="ih"><input type="checkbox" data-it="${i}" data-f="on" ${it.on ? 'checked' : ''} aria-label="Include ${esc(it.work)}"><input class="nm" data-it="${i}" data-f="work" value="${esc(it.work)}" aria-label="Item title">${it.custom ? `<button class="x" data-deli="${i}" type="button" aria-label="Delete item">×</button>` : ''}</div>
    ${it.fixed ? '' : `<div class="meta"><select data-it="${i}" data-f="unit" aria-label="Unit">${['Lumpsum', 'Sq.ft', 'R.ft', 'Nos', 'Points', 'Cu.ft'].map(u => `<option ${u === it.unit ? 'selected' : ''}>${u}</option>`).join('')}</select><input data-it="${i}" data-f="qty" value="${esc(it.qty)}" placeholder="Qty" inputmode="decimal" aria-label="Quantity">${rate ? `<input data-it="${i}" data-f="rate" value="${esc(it.rate)}" placeholder="Rate ₹" inputmode="decimal" aria-label="Rate">` : `<input data-it="${i}" data-f="w" value="${esc(it.w)}" placeholder="Weight" inputmode="decimal" aria-label="Weight for % split" title="Weight used to split the value">`}<span class="hint" data-share="${i}" style="align-self:center;margin:0"></span></div>`}
    <details><summary>${it.lines.length} description lines</summary><textarea data-it="${i}" data-f="lines" aria-label="Description lines">${esc(it.lines.join('\n'))}</textarea></details></div>`).join('');
}

function furnHTML(it, i, rate) {
  const tag = it.tag || 'onsite';
  return `<div class="item furn ${it.on ? '' : 'off'}"><div class="ih"><input type="checkbox" data-it="${i}" data-f="on" ${it.on ? 'checked' : ''} aria-label="Include ${esc(it.work)}"><input class="nm" data-it="${i}" data-f="work" value="${esc(it.work)}" aria-label="Unit name"><button class="x" data-deli="${i}" type="button" aria-label="Delete unit">×</button></div>
    <div class="seg" style="margin-top:6px"><button type="button" data-tag="onsite" data-ti="${i}" aria-pressed="${tag === 'onsite'}">Onsite carpentry</button><button type="button" data-tag="factory" data-ti="${i}" aria-pressed="${tag === 'factory'}">Modular (factory)</button></div>
    <div class="meta mh"><span>Width (ft'in)</span><span>Height (ft'in)</span><span>Sq.ft</span><span>₹ per sq.ft</span></div>
    <div class="meta" style="margin-top:2px"><input data-it="${i}" data-f="wd" value="${esc(it.wd)}" placeholder="e.g. 3'4" inputmode="decimal" aria-label="Width in feet"><input data-it="${i}" data-f="ht" value="${esc(it.ht)}" placeholder="e.g. 7 or 7'6" inputmode="decimal" aria-label="Height in feet"><input data-it="${i}" data-f="qty" value="${esc(it.qty)}" placeholder="Sq.ft" inputmode="decimal" aria-label="Area in sq.ft"><input data-it="${i}" data-f="rate" value="${esc(it.rate)}" placeholder="₹ / sq.ft" inputmode="decimal" aria-label="Rate per sq.ft" ${rate ? '' : 'disabled title="Rates apply in Rate × quantity pricing"'}></div>
    <p class="hint" data-share="${i}" style="margin:6px 0 0"></p>
    <details><summary>${it.lines.length} description lines</summary><textarea data-it="${i}" data-f="lines" aria-label="Description lines">${esc(it.lines.join('\n'))}</textarea></details></div>`;
}
function cpTotals() {
  const el = $('#furnTot'); if (!el || S.doc.trade !== 'CP') return; const cs = cpStats(S.doc.items); const c = compute();
  const amt = c.act.filter(i => i.furn).reduce((s, i) => s + c.amts[c.act.indexOf(i)], 0);
  el.textContent = cs.units ? `${cs.units} unit${cs.units > 1 ? 's' : ''} · ${cs.total} sq.ft${cs.on && cs.fac ? ` (Onsite ${cs.on} · Modular ${cs.fac})` : ''} · ${INR(amt)}` : 'No furniture units yet — add one or suggest from rooms.';
}
function render() {
  if (!S.doc) return; const c = compute(); const d = S.doc; const ch = checks(c);
  // id hint
  const ci = idInfo(d.contractor.id); const m = $('#c_idm');
  m.textContent = ci.kind === 'none' ? '' : ci.ok ? (ci.kind === 'pan' ? 'Valid PAN format' : 'Valid Aadhaar (check digit verified)') : `This ID ${ci.msg}.`;
  m.className = 'hint ' + (ci.kind === 'none' ? '' : ci.ok ? 'okc' : 'bad'); $('#c_id').classList.toggle('err', ci.kind !== 'none' && !ci.ok);
  $$('[data-share]').forEach(el => { const it = d.items[+el.dataset.share]; const k = c.act.indexOf(it); el.textContent = k < 0 ? '' : it.furn && d.mode === 'rate' ? `${sqftOf(it)} sq.ft × ${INR(num(it.rate))} = ${INR(c.amts[k])} · ${c.pct[k]}%` : `${c.pct[k]}% · ${INR(c.amts[k])}`; });
  cpTotals();
  if (d.trade === 'CP' && cpStats(d.items).total) { const cs = cpStats(d.items); $('#daysHint').textContent = `Suggests ${suggestDays(d)} working days${cs.on ? ` — onsite at ~${S.settings.cpOnsiteRate} sq.ft per person per day with ${Math.max(1, c.wcount)} on site` : ''}${cs.fac ? `${cs.on ? ';' : ' —'} modular: ~${S.settings.cpFactoryLead} days factory production + installation (runs in parallel)` : ''}. Company timeline adds ${S.settings.buffer}% buffer.`; } else
  $('#daysHint').textContent = `Library suggests ${suggestDays(d)} working days for ${L.TRADES[d.trade].name.toLowerCase()} in this flat. Company timeline adds ${S.settings.buffer}% buffer.`;
  $('#kpi').innerHTML = [['Total', INR(c.grand)], ['Starts', dayD(c.startW)], ['Complete by', dayD(c.end)], ['Workers', c.wcount], ['Company deadline', dayD(c.coEnd)], ['Snags closed by', dayD(c.snagEnd)]].map(([a, b]) => `<div><small>${a}</small><b>${esc(b)}</b></div>`).join('');
  $('#checks').innerHTML = (ch.E.length ? `<h3 class="bad">Worth fixing (${ch.E.length}) — you can still download</h3><ul>${ch.E.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<h3 class="okc">Ready to issue</h3>') + (ch.W.length ? `<h3 style="margin-top:10px">Worth checking</h3><ul>${ch.W.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  const B = S.view === 'contract' ? contractBlocks(c) : woBlocks(c);
  const hand = d.paperEdit && d.paperEdit[S.view];
  if (!S.editingPaper) $('#paper').innerHTML = hand || toHTML(B);
  const rb = $('#resetP'); if (rb) rb.hidden = !hand;
  const eb = $('#editP'); if (eb) eb.textContent = S.editingPaper ? 'Done editing' : 'Edit text';
  $('#paper').classList.toggle('editing', !!S.editingPaper);
  $('#status').textContent = (hand ? 'Edited by hand · ' : '') + (d.issued ? `Issued as Contract ${d.contractNo} · WO ${d.woNo}. Edits update the same record when you download again.` : `Draft — will be issued as Contract ${c.contractNo} · WO ${c.woNo} on first download.`) + (hand ? ' Form changes reach this document after Reset to generated.' : '');
  $$('.ptabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.p === S.view)));
}

function hostSites() { try { const w = window.parent !== window ? window.parent : window.opener; const h = w && w.__airupHost ? w.__airupHost() : null; return (h && h.sites) || []; } catch (e) { return []; } }
function fillSaved() {
  const cs = Object.entries(S.reg.contractors).sort((a, b) => String(a[1].name).localeCompare(b[1].name));
  $('#savedC').innerHTML = '<option value="">Load saved contractor…</option>' + cs.map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} — ${esc(fmtId(v.id, true))}</option>`).join('');
  const ps = Object.entries(S.reg.projects).sort((a, b) => String(a[1].name).localeCompare(b[1].name));
  const hs = hostSites();
  $('#savedP').innerHTML = '<option value="">' + (hs.length ? 'Pick the site: your AirUP projects or saved sites…' : 'Load saved site…') + '</option>' + (hs.length ? `<optgroup label="Your AirUP projects">${hs.map(v => `<option value="airup:${esc(v.id)}">${esc(v.name)}</option>`).join('')}</optgroup>` : '') + (ps.length ? `<optgroup label="Saved sites">${ps.map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)}</option>`).join('')}</optgroup>` : '');
}

function renderRegister() {
  const q = ($('#regQ').value || '').toLowerCase(); const mt = (...a) => !q || a.join(' ').toLowerCase().includes(q);
  const docs = Object.entries(S.reg.issued).sort((a, b) => num(b[1].contractNo) - num(a[1].contractNo)).filter(([, r]) => mt(r.contractor, r.site, r.contractNo, r.woNo, L.TRADES[r.trade]?.name));
  $('#regDocs').innerHTML = docs.length ? docs.map(([k, r]) => `<tr><td>${esc(r.issuedAt ? shortD(new Date(r.issuedAt)) : '')}</td><td>${esc(r.contractNo)} <span class="hint">${r.type === 'labour' ? 'Labour' : 'Service'}</span></td><td>${esc(r.woNo)}</td><td>${esc(r.contractor)}</td><td>${esc(r.site)}</td><td>${esc(L.TRADES[r.trade]?.name || r.trade)}</td><td class="r">${esc(INR(r.value))}</td><td>${esc(r.end ? shortD(toD(r.end)) : '')}</td><td><button class="btn sm" data-open="${esc(k)}" type="button">Open</button> <button class="btn sm ghost" data-copy="${esc(k)}" type="button">Copy as new</button></td></tr>`).join('') : '<tr><td colspan="9" class="hint">Nothing issued yet. Documents appear here the first time you download them.</td></tr>';
  const cs = Object.entries(S.reg.contractors).filter(([, v]) => mt(v.name, v.firm, v.phone, v.id));
  $('#regCon').innerHTML = cs.length ? cs.map(([k, v]) => `<tr><td><b>${esc(v.name)}</b>${v.firm ? `<br><span class="hint">${esc(v.firm)}</span>` : ''}</td><td>${esc(fmtId(v.id, true))}</td><td>${esc(v.phone)}</td><td>${esc((v.workers || []).map(w => w.name).join(', '))}</td><td>${esc(L.TRADES[v.trade]?.name || '')}</td><td><button class="btn sm" data-usec="${esc(k)}" type="button">Use</button> <button class="btn sm ghost" data-delc="${esc(k)}" type="button">Delete</button></td></tr>`).join('') : '<tr><td colspan="6" class="hint">No contractors saved yet.</td></tr>';
  const ps = Object.entries(S.reg.projects).filter(([, v]) => mt(v.name, v.owner, v.loc));
  $('#regSite').innerHTML = ps.length ? ps.map(([k, v]) => `<tr><td><b>${esc(v.name)}</b></td><td>${esc(v.owner)}</td><td>${esc(v.loc)}</td><td>${esc(v.bhk)}</td><td><button class="btn sm" data-usep="${esc(k)}" type="button">Use</button> <button class="btn sm ghost" data-delp="${esc(k)}" type="button">Delete</button></td></tr>`).join('') : '<tr><td colspan="5" class="hint">No sites saved yet.</td></tr>';
  $('#regLede').textContent = `${docs.length} issued document${docs.length === 1 ? '' : 's'} · ${Object.keys(S.reg.contractors).length} contractors · ${Object.keys(S.reg.projects).length} sites.`;
}

const SET_FIELDS = [
  ['company', 'Company name (in contracts)'], ['short', 'Letterhead name (work order)'], ['tagline', 'Letterhead tagline'], ['place', 'Letterhead place'],
  ['signatory', 'Signatory name'], ['signRole', 'Signatory title'], ['jurisdiction', 'Courts of jurisdiction'], ['city', 'Place of signing'],
  ['from', 'Work starts'], ['to', 'Work ends'], ['lock', 'Site locked by'], ['noisy', 'Noisy work hours'], ['report', 'Daily photo report by'],
  ['weeklyOff', 'Weekly off', 'off'], ['holidays', 'Holidays (YYYY-MM-DD, comma separated)'], ['buffer', 'Company timeline buffer %', 'n'],
  ['ld', 'Delay penalty % per week', 'n'], ['ldCap', 'Delay penalty cap %', 'n'], ['penalty', 'Conduct penalty ₹ per incident', 'n'], ['payDays', 'Payment release (working days)', 'n'],
  ['termDays', 'Abandonment days before termination', 'n'], ['nextContract', 'Next contract number', 'n'], ['nextWO', 'Next work order serial (this year)', 'n'], ['lang', 'Language explained to contractor'], ['cpOnsiteRate', 'Carpentry: onsite sq.ft per person per day', 'n'], ['cpFactoryLead', 'Carpentry: factory production days', 'n'], ['cpInstallRate', 'Carpentry: modular install sq.ft per day', 'n'], ['mask', 'Mask Aadhaar in documents (XXXX XXXX 1234)', 'b']
];
function renderSettings() {
  const st = S.settings;
  $('#setForm').innerHTML = SET_FIELDS.map(([k, lab, ty]) => ty === 'b' ? `<label style="display:flex;gap:8px;align-items:center;color:var(--ink);font-weight:500;margin-top:30px"><input type="checkbox" data-s="${k}" ${st[k] ? 'checked' : ''} style="width:20px;min-height:20px">${esc(lab)}</label>`
    : ty === 'off' ? `<div><label>${esc(lab)}</label><select data-s="${k}"><option value="-1">No weekly off</option>${DAYN.map((n, i) => `<option value="${i}" ${+st[k] === i ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`
    : `<div><label>${esc(lab)}</label><input data-s="${k}" value="${esc(st[k])}" ${ty === 'n' ? 'inputmode="decimal"' : ''}></div>`).join('');
  $('#setSched').innerHTML = ['labour', 'service'].map(ty => `<div><h3>${ty === 'labour' ? 'Labour-only' : 'Service with materials'} <span class="hint" id="sum-${ty}"></span></h3><table class="tbl">${st.sched[ty].map((m, i) => `<tr><td>${esc(m.name)}</td><td style="width:90px"><input data-sc="${ty}" data-i="${i}" value="${esc(m.pct)}" inputmode="numeric" aria-label="${esc(m.name)} percent"></td></tr>`).join('')}</table></div>`).join('');
  sumSched();
  renderTrades();
}
function sumSched() { ['labour', 'service'].forEach(ty => { const s = $$(`[data-sc="${ty}"]`).reduce((a, el) => a + num(el.value), 0); const el = $('#sum-' + ty); if (el) { el.textContent = `total ${s}%`; el.className = s === 100 ? 'hint okc' : 'hint bad'; } }); }
function renderAll() { renderForm(); render(); renderRegister(); renderSettings(); fillSaved(); }

/* ---------------- Quick paste ---------------- */
function parseQuick(text) {
  const out = [];
  text.split(/\n+/).map(s => s.trim()).filter(Boolean).forEach(line => {
    let rest = ' ' + line + ' '; let id = '', phone = '', role = '';
    const pan = rest.toUpperCase().match(/\b[A-Z]{5}\d{4}[A-Z]\b/); if (pan) { id = pan[0]; rest = rest.replace(new RegExp(pan[0], 'i'), ' '); }
    const toks = rest.match(/\+?\d+/g) || [];
    const put = dg => { if (dg.length === 10 && /^[6-9]/.test(dg) && !phone) phone = dg; else if (!id && dg.length >= 6) id = dg; };
    for (let i = 0; i < toks.length;) {
      let t0 = toks[i].replace('+', ''); if (toks[i].startsWith('+91')) t0 = t0.slice(2);
      if (t0.length >= 10) { put(t0); i++; continue; }
      let acc = t0, j = i + 1;
      while (acc.length < 12 && j < toks.length && toks[j].length < 10 && acc.length + toks[j].length <= 12) { acc += toks[j]; j++; }
      put(acc); i = j;
    }
    rest = rest.replace(/\+?\d[\d\s-]*/g, ' ');
    const lw = rest.toLowerCase(); const rw = ROLE_WORDS.find(w => new RegExp(`\\b${w}\\b`).test(lw));
    if (rw) { role = titleCase(rw === 'pop' ? 'POP Fitter' : rw === 'labor' ? 'Labour' : rw); rest = rest.replace(new RegExp(`\\b${rw}\\b`, 'i'), ' '); }
    const name = rest.replace(/\b(contractor|worker|aadhaa?r|aadhar|adhar|no|number|uid|id|pan|ph|phone|mob|mobile|cell|name|role)\b\.?/gi, ' ').replace(/[^A-Za-z.\s']/g, ' ').replace(/\s+/g, ' ').trim();
    if (name || id) out.push({ name: titleCase(name), id, phone, role });
  });
  return out;
}

/* ---------------- WhatsApp summary ---------------- */
function waText() {
  const c = compute(); const { d, st, t } = c;
  const L1 = [`*${st.short} — Work Order ${c.woNo}*`, `Contract ${c.contractNo} (${c.labour ? 'Labour only' : 'Service with materials'})`, `Site: ${d.project.name}${d.project.loc ? ', ' + d.project.loc : ''}`, `Contractor: ${d.contractor.name} (${fmtId(d.contractor.id, true)})`, `Trade: ${t.name}`, `Value: ${INR(c.grand)}`, `Start: ${dayD(c.startW)}`, `*Complete by: ${dayD(c.end)}* (${c.days} working days)`, `Hours: ${st.from}–${st.to}, site locked by ${st.lock}`, '', '*Payments*'];
  if (t.cp && t.cp.units) { L1.pop(); L1.push('*Furniture units*'); c.act.filter(i => i.furn).forEach(i => L1.push(`• ${i.work} – ${sqftOf(i)} sq.ft × ${INR(num(i.rate))} – ${L.CP_TAG[i.tag || 'onsite'].short}`)); L1.push(`Total ${t.cp.total} sq.ft`, '', '*Payments*'); }
  c.ms.forEach(m => { if (m.pct) L1.push(`• ${m.name} (${shortD(m.date)}) – ${m.pct}% – ${INR(m.amt)}`); });
  L1.push('', '*Allowed on site*'); if (d.onSite) L1.push(`• ${d.contractor.name}`); d.workers.filter(w => w.name.trim()).forEach(w => L1.push(`• ${w.name} – ${w.role || ROLE[d.trade]}`));
  L1.push('', '*Rules*', '• Photos of hidden work before covering', '• Clean site daily; debris out every day', '• No alcohol, tobacco or gutkha', `• Delay penalty ${st.ld}% per week (max ${st.ldCap}%)`);
  return L1.join('\n');
}

/* ---------------- Downloads ---------------- */
let DL = null; (async () => { try { DL = await (window.claude?.use ? window.claude.use('downloads') : null); } catch (e) { DL = null; } })();
function fileBase(c, kind) { return `${kind}_${kind === 'Contract' ? c.contractNo : c.woNo}_${(S.doc.contractor.name || 'contractor').replace(/[^A-Za-z0-9]+/g, '_')}`.replace(/_+$/, ''); }
async function save(filename, data) {
  if (DL) { try { await DL.save({ filename, data }); toast('Saved ' + filename); return; } catch (e) { if (e?.code === 'declined') { toast('Download cancelled.'); return; } } }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); toast('Downloaded ' + filename); }
  catch (e) { toast('This view cannot download files. Open the page in a browser to save.'); }
}
async function guard() { const ch = checks(compute()); await issue(); render(); if (ch.E.length) setTimeout(() => toast(`Downloaded — ${ch.E.length} item${ch.E.length > 1 ? 's' : ''} in red still worth fixing.`), 3400); return compute(); }
async function busy(btn, fn) { const t = btn.textContent; btn.disabled = true; btn.textContent = 'Preparing…'; try { await fn(); } catch (e) { toast('Could not create the file: ' + (e.message || e)); } finally { btn.disabled = false; btn.textContent = t; } }

/* ---------------- Modal / toast ---------------- */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 3200); }
function ask(title, body, ta) { return new Promise(res => { $('#mT').textContent = title; $('#mB').textContent = body; const a = $('#mTa'); a.style.display = ta != null ? 'block' : 'none'; a.value = ta || ''; $('#modal').classList.add('on'); const done = v => { $('#modal').classList.remove('on'); $('#mOk').onclick = $('#mNo').onclick = null; res(v); }; $('#mOk').onclick = () => done(true); $('#mNo').onclick = () => done(false); if (ta != null) { a.focus(); a.select(); } }); }

/* ---------------- Events ---------------- */
$('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; $$('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b))); $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + b.dataset.view)); if (b.dataset.view === 'reg') renderRegister(); });
$('.ptabs').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; endEdit(); S.view = b.dataset.p; render(); });
/* ---------------- Editing the document itself ---------------- */
function paperHTML(view, c) { const h = S.doc.paperEdit && S.doc.paperEdit[view]; return h || toHTML(view === 'contract' ? contractBlocks(c) : woBlocks(c)); }
function endEdit() { if (!S.editingPaper) return; const p = $('#paper'); S.doc.paperEdit = Object.assign({}, S.doc.paperEdit, { [S.view]: p.innerHTML }); p.contentEditable = 'false'; S.editingPaper = false; saveDraft(); }
$('#paper').addEventListener('input', () => { if (!S.editingPaper) return; S.doc.paperEdit = Object.assign({}, S.doc.paperEdit, { [S.view]: $('#paper').innerHTML }); clearTimeout(S._pe); S._pe = setTimeout(saveDraft, 800); });
document.addEventListener('click', e => {
  const b = e.target.closest('#editP, #resetP'); if (!b) return;
  if (b.id === 'editP') { if (S.editingPaper) { endEdit(); render(); toast('Your wording is kept in this document and its PDF.'); return; } S.editingPaper = true; const p = $('#paper'); p.contentEditable = 'true'; render(); p.focus(); toast('Type straight into the document. Done editing keeps it.'); return; }
  if (b.id === 'resetP') { (async () => { if (await ask('Back to the generated text?', 'Your hand edits to this ' + (S.view === 'contract' ? 'contract' : 'work order') + ' are removed and it is rebuilt from the form.')) { S.editingPaper = false; $('#paper').contentEditable = 'false'; if (S.doc.paperEdit) delete S.doc.paperEdit[S.view]; saveDraft(); render(); } })(); }
});
$('#v-gen').addEventListener('input', e => {
  const el = e.target; const d = S.doc;
  if (el.dataset.k) { setK(d, el.dataset.k, el.value); if (el.dataset.k === 'days') d.daysTouched = true; return changed(); }
  if (el.dataset.w != null) { d.workers[+el.dataset.w][el.dataset.f] = el.value; if (el.dataset.f === 'id') el.classList.toggle('err', !!el.value && !idInfo(el.value).ok); return changed(); }
  if (el.dataset.it != null && el.type !== 'checkbox' && el.tagName !== 'SELECT') { const it = d.items[+el.dataset.it]; const f = el.dataset.f; it[f] = f === 'lines' ? el.value.split('\n').map(s => s.trim()).filter(Boolean) : el.value;
    if (it.furn && (f === 'wd' || f === 'ht')) el.classList.toggle('err', !!el.value.trim() && !(ftv(el.value) > 0));
    if (it.furn && (f === 'wd' || f === 'ht') && ftv(it.wd) > 0 && ftv(it.ht) > 0) { it.qty = String(area(it.wd, it.ht)); const q = el.closest('.item').querySelector('[data-f=qty]'); if (q) q.value = it.qty; }
    if (it.furn && !d.daysTouched && ['wd', 'ht', 'qty'].includes(f)) { d.days = String(suggestDays(d)); $('#days').value = d.days; } if (f === 'lines') { const s = el.closest('details').querySelector('summary'); s.textContent = `${it.lines.length} description lines`; } return changed(); }
});
$('#v-gen').addEventListener('change', e => {
  const el = e.target; const d = S.doc;
  if (el.id === 'onSite') { d.onSite = el.checked; return changed(); }
  if (el.id === 'showCo') { d.showCo = el.checked; return changed(); }
  if (el.dataset.doc) { d.docs[el.dataset.doc] = el.checked; return changed(); }
  if (el.dataset.it != null && (el.type === 'checkbox' || el.tagName === 'SELECT')) { const it = d.items[+el.dataset.it]; if (el.type === 'checkbox') { it.on = el.checked; el.closest('.item').classList.toggle('off', !it.on); } else it.unit = el.value; return changed(); }
  if (el.id === 'trade') { d.trade = el.value; d.type = L.TRADES[d.trade].type; d.daysTouched = false; setTradeDefaults(d, true); return changed(true); }
  if (el.id === 'p_bhk') { d.project.bhk = el.value; d.project.rooms = clone(L.BHK[el.value]); rebuildForRooms(d); return changed(true); }
  if (el.id === 'savedC' && el.value) { const v = S.reg.contractors[el.value]; if (v) { d.contractor = { name: v.name || '', firm: v.firm || '', id: v.id || '', phone: v.phone || '', address: v.address || '' }; d.workers = clone(v.workers || []); d.onSite = v.onSite !== false; } el.value = ''; return changed(true); }
  if (el.id === 'savedP' && /^airup:/.test(el.value)) { const v = hostSites().find(x => 'airup:' + x.id === el.value); if (v) { const bhk = L.BHK[v.bhk] ? v.bhk : d.project.bhk || '2 BHK'; d.project = { name: v.name || '', owner: v.owner || '', loc: v.loc || '', bhk: bhk, rooms: clone(L.BHK[bhk]), airup: v.id }; rebuildForRooms(d); toast('Site filled from your AirUP project ' + v.name + '.'); } el.value = ''; return changed(true); }
  if (el.id === 'savedP' && el.value) { const v = S.reg.projects[el.value]; if (v) { d.project = { name: v.name || '', owner: v.owner || '', loc: v.loc || '', bhk: v.bhk || '2 BHK', rooms: clone(v.rooms || L.BHK['2 BHK']) }; rebuildForRooms(d); } el.value = ''; return changed(true); }
});
$('#v-gen').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = S.doc;
  if (b.dataset.inbox) { const x = (S.inbox || []).find(y => y.id === b.dataset.inbox); if (x?.doc) { S.doc = clone(x.doc); S.inbox = S.inbox.filter(y => y !== x); renderInbox(); renderForm(); render(); saveDraft(); toast('Loaded. Check it, then download to issue.'); } return; }
  if (b.dataset.tag && b.dataset.ti != null) { const it = d.items[+b.dataset.ti]; it.tag = b.dataset.tag; const r = (S.settings.cpRates || {})[`${it.preset}|${it.tag}`]; if (r && d.mode === 'rate') it.rate = String(r); if (!d.daysTouched) d.days = String(suggestDays(d)); return changed(true); }
  if (b.dataset.ft) { d.cpTag = b.dataset.ft; return changed(true); }
  if (b.id === 'addF') { const u = furnUnit($('#furnPreset').value, d.cpTag || 'onsite'); const k = d.items.findIndex(x => !x.furn); d.items.splice(k < 0 ? d.items.length : k, 0, u); changed(true); setTimeout(() => { const el = $(`#items [data-it="${d.items.indexOf(u)}"][data-f=wd]`); if (el) el.focus(); }, 160); return; }
  if (b.id === 'sugF') { const add = suggestUnits(d); const k = d.items.findIndex(x => !x.furn); d.items.splice(k < 0 ? d.items.length : k, 0, ...add); toast(`Added ${add.length} unit${add.length === 1 ? '' : 's'} from the room counts.`); return changed(true); }
  if (b.dataset.room) { const k = b.dataset.room; d.project.rooms[k] = Math.max(0, Math.min(9, (d.project.rooms[k] || 0) + +b.dataset.dir)); rebuildForRooms(d); return changed(true); }
  if (b.dataset.v && b.closest('#ctype')) { d.type = b.dataset.v; const keep = d.items; setTradeDefaults(d, false); d.items = keep; return changed(true); }
  if (b.dataset.v && b.closest('#mode')) { d.mode = b.dataset.v; return changed(true); }
  if (b.dataset.delw != null) { d.workers.splice(+b.dataset.delw, 1); return changed(true); }
  if (b.dataset.deli != null) { d.items.splice(+b.dataset.deli, 1); return changed(true); }
  if (b.id === 'addW') { d.workers.push({ name: '', id: '', role: '' }); changed(true); const ins = $$('#wk tr:last-child input'); if (ins[0]) ins[0].focus(); return; }
  if (b.id === 'addI') { d.items.splice(d.items.length - 3, 0, { id: uid(), work: 'Custom item', lines: ['Describe the work here.'], unit: 'Lumpsum', qty: '1', rate: '', w: 5, on: true, custom: true }); return changed(true); }
  if (b.id === 'resetI') { if (await ask('Rebuild scope?', 'This replaces all scope items with the trade library defaults for the current rooms. Your edits to items will be lost.')) { d.items = buildItems(d.trade, d.project.rooms, d); if (!d.daysTouched) d.days = String(suggestDays(d)); changed(true); } return; }
  if (b.id === 'qpGo') {
    const recs = parseQuick($('#qp').value); if (!recs.length) { toast('Nothing recognised — type one person per line.'); return; }
    const [c0, ...ws] = recs; d.contractor.name = c0.name; if (c0.id) d.contractor.id = c0.id; if (c0.phone) d.contractor.phone = c0.phone;
    d.workers = ws.map(w => ({ name: w.name, id: w.id, role: w.role || ROLE[d.trade] }));
    const known = Object.values(S.reg.contractors).find(v => idInfo(v.id).v && idInfo(v.id).v === idInfo(c0.id).v);
    if (known) { d.contractor.address = d.contractor.address || known.address || ''; d.contractor.phone = d.contractor.phone || known.phone || ''; d.contractor.firm = d.contractor.firm || known.firm || ''; }
    toast(`Filled contractor and ${ws.length} worker${ws.length === 1 ? '' : 's'}${known ? ' (address from register)' : ''}.`); return changed(true);
  }
  if (b.id === 'dlBoth') return busy(b, async () => { const c = await guard(); if (!c) return; const html = paperHTML('contract', c) + '<div class="pb html2pdf__page-break"></div>' + paperHTML('wo', c); await save(`Contract_${c.contractNo}_WO_${c.woNo}_${(S.doc.contractor.name || '').replace(/[^A-Za-z0-9]+/g, '_')}.pdf`, await buildPdf(html, `${S.settings.short} · Contract ${c.contractNo} · WO ${c.woNo}`)); });
  if (b.id === 'dlOne') return busy(b, async () => { const c = await guard(); if (!c) return; const isC = S.view === 'contract'; await save(fileBase(c, isC ? 'Contract' : 'WorkOrder') + '.pdf', await buildPdf(paperHTML(isC ? 'contract' : 'wo', c), `${S.settings.short} · ${isC ? 'Contract ' + c.contractNo : 'Work Order ' + c.woNo}`)); });
  if (b.id === 'dlDocx') return busy(b, async () => { const c = await guard(); if (!c) return; await save(`Contract_${c.contractNo}_WO_${c.woNo}.docx`, await buildDocx(contractBlocks(c).concat([{ t: 'pb' }], woBlocks(c)))); });
  if (b.id === 'wa') { const t = waText(); try { await navigator.clipboard.writeText(t); toast('WhatsApp summary copied.'); } catch (er) { await ask('Copy this summary', 'Select all and copy.', t); } return; }
  if (b.id === 'newD') { if (await ask('Start a new document?', 'Keeps the site, start date and trade; clears the contractor and workers.')) { S.doc = newDoc({ project: S.doc.project, start: S.doc.start, trade: S.doc.trade }); $('#qp').value = ''; renderForm(); render(); saveDraft(); } return; }
});
$('#v-reg').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const go = () => { $$('.tabs button')[0].click(); renderForm(); render(); saveDraft(); };
  if (b.dataset.open) { const r = S.reg.issued[b.dataset.open]; if (r?.doc) { S.doc = clone(r.doc); go(); } }
  if (b.dataset.copy) { const r = S.reg.issued[b.dataset.copy]; if (r?.doc) { const n = clone(r.doc); Object.assign(n, { id: uid(), issued: false, contractNo: null, woNo: null, issue: today() }); S.doc = n; go(); toast('Copied as a new draft with fresh numbers.'); } }
  if (b.dataset.usec) { const v = S.reg.contractors[b.dataset.usec]; Object.assign(S.doc.contractor, { name: v.name || '', firm: v.firm || '', id: v.id || '', phone: v.phone || '', address: v.address || '' }); S.doc.workers = clone(v.workers || []); go(); }
  if (b.dataset.usep) { const v = S.reg.projects[b.dataset.usep]; S.doc.project = { name: v.name, owner: v.owner || '', loc: v.loc || '', bhk: v.bhk || '2 BHK', rooms: clone(v.rooms || L.BHK['2 BHK']) }; rebuildForRooms(S.doc); go(); }
  if (b.dataset.delc) { if (await ask('Delete contractor?', 'Removes the saved contractor and his workers from the register. Issued documents are kept.')) { await Store.del('contractors', b.dataset.delc); renderRegister(); fillSaved(); } }
  if (b.dataset.delp) { if (await ask('Delete site?', 'Removes the saved site. Issued documents are kept.')) { await Store.del('projects', b.dataset.delp); renderRegister(); fillSaved(); } }
  if (b.id === 'exp') { await save(`airavarta-register-${today()}.json`, JSON.stringify({ settings: S.settings, reg: S.reg }, null, 1)); }
});
$('#regQ').addEventListener('input', renderRegister);
$('#imp').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; try {
    const j = JSON.parse(await f.text()); if (!j.reg) throw new Error('not a register backup');
    for (const coll of ['contractors', 'projects', 'issued']) for (const [k, v] of Object.entries(j.reg[coll] || {})) if (v && typeof v === 'object') await Store.put(coll, k, v);
    renderRegister(); fillSaved(); toast('Register restored.');
  } catch (er) { toast('Could not read that file: ' + er.message); } e.target.value = '';
});
$('#v-set').addEventListener('input', e => { if (e.target.dataset.sc) sumSched(); });
$('#saveSet').addEventListener('click', async () => {
  const st = clone(S.settings);
  $$('[data-s]').forEach(el => { const f = SET_FIELDS.find(x => x[0] === el.dataset.s); st[el.dataset.s] = f[2] === 'b' ? el.checked : f[2] === 'n' ? num(el.value) : f[2] === 'off' ? +el.value : el.value; });
  $$('[data-sc]').forEach(el => { st.sched[el.dataset.sc][+el.dataset.i].pct = num(el.value); });
  for (const ty of ['labour', 'service']) { const s = st.sched[ty].reduce((a, m) => a + m.pct, 0); if (s !== 100) { $('#setStatus').textContent = `${ty === 'labour' ? 'Labour-only' : 'Service'} milestones total ${s}% — they must total 100%.`; return; } }
  S.settings = st; await Store.saveSettings(); $('#setStatus').textContent = 'Settings saved.'; render();
});
$('#resetSet').addEventListener('click', async () => { if (await ask('Restore defaults?', 'Puts back the original company details, rules and milestone percentages.')) { S.settings = clone(DEFAULT_SETTINGS); renderSettings(); $('#setStatus').textContent = 'Defaults restored — press Save to keep them.'; } });

/* ---------------- Boot ---------------- */
function migrate(d) {
  /* older carpentry drafts: sq.ft lines become furniture units, nothing typed is lost */
  if (d.trade === 'CP') d.items.forEach(it => { if (it.furn && ftv(it.wd) > 0 && ftv(it.ht) > 0) it.qty = String(area(it.wd, it.ht)); if (!it.furn && !it.fixed && it.unit === 'Sq.ft') Object.assign(it, { furn: true, tag: it.tag || 'onsite', preset: 'Custom Unit', wd: it.wd || '', ht: it.ht || '', custom: true }); });
  d.project = d.project || {}; d.workers = d.workers || []; return d;
}
/* ---------------- Your own trades (Settings › Trades) ---------------- */
const BUILTIN = Object.keys(L.TRADES);
function applyTrades() {
  const st = S.settings || {};
  Object.keys(L.TRADES).forEach(k => { if (BUILTIN.indexOf(k) < 0) delete L.TRADES[k]; });
  Object.entries(st.customTrades || {}).forEach(([k, t]) => { if (t && t.name) { L.TRADES[k] = clone(t); if (t.role) ROLE[k] = t.role; } });
  Object.entries(st.tradeEdits || {}).forEach(([k, o]) => { if (L.TRADES[k] && o) Object.assign(L.TRADES[k], clone(o)); });
}
function refreshTradeSelect() {
  const sel = $('#trade'); if (!sel) return; const cur = S.doc ? S.doc.trade : sel.value;
  const own = Object.values(L.TRADES).filter(t => BUILTIN.indexOf(t.code) < 0);
  sel.innerHTML = Object.values(L.TRADES).filter(t => BUILTIN.indexOf(t.code) > -1).map(t => `<option value="${t.code}">${esc(t.name)}</option>`).join('') + (own.length ? `<optgroup label="Your trades">${own.map(t => `<option value="${t.code}">${esc(t.name)}</option>`).join('')}</optgroup>` : '');
  if (cur && L.TRADES[cur]) sel.value = cur;
}
const TE_LISTS = [['qc', 'Quality checks for audit'], ['instructions', 'Instructions to the contractor'], ['safety', 'Safety & PPE'], ['cleaning', 'Cleaning'], ['precautions', 'Precautions'], ['hidden', 'Photos before covering (hidden work)'], ['before', 'Before this trade starts'], ['notes', 'Notes'], ['materials', 'Materials'], ['tools', 'Tools & equipment'], ['resp', 'Contractor responsibilities']];
function renderTrades() {
  const box = $('#setTrades'); if (!box) return; const st = S.settings; const sel = S.tradeEdit || '';
  const all = Object.values(L.TRADES);
  box.innerHTML = `<div class="tradelist">${all.map(t => `<button type="button" class="tchip ${t.code === sel ? 'on' : ''}" data-te="${esc(t.code)}">${esc(t.name)}${BUILTIN.indexOf(t.code) < 0 ? ' <span class="hint">· yours</span>' : ''}</button>`).join('')}</div>
    <div class="cols" style="margin-top:12px"><div><label>New trade name</label><input id="nt_name" placeholder="e.g. Wallpaper & wall panels"></div>
    <div><label>Start from</label><select id="nt_base">${all.map(t => `<option value="${t.code}">${esc(t.name)}</option>`).join('')}</select></div>
    <div><label>Main worker role</label><input id="nt_role" placeholder="e.g. Wallpaper fitter"></div>
    <div><label>Contract type</label><select id="nt_type"><option value="labour">Labour only</option><option value="service">Service with materials</option></select></div></div>
    <div class="btns"><button class="btn dark" id="nt_add" type="button">Add trade</button></div>
    ${sel && L.TRADES[sel] ? tradeEditor(L.TRADES[sel]) : '<p class="hint">Pick a trade above to edit its wording, or add a new one. Every list prints into its contracts and work orders.</p>'}`;
}
function tradeEditor(t) {
  const own = BUILTIN.indexOf(t.code) < 0; const ln = a => (a || []).join('\n');
  const gen = (t.general || []).map(g => '# ' + g.work + '\n' + (g.lines || []).join('\n')).join('\n');
  const ms = [40, 60, 90, 100].map(k => (t.ms || {})[k] || '').join('\n');
  const days = ['1 BHK', '2 BHK', '3 BHK', '4 BHK'].map(b => (t.days || {})[b] || '').join(' / ');
  return `<h3 style="margin-top:18px">${esc(t.name)} ${own ? '<span class="hint">· your trade</span>' : '<span class="hint">· standard trade, your wording is kept separately</span>'}</h3>
    <div class="cols"><div><label>Trade name</label><input id="te_name" value="${esc(t.name)}"></div><div><label>Working days (1 / 2 / 3 / 4 BHK)</label><input id="te_days" value="${esc(days)}"></div></div>
    <label>Scope items (a line starting with # is a work item; the lines under it describe it)</label><textarea id="te_general" style="min-height:160px">${esc(gen)}</textarea>
    <label>Payment milestone evidence (40% / 60% / 90% / 100%, one per line)</label><textarea id="te_ms" style="min-height:90px">${esc(ms)}</textarea>
    <label>Phases (one per line: phase | share of days %)</label><textarea id="te_phases" style="min-height:90px">${esc((t.phases || []).map(p => p[0] + ' | ' + p[1]).join('\n'))}</textarea>
    ${TE_LISTS.map(([k, lab]) => `<label>${esc(lab)} (one per line)</label><textarea data-tl="${k}" style="min-height:80px">${esc(typeof t[k] === 'string' ? t[k] : ln(t[k]))}</textarea>`).join('')}
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="te_rooms" ${t.rooms && Object.keys(t.rooms).length ? 'checked' : ''}> Room-by-room scope lines (from the trade it started from)</label>
    <div class="btns"><button class="btn dark" id="te_save" type="button">Save trade</button>${own ? '<button class="btn ghost" id="te_del" type="button">Delete this trade</button>' : '<button class="btn ghost" id="te_reset" type="button">Back to standard wording</button>'}</div>`;
}
function readTradeEditor(t) {
  const lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
  const o = {};
  o.name = ($('#te_name').value || t.name).trim();
  const g = []; lines($('#te_general').value).forEach(x => { if (x.startsWith('#')) g.push({ work: x.replace(/^#+\s*/, ''), w: 5, lines: [] }); else if (g.length) g[g.length - 1].lines.push(x); else g.push({ work: 'General', w: 5, lines: [x] }); });
  const old = t.general || []; g.forEach(x => { const m = old.find(y => y.work === x.work); if (m && m.w) x.w = m.w; }); o.general = g;
  const ms = lines($('#te_ms').value); o.ms = Object.assign({}, t.ms); [40, 60, 90, 100].forEach((k, i) => { if (ms[i]) o.ms[k] = ms[i]; });
  const ph = lines($('#te_phases').value).map(x => { const [a, b] = x.split('|'); return [String(a).trim(), num(b) || 10]; }); if (ph.length) o.phases = ph;
  const dd = String($('#te_days').value || '').split('/').map(x => num(x)); if (dd.some(Boolean)) { o.days = Object.assign({}, t.days); ['1 BHK', '2 BHK', '3 BHK', '4 BHK'].forEach((b, i) => { if (dd[i]) o.days[b] = dd[i]; }); }
  $$('[data-tl]').forEach(el => { const k = el.dataset.tl; o[k] = k === 'after' || k === 'sequence' ? el.value.trim() : lines(el.value); });
  if (!$('#te_rooms').checked) o.rooms = {};
  return o;
}
$('#v-set').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.te) { S.tradeEdit = S.tradeEdit === b.dataset.te ? '' : b.dataset.te; renderTrades(); return; }
  if (b.id === 'nt_add') {
    const name = ($('#nt_name').value || '').trim(); if (!name) { toast('Type the new trade name first.'); $('#nt_name').focus(); return; }
    if (Object.values(L.TRADES).some(t => t.name.toLowerCase() === name.toLowerCase())) { toast('A trade with that name already exists.'); return; }
    const base = clone(L.TRADES[$('#nt_base').value] || L.TRADES.EL); let code = 'X' + name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase(); let n = 1; while (L.TRADES[code]) code = 'X' + name.replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase() + (n++);
    const t = Object.assign(base, { code, name, phrase: name.toLowerCase() + ' work', svc: name.toLowerCase(), type: $('#nt_type').value, role: ($('#nt_role').value || '').trim() || ROLE[$('#nt_base').value] || 'Worker' });
    S.settings.customTrades = Object.assign({}, S.settings.customTrades, { [code]: t }); await Store.saveSettings();
    applyTrades(); refreshTradeSelect(); S.tradeEdit = code; renderTrades(); toast(name + ' added. Edit its wording below; it is now in the Trade list.'); return;
  }
  if (b.id === 'te_save') { const code = S.tradeEdit, t = L.TRADES[code]; if (!t) return; const o = readTradeEditor(t);
    if (BUILTIN.indexOf(code) < 0) S.settings.customTrades = Object.assign({}, S.settings.customTrades, { [code]: Object.assign(clone(S.settings.customTrades[code] || t), o) });
    else S.settings.tradeEdits = Object.assign({}, S.settings.tradeEdits, { [code]: o });
    await Store.saveSettings(); applyTrades(); refreshTradeSelect(); if (S.doc && S.doc.trade === code) { setTradeDefaults(S.doc, true); renderForm(); } render(); renderTrades(); toast('Trade saved. New documents for this trade use it.'); return; }
  if (b.id === 'te_del') { const code = S.tradeEdit; if (!(await ask('Delete this trade?', 'Issued documents keep their text. New documents can no longer pick it.'))) return; const ct = Object.assign({}, S.settings.customTrades); delete ct[code]; S.settings.customTrades = ct; await Store.saveSettings(); applyTrades(); refreshTradeSelect(); if (S.doc && !L.TRADES[S.doc.trade]) { S.doc.trade = 'EL'; setTradeDefaults(S.doc, true); renderForm(); render(); } S.tradeEdit = ''; renderTrades(); return; }
  if (b.id === 'te_reset') { const code = S.tradeEdit; const te = Object.assign({}, S.settings.tradeEdits); delete te[code]; S.settings.tradeEdits = te; await Store.saveSettings(); L.TRADES[code] = clone(BASE_TRADES[code]); applyTrades(); renderTrades(); render(); toast('Standard wording restored.'); return; }
});
const BASE_TRADES = clone(L.TRADES);
refreshTradeSelect();
$('#furnPreset').innerHTML = L.CP_UNITS.map(u => `<option>${esc(u.name)}</option>`).join('');
$('#p_bhk').innerHTML = Object.keys(L.BHK).map(k => `<option>${k}</option>`).join('');
const draft = LS.get('draft');
if (draft && draft.items) { S.doc = migrate(draft); S.hadDraft = true; }
else {
  /* Sample job so the desk opens mid-use (fictional people; Aadhaar numbers are made-up but checksum-valid). */
  S.doc = newDoc({ trade: 'EL', project: { name: 'Vinayak Angan', owner: '', loc: 'Chinchwad, Pune 411033', bhk: '2 BHK', rooms: clone(L.BHK['2 BHK']) } });
  S.doc.contractor = { name: 'Ramesh Patil', firm: 'Patil Electricals', id: withCheck('23456789012'), phone: '9876543210', address: 'Pawana Nagar, Kalewadi, Pune' };
  S.doc.workers = [{ name: 'Suresh Jadhav', id: withCheck('34567890123'), role: 'Electrician' }, { name: 'Vikas More', id: withCheck('45678901234'), role: 'Helper' }];
  S.doc.value = '53000'; S.doc.notes = 'Sample data — replace with the real contractor.';
}
connect();
}
