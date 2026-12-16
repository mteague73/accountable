// Made-up sample data for the mockups, and the figures worked out from it by the rules in docs/spec.md.
// "Today" is fixed at Dec 15, 2026 so the screenshots stay the same.
const TODAY = '2026-12-15';
const STAGES = [
  { key: 'new', name: 'New', p: 10 },
  { key: 'qualified', name: 'Qualified', p: 25 },
  { key: 'proposal', name: 'Proposal', p: 50 },
  { key: 'negotiation', name: 'Negotiation', p: 75 },
  { key: 'won', name: 'Won', p: 100 },
  { key: 'lost', name: 'Lost', p: 0 },
];
const OPEN = STAGES.slice(0, 4);
const usual = Object.fromEntries(STAGES.map((s) => [s.key, s.p]));

// stage, name, organization, value, close date, probability if set by hand, stage a lost deal was lost from
const DEALS = [
  ['new', 'Warehouse scanners', 'Larkfield Logistics', 18500, '2027-02-12'],
  ['new', 'Front desk tablets', 'Pellworth Hotels', 9200, '2027-01-29'],
  ['new', 'Store network upgrade', 'Maple & Finch Bakery', 14000, '2027-02-26'],
  ['new', 'Staff training days', 'Thornbury Schools', 6800, '2027-03-05'],
  ['new', 'Recipe database', 'Tamarack Foods', 27500, '2027-03-19'],
  ['qualified', 'Patient booking system', 'Brightwater Dental', 42000, '2027-01-22'],
  ['qualified', 'Cellar monitoring', 'Saltmarsh Brewing', 16400, '2026-12-04'],
  ['qualified', 'Claims portal', 'Wexcombe Insurance', 58000, '2027-02-19', 35],
  ['qualified', 'Site safety app', 'Redfern Builders', 31000, '2027-02-05'],
  ['proposal', 'Plant maintenance plan', 'Ostrander Manufacturing', 64000, '2027-01-15'],
  ['proposal', 'Design file storage', 'Corwin & Hale Architects', 22500, '2026-12-11'],
  ['proposal', 'Field crew phones', 'Vantor Energy', 37800, '2027-01-08'],
  ['proposal', 'Online ordering', 'Umberline Textiles', 29000, '2027-01-29', 40],
  ['negotiation', 'Clinic records move', 'Juniper Ridge Clinics', 72000, '2026-12-22'],
  ['negotiation', 'Support plan renewal', 'Quillon Software', 24000, '2026-11-30'],
  ['negotiation', 'Route planning', 'Larkfield Logistics', 48500, '2026-12-18'],
  ['negotiation', 'Room booking upgrade', 'Pellworth Hotels', 39000, '2027-01-06', 80],
  ['won', 'Stock control system', 'Tamarack Foods', 61000, '2026-12-09'],
  ['won', 'Office network refresh', 'Wexcombe Insurance', 46000, '2026-11-24'],
  ['won', 'Delivery tracking', 'Saltmarsh Brewing', 31500, '2026-11-17'],
  ['won', 'Reception screens', 'Brightwater Dental', 14500, '2026-11-05'],
  ['won', 'Meter reading app', 'Vantor Energy', 52000, '2026-10-21'],
  ['won', 'Library catalog', 'Thornbury Schools', 18000, '2026-10-08'],
  ['won', 'Production planning', 'Ostrander Manufacturing', 41000, '2026-09-23'],
  ['won', 'Guest Wi-Fi', 'Pellworth Hotels', 27000, '2026-09-10'],
  ['won', 'Project hub', 'Redfern Builders', 35500, '2026-08-19'],
  ['won', 'Customer help desk', 'Quillon Software', 44000, '2026-07-15'],
  ['won', 'Fleet tablets', 'Larkfield Logistics', 38000, '2026-06-25'],
  ['won', 'Order forms', 'Umberline Textiles', 19500, '2026-06-11'],
  ['won', 'Clinic phones', 'Juniper Ridge Clinics', 26500, '2026-05-20'],
  ['won', 'Drawing archive', 'Corwin & Hale Architects', 33000, '2026-04-16'],
  ['won', 'Bakery tills', 'Maple & Finch Bakery', 17000, '2026-03-26'],
  ['won', 'Payroll setup', 'Redfern Builders', 24000, '2026-03-12'],
  ['won', 'Supplier portal', 'Tamarack Foods', 28500, '2026-02-18'],
  ['won', 'Laptop rollout', 'Quillon Software', 21000, '2026-01-22'],
  ['lost', 'Depot cameras', 'Larkfield Logistics', 45000, '2026-11-12', , 'proposal'],
  ['lost', 'Loyalty cards', 'Maple & Finch Bakery', 12000, '2026-09-30', , 'qualified'],
  ['lost', 'Machine sensors', 'Ostrander Manufacturing', 36000, '2026-08-06', , 'negotiation'],
  ['lost', 'School website', 'Thornbury Schools', 8500, '2026-06-03', , 'new'],
  ['lost', 'Sample tracking', 'Umberline Textiles', 26000, '2026-04-29', , 'proposal'],
].map(([stage, name, org, value, close, p, lostFrom]) => ({
  stage, name, org, value, close, lostFrom, p: p ?? usual[stage],
  late: usual[stage] > 0 && usual[stage] < 100 && close < TODAY,
}));

