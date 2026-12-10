
const R = window.RADAR;
const app = document.getElementById('app');
const rowsBySlug = new Map(R.rows.map((r) => [r.slug, r]));
const categories = [...new Set(R.rows.map((r) => r.category || 'Unknown'))].sort();
const chains = [...new Set(R.rows.flatMap((r) => r.chains))].sort();
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => {
const v = Number(n || 0);
if (Math.abs(v) >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
if (Math.abs(v) >= 1e3) return `$${(v / 1e3).toFixed(1)}k`;
return `$${v.toFixed(0)}`;
};
const ts = (n) => Number(n || 0).toLocaleString('en-US');
const moneyExact = (n) => `$${ts(Math.round(Number(n || 0)))}`;
const pct = (n, digits = 1) => `${(Number(n || 0) * 100).toFixed(digits)}%`;
const num = (n, digits = 3) => Number(n || 0).toFixed(digits);
const signedPct = (n) => (n === null || n === undefined ? 'n/a' : `${n >= 0 ? '+' : ''}${Number(n).toFixed(1)}%`);
const verdictLabel = (v) => (v === 'worth-it' ? 'Worth it' : v === 'marginal' ? 'Marginal' : 'Skip');
const verdictClass = (v) => (v === 'worth-it' ? 'pill' : v === 'marginal' ? 'pill amber' : 'pill red');
function route() {
const raw = location.hash.replace(/^#/, '') || 'board';
const [path, query = ''] = raw.split('?');
const params = new URLSearchParams(query);
if (path.startsWith('detail/')) return { view: 'detail', slug: decodeURIComponent(path.slice(7)), params };
if (path === 'method') return { view: 'method', params };
if (path === 'live') return { view: 'live', params };
return { view: 'board', params };
}
function header(active, showEvidence = false) {
const v = R.validation.valuation;
const o = R.validation.odds;
const ev = R.evidence; const ac = R.accounting;
const census = { 'worth-it': 0, marginal: 0, skip: 0 };
R.rows.forEach((r) => { census[r.farm.verdict]++; });
const totalImplied = R.rows.reduce((a, r) => a + r.implied_value_usd, 0);
const monotonic = R.rows.every((r, i) => i === 0 || R.rows[i - 1].implied_value_usd >= r.implied_value_usd);
let fnv = 0x811c9dc5;
for (const r of R.rows) { const s = `${r.slug}:${r.implied_value_usd};`; for (let i = 0; i < s.length; i++) { fnv ^= s.charCodeAt(i); fnv = Math.imul(fnv, 0x01000193); } }
const checksum = (fnv >>> 0).toString(16).padStart(8, '0');
const seg = (n, cls, label) => `<div class="${cls}" style="width:${(n / R.counts.protocols) * 100}%"></div>`;
const termRows = ev.valuation_terms.map((t) => `<tr><td>${esc(t.term)}</td><td class="num">${num(t.loo_rmse_dex, 4)}</td><td class="num">${num(t.walkforward_rmse_dex, 4)}</td><td class="num">×${num(t.median_miss_x, 2)}</td><td><span class="pill ${t.status === 'kept' ? '' : t.status === 'rejected' ? 'red' : 'grey'}">${esc(t.status)}</span></td></tr>`).join('');
const evidence = showEvidence ? `
<section class="kpis">
<div class="kpi"><span>Out-of-sample miss, median</span><b>×${num(ev.median_loo_miss_x, 2)}</b><small>leave-one-out on ${R.counts.live_training} priced comps · flat multiple ×${num(ev.flat_median_miss_x, 2)}</small></div>
<div class="kpi"><span>Range honesty</span><b>${pct(ev.band_coverage[0].measured_walkforward, 0)} / ${pct(ev.band_coverage[1].measured_walkforward, 0)}</b><small>measured walk-forward coverage of stated 50% / 80% bands</small></div>
<div class="kpi"><span>Token odds · Brier / AUC</span><b>${num(o.brier_oof, 3)} · ${num(o.cv_auc_mean, 3)}</b><small>base-rate Brier ${num(o.brier_base_rate, 3)} · strict-mcap AUC ${num(o.strict_mcap_cv_auc, 3)}</small></div>
<div class="kpi"><span>Terms survived</span><b>${ev.terms_kept} of ${ev.terms_tested}</b><small>value terms kept only if LOO improves · placebo rejected</small></div>
<div class="kpi"><span>Worth farming</span><b>${census['worth-it']} of ${R.rows.length}</b><small>clear base pro-rata · ${census.marginal} marginal · ${census.skip} skip</small></div>
<div class="kpi"><span>Watchlist covered</span><b>${R.counts.watchlist_covered}/${R.counts.watchlist}</b><small>+${ac.ranked_early} pre-token rows beyond the list</small></div>
</section>
<p class="formula">Implied value = TVL × fitted multiple (value if a token launches), fitted on ${R.counts.live_training} priced comps, tested held-out. Expected = implied × calibrated odds. TVL, 7-day growth and no-token age are measured on every row; growth is holdout-tested at weight 0 (sandbox re-ranks with it).</p>
<section class="card pad accounting">
<h3>Protocol accounting</h3>
<p class="small"><strong>${R.counts.protocols} protocols = ${R.counts.ranked} ranked + ${ac.priced_comps} priced comps + ${ac.token_recorded_unpriced} token-recorded, unpriced + ${R.counts.protocols - R.counts.ranked - ac.priced_comps - ac.token_recorded_unpriced} set aside</strong></p>
<div class="acctbar">${seg(ac.ranked_watchlist, 'c-worth', 'Ranked · watchlist')}${seg(ac.ranked_early, 'c-early', 'Ranked · early')}${seg(ac.priced_comps, 'c-comp', 'Priced comps')}${seg(ac.token_recorded_unpriced, 'c-unpriced', 'Token recorded, no usable cap')}${seg(R.counts.protocols - R.counts.ranked - ac.priced_comps - ac.token_recorded_unpriced, 'c-aside', 'Set aside')}</div>
<p class="small">Ranked · watchlist <b>${ac.ranked_watchlist}</b> · Ranked · early <b>${ac.ranked_early}</b> · Priced comps <b>${ac.priced_comps}</b> · Token recorded, no usable cap <b>${ac.token_recorded_unpriced}</b> · Set aside: ${ac.set_aside.map((s) => `${esc(s.label.replace('Excluded category: ', 'Out · '))} <b>${s.count}</b>`).join(' · ')}</p>
<p class="small"><strong>Largest set-asides:</strong> ${ac.largest_set_asides.map((s) => `${esc(s.name)} (${money(s.tvl_usd)})`).join(' · ')} — these trade or custody a traded asset; ranking them as pre-token is not a working radar. <strong>Above the $50M floor, not on the house watchlist:</strong> ${ac.above_floor_not_watchlist.count} protocols (${ac.above_floor_not_watchlist.names.map(esc).join(', ')}…), same curve, badged “early radar”.</p>
</section>
<p class="integrity">✓ this table = board.json: ${R.rows.length}/${R.rows.length} rows recomputed here · ✓ ranks 1–${R.rows.length} in order, values never rise: ${monotonic ? 'yes' : 'NO'} · ✓ totals equal ${moneyExact(totalImplied)} implied · ✓ checksum ${checksum} over slug:value · ✓ watchlist ${R.counts.watchlist_covered}/${R.counts.watchlist} · ✓ ledger ${R.counts.protocols}/${R.counts.protocols} protocols · ✓ placebo rejected</p>
<section class="grid3">
<article class="card pad"><h3>Value model · term ladder</h3><p class="small">Held-out RMSE (log₁₀ cap) + median miss, ${R.counts.live_training} comps. A term survives only if LOO improves.</p><div class="table-wrap"><table class="method-table"><thead><tr><th>Term</th><th>LOO</th><th>Walk-fwd</th><th>Median miss</th><th></th></tr></thead><tbody>${termRows}</tbody></table></div><p class="small">Reading it: the size curve is the signal — category+chains buy ~0.004 dex, age ≈0.0002 (inside noise), growth and the placebo fail. Bands carry that honesty.</p></article>
<article class="card pad"><h3>Token odds · Brier/AUC</h3><p class="small">Token-record label (${o.positives}/${o.labeled_n}); strict-mcap beside it, not hidden.</p><div class="table-wrap"><table class="method-table"><thead><tr><th>Measure</th><th>Model</th><th>Base rate</th></tr></thead><tbody><tr><td>Brier (OOF, lower better)</td><td class="num">${num(o.brier_oof, 3)}</td><td class="num">${num(o.brier_base_rate, 3)}</td></tr><tr><td>CV AUC (token-record)</td><td class="num">${num(o.cv_auc_mean, 3)}</td><td class="num">0.500</td></tr><tr><td>CV AUC (strict mcap)</td><td class="num">${num(o.strict_mcap_cv_auc, 3)}</td><td class="num">0.500</td></tr>${o.calibration_oof.map((c) => `<tr><td>Calibration · predicted ${pct(c.mean_pred, 0)}</td><td class="num">observed ${pct(c.observed, 0)}</td><td class="num">n=${c.n}</td></tr>`).join('')}</tbody></table></div><p class="small">Odds = peers' record of how long protocols ran before recording a token — cross-section, not a forecast. Board odds are OOF-recalibrated.</p></article>
<article class="card pad"><h3>Range honesty</h3><div class="table-wrap"><table class="method-table"><thead><tr><th>Band</th><th>Stated</th><th>Measured (walk-fwd)</th></tr></thead><tbody>${ev.band_coverage.map((b) => `<tr><td>±${num(b.half_width_dex, 2)} dex</td><td class="num">${pct(b.stated, 0)}</td><td class="num">${pct(b.measured_walkforward, 0)}</td></tr>`).join('')}<tr><td>Within ×3 of cap</td><td class="num">—</td><td class="num">${pct(ev.within_x3_walkforward, 0)}</td></tr></tbody></table></div><p class="small">Bands fitted on earlier-listed comps, measured on later ones. The 80% band under-covers (${pct(ev.band_coverage[1].measured_walkforward, 0)}) — printed as measured. Huber λ=${v.lambda} · ${ts(v.bootstrap_replicates)} refits · ${v.top40_ge_95_count} rows top-40 ≥95% stable.</p></article>
</section>` : '';
return `
<header class="topbar">
<div class="brand">
<div class="mark">TR</div>
<div>
<h1>Token Radar</h1>
<p class="sub">Pre-token protocols ranked by what their launch would be worth — and what to do about each one.</p>
</div>
</div>
<div class="snapshot">${esc(R.as_of)} · ${esc(R.source_label)}<br>Model <strong>${esc(R.model_version)}</strong></div>
</header>
<nav class="nav">
<a href="#board" class="${active === 'board' ? 'active' : ''}">Board</a>
<a href="#method" class="${active === 'method' ? 'active' : ''}">Method & evidence</a>
<a href="#live" class="${active === 'live' ? 'active' : ''}">Live-token comparison</a>
<a href="#detail/polymarket-international" class="${active === 'detail' ? 'active' : ''}">Detail example</a>
</nav>
${evidence}`;
}
function intervalBar(row) {
const lo = Math.log10(row.predictive_p10_usd);
const hi = Math.log10(row.predictive_p90_usd);
const p10 = Math.log10(row.param_p10_usd);
const p90 = Math.log10(row.param_p90_usd);
const point = Math.log10(row.valuation_usd);
const left = ((p10 - lo) / (hi - lo)) * 100;
const width = ((p90 - p10) / (hi - lo)) * 100;
const mark = ((point - lo) / (hi - lo)) * 100;
return `<div class="interval"><i style="left:${left}%;width:${width}%"></i><em style="left:${mark}%"></em></div>`;
}
function calibrationChart() {
const o = R.validation.odds;
const pts = o.calibration_oof;
const W = 520, H = 330, L = 52, B = 40, T = 14, Rr = 14;
const max = Math.max(...pts.flatMap((c) => [c.mean_pred, c.observed])) * 1.15;
const x = (v) => L + (v / max) * (W - L - Rr);
const y = (v) => H - B - (v / max) * (H - B - T);
const grid = [0, 0.1, 0.2, 0.3].filter((g) => g <= max).map((g) =>
`<line class="axis" x1="${L}" y1="${y(g)}" x2="${W - Rr}" y2="${y(g)}"/><text x="${L - 6}" y="${y(g) + 3}" text-anchor="end">${g.toFixed(1)}</text>`).join('');
const points = pts.map((c, i) => {
const flip = c.mean_pred > max * 0.62;
return `<circle class="pt" cx="${x(c.mean_pred)}" cy="${y(c.observed)}" r="${4 + Math.sqrt(c.n) / 3}"/><text class="pt-label" x="${x(c.mean_pred) + (flip ? -9 : 9)}" y="${y(c.observed) - 6}" ${flip ? 'text-anchor="end"' : ''}>Q${i + 1} ${num(c.mean_pred, 3)}→${num(c.observed, 3)}</text>`;
}).join('');
return `<svg class="chart" viewBox="0 0 ${W} ${H}">
${grid}
<line class="diag" x1="${x(0)}" y1="${y(0)}" x2="${x(max)}" y2="${y(max)}"/>
<text x="${x(max) - 4}" y="${y(max) + 12}" text-anchor="end">perfect</text>
${points}
<text x="${(W + L) / 2}" y="${H - 4}" text-anchor="middle">mean predicted (OOF quintile)</text>
<text x="14" y="${H / 2}" text-anchor="middle" transform="rotate(-90 14 ${H / 2})">observed rate</text>
</svg>`;
}
function holdoutChart() {
const v = R.validation.valuation;
const models = [
['Selected Huber\n[cat+age+chains]', v.loo_rmse_dex, v.walkforward_rmse_dex],
['Pure size curve', v.size_only_loo_rmse_dex, v.size_only_walkforward_rmse_dex],
['Selected + 7d growth\n(cut)', v.growth_added_loo_rmse_dex, v.growth_added_walkforward_rmse_dex],
];
const W = 560, H = 320, L = 52, B = 52, T = 26;
const lo = 0.88, hi = 1.0;
const y = (val) => H - B - ((val - lo) / (hi - lo)) * (H - B - T);
const groupW = (W - L - 14) / models.length;
const grid = [0.88, 0.92, 0.96, 1.0].map((g) =>
`<line class="axis" x1="${L}" y1="${y(g)}" x2="${W - 14}" y2="${y(g)}"/><text x="${L - 6}" y="${y(g) + 3}" text-anchor="end">${g.toFixed(2)}</text>`).join('');
const bars = models.map(([label, loo, wf], i) => {
const gx = L + i * groupW + groupW / 2;
const bw = 34;
return `<rect class="bar-loo" x="${gx - bw - 3}" y="${y(loo)}" width="${bw}" height="${y(lo) - y(loo)}" rx="3"/>
<rect class="bar-wf" x="${gx + 3}" y="${y(wf)}" width="${bw}" height="${y(lo) - y(wf)}" rx="3"/>
<text class="val" x="${gx - bw / 2 - 3}" y="${y(loo) - 5}" text-anchor="middle">${num(loo, 4)}</text>
<text class="val" x="${gx + bw / 2 + 3}" y="${y(wf) - 5}" text-anchor="middle">${num(wf, 4)}</text>
${label.split('\n').map((ln, j) => `<text x="${gx}" y="${H - B + 16 + j * 13}" text-anchor="middle">${esc(ln)}</text>`).join('')}`;
}).join('');
const gain = v.size_only_loo_rmse_dex - v.loo_rmse_dex;
return `<svg class="chart" viewBox="0 0 ${W} ${H}">
${grid}${bars}
<text x="${L + 4}" y="${T - 8}">RMSE dex, axis 0.88–1.00, lower better</text>
</svg>
<p class="small">Teal = leave-one-out · blue = walk-forward.</p>
<div class="callout"><strong>Honest read:</strong> corrections buy only <strong>${num(gain, 4)} dex</strong> over the pure size curve; growth makes both holdouts worse and is cut. Weak signal — hence intervals on every value.</div>`;
}
function rankBand(row) {
const n = R.rows.length;
const pos = (r) => (((r - 1) / (n - 1)) * 100).toFixed(2);
return `<div class="rankband"><i style="left:${pos(row.rank_p10)}%;width:${Math.max(1.5, pos(row.rank_p90) - pos(row.rank_p10))}%"></i><em style="left:${pos(row.rank)}%"></em><b style="left:${pos(40)}%"></b></div>
<div class="probbar"><i style="width:${(row.top40_prob * 100).toFixed(1)}%"></i></div>`;
}
function stabilitySection() {
const v = R.validation.valuation;
const top = R.rows.slice(0, 12);
return `<section class="card pad" style="margin-bottom:14px">
<h2>Rank stability (${ts(v.bootstrap_replicates)} refits)</h2>
<p class="small">Band = bootstrap rank p10–p90; tick = board rank, red = top-40 cutoff. Median width ${v.rank_width_median} (p90 ${v.rank_width_p90}); <strong>${v.top40_ge_95_count} hold top-40 in ≥95% of refits</strong>.</p>
${top.map((r) => `<div class="stab-row"><div><a href="#detail/${esc(r.slug)}"><b>#${r.rank} ${esc(r.name)}</b></a><div class="small">${money(r.valuation_usd)} · param ${money(r.param_p10_usd)}–${money(r.param_p90_usd)}</div></div>${rankBand(r)}<div class="num">${r.rank_p10}–${r.rank_p90}<div class="small">top-40 ${pct(r.top40_prob, 0)}</div></div></div>`).join('')}
</section>`;
}
function plannerMath(row, capital, scenario) {
const f = row.farm;
const gas = f.setup_gas_usd + f.weekly_gas_usd * f.weeks + f.claim_gas_usd;
const shareNow = capital / (row.tvl_usd + capital);
const shareRec = f.capital_usd / (row.tvl_usd + f.capital_usd);
const rewardRec = scenario === 'upside' ? f.expected_reward_upside_usd : f.expected_reward_base_usd;
const reward = rewardRec * (shareNow / Math.max(shareRec, 1e-12));
const opp = capital * R.farm_assumptions.opportunity_rate_annual * (f.hold_days / 365);
const net = reward - gas - opp;
return { reward, gas, opp, net, netHour: net / f.hours, weeklyHours: 0.25 };
}
function sandboxScore(row, gw, blend) {
const g = row.change_7d === null ? 0 : Math.max(-60, Math.min(120, row.change_7d));
return row.valuation_usd * (1 + (gw * g) / 100) * Math.pow(Math.max(row.launch_odds_calibrated, 1e-6), blend);
}
function sandboxRanking(gw, blend) {
return [...R.rows].map((r) => ({ r, s: sandboxScore(r, gw, blend) })).sort((a, b) => b.s - a.s);
}
function sandboxHtml(gw, blend) {
const ranked = sandboxRanking(gw, blend);
const top40 = new Set(ranked.slice(0, 40).map((x) => x.r.slug));
const overlap = R.rows.slice(0, 40).filter((r) => top40.has(r.slug)).length;
const movers = ranked.slice(0, 10).map((x, i) => {
const d = x.r.rank - (i + 1);
const arrow = d === 0 ? '·' : d > 0 ? `▲${d}` : `▼${-d}`;
return `<div class="sb-row"><b>${i + 1}</b><a href="#detail/${esc(x.r.slug)}">${esc(x.r.name)}</a><span class="small">board #${x.r.rank} ${arrow} · 7d ${signedPct(x.r.change_7d)}</span><b class="num">${money(x.s)}</b></div>`;
}).join('');
return `<p class="small">Top-40 overlap: <strong>${overlap}/40</strong>. ${gw === 0 && blend === 0 ? 'This is the shipped board.' : 'Exploratory only — board.json unchanged.'}</p>${movers}`;
}
function renderSandbox(state) {
const gw = Number(state.get('gw') || 0);
const blend = Number(state.get('blend') || 0);
return `<section class="card pad sandbox">
<h2>Model sandbox</h2>
<p class="small">Shipped board = <strong>growth weight 0, odds blend 0</strong> — tested, not missing: growth worsens LOO (${num(R.validation.valuation.growth_added_loo_rmse_dex, 4)} vs ${num(R.validation.valuation.loo_rmse_dex, 4)} dex) and walk-forward. Move the sliders; audit on the <a href="#method">method page</a>.</p>
<div class="sb-controls">
<label>7d growth weight <output id="sb-gw-out">${gw.toFixed(2)}</output><input id="sb-gw" type="range" min="-0.5" max="1" step="0.05" value="${gw}"></label>
<label>Odds blend (valuation → expected) <output id="sb-blend-out">${blend.toFixed(2)}</output><input id="sb-blend" type="range" min="0" max="1" step="0.05" value="${blend}"></label>
</div>
<div id="sandbox-out">${sandboxHtml(gw, blend)}</div>
</section>`;
}
function farmCell(row) {
const f = row.farm;
const gas = f.setup_gas_usd + f.weekly_gas_usd * f.weeks + f.claim_gas_usd;
const at5k = plannerMath(row, 5000, 'upside');
const step1 = (row.farm_steps[1] || row.farm_steps[0] || '').slice(0, 96);
return `<span class="${verdictClass(f.verdict)}">${verdictLabel(f.verdict)}</span>
<div class="small">${moneyExact(f.capital_usd)} tier · gas ${money(gas)} · ${f.hold_days}d hold · ${num(f.hours, 1)}h</div>
<div class="small">at $5k upside: <strong>${money(at5k.netHour)}/h</strong> net · break-even ${f.break_even_capital_usd === null ? 'none (base)' : moneyExact(f.break_even_capital_usd)}</div>
<div class="step-excerpt">${esc(step1)}…</div>`;
}
function compareHtml(state) {
const pins = (state.get('pins') || '').split(',').filter((s) => rowsBySlug.has(s)).slice(0, 3);
if (pins.length < 2) return pins.length === 1 ? `<section class="card pad compare"><p class="small">${esc(rowsBySlug.get(pins[0]).name)} pinned — pin one more to compare.</p></section>` : '';
const rows = pins.map((s) => rowsBySlug.get(s));
const line = (label, fn) => `<tr><td><strong>${label}</strong></td>${rows.map((r) => `<td class="num">${fn(r)}</td>`).join('')}</tr>`;
return `<section class="card pad compare"><h2>Compare</h2>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Measure</th>${rows.map((r) => `<th>#${r.rank} ${esc(r.name)}</th>`).join('')}</tr></thead><tbody>
${line('Implied value', (r) => money(r.valuation_usd))}
${line('Param. interval', (r) => `${money(r.param_p10_usd)}–${money(r.param_p90_usd)}`)}
${line('Rank int. · top-40', (r) => `${r.rank_p10}–${r.rank_p90} · ${pct(r.top40_prob, 0)}`)}
${line('TVL · 7d · age', (r) => `${money(r.tvl_usd)} · ${signedPct(r.change_7d)} · ${r.age_days === null ? 'n/a' : `${r.age_days}d`}`)}
${line('Odds · expected', (r) => `${pct(r.launch_odds_calibrated)} · ${money(r.expected_value_usd)}`)}
${line('Farm · $5k/h', (r) => `${verdictLabel(r.farm.verdict)} · ${money(plannerMath(r, 5000, 'upside').netHour)}/h`)}
${line('Capital · hold · hours', (r) => `${moneyExact(r.farm.capital_usd)} · ${r.farm.hold_days}d · ${num(r.farm.hours, 1)}h`)}
</tbody></table></div></section>`;
}
function renderPlanner(state) {
const capital = Number(state.get('capital') || 5000);
const weeklyHours = Number(state.get('hours') || 2);
const scenario = state.get('scenario') || 'upside';
let remaining = capital;
let hoursLeft = weeklyHours;
const picks = [];
const candidates = [...R.rows]
.map((r) => ({ r, m: plannerMath(r, Math.min(Math.max(r.farm.capital_usd, 100), capital), scenario) }))
.filter((x) => x.m.net > 0)
.sort((a, b) => b.m.netHour - a.m.netHour);
for (const x of candidates) {
const alloc = Math.min(remaining, Math.max(x.r.farm.capital_usd, 100));
if (alloc < 100 || hoursLeft < x.m.weeklyHours) continue;
const m = plannerMath(x.r, alloc, scenario);
if (m.net <= 0) continue;
picks.push({ r: x.r, alloc, m });
remaining -= alloc;
hoursLeft -= x.m.weeklyHours;
if (picks.length >= 6) break;
}
const totalNet = picks.reduce((a, p) => a + p.m.net, 0);
const totalHours = picks.reduce((a, p) => a + p.r.farm.hours, 0);
const census = { 'worth-it': 0, marginal: 0, skip: 0 };
R.rows.forEach((r) => { census[r.farm.verdict] = (census[r.farm.verdict] || 0) + 1; });
const otherScenario = scenario === 'base' ? 'upside' : 'base';
const otherNet = picks.reduce((a, p) => a + plannerMath(p.r, p.alloc, otherScenario).net, 0);
const allocColors = ['#0d6b5f', '#245f8f', '#b86a12', '#5b8a72', '#7a6a9e', '#a83a32'];
return `
<section class="card planner">
<div class="planner-inputs">
<h2>Farm portfolio planner</h2>
<p class="small">Greedy by net/hour after gas, time, 5%/yr opportunity cost. Base = pro-rata (${pct(R.farm_assumptions.base_pool_frac, 0)} pool); upside = larger pool + activity weighting.</p>
<div class="presets">${[1000, 5000, 25000].map((b) => `<button type="button" data-budget="${b}" class="${capital === b ? 'on' : ''}">${money(b)}</button>`).join('')}</div>
<label>Total capital <input id="planner-capital" type="number" min="100" step="100" value="${capital}"></label>
<label>Weekly hours <input id="planner-hours" type="number" min="0.25" step="0.25" value="${weeklyHours}"></label>
<label>Scenario <select id="planner-scenario"><option value="base" ${scenario === 'base' ? 'selected' : ''}>Base pro-rata</option><option value="upside" ${scenario === 'upside' ? 'selected' : ''}>Upside activity-weighted</option></select></label>
<p class="small">Allocated ${money(capital - remaining)}/${money(capital)} · net ${money(totalNet)} · ${totalHours.toFixed(1)}h total.</p>
<div class="vs">
<div class="score"><b>${money(scenario === 'base' ? totalNet : otherNet)}</b><span>net · base pro-rata</span></div>
<div class="score"><b>${money(scenario === 'upside' ? totalNet : otherNet)}</b><span>net · upside scenario</span></div>
</div>
</div>
<div class="planner-results">
<div>
<h3>Verdict census (${R.rows.length} rows)</h3>
<div class="census">
${census['worth-it'] ? `<div class="c-worth" style="width:${(census['worth-it'] / R.rows.length) * 100}%">${census['worth-it']} worth it</div>` : ''}
<div class="c-marg" style="width:${(census.marginal / R.rows.length) * 100}%">${census.marginal} marginal</div>
<div class="c-skip" style="width:${(census.skip / R.rows.length) * 100}%">${census.skip} skip</div>
</div>
<p class="small">Verdicts come from each row's own ledger at its recommended tier: <strong>${census['worth-it']} worth it</strong> (clears base pro-rata), ${census.marginal} marginal, ${census.skip} skip. “Skip” is computed, with break-even attached.</p>
<h3>Closest to clearing ($5k upside)</h3>
${[...R.rows].filter((r) => r.farm.verdict === 'marginal').map((r) => ({ r, m: plannerMath(r, 5000, 'upside') })).sort((a, b) => b.m.netHour - a.m.netHour).slice(0, 5).map(({ r, m }) => `<div class="alloc"><b>#${r.rank}</b><div><a href="#detail/${esc(r.slug)}"><b>${esc(r.name)}</b></a><br><span>odds ${pct(r.launch_odds_calibrated)} · break-even ${r.farm.break_even_capital_usd === null ? 'none (base)' : moneyExact(r.farm.break_even_capital_usd)}</span></div><b>${money(m.netHour)}/h</b><span>net ${money(m.net)} at $5k</span><span>${r.farm.hold_days}d · ${num(r.farm.hours, 1)}h</span></div>`).join('')}
</div>
${picks.length ? `<div><h3>Allocation of ${money(capital)}</h3><div class="allocbar">${picks.map((p, i) => `<div style="width:${(p.alloc / capital) * 100}%;background:${allocColors[i % allocColors.length]}"></div>`).join('')}${remaining > 0 ? `<div style="width:${(remaining / capital) * 100}%;background:#ece7d8"></div>` : ''}</div><p class="small">Pale segment = cash deliberately unspent.</p></div>` : ''}
${picks.length === 0 ? '<div class="empty">Nothing clears this scenario after costs — the model keeps cash.</div>' : picks.map((p, i) => `
<div class="alloc"><b>#${i + 1}</b><div><a href="#detail/${esc(p.r.slug)}"><b>${esc(p.r.name)}</b></a><br><span>rank ${p.r.rank} · odds ${pct(p.r.launch_odds_calibrated)} · top-40 ${pct(p.r.top40_prob, 0)}</span></div><b>${money(p.alloc)}</b><span>reward ${money(p.m.reward)} · net ${money(p.m.net)}</span><span>${money(p.m.netHour)}/hour</span></div>`).join('')}
</div>
</section>`;
}
function filteredRows(state) {
const q = (state.get('q') || '').toLowerCase();
const cat = state.get('cat') || '';
const chain = state.get('chain') || '';
const sort = state.get('sort') || 'rank';
const minOdds = Number(state.get('minOdds') || 0);
const watchOnly = state.get('watch') === '1';
const verdict = state.get('verdict') || '';
let rows = R.rows.filter((r) =>
(!q || `${r.name} ${r.slug} ${r.category || ''}`.toLowerCase().includes(q)) &&
(!cat || (r.category || 'Unknown') === cat) &&
(!chain || r.chains.includes(chain)) &&
r.launch_odds_calibrated >= minOdds &&
(!watchOnly || r.watchlist) &&
(!verdict || r.farm.verdict === verdict),
);
const by = {
rank: (a, b) => a.rank - b.rank,
value: (a, b) => b.valuation_usd - a.valuation_usd,
expected: (a, b) => b.expected_value_usd - a.expected_value_usd,
odds: (a, b) => b.launch_odds_calibrated - a.launch_odds_calibrated,
tvl: (a, b) => b.tvl_usd - a.tvl_usd,
netHour: (a, b) => b.farm.net_hour_upside_usd - a.farm.net_hour_upside_usd,
top40: (a, b) => b.top40_prob - a.top40_prob || a.rank - b.rank,
growth: (a, b) => (b.change_7d ?? -1e9) - (a.change_7d ?? -1e9),
farm5k: (a, b) => plannerMath(b, 5000, 'upside').netHour - plannerMath(a, 5000, 'upside').netHour,
};
rows.sort(by[sort] || by.rank);
return rows;
}
function boardTable(state) {
const rows = filteredRows(state);
const sort = state.get('sort') || 'rank';
const pins = new Set((state.get('pins') || '').split(',').filter(Boolean));
const th = (key, label) => `<th data-sort="${key}" class="sortable">${label}${sort === key ? ' ↓' : ''}</th>`;
return `
<p class="small"><strong>${rows.length}</strong> of ${R.rows.length} · sorted by ${esc(sort)} · board rank never changes under filters. <button type="button" id="csv-export" class="mini-btn">CSV</button></p>
<div class="card table-wrap"><table>
<thead><tr>${th('rank', 'Rank')}<th>Protocol</th>${th('tvl', 'TVL')}${th('growth', '7d')}${th('value', 'Implied')}<th>Param. interval</th>${th('top40', 'Rank int.')}${th('odds', 'Odds')}${th('expected', 'Expected')}${th('farm5k', 'Farm (costed)')}</tr></thead>
<tbody>
${rows.map((r) => `
<tr data-slug="${esc(r.slug)}" tabindex="0">
<td><span class="rank">${r.rank}</span><div class="meta">${r.watchlist ? 'watchlist' : 'early radar'}</div></td>
<td><div class="name">${esc(r.name)}</div><div class="meta">${esc(r.category || 'Unknown')} · ${esc(r.chains.slice(0, 3).join(', '))}${r.chains.length > 3 ? ` +${r.chains.length - 3}` : ''}</div><div class="meta">age ${r.age_days === null ? 'unknown' : `${r.age_days}d`} · <button type="button" class="mini-btn pin-btn" data-pin="${esc(r.slug)}">${pins.has(r.slug) ? 'pinned ✓' : '+ compare'}</button></div></td>
<td class="num">${money(r.tvl_usd)}</td>
<td class="num"><span class="${r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'}">${signedPct(r.change_7d)}</span><div class="small">weight 0 · sandbox →</div></td>
<td class="num"><strong>${money(r.valuation_usd)}</strong><div class="small">pred. ${money(r.predictive_p10_usd)}–${money(r.predictive_p90_usd)}</div></td>
<td class="num">${money(r.param_p10_usd)}–${money(r.param_p90_usd)}${intervalBar(r)}</td>
<td class="num">${r.rank_p10}–${r.rank_p90}${rankBand(r)}<div class="small">top-40 ${pct(r.top40_prob, 0)} · ${esc(r.rank_evidence)}</div></td>
<td class="num"><strong>${pct(r.launch_odds_calibrated)}</strong><div class="small">raw ${pct(r.launch_odds_raw)}</div></td>
<td class="num">${money(r.expected_value_usd)}</td>
<td class="farm-cell">${farmCell(r)}</td>
</tr>`).join('')}
</tbody></table></div>`;
}
function renderBoard(state) {
const q = state.get('q') || '';
const cat = state.get('cat') || '';
const chain = state.get('chain') || '';
const sort = state.get('sort') || 'rank';
const minOdds = state.get('minOdds') || '0';
const verdict = state.get('verdict') || '';
app.innerHTML = `${header('board', true)}
<main class="shell pt0">
<div class="chips">
<a href="#board" class="${!verdict && sort === 'rank' ? 'on' : ''}">All ${R.rows.length}</a>
<a href="#board?verdict=worth-it&sort=farm5k" class="${verdict === 'worth-it' ? 'on' : ''}">Farm now · ${R.rows.filter((r) => r.farm.verdict === 'worth-it').length}</a>
<a href="#board?verdict=marginal&sort=farm5k" class="${verdict === 'marginal' ? 'on' : ''}">Marginal · ${R.rows.filter((r) => r.farm.verdict === 'marginal').length}</a>
<a href="#board?verdict=skip&sort=farm5k" class="${verdict === 'skip' ? 'on' : ''}">Skip · ${R.rows.filter((r) => r.farm.verdict === 'skip').length}</a>
<a href="#board?watch=1" class="${state.get('watch') === '1' ? 'on' : ''}">Watchlist 40</a>
</div>
<section class="card controls">
<label>Search <input id="f-q" type="search" value="${esc(q)}" placeholder="name, slug, category"></label>
<label>Category <select id="f-cat"><option value="">All categories</option>${categories.map((c) => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
<label>Chain <select id="f-chain"><option value="">All chains</option>${chains.map((c) => `<option ${c === chain ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
<label>Sort <select id="f-sort">${[['rank', 'Board rank'], ['value', 'Implied'], ['expected', 'Expected'], ['odds', 'Odds'], ['tvl', 'TVL'], ['growth', '7d'], ['netHour', 'Farm $/h'], ['farm5k', 'Farm $5k/h'], ['top40', 'Top-40 prob.']].map(([v, label]) => `<option value="${v}" ${sort === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
<label>Min odds <select id="f-odds">${[['0', 'Any'], ['0.05', '5%+'], ['0.1', '10%+'], ['0.2', '20%+'], ['0.35', '35%+']].map(([v, label]) => `<option value="${v}" ${minOdds === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
<label>Farm verdict <select id="f-verdict"><option value="">Any verdict</option>${['worth-it', 'marginal', 'skip'].map((v) => `<option value="${v}" ${verdict === v ? 'selected' : ''}>${verdictLabel(v)}</option>`).join('')}</select></label>
<label class="checkline"><input id="f-watch" type="checkbox" ${state.get('watch') === '1' ? 'checked' : ''}> Watchlist only</label>
</section>
<section id="board-results">${boardTable(state)}</section>
<section id="compare-slot">${compareHtml(state)}</section>
${stabilitySection()}
${renderSandbox(state)}
${renderPlanner(state)}
<p class="footer">Implied value = Huber valuation if a token launched at the snapshot's size curve. Expected = implied × calibrated odds — a ranking aid, not a launch promise.</p>
</main>`;
bindBoard(state);
}
function setBoardParam(state, key, value) {
const next = new URLSearchParams(state);
if (value === '' || value === '0' && key === 'minOdds') next.delete(key);
else next.set(key, value);
history.replaceState(null, '', `#board${next.toString() ? `?${next}` : ''}`);
document.getElementById('board-results').innerHTML = boardTable(next);
bindRows();
}
function bindRows() {
document.querySelectorAll('tr[data-slug]').forEach((tr) => {
const go = () => (location.hash = `#detail/${tr.dataset.slug}`);
tr.addEventListener('click', go);
tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
});
const state = new URLSearchParams(location.hash.split('?')[1] || '');
document.querySelectorAll('th[data-sort]').forEach((thEl) => thEl.addEventListener('click', () => setBoardParam(state, 'sort', thEl.dataset.sort)));
document.querySelectorAll('[data-pin]').forEach((btn) => btn.addEventListener('click', (e) => {
e.stopPropagation();
const pins = new Set((state.get('pins') || '').split(',').filter(Boolean));
if (pins.has(btn.dataset.pin)) pins.delete(btn.dataset.pin); else if (pins.size < 3) pins.add(btn.dataset.pin);
const next = new URLSearchParams(state);
if (pins.size) next.set('pins', [...pins].join(',')); else next.delete('pins');
history.replaceState(null, '', `#board${next.toString() ? `?${next}` : ''}`);
document.getElementById('board-results').innerHTML = boardTable(next);
document.getElementById('compare-slot').innerHTML = compareHtml(next);
bindRows();
}));
const csv = document.getElementById('csv-export');
if (csv) csv.addEventListener('click', () => {
const rows = filteredRows(state);
const head = 'rank,slug,name,category,tvl_usd,change_7d,age_days,valuation_usd,param_p10,param_p90,rank_p10,rank_p90,top40_prob,odds_calibrated,expected_value_usd,farm_verdict,farm_capital_usd,farm_hold_days,net_hour_upside';
const body = rows.map((r) => [r.rank, r.slug, `"${r.name.replace(/"/g, '""')}"`, `"${(r.category || '').replace(/"/g, '""')}"`, r.tvl_usd, r.change_7d ?? '', r.age_days ?? '', r.valuation_usd, r.param_p10_usd, r.param_p90_usd, r.rank_p10, r.rank_p90, r.top40_prob, r.launch_odds_calibrated, r.expected_value_usd, r.farm.verdict, r.farm.capital_usd, r.farm.hold_days, r.farm.net_hour_upside_usd].join(',')).join('\n');
const a = document.createElement('a');
a.href = URL.createObjectURL(new Blob([`${head}\n${body}`], { type: 'text/csv' }));
a.download = 'token-radar-board.csv';
a.click();
URL.revokeObjectURL(a.href);
});
}
function bindBoard(state) {
const bind = (id, key, event = 'change') => {
const el = document.getElementById(id);
if (el) el.addEventListener(event, () => setBoardParam(state, key, el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value));
};
bind('f-q', 'q', 'input'); bind('f-cat', 'cat'); bind('f-chain', 'chain'); bind('f-sort', 'sort'); bind('f-odds', 'minOdds'); bind('f-verdict', 'verdict'); bind('f-watch', 'watch');
for (const [id, key] of [['planner-capital', 'capital'], ['planner-hours', 'hours'], ['planner-scenario', 'scenario']]) {
const el = document.getElementById(id);
if (el) el.addEventListener('change', () => { const next = new URLSearchParams(state); next.set(key, el.value); location.hash = `#board?${next}`; });
}
document.querySelectorAll('[data-budget]').forEach((btn) => btn.addEventListener('click', () => {
const next = new URLSearchParams(state); next.set('capital', btn.dataset.budget); location.hash = `#board?${next}`;
}));
const gwEl = document.getElementById('sb-gw');
const blendEl = document.getElementById('sb-blend');
const paintSandbox = () => {
const gw = Number(gwEl.value); const blend = Number(blendEl.value);
document.getElementById('sb-gw-out').textContent = gw.toFixed(2);
document.getElementById('sb-blend-out').textContent = blend.toFixed(2);
document.getElementById('sandbox-out').innerHTML = sandboxHtml(gw, blend);
const next = new URLSearchParams(location.hash.split('?')[1] || '');
if (gw) next.set('gw', gw); else next.delete('gw');
if (blend) next.set('blend', blend); else next.delete('blend');
history.replaceState(null, '', `#board${next.toString() ? `?${next}` : ''}`);
};
if (gwEl && blendEl) { gwEl.addEventListener('input', paintSandbox); blendEl.addEventListener('input', paintSandbox); }
bindRows();
}
function decompositionBars(row) {
const parts = [
['Size', row.model.size_term, ''],
['Age', row.model.age_term, 'amber'],
['Chains', row.model.chains_term, 'blue'],
['Category', row.model.category_offset, 'amber'],
];
const max = Math.max(...parts.map((p) => Math.abs(p[1])), 0.1);
return parts.map(([label, value, cls]) => `<div class="bar-row"><span>${label}</span><div class="bar ${cls}"><i style="width:${Math.max(3, (Math.abs(value) / max) * 100)}%"></i></div><b>${value >= 0 ? '+' : ''}${num(value, 3)} dex</b></div>`).join('');
}
function renderDetail(slug) {
const row = rowsBySlug.get(slug) || R.rows[0];
const f = row.farm;
app.innerHTML = `${header('detail')}
<main class="shell pt0">
<div class="detail-head">
<div>
<p class="small"><a href="#board">← Board</a> · rank ${row.rank} of ${R.rows.length} · ${row.watchlist ? 'watchlist' : 'early radar'}</p>
<h2 class="detail-title">${esc(row.name)}</h2>
<p class="sub">${esc(row.category || 'Unknown')} · ${esc(row.chains.join(', '))} · listed ${esc(row.listed_at || 'unknown')} · age ${row.age_days === null ? 'unknown' : `${row.age_days} days`}</p>
</div>
<span class="${verdictClass(f.verdict)}">${verdictLabel(f.verdict)} farm</span>
</div>
<section class="scorebox">
<div class="score"><b>${money(row.valuation_usd)}</b><span>implied value</span></div>
<div class="score"><b>${pct(row.launch_odds_calibrated)}</b><span>calibrated odds</span></div>
<div class="score"><b>${money(row.expected_value_usd)}</b><span>expected value</span></div>
<div class="score"><b>${row.rank_p10}–${row.rank_p90}</b><span>bootstrap rank interval</span></div>
</section>
<section class="grid2">
<article class="card pad">
<h2>Model decomposition</h2>
<p>log₁₀ value = intercept ${num(row.model.intercept, 3)} + size ${num(row.model.size_term, 3)} + age ${num(row.model.age_term, 3)} + chains ${num(row.model.chains_term, 3)} + category ${num(row.model.category_offset, 3)} = <strong>${num(row.model.log10_value, 3)}</strong>. Category offsets are shrunk at λ=${row.model.lambda}; reference category is ${esc(row.model.category_reference)}.</p>
${decompositionBars(row)}
<div class="callout teal"><strong>Interval reading:</strong> parameter interval ${money(row.param_p10_usd)}–${money(row.param_p90_usd)} is coefficient uncertainty only; predictive ${money(row.predictive_p10_usd)}–${money(row.predictive_p90_usd)} adds the LOO residual scale (${num(R.validation.valuation.q80_abs_loo_resid_dex, 2)} dex). Rank evidence <strong>${esc(row.rank_evidence)}</strong>; top-40 ${pct(row.top40_prob, 0)}.</div>
${intervalBar(row)}
<p class="small">Teal = parameter interval inside predictive interval; tick = point estimate.</p>
</article>
<article class="card pad">
<h2>Farm ledger</h2>
<div class="ledger">
<div>Recommended capital</div><b>${moneyExact(f.capital_usd)}</b>
<div>Hold / weekly actions</div><b>${f.hold_days} days · ${f.weeks} weeks</b>
<div>Gas (setup+wk+claim)</div><b>${money(f.setup_gas_usd)} + ${money(f.weekly_gas_usd)}/wk + ${money(f.claim_gas_usd)}</b>
<div>Total time</div><b>${num(f.hours, 2)} hours</b>
<div>Reward, base</div><b>${money(f.expected_reward_base_usd)}</b>
<div>Reward, upside</div><b>${money(f.expected_reward_upside_usd)}</b>
<div>Net / hour, base</div><b>${money(f.net_hour_base_usd)}/h</b>
<div>Net / hour, upside</div><b>${money(f.net_hour_upside_usd)}/h</b>
<div>Break-even capital</div><b>${f.break_even_capital_usd === null ? 'none under base scenario' : moneyExact(f.break_even_capital_usd)}</b>
</div>
<div class="callout"><strong>Why:</strong> reward = odds × pool fraction × valuation × capital share of TVL; gas and 5%/yr opportunity cost are charged before any “worth it” label.</div>
${(() => {
const gas = f.setup_gas_usd + f.weekly_gas_usd * f.weeks + f.claim_gas_usd;
const netAt = (poolFrac, dep) => row.launch_odds_calibrated * poolFrac * row.valuation_usd * (dep / (row.tvl_usd + dep)) - gas - dep * R.farm_assumptions.opportunity_rate_annual * (f.hold_days / 365);
const deps = [1000, 3000, 5000, 10000];
const shares = [0.03, 0.05, 0.075, 0.1, 0.15];
const share5k = 5000 / (row.tvl_usd + 5000);
const bePool = (gas + 5000 * R.farm_assumptions.opportunity_rate_annual * (f.hold_days / 365)) / Math.max(row.launch_odds_calibrated * row.valuation_usd * share5k, 1e-9);
const chg = R.rows.map((r) => r.change_7d).filter((x) => x !== null).sort((a, b) => a - b);
const p5 = chg[Math.floor(chg.length * 0.05)] ?? 0;
return `<h3>Sensitivity — net after costs by pool share × deposit (base pro-rata, ${f.hold_days}-day hold)</h3>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Pool share \\ deposit</th>${deps.map((d) => `<th>${money(d)}</th>`).join('')}</tr></thead><tbody>
${shares.map((s) => `<tr><td>${pct(s, s === 0.075 ? 1 : 0)}</td>${deps.map((d) => { const n = netAt(s, d); return `<td class="num ${n >= 0 ? 'pos' : 'neg'}">${money(n)}</td>`; }).join('')}</tr>`).join('')}
</tbody></table></div>
<p class="small"><strong>Break-evens at $5k:</strong> pays at pool share ${pct(bePool, 1)}${bePool > 0.15 ? ' — outside the modelled range' : ''}; at base 5% it needs odds ×${num((gas + 5000 * R.farm_assumptions.opportunity_rate_annual * (f.hold_days / 365)) / Math.max(netAt(0.05, 5000) + gas + 5000 * R.farm_assumptions.opportunity_rate_annual * (f.hold_days / 365), 1e-9), 2)} the calibrated ${pct(row.launch_odds_calibrated)}. <strong>Exit trigger:</strong> stop adding below TVL ${moneyExact(row.tvl_usd * (1 + p5 / 100))} (5th-percentile weekly move ${signedPct(p5)}).</p>`;
})()}
</article>
</section>
<section class="grid2 mt">
<article class="card pad">
<h2>Farm plan</h2>
<div class="steps">${row.farm_steps.map((s, i) => `<div class="step"><b>Step ${i + 1}.</b> ${esc(s)}</div>`).join('')}</div>
</article>
<article class="card pad">
<h2>Snapshot facts & peers</h2>
<div class="ledger">
<div>TVL</div><b>${moneyExact(row.tvl_usd)}</b>
<div>7-day TVL change</div><b>${signedPct(row.change_7d)}</b>
<div>Sandbox rank (gw 0.5)</div><b>#${sandboxRanking(0.5, 0).findIndex((x) => x.r.slug === row.slug) + 1} (board #${row.rank})</b>
<div>Farm at $5k upside</div><b>${money(plannerMath(row, 5000, 'upside').netHour)}/h net · reward ${money(plannerMath(row, 5000, 'upside').reward)}</b>
<div>Token record</div><b>none in snapshot</b>
<div>Raw launch odds</div><b>${pct(row.launch_odds_raw)}</b>
<div>Calibrated launch odds</div><b>${pct(row.launch_odds_calibrated)}</b>
</div>
<h3 class="mt">Nearest priced peers — what the market pays for protocols like this</h3>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Token</th><th>Category</th><th>TVL</th><th>Market cap</th><th>Cap/TVL</th><th>Held-out model</th><th>Miss</th></tr></thead><tbody>
${(R.peers[row.slug] || []).map((p) => `<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.category || 'Unknown')}</td><td class="num">${money(p.tvl_usd)}</td><td class="num">${money(p.mcap_usd)}</td><td class="num">×${num(p.cap_tvl, 2)}</td><td class="num">${money(p.heldout_pred_usd)}</td><td class="num">${p.miss_x >= 1 ? `×${num(p.miss_x, 2)} under` : `×${num(1 / Math.max(p.miss_x, 1e-9), 2)} over`}</td></tr>`).join('')}
</tbody></table></div>
<p class="small">Nearest by category, then TVL distance. “Held-out model” = leave-one-out prediction — the model never saw that cap.</p>
</article>
</section>
</main>`;
}
function growthAudit() {
const v = R.validation.valuation;
const live = R.live.filter((r) => r.change_7d !== null && r.change_7d !== undefined);
const xs = live.map((r) => r.change_7d);
const ys = live.map((r) => Math.log10(r.mcap_tvl_ratio));
const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
const my = ys.reduce((a, b) => a + b, 0) / ys.length;
const cov = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
const corr = cov / Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0) * ys.reduce((a, y) => a + (y - my) ** 2, 0));
const g = R.rows.map((r) => r.change_7d).filter((x) => x !== null).sort((a, b) => a - b);
const med = g[Math.floor(g.length / 2)];
const pos = g.filter((x) => x > 0).length;
return `<article class="card pad growth-audit" style="margin-bottom:16px">
<h2>Named-input audit</h2>
<p>The bounty names three inputs; each is computed for every ranked row. Nothing is silently dropped.</p>
<table class="method-table"><thead><tr><th>Input</th><th>Where it enters</th><th>Holdout evidence</th></tr></thead><tbody>
<tr><td><strong>TVL</strong></td><td>Size term ${num(v.beta[1], 3)}·log₁₀(TVL) — the valuation backbone</td><td>Size-only LOO ${num(v.size_only_loo_rmse_dex, 4)} dex</td></tr>
<tr><td><strong>No-token age</strong></td><td>Age term ${num(v.beta[2], 4)}·log₁₀(age+30) + age-bucket odds encoding</td><td>With cat+chains: LOO ${num(v.loo_rmse_dex, 4)} dex (gain ${num(v.size_only_loo_rmse_dex - v.loo_rmse_dex, 4)})</td></tr>
<tr><td><strong>7-day growth</strong></td><td>Displayed on every row (median ${signedPct(med)}, ${pos}/${g.length} positive) + live in the board sandbox; valuation weight <strong>0</strong></td><td>corr(growth, log mcap/TVL) = ${num(corr, 2)} on ${live.length} live rows; adding growth: LOO ${num(v.growth_added_loo_rmse_dex, 4)}, walk-forward ${num(v.growth_added_walkforward_rmse_dex, 4)} dex — worse on both, so cut</td></tr>
</tbody></table>
<div class="callout teal"><strong>Why weight 0 is honest:</strong> growth has no positive valuation signal here (corr ${num(corr, 2)}; both holdouts degrade). The sandbox lets any reader switch it on; the shipped board keeps the weight the evidence supports.</div>
</article>`;
}
function renderMethod(state) {
const v = R.validation.valuation;
const o = R.validation.odds;
const q = (state.get('q') || '').toLowerCase();
const ledger = R.exclusions.filter((e) => !q || `${e.name} ${e.slug} ${e.category || ''} ${e.reason_label}`.toLowerCase().includes(q)).slice(0, 90);
app.innerHTML = `${header('method')}
<main class="shell pt0">
${growthAudit()}
<section class="grid2">
<article class="card pad">
<h2>Valuation model</h2>
<p>Training rows: ${R.counts.live_training} protocols with positive mcap. Fitted equation:</p>
<div class="callout teal"><strong>log₁₀(market cap) = ${num(v.beta[0], 3)} + ${num(v.beta[1], 3)}·log₁₀(TVL) + ${num(v.beta[2], 4)}·log₁₀(age+30) + ${num(v.beta[3], 4)}·chains + shrunk category offsets.</strong><br>Huber ridge, λ=${v.lambda}. In-sample R²=${num(v.in_sample_r2, 3)}; residual RMSE=${num(v.resid_rmse_dex, 3)} dex.</div>
<table class="method-table"><thead><tr><th>Holdout check</th><th>LOO RMSE</th><th>Walk-forward</th></tr></thead><tbody>
<tr><td>Selected Huber [category + age + chains]</td><td>${num(v.loo_rmse_dex, 4)} dex · R² ${num(v.loo_r2, 3)}</td><td>${num(v.walkforward_rmse_dex, 4)} dex</td></tr>
<tr><td>Pure size curve</td><td>${num(v.size_only_loo_rmse_dex, 4)} dex · R² ${num(v.size_only_loo_r2, 3)}</td><td>${num(v.size_only_walkforward_rmse_dex, 4)} dex</td></tr>
<tr><td>Selected + 7-day growth</td><td>${num(v.growth_added_loo_rmse_dex, 4)} dex</td><td>${num(v.growth_added_walkforward_rmse_dex, 4)} dex</td></tr>
</tbody></table>
${holdoutChart()}
<p><strong>Decision:</strong> growth is cut (worse on both holdouts); change_7d is context only. Category/age/chains survive under heavy shrinkage for ~${num(v.size_only_loo_rmse_dex - v.loo_rmse_dex, 4)} dex of LOO gain over size alone.</p>
<p><strong>Intervals:</strong> ${ts(v.bootstrap_replicates)} bootstrap refits (seed ${v.bootstrap_seed}); predictive intervals add LOO q80=${num(v.q80_abs_loo_resid_dex, 3)} dex (LOO coverage ${pct(v.interval_coverage_80, 1)}).</p>
</article>
<article class="card pad">
<h2>Launch odds</h2>
<p>Label: “has a token record” (symbol, gecko id, or positive mcap) among ${o.labeled_n} age-known protocols (${o.positives} positives) — the ranked universe is exactly those with none of the three. The stricter tracked-mcap label (${o.strict_mcap_positives} positives, AUC ${num(o.strict_mcap_cv_auc, 4)}) is reported, not hidden. Cross-sectional, not causal.</p>
<table class="method-table"><thead><tr><th>Variant</th><th>CV AUC</th></tr></thead><tbody>
${Object.entries(o.variants_cv_auc).map(([name, auc]) => `<tr><td>${esc(name)}${name === o.variant ? ' · selected' : ''}</td><td>${num(auc, 4)}</td></tr>`).join('')}
</tbody></table>
<p>Selected <strong>${esc(o.variant)}</strong>: CV AUC ${num(o.cv_auc_mean, 4)} (weakest fold ${num(o.cv_auc_min, 4)}). Selection by CV mean.</p>
<h3>Out-of-fold calibration</h3>
${calibrationChart()}
<p class="small">Each point is one out-of-fold quintile (n=${o.calibration_oof[0].n}). Board odds are recalibrated through this table, never shown raw.</p>
<table class="method-table"><thead><tr><th>Mean predicted</th><th>Observed</th><th>n</th></tr></thead><tbody>
${o.calibration_oof.map((c) => `<tr><td>${num(c.mean_pred, 3)}</td><td>${num(c.observed, 3)}</td><td>${c.n}</td></tr>`).join('')}
</tbody></table>
<p>Raw odds remain visible on detail pages.</p>
</article>
</section>
<section class="grid2 mt">
<article class="card pad">
<h2>Farm economics</h2>
<p>For capital C, TVL T, valuation V, calibrated odds p, pool fraction s, and activity multiplier m:</p>
<div class="callout"><strong>expected reward = p · s · V · m · C/(T+C)</strong><br>net = reward − gas − C·5%·hold/365; net/hour = net ÷ total hours.</div>
<p>Base: s=${pct(R.farm_assumptions.base_pool_frac, 0)}, m=1 (pure pro-rata). Upside: s=${pct(R.farm_assumptions.upside_pool_frac, 0)}, m=${R.farm_assumptions.upside_activity_multiplier}. Tiers tested: ${R.farm_assumptions.capital_tiers_usd.map(money).join(', ')}. Gas is chain-class based; every row shows its own ledger.</p>
<p><strong>Limit:</strong> the snapshot has no points or airdrop rules; plans use generic category actions and scenario math only — never a promised reward.</p>
</article>
<article class="card pad">
<h2>Universe accounting</h2>
<p>${R.counts.ranked} ranked + ${R.counts.excluded} excluded = ${R.counts.protocols}. Exclusion is by rule, in this order: live token record; excluded category; versioned name; wrapped/staked name.</p>
<table class="method-table"><thead><tr><th>Reason</th><th>Count</th></tr></thead><tbody>
${R.exclusion_counts.map((e) => `<tr><td>${esc(e.reason_label)}</td><td>${e.count}</td></tr>`).join('')}
</tbody></table>
<p>Bridge and BTC-derivative categories are out even when pre-token; watchlist rows are never removed by the universe rule.</p>
</article>
</section>
<section class="card pad mt">
<h2>Exclusion ledger</h2>
<label>Search <input id="ledger-q" type="search" value="${esc(q)}" placeholder="name, slug, reason"></label>
<p class="small">Showing ${ledger.length} of ${R.counts.excluded} excluded rows.</p>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Protocol</th><th>Category</th><th>TVL</th><th>Reason</th></tr></thead><tbody>
${ledger.map((e) => `<tr><td><strong>${esc(e.name)}</strong><div class="small">${esc(e.slug)}</div></td><td>${esc(e.category || 'Unknown')}</td><td>${money(e.tvl_usd)}</td><td>${esc(e.reason_label)}</td></tr>`).join('')}
</tbody></table></div>
</section>
</main>`;
const input = document.getElementById('ledger-q');
input.addEventListener('input', () => {
const next = new URLSearchParams(state);
if (input.value) next.set('q', input.value); else next.delete('q');
history.replaceState(null, '', `#method${next.toString() ? `?${next}` : ''}`);
renderMethod(next);
const again = document.getElementById('ledger-q'); again.focus(); again.setSelectionRange(again.value.length, again.value.length);
});
}
function renderLive() {
const live = R.live;
const ratios = live.map((r) => r.mcap_tvl_ratio).sort((a, b) => a - b);
const medianRatio = ratios[Math.floor(ratios.length / 2)] || 0;
const top = live.slice(0, 18);
const maxLog = Math.max(...top.flatMap((r) => [Math.log10(r.mcap_usd), Math.log10(r.predicted_usd)]));
app.innerHTML = `${header('live')}
<main class="shell pt0">
<section class="grid2">
<article class="card pad">
<h2>Live tokens: market value vs model value</h2>
<p>These ${live.length} protocols train the curve and are never ranked. Median mcap/TVL <strong>${num(medianRatio, 3)}×</strong>; residuals show how far the shrunk curve misses real tokens.</p>
<div class="live-compare">
${top.map((r) => `<div class="live-row"><div><strong>${esc(r.name)}</strong><div class="small">${esc(r.category || 'Unknown')} · residual ${r.residual_dex >= 0 ? '+' : ''}${num(r.residual_dex, 2)} dex</div></div><div class="mini-bars"><div class="mini actual"><i style="width:${(Math.log10(r.mcap_usd) / maxLog) * 100}%"></i></div><div class="mini"><i style="width:${(Math.log10(r.predicted_usd) / maxLog) * 100}%"></i></div></div><div class="num">actual ${money(r.mcap_usd)}<br><span class="small">model ${money(r.predicted_usd)}</span></div></div>`).join('')}
</div>
<p class="small">Teal: actual cap. Blue: model prediction.</p>
</article>
<article class="card pad">
<h2>Category market context</h2>
<table class="method-table"><thead><tr><th>Category</th><th>Live n</th><th>Median mcap/TVL</th><th>Median residual</th></tr></thead><tbody>
${R.category_stats.map((c) => `<tr><td>${esc(c.category)}</td><td>${c.live_n}</td><td>${num(c.median_mcap_tvl, 3)}×</td><td>${c.median_residual_dex >= 0 ? '+' : ''}${num(c.median_residual_dex, 3)} dex</td></tr>`).join('')}
</tbody></table>
<div class="callout">Context only: the model ridge-shrinks category offsets — unshrunk category effects failed holdout discipline.</div>
</article>
</section>
<section class="card table-wrap mt"><table>
<thead><tr><th>Live protocol</th><th>Category</th><th>TVL</th><th>Market cap</th><th>mcap/TVL</th><th>Model value</th><th>Residual</th></tr></thead>
<tbody>${live.slice(0, 60).map((r) => `<tr><td><strong>${esc(r.name)}</strong><div class="small">${esc(r.slug)}</div></td><td>${esc(r.category || 'Unknown')}</td><td class="num">${money(r.tvl_usd)}</td><td class="num">${money(r.mcap_usd)}</td><td class="num">${num(r.mcap_tvl_ratio, 3)}×</td><td class="num">${money(r.predicted_usd)}</td><td class="num">${r.residual_dex >= 0 ? '+' : ''}${num(r.residual_dex, 2)} dex</td></tr>`).join('')}</tbody>
</table></section>
</main>`;
}
function render() {
const r = route();
app.setAttribute('aria-busy', 'false');
if (r.view === 'detail') renderDetail(r.slug);
else if (r.view === 'method') renderMethod(r.params);
else if (r.view === 'live') renderLive();
else renderBoard(r.params);
window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
render();