const FOLLOW_UPS = [
  { due: '2026-12-08', text: 'Ask whether the cellar sensors passed their trial', contact: 'Tomas Reyes', deal: 'Cellar monitoring' },
  { due: '2026-12-10', text: 'Chase the signed renewal', contact: 'Ingrid Solheim', deal: 'Support plan renewal' },
  { due: '2026-12-11', text: 'Send the smaller storage quote', contact: 'Marcus Hale', deal: 'Design file storage' },
  { due: '2026-12-14', text: 'Share two customer references', contact: 'Priya Raman' },
  { due: '2026-12-15', text: 'Agree the start date for the records move', contact: 'Dr. Lena Osei', deal: 'Clinic records move' },
  { due: '2026-12-15', text: 'Call about the number of phones needed', contact: 'Joel Vance', deal: 'Field crew phones' },
  { due: '2026-12-16', text: 'Send the revised route planning contract', contact: 'Priya Raman', deal: 'Route planning' },
  { due: '2026-12-18', text: 'Check the plant manager has the proposal', contact: 'Ruth Ostrander', deal: 'Plant maintenance plan' },
  { due: '2026-12-21', text: 'Confirm who signs off the claims portal', contact: 'Amir Haddad', deal: 'Claims portal' },
  { due: '2026-12-22', text: 'Book the January demo', contact: 'Sofia Marchetti', deal: 'Patient booking system' },
].map((f) => ({ ...f, overdue: f.due < TODAY }));

const RECENT = [
  { type: 'Call', text: 'Went through the move plan. Happy with the weekend cutover.', contact: 'Dr. Lena Osei', deal: 'Clinic records move', at: '2026-12-15T16:10' },
  { type: 'Stage change', text: 'Moved from Proposal to Negotiation', deal: 'Room booking upgrade', at: '2026-12-15T14:35' },
  { type: 'Email', text: 'Sent the proposal with three support levels.', contact: 'Ruth Ostrander', deal: 'Plant maintenance plan', at: '2026-12-15T11:20' },
  { type: 'Note', text: 'Budget is approved for the new year.', contact: 'Amir Haddad', deal: 'Claims portal', at: '2026-12-14T17:05' },
  { type: 'Call', text: 'Wants handsets that survive a drop.', contact: 'Joel Vance', deal: 'Field crew phones', at: '2026-12-14T10:45' },
  { type: 'Stage change', text: 'Moved from New to Qualified', deal: 'Site safety app', at: '2026-12-11T15:30' },
  { type: 'Email', text: 'Asked for delivery dates on the scanners.', contact: 'Priya Raman', deal: 'Warehouse scanners', at: '2026-12-11T09:15' },
  { type: 'Note', text: 'Met at the trade show. Runs four bakeries.', contact: 'Hannah Finch', at: '2026-12-10T13:00' },
  { type: 'Stage change', text: 'Moved from Negotiation to Won', deal: 'Stock control system', at: '2026-12-09T16:50' },
  { type: 'Call', text: 'Signed. Start the week of January 11.', contact: 'Grace Okafor', deal: 'Stock control system', at: '2026-12-09T16:30' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const day = (iso) => new Date(iso.slice(0, 10) + 'T00:00');
const date = (iso) => { const d = day(iso); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const dateTime = (iso) => { const [h, m] = iso.slice(11).split(':').map(Number); return `${date(iso)}, ${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const weekday = (iso) => DAYS[day(iso).getDay()];
const total = (deals) => deals.reduce((sum, d) => sum + d.value, 0);
const expected = (deals) => deals.reduce((sum, d) => sum + d.value * d.p, 0) / 100;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const el = (id) => document.getElementById(id);

const inStage = (key) => DEALS.filter((d) => d.stage === key);
const openDeals = DEALS.filter((d) => OPEN.some((s) => s.key === d.stage));
// The 12 months ending this month. Today is in December, so they are January to December 2026.
const BY_MONTH = MONTHS.map((label, i) => {
  const deals = inStage('won').filter((d) => d.close.startsWith(`2026-${String(i + 1).padStart(2, '0')}`));
  return { label, value: total(deals), count: deals.length };
});
const order = STAGES.map((s) => s.key);
const FUNNEL = STAGES.slice(0, 5).map((s, i) => {
  const deals = DEALS.filter((d) => order.indexOf(d.stage === 'lost' ? d.lostFrom : d.stage) >= i);
  return { ...s, value: total(deals) };
}).map((s, _, all) => ({ ...s, share: s.value / all[0].value }));
const overdueCount = FOLLOW_UPS.filter((f) => f.overdue).length;
const lateCount = DEALS.filter((d) => d.late).length;
const FIGURES = {
  revenue: BY_MONTH[11].value, lastRevenue: BY_MONTH[10].value,
  won: BY_MONTH[11].count, lastWon: BY_MONTH[10].count,
  open: total(openDeals), openCount: openDeals.length, expected: expected(openDeals),
};
const SUMMARY = `${weekday(TODAY)}, ${date(TODAY)}. ${overdueCount} follow-ups are overdue and ${lateCount} deals are running late.`;

const percent = (share) => Math.round(share * 100) + '%';
const FOUR = [
  ['Revenue won this month', money(FIGURES.revenue), `Last month <span class="num">${money(FIGURES.lastRevenue)}</span>`],
  ['Deals won this month', FIGURES.won, `Last month <span class="num">${FIGURES.lastWon}</span>`],
  ['Open pipeline', money(FIGURES.open), `<span class="num">${FIGURES.openCount}</span> open deals`],
  ['Expected revenue', money(FIGURES.expected), 'Value times probability'],
];
const largest = Math.max(...OPEN.map((s) => total(inStage(s.key))));
const BY_STAGE = OPEN.map((s) => { const list = inStage(s.key), value = total(list), exp = expected(list); return { ...s, value, expected: exp, ofLargest: value / largest, solid: exp / value }; });
const links = (item) => (item.contact ? `<a href="#contacts">${esc(item.contact)}</a>` : '') + (item.deal ? `<a href="#deals">${esc(item.deal)}</a>` : '');
// Stage colors behind text. Negotiation uses the darker Cerulean, so white text passes AA.
const TEXT_FILL = { new: '#06D6A0', qualified: '#FFC145', proposal: '#F78C6B', negotiation: '#0F7799', won: '#073B4C', lost: '#CDD8DB' };
const TEXT_INK = { new: '#073B4C', qualified: '#073B4C', proposal: '#073B4C', negotiation: '#FFFFFF', won: '#CDD8DB', lost: '#073B4C' };

// Charts. Both use the same left and right margins, so stacked charts line up month by month.
// Where the months don't all fit, name every other one, ending with this month.
const monthLabel = (band, i) => (band < 30 && i % 2 === 0 ? '' : MONTHS[i]);
function lineChart(w, h, { ink = '#073B4C', text = '#4A6B77', grid = '#E3EAEC', area = '#E3EAEC', dot = '#FFFFFF', under = '#F0F4F5', left = 52, right = 12, months = true } = {}) {
  const top = 26, bottom = months ? 28 : 8, max = 100000, ih = h - top - bottom, band = (w - left - right) / 12;
  const x = (i) => left + band * (i + 0.5), y = (v) => top + ih * (1 - v / max);
  const pts = BY_MONTH.map((m, i) => [x(i), y(m.value)]);
  const ticks = [0, 25000, 50000, 75000, 100000];
  const peak = BY_MONTH.reduce((a, m, i) => (m.value > BY_MONTH[a].value ? i : a), 0);
  return `<svg width="${w}" height="${h}" role="img" aria-label="Revenue won each month, January to December 2026">
    ${ticks.map((t) => `<line x1="${left}" x2="${w - right}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}"/><text x="${left - 10}" y="${y(t) + 4.5}" text-anchor="end" fill="${text}">${t ? '$' + t / 1000 + 'K' : '$0'}</text>`).join('')}
    <path d="M${pts.map((p) => p.join(',')).join('L')}L${x(11)},${y(0)}L${x(0)},${y(0)}Z" fill="${area}" fill-opacity=".55"/>
    <path d="M${pts.map((p) => p.join(',')).join('L')}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === 11 || i === peak ? 5 : 3.5}" fill="${ink}" stroke="${dot}" stroke-width="2"><title>${BY_MONTH[i].label} 2026: ${money(BY_MONTH[i].value)}</title></circle>`).join('')}
    <text x="${x(peak) - 6}" y="${y(BY_MONTH[peak].value) - 8}" text-anchor="end" fill="${ink}" font-weight="600" stroke="${dot}" stroke-width="5" paint-order="stroke">${money(BY_MONTH[peak].value)}</text>
    <text x="${x(11) - 4}" y="${y(BY_MONTH[11].value) + 26}" text-anchor="end" fill="${ink}" font-weight="600" stroke="${under}" stroke-width="5" paint-order="stroke">${money(BY_MONTH[11].value)}</text>
    ${months ? BY_MONTH.map((m, i) => `<text x="${x(i)}" y="${h - 6}" text-anchor="middle" fill="${text}">${monthLabel(band, i)}</text>`).join('') : ''}
  </svg>`;
}
function barChart(w, h, { ink = '#073B4C', text = '#4A6B77', label = '#073B4C', left = 52, right = 12 } = {}) {
  const top = 22, bottom = 28, ih = h - top - bottom, band = (w - left - right) / 12, bw = Math.min(28, band - 6);
  const max = Math.max(...BY_MONTH.map((m) => m.count));
  return `<svg width="${w}" height="${h}" role="img" aria-label="Number of deals won each month, January to December 2026">
    ${BY_MONTH.map((m, i) => { const bh = (ih * m.count) / max, x = left + band * (i + 0.5), y = top + ih - bh;
      return `<path d="M${x - bw / 2},${top + ih}V${y + 4}q0,-4 4,-4h${bw - 8}q4,0 4,4V${top + ih}Z" fill="${ink}"><title>${m.label} 2026: ${m.count} won</title></path>
      <text x="${x}" y="${y - 7}" text-anchor="middle" fill="${label}">${m.count}</text>
      <text x="${x}" y="${h - 6}" text-anchor="middle" fill="${text}">${monthLabel(band, i)}</text>`; }).join('')}
  </svg>`;
}
// Draws a chart at the size of its container, so its text is never scaled.
const CHARTS = [];
const chart = (id, draw) => CHARTS.push([id, draw]);
function drawCharts() {
  for (const [id, draw] of CHARTS) { const box = el(id); if (box && box.offsetParent !== null) { box.innerHTML = ''; box.innerHTML = draw(box.clientWidth, box.clientHeight); } }
}

const SECTIONS = ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline'];
const navLinks = (icon = () => '') => SECTIONS.map((s) => `<a href="#${s.toLowerCase()}" data-section="${s.toLowerCase()}">${icon(s)}<span>${s}</span></a>`).join('');
function showScreen() {
  const want = location.hash.slice(1) || 'dashboard';
  const screens = [...document.querySelectorAll('[data-screen]')];
  const known = screens.some((s) => s.dataset.screen === want) ? want : 'other';
  screens.forEach((s) => { s.hidden = s.dataset.screen !== known; });
  document.querySelectorAll('[data-section]').forEach((a) => (a.dataset.section === want ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0);
  drawCharts();
}
function start() {
  addEventListener('hashchange', showScreen);
  addEventListener('resize', drawCharts);
  document.fonts.ready.then(drawCharts);
  showScreen();
}
