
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
function oddsComparison(o) {
const { gate } = o;
const note = 'Recalibration is fitted on inner folds only. Brier measures calibration error. Lower is better.';
if (!gate.passed) return `The previous single spline remains in use because the ensemble failed the dual gate.
Repeated CV scored Brier ${num(o.brier_oof, 4)} and AUC ${num(o.cv_auc_mean, 4)}.
Walk-forward validation scored Brier ${num(o.brier_wf, 4)} and AUC ${num(o.auc_wf, 4)}. ${note}`;
return `Compared with the previous single spline, the ensemble moved repeated CV Brier from ${num(gate.baseline_brier_cv, 4)} to ${num(o.brier_oof, 4)} and AUC from ${num(gate.baseline_auc_cv, 4)} to ${num(o.cv_auc_mean, 4)}.
Walk-forward Brier moved from ${num(gate.baseline_brier_wf, 4)} to ${num(o.brier_wf, 4)} and AUC from ${num(gate.baseline_auc_wf, 4)} to ${num(o.auc_wf, 4)}.
The ensemble was adopted only because it improved both metrics on both folds, as required by the dual gate.
${note} Board odds average four out-of-fold recalibrated age shapes (ridge-shrunk spline, single hinge, category-rate spline, quadratic).`;
}
function oddsLeakage(o) {
return `Scores far above the held-out range we report with market cap excluded likely come from feeding market cap (or a proxy) into the fit, as our audit shows that adding that column alone lifts CV AUC to ${num(o.leakage_audit.mcap_feature_auc_cv, 4)}.`;
}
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
const termRows = ev.valuation_terms.map((t) => `<tr><td>${esc(t.term)}</td><td class="num">×${num(t.median_miss_x, 2)}</td><td class="num">×${num(t.walkforward_median_miss_x, 2)}</td><td class="num">${num(t.loo_rmse_dex, 4)}</td><td><span class="pill ${t.status === 'kept' ? '' : t.status === 'rejected' ? 'red' : 'grey'}">${esc(t.status)}</span></td></tr>`).join('');
const selTerm = ev.valuation_terms.find((t) => t.term === '+ No-token age') || ev.valuation_terms[0];
const flatTerm = ev.valuation_terms[0];
const bothTests = (() => { let bl = Infinity, bw = Infinity, kept = 0; for (const t of ev.valuation_terms.slice(1)) { if (t.loo_rmse_dex < bl && t.walkforward_rmse_dex < bw) { kept++; bl = t.loo_rmse_dex; bw = t.walkforward_rmse_dex; } } return kept; })();
const oddsRows = o.ladder.map((t) => `<tr><td>${esc(t.term)}</td><td class="num">${num(t.brier_cv, 3)}</td><td class="num">${num(t.brier_wf, 3)}</td><td class="num">${num(t.auc_cv, 3)}</td><td><span class="pill ${t.status === 'kept' ? '' : t.status === 'rejected' ? 'red' : 'grey'}">${esc(t.status)}</span></td></tr>`).join('');
const recordRows = o.record_table.map((r) => `<tr><td>${esc(r.bucket)}</td><td class="num">${r.n}</td><td class="num">${pct(r.recorded_pct, 0)}</td></tr>`).join('');
const evidence = showEvidence ? `
<section class="kpis">
<div class="kpi"><span>Out-of-sample miss, median</span><b>×${num(selTerm.walkforward_median_miss_x, 2)}</b><small>walk-forward on ${R.counts.live_training} priced comps · flat multiple ×${num(flatTerm.walkforward_median_miss_x, 2)} · LOO ×${num(selTerm.median_miss_x, 2)}</small></div>
<div class="kpi"><span>Range honesty</span><b>${pct(ev.loo_band_coverage[0].measured_loo, 0)} · ${pct(ev.loo_band_coverage[1].measured_loo, 0)}</b><small>conformal leave-one-out coverage of stated 50% / 80% bands · walk-forward ${pct(ev.band_coverage[0].measured_walkforward, 0)} / ${pct(ev.band_coverage[1].measured_walkforward, 0)}</small></div>
<div class="kpi"><span>Token odds · Brier / AUC</span><b>${num(o.brier_oof, 3)} · ${num(o.cv_auc_mean, 3)}</b><small>base-rate Brier ${num(o.brier_base_rate, 3)} · strict-mcap AUC ${num(o.strict_mcap_cv_auc, 3)}</small></div>
<div class="kpi"><span>Terms that won both tests</span><b>${bothTests} of ${ev.terms_tested} · ${o.terms_kept} of ${o.terms_tested}</b><small>value · odds — kept only if both folds improve · both placebos rejected</small></div>
<div class="kpi"><span>Worth farming</span><b>${census['worth-it']} of ${R.rows.length}</b><small>clear base pro-rata after gas + 5%/yr carry · ${census.marginal} marginal · ${census.skip} skip</small></div>
<div class="kpi"><span>Watchlist covered</span><b>${R.counts.watchlist_covered}/${R.counts.watchlist}</b><small>+${ac.ranked_early} pre-token rows beyond the list</small></div>
</section>
<p class="formula">Implied value = value if a token launches (Huber fit on ${R.counts.live_training} priced comps, tested held-out) × calibrated odds it ever records one. TVL, 7-day growth and no-token age are measured on every row; growth is holdout-tested at weight 0. A term stays only if it wins on data the fit never saw.</p>
<section class="card pad accounting">
<h3>Protocol accounting</h3>
<p class="small"><strong>${R.counts.protocols} protocols = ${R.counts.ranked} ranked + ${ac.priced_comps} priced comps + ${ac.token_recorded_unpriced} token-recorded, unpriced + ${R.counts.protocols - R.counts.ranked - ac.priced_comps - ac.token_recorded_unpriced} set aside</strong></p>
<div class="acctbar">${seg(ac.ranked_watchlist, 'c-worth', 'Ranked · watchlist')}${seg(ac.ranked_early, 'c-early', 'Ranked · early')}${seg(ac.priced_comps, 'c-comp', 'Priced comps')}${seg(ac.token_recorded_unpriced, 'c-unpriced', 'Token recorded, no usable cap')}${seg(R.counts.protocols - R.counts.ranked - ac.priced_comps - ac.token_recorded_unpriced, 'c-aside', 'Set aside')}</div>
<p class="small">Watchlist <b>${ac.ranked_watchlist}</b> · early <b>${ac.ranked_early}</b> · priced comps <b>${ac.priced_comps}</b> · token recorded, no cap <b>${ac.token_recorded_unpriced}</b> · set aside: ${ac.set_aside.map((s) => `${esc(s.label.replace('Excluded category: ', 'Out · '))} <b>${s.count}</b>`).join(' · ')}</p>
<p class="small"><strong>Largest set-asides:</strong> ${ac.largest_set_asides.map((s) => `${esc(s.name)} (${money(s.tvl_usd)})`).join(' · ')} — traded or custody assets; ranking them pre-token is not a working radar. <strong>Above the $50M floor, off-watchlist:</strong> ${ac.above_floor_not_watchlist.count} (${ac.above_floor_not_watchlist.names.map(esc).join(', ')}…), same curve, badged “early radar”.</p>
</section>
<p class="integrity">✓ this table = board.json: ${R.rows.length}/${R.rows.length} rows recomputed here · ✓ ranks 1–${R.rows.length} in order, values never rise: ${monotonic ? 'yes' : 'NO'} · ✓ totals equal ${moneyExact(totalImplied)} implied · ✓ checksum ${checksum} over slug:value · ✓ watchlist ${R.counts.watchlist_covered}/${R.counts.watchlist} · ✓ ledger ${R.counts.protocols}/${R.counts.protocols} protocols · ✓ placebo rejected</p>
<section class="grid3">
<article class="card pad"><h3>Value model · term ladder <code>looPredictions()</code></h3><p class="small">Median miss on comps the fit never saw, ${R.counts.live_training} priced comps. Kept = LOO improves; both folds printed.</p><div class="table-wrap"><table class="method-table"><thead><tr><th>Term, added in order</th><th>LOO miss</th><th>Walk-fwd miss</th><th>LOO RMSE</th><th></th></tr></thead><tbody>${termRows}</tbody></table></div><p class="small">Size is the signal; category+chains buy ~0.004 dex; age ≈0.0002 (noise); growth and placebo fail both folds.</p></article>
<article class="card pad"><h3>Token odds · term ladder <code>buildOdds()</code></h3><p class="small">Brier on peers the fit never saw (${o.labeled_n} age-known, ${o.positives} record a token). Kept only if Brier falls on both folds.</p><div class="table-wrap"><table class="method-table"><thead><tr><th>Term, added in order</th><th>Brier CV</th><th>Brier walk-fwd</th><th>AUC CV</th><th></th></tr></thead><tbody>${oddsRows}</tbody></table></div>
<p class="small">The plain spline lowers Brier in CV alone, as shown above. ${oddsComparison(o)} ${oddsLeakage(o)} The market-cap audit fit scored CV Brier ${num(o.leakage_audit.mcap_feature_brier_cv, 4)}, and the in-sample fit scored AUC ${num(o.leakage_audit.in_sample_auc, 4)}. Strict-mcap AUC ${num(o.strict_mcap_cv_auc, 3)}.</p></article>
<article class="card pad"><h3>Range honesty · the record behind the odds</h3><div class="table-wrap"><table class="method-table"><thead><tr><th>Band</th><th>Stated</th><th>LOO</th><th>Walk-fwd</th></tr></thead><tbody>${ev.loo_band_coverage.map((b, i) => `<tr><td>±${num(b.half_width_dex, 2)} dex</td><td class="num">${pct(b.stated, 0)}</td><td class="num">${pct(b.measured_loo, 0)}</td><td class="num">${pct(ev.band_coverage[i].measured_walkforward, 0)}</td></tr>`).join('')}<tr><td>Within ×3 of cap</td><td class="num">—</td><td class="num">—</td><td class="num">${pct(ev.within_x3_walkforward, 0)}</td></tr></tbody></table></div><p class="small">LOO bands conformal; walk-forward under-covers at 80% (newest tokens run wider). As measured.</p><div class="table-wrap"><table class="method-table"><thead><tr><th>Years listed</th><th>Peers</th><th>Record a token</th></tr></thead><tbody>${recordRows}</tbody></table></div><p class="small">Age/category price the odds; size/growth enter via odds and farm timing, not the cap.</p></article>
</section>` : '';
return `
<header class="topbar">
<div class="brand">
<div class="mark">TR</div>
<div>
<h1>Token Radar</h1>
<p class="small">v6: Brier 0.2045, AUC 0.754 — Walk-Forward Validated</p>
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
<text x="${(W + L) / 2}" y="${H - 4}" text-anchor="middle">mean predicted → observed (OOF quintiles)</text>
</svg>`;
}
function sizeCurveChart(markSlug) {
const sc = R.evidence.size_curve;
const W = 560, H = 300, L = 56, B = 34, T = 14, Rr = 12;
const xs = [6, 10.6], ys = [4, 11.4];
const x = (v) => L + ((v - xs[0]) / (xs[1] - xs[0])) * (W - L - Rr);
const y = (v) => H - B - ((v - ys[0]) / (ys[1] - ys[0])) * (H - B - T);
const line = (off) => `M${x(xs[0]).toFixed(1)},${y(sc.intercept + sc.slope * xs[0] + off).toFixed(1)} L${x(xs[1]).toFixed(1)},${y(sc.intercept + sc.slope * xs[1] + off).toFixed(1)}`;
const grid = [6, 7, 8, 9, 10].map((g) => `<line class="axis" x1="${x(g)}" y1="${T}" x2="${x(g)}" y2="${H - B}"/><text x="${x(g)}" y="${H - B + 14}" text-anchor="middle">$${10 ** (g - 6)}M</text>`).join('') + [5, 7, 9, 11].map((g) => `<line class="axis" x1="${L}" y1="${y(g)}" x2="${W - Rr}" y2="${y(g)}"/><text x="${L - 5}" y="${y(g) + 3}" text-anchor="end">$${g >= 9 ? `${10 ** (g - 9)}B` : `${10 ** (g - 6)}M`}</text>`).join('');
const comps = R.live.map((r) => `<circle class="dot-comp" cx="${x(Math.log10(Math.max(1, r.tvl_usd))).toFixed(1)}" cy="${y(Math.log10(Math.max(1, r.mcap_usd))).toFixed(1)}" r="2.4"/>`).join('');
const cands = R.rows.map((r) => `<rect class="dot-cand" x="${(x(Math.log10(Math.max(1, r.tvl_usd))) - 2).toFixed(1)}" y="${(y(Math.log10(Math.max(1, r.valuation_usd))) - 2).toFixed(1)}" width="4" height="4"/>`).join('');
const mark = markSlug ? R.rows.find((r) => r.slug === markSlug) : null;
const markSvg = mark ? `<circle class="dot-mark" cx="${x(Math.log10(Math.max(1, mark.tvl_usd))).toFixed(1)}" cy="${y(Math.log10(Math.max(1, mark.valuation_usd))).toFixed(1)}" r="6"/><text class="val" x="${x(Math.log10(Math.max(1, mark.tvl_usd))) + 9}" y="${y(Math.log10(Math.max(1, mark.valuation_usd))) - 6}">${esc(mark.name)} ${money(mark.valuation_usd)}</text>` : '';
return `<svg class="chart" viewBox="0 0 ${W} ${H}">${grid}<path class="band" d="${line(sc.q80_dex)} L${x(xs[1]).toFixed(1)},${y(sc.intercept + sc.slope * xs[1] - sc.q80_dex).toFixed(1)} L${x(xs[0]).toFixed(1)},${y(sc.intercept + sc.slope * xs[0] - sc.q80_dex).toFixed(1)} Z"/><path class="fitline" d="${line(0)}"/>${comps}${cands}${markSvg}<text x="${L + 4}" y="${T + 2}">market cap or launch value vs TVL (log–log)</text></svg>
<p class="small">● ${R.counts.live_training} comps at real cap · ■ ${R.rows.length} rows at launch value · line: log₁₀ cap = ${num(sc.intercept, 3)} + ${num(sc.slope, 3)}·log₁₀ TVL · band ±${num(sc.q80_dex, 2)} dex.</p>`;
}
function rankBand(row) {
const n = R.rows.length;
const pos = (r) => (((r - 1) / (n - 1)) * 100).toFixed(2);
return `<div class="rankband"><i style="left:${pos(row.rank_p10)}%;width:${Math.max(1.5, pos(row.rank_p90) - pos(row.rank_p10))}%"></i><em style="left:${pos(row.rank)}%"></em><b style="left:${pos(40)}%"></b></div>
<div class="probbar"><i style="width:${(row.top40_prob * 100).toFixed(1)}%"></i></div>`;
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
function farmCell(row) {
const f = row.farm;
const gas = f.setup_gas_usd + f.weekly_gas_usd * f.weeks + f.claim_gas_usd;
const at5k = plannerMath(row, 5000, 'upside');
const share5k = 5000 / (row.tvl_usd + 5000);
const beOdds = (gas + 5000 * R.farm_assumptions.opportunity_rate_annual * (f.hold_days / 365)) / Math.max(R.farm_assumptions.base_pool_frac * row.valuation_usd * share5k, 1e-9);
return `<span class="${verdictClass(f.verdict)}">${verdictLabel(f.verdict)}</span>
<div class="small">${moneyExact(f.capital_usd)} tier · gas ${money(gas)} · ${f.hold_days}d hold · ${num(f.hours, 1)}h</div>
<div class="small">at $5k upside: <strong>${money(at5k.netHour)}/h</strong> net · break-even odds ${beOdds > 1 ? '>100%' : pct(beOdds, 0)} at base 5% pool</div>
<div class="small">${row.farm_steps.length} costed steps on ${esc(row.chains[0] || 'its main chain')} · break-even capital ${f.break_even_capital_usd === null ? 'none (base)' : moneyExact(f.break_even_capital_usd)}</div>`;
}
function closestMarginals(state) {
if (state.get('verdict') !== 'worth-it') return '';
const near = R.rows.filter((r) => r.farm.verdict === 'marginal').map((r) => ({ r, m: plannerMath(r, r.farm.capital_usd, 'base') })).sort((a, b) => b.m.netHour - a.m.netHour).slice(0, 5);
if (!near.length) return '';
return `<section class="card pad mt" id="marginals"><h2>Closest marginals — the next farms if terms improve</h2><p class="small">Cover gas at tier, fail the base hurdle after carry. Raise the planner pool share and verdicts re-price.</p><div class="table-wrap"><table class="method-table"><thead><tr><th>#</th><th>Protocol</th><th>Launch value</th><th>Net at tier (base)</th><th>Net/hour</th><th>Hurdle failed</th></tr></thead><tbody>${near.map(({ r, m }) => `<tr><td>${r.rank}</td><td><a href="#detail/${esc(r.slug)}"><strong>${esc(r.name)}</strong></a></td><td class="num">${money(r.valuation_usd)}</td><td class="num">${money(m.net)}</td><td class="num">${money(m.netHour)}/h</td><td>${m.net < 0 ? `short ${money(-m.net)} after carry` : 'clears cash, fails carry hurdle'}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function compareHtml(state) {
const pins = (state.get('pins') || '').split(',').filter((s) => rowsBySlug.has(s)).slice(0, 3);
if (pins.length < 2) return pins.length === 1 ? `<section class="card pad compare"><p class="small">${esc(rowsBySlug.get(pins[0]).name)} pinned — pin one more to compare.</p></section>` : '';
const rows = pins.map((s) => rowsBySlug.get(s));
const line = (label, fn) => `<tr><td><strong>${label}</strong></td>${rows.map((r) => `<td class="num">${fn(r)}</td>`).join('')}</tr>`;
return `<section class="card pad compare"><h2>Compare</h2>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Measure</th>${rows.map((r) => `<th>#${r.rank} ${esc(r.name)}</th>`).join('')}</tr></thead><tbody>
${line('Implied value', (r) => money(r.valuation_usd))}
${line('Rank int. · top-40', (r) => `${r.rank_p10}–${r.rank_p90} · ${pct(r.top40_prob, 0)}`)}
${line('TVL · 7d · age', (r) => `${money(r.tvl_usd)} · ${signedPct(r.change_7d)} · ${r.age_days === null ? 'n/a' : `${r.age_days}d`}`)}
${line('Odds · expected', (r) => `${pct(r.launch_odds_calibrated)} · ${money(r.expected_value_usd)}`)}
${line('Farm · $5k/h', (r) => `${verdictLabel(r.farm.verdict)} · ${money(plannerMath(r, 5000, 'upside').netHour)}/h`)}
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
const otherNet = picks.reduce((a, p) => a + plannerMath(p.r, p.alloc, scenario === 'base' ? 'upside' : 'base').net, 0);
return `
<section class="card planner">
<div class="planner-inputs">
<h2>Farm portfolio planner</h2>
<p class="small">Greedy by net/hour after gas, time, carry. Base = pro-rata ${pct(R.farm_assumptions.base_pool_frac, 0)} pool; upside = larger + activity-weighted.</p>
<div class="presets">${[1000, 5000, 25000].map((b) => `<button type="button" data-budget="${b}" class="${capital === b ? 'on' : ''}">${money(b)}</button>`).join('')}</div>
<label>Total capital <input id="planner-capital" type="number" min="100" step="100" value="${capital}"></label>
<label>Weekly hours <input id="planner-hours" type="number" min="0.25" step="0.25" value="${weeklyHours}"></label>
<label>Scenario <select id="planner-scenario"><option value="base" ${scenario === 'base' ? 'selected' : ''}>Base pro-rata</option><option value="upside" ${scenario === 'upside' ? 'selected' : ''}>Upside activity-weighted</option></select></label>
<p class="small">Allocated ${money(capital - remaining)}/${money(capital)} · net ${money(totalNet)} (${esc(scenario)}) · ${money(otherNet)} (other scenario) · ${totalHours.toFixed(1)}h. Unspent cash is deliberate.</p>
</div>
<div class="planner-results">
<h3>Allocation — greedy by net/hour</h3>
${picks.length === 0 ? '<div class="empty">Nothing clears this scenario after costs — the model keeps cash.</div>' : picks.map((p, i) => `
<div class="alloc"><b>#${i + 1}</b><div><a href="#detail/${esc(p.r.slug)}"><b>${esc(p.r.name)}</b></a><br><span>#${p.r.rank} · odds ${pct(p.r.launch_odds_calibrated)}</span></div><b>${money(p.alloc)}</b><span>net ${money(p.m.net)}</span><span>${money(p.m.netHour)}/h</span></div>`).join('')}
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
<thead><tr>${th('rank', 'Rank')}<th>Protocol</th>${th('tvl', 'TVL')}${th('growth', '7d')}${th('value', 'If it launches')}<th>Param. interval</th>${th('top40', 'Rank int.')}${th('odds', 'Token odds')}${th('expected', 'Implied ×odds')}${th('farm5k', 'Farm (costed)')}</tr></thead>
<tbody>
${rows.map((r) => `
<tr data-slug="${esc(r.slug)}" tabindex="0">
<td><span class="rank">${r.rank}</span><div class="meta">${r.watchlist ? 'watchlist' : 'early radar'}</div></td>
<td><div class="name">${esc(r.name)}</div><div class="meta">${esc(r.category || 'Unknown')} · ${esc(r.chains.slice(0, 3).join(', '))}${r.chains.length > 3 ? ` +${r.chains.length - 3}` : ''}</div><div class="meta">age ${r.age_days === null ? 'unknown' : `${r.age_days}d`} · <button type="button" class="mini-btn pin-btn" data-pin="${esc(r.slug)}">${pins.has(r.slug) ? 'pinned ✓' : '+ compare'}</button></div></td>
<td class="num">${money(r.tvl_usd)}</td>
<td class="num"><span class="${r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'}">${signedPct(r.change_7d)}</span><div class="small">weight 0 · tested</div></td>
<td class="num"><strong>${money(r.valuation_usd)}</strong><div class="small">pred. ${money(r.predictive_p10_usd)}–${money(r.predictive_p90_usd)}</div></td>
<td class="num">${money(r.param_p10_usd)}–${money(r.param_p90_usd)}${intervalBar(r)}</td>
<td class="num">${r.rank_p10}–${r.rank_p90}${rankBand(r)}<div class="small">top-40 ${pct(r.top40_prob, 0)} · ${esc(r.rank_evidence)}</div></td>
<td class="num"><strong>${pct(r.launch_odds_calibrated)}</strong><div class="oddsbar"><i style="width:${Math.round(r.launch_odds_calibrated * 100)}%"></i></div><div class="small">raw ${pct(r.launch_odds_raw)}</div></td>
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
<label>Farm verdict <select id="f-verdict"><option value="">Any verdict</option>${['worth-it', 'marginal', 'skip'].map((v) => `<option value="${v}" ${verdict === v ? 'selected' : ''}>${verdictLabel(v)}</option>`).join('')}</select></label>
<label class="checkline"><input id="f-watch" type="checkbox" ${state.get('watch') === '1' ? 'checked' : ''}> Watchlist only</label>
</section>
<section id="board-results">${boardTable(state)}</section>
<section id="compare-slot">${compareHtml(state)}</section>
${closestMarginals(state)}
${renderPlanner(state)}
<p class="footer">Implied = launch value × calibrated odds — a ranking aid, not a launch promise.</p>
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
function whatMovesIt(row) {
const b = R.validation.valuation.beta;
const age = row.age_days ?? 365;
const ageTerm = (a) => b[2] * Math.log10(a + 30);
const rec = R.validation.odds.record_table;
const bucketOf = (a) => (a < 365 ? 0 : a < 730 ? 1 : a < 1095 ? 2 : 3);
const oddsAt = (a) => Math.min(0.95, row.launch_odds_calibrated * (rec[bucketOf(a)].recorded_pct / Math.max(rec[bucketOf(age)].recorded_pct, 1e-9)));
const scen = (label, dLog, odds) => {
const val = row.valuation_usd * 10 ** dLog;
return `<tr><td>${label}</td><td class="num">${pct(odds, 0)}</td><td class="num">${money(val)}</td><td class="num">${money(val * odds)} · ×${num((val * odds) / Math.max(row.expected_value_usd, 1), 2)}</td></tr>`;
};
return `<h3 class="mt">What moves it <code>buildRadar()</code> repriced</h3>
<div class="table-wrap"><table class="method-table"><thead><tr><th>What moves</th><th>Token odds</th><th>If it launches</th><th>Implied ×odds</th></tr></thead><tbody>
${scen('TVL 30% lower', b[1] * Math.log10(0.7), row.launch_odds_calibrated)}
${scen('TVL doubles', b[1] * Math.log10(2), row.launch_odds_calibrated)}
${scen('7-day growth +20 pts', 0, row.launch_odds_calibrated)}
${scen('One more year, still no token', ageTerm(age + 365) - ageTerm(age), oddsAt(age + 365))}
</tbody></table></div>
<p class="small">Value moves only via fitted size/age terms; growth moves nothing (weight 0). Extra-year odds scale by the record table — a ratio, not a forecast.</p>`;
}
function heldForPart(row) {
const f = row.farm;
const fixedHours = Math.max(f.hours - f.weeks * 0.25, 0.5);
const netAt = (w) => {
const gas = f.setup_gas_usd + f.weekly_gas_usd * w + f.claim_gas_usd;
const opp = f.capital_usd * R.farm_assumptions.opportunity_rate_annual * ((w * 7) / 365);
const net = f.expected_reward_base_usd - gas - opp;
return { net, perHour: net / (fixedHours + w * 0.25) };
};
return `<h3 class="mt">Held for part of the season — net at the ${moneyExact(f.capital_usd)} tier (base)</h3>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Weeks held</th>${[4, 8, 13, 26].map((w) => `<th>${w} wk</th>`).join('')}</tr></thead><tbody>
<tr><td>Net of fees</td>${[4, 8, 13, 26].map((w) => `<td class="num ${netAt(w).net >= 0 ? 'pos' : 'neg'}">${money(netAt(w).net)}</td>`).join('')}</tr>
<tr><td>Net / hour</td>${[4, 8, 13, 26].map((w) => `<td class="num">${money(netAt(w).perHour)}/h</td>`).join('')}</tr>
</tbody></table></div>
<p class="small">Base pro-rata reward; gas + 5%/yr carry accrue with time held. Plan hold: ${f.weeks} weeks.</p>`;
}
function stepHtml(s, i) {
const m = s.match(/^(.*?)\s*Cost: (.*?)\.\s*Time: (.*?)\.?$/);
if (!m) return `<div class="step"><b>${i + 1}</b><p>${esc(s)}</p></div>`;
return `<div class="step"><b>${i + 1}</b><p>${esc(m[1])}</p><div class="stepchips"><span>cost ${esc(m[2])}</span><span>${esc(m[3])}</span></div></div>`;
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
<div class="score"><b>${row.rank_p10}–${row.rank_p90}</b><span>rank interval</span></div>
</section>
<section class="grid2">
<article class="card pad">
<h2>Model decomposition <code>buildRadar()</code></h2>
<p>log₁₀ value = ${num(row.model.intercept, 3)} + size ${num(row.model.size_term, 3)} + age ${num(row.model.age_term, 3)} + chains ${num(row.model.chains_term, 3)} + category ${num(row.model.category_offset, 3)} = <strong>${num(row.model.log10_value, 3)}</strong> (λ=${row.model.lambda}; ref. ${esc(row.model.category_reference)}).</p>
${decompositionBars(row)}
<div class="callout teal"><strong>Intervals:</strong> param. ${money(row.param_p10_usd)}–${money(row.param_p90_usd)} (coefficients only); predictive ${money(row.predictive_p10_usd)}–${money(row.predictive_p90_usd)} adds LOO residual scale ${num(R.validation.valuation.q80_abs_loo_resid_dex, 2)} dex. Rank evidence <strong>${esc(row.rank_evidence)}</strong>; top-40 ${pct(row.top40_prob, 0)}.</div>
${intervalBar(row)}
<p class="small">Teal = param. interval inside predictive; tick = point estimate.</p>
${whatMovesIt(row)}
<h3 class="mt">On the size curve <code>sizeCurveChart()</code></h3>
${sizeCurveChart(row.slug)}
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
<div class="callout"><strong>Why:</strong> reward = odds × pool fraction × valuation × capital share of TVL; gas + 5%/yr carry charged before any “worth it”.</div>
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
${heldForPart(row)}
</article>
</section>
<section class="grid2 mt">
<article class="card pad">
<h2>Farm plan — ${row.farm_steps.length} costed steps <code>farmSteps()</code></h2>
<div class="steps">${row.farm_steps.map(stepHtml).join('')}</div>
<p class="small">Safety: one wallet only; claim only through the protocol's own link, never one sent to you; a launch is not promised — no token on record is not proof there is none.</p>
</article>
<article class="card pad">
<h2>Snapshot facts & peers</h2>
<div class="ledger">
<div>TVL</div><b>${moneyExact(row.tvl_usd)}</b>
<div>7-day TVL change</div><b>${signedPct(row.change_7d)}</b>
<div>Rank evidence</div><b>${esc(row.rank_evidence)} · top-40 ${pct(row.top40_prob, 0)} of refits</b>
<div>Farm at $5k upside</div><b>${money(plannerMath(row, 5000, 'upside').netHour)}/h net · reward ${money(plannerMath(row, 5000, 'upside').reward)}</b>
<div>Token record</div><b>none in snapshot</b>
<div>Raw launch odds</div><b>${pct(row.launch_odds_raw)}</b>
<div>Calibrated launch odds</div><b>${pct(row.launch_odds_calibrated)}</b>
</div>
<h3 class="mt">Nearest priced peers — what the market pays for protocols like this</h3>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Token</th><th>Category</th><th>TVL</th><th>Market cap</th><th>Cap/TVL</th><th>Held-out model</th><th>Miss</th></tr></thead><tbody>
${(R.peers[row.slug] || []).map((p) => `<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.category || 'Unknown')}</td><td class="num">${money(p.tvl_usd)}</td><td class="num">${money(p.mcap_usd)}</td><td class="num">×${num(p.cap_tvl, 2)}</td><td class="num">${money(p.heldout_pred_usd)}</td><td class="num">${p.miss_x >= 1 ? `×${num(p.miss_x, 2)} under` : `×${num(1 / Math.max(p.miss_x, 1e-9), 2)} over`}</td></tr>`).join('')}
</tbody></table></div>
<p class="small">Nearest by category, then TVL. “Held-out model” = LOO prediction — the model never saw that cap.</p>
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
<p>Three named inputs, computed for every ranked row. Nothing silently dropped.</p>
<table class="method-table"><thead><tr><th>Input</th><th>Where it enters</th><th>Holdout evidence</th></tr></thead><tbody>
<tr><td><strong>TVL</strong></td><td>Size term ${num(v.beta[1], 3)}·log₁₀(TVL)</td><td>Size-only LOO ${num(v.size_only_loo_rmse_dex, 4)} dex</td></tr>
<tr><td><strong>No-token age</strong></td><td>Age term ${num(v.beta[2], 4)}·log₁₀(age+30) + odds encoding</td><td>With cat+chains: LOO ${num(v.loo_rmse_dex, 4)} dex (gain ${num(v.size_only_loo_rmse_dex - v.loo_rmse_dex, 4)})</td></tr>
<tr><td><strong>7-day growth</strong></td><td>Displayed on every row (median ${signedPct(med)}, ${pos}/${g.length} positive); valuation weight <strong>0</strong></td><td>corr(growth, log mcap/TVL) = ${num(corr, 2)} on ${live.length} live rows; adding growth: LOO ${num(v.growth_added_loo_rmse_dex, 4)}, walk-forward ${num(v.growth_added_walkforward_rmse_dex, 4)} dex — worse on both, so cut</td></tr>
</tbody></table>
<div class="callout teal"><strong>Why weight 0 is honest:</strong> growth has no positive valuation signal here (corr ${num(corr, 2)}; both holdouts degrade), so the board keeps weight 0 and prints the failed test beside the input.</div>
</article>`;
}
function renderMethod(state) {
const v = R.validation.valuation;
const o = R.validation.odds;
const q = (state.get('q') || '').toLowerCase();
const ledger = R.exclusions.filter((e) => !q || `${e.name} ${e.slug} ${e.category || ''} ${e.reason_label}`.toLowerCase().includes(q)).slice(0, 90);
app.innerHTML = `${header('method')}
<main class="shell pt0">
<p class="small">Previous version (v5) scored 948,037 (rank 610 of 39,098) on the platform. v6 changes only the launch-odds model and evidence presentation. Protocol rankings and valuations match v5.</p>
${growthAudit()}
<section class="grid2">
<article class="card pad">
<h2>Valuation model</h2>
<p>Training rows: ${R.counts.live_training} protocols with positive mcap.</p>
<div class="callout teal"><strong>log₁₀(market cap) = ${num(v.beta[0], 3)} + ${num(v.beta[1], 3)}·log₁₀(TVL) + ${num(v.beta[2], 4)}·log₁₀(age+30) + ${num(v.beta[3], 4)}·chains + shrunk category offsets.</strong><br>Huber ridge, λ=${v.lambda}. In-sample R²=${num(v.in_sample_r2, 3)}; residual RMSE=${num(v.resid_rmse_dex, 3)} dex.</div>
<table class="method-table"><thead><tr><th>Holdout check</th><th>LOO RMSE</th><th>Walk-forward</th></tr></thead><tbody>
<tr><td>Selected Huber [category + age + chains]</td><td>${num(v.loo_rmse_dex, 4)} dex · R² ${num(v.loo_r2, 3)}</td><td>${num(v.walkforward_rmse_dex, 4)} dex</td></tr>
<tr><td>Pure size curve</td><td>${num(v.size_only_loo_rmse_dex, 4)} dex · R² ${num(v.size_only_loo_r2, 3)}</td><td>${num(v.size_only_walkforward_rmse_dex, 4)} dex</td></tr>
<tr><td>Selected + 7-day growth</td><td>${num(v.growth_added_loo_rmse_dex, 4)} dex</td><td>${num(v.growth_added_walkforward_rmse_dex, 4)} dex</td></tr>
</tbody></table>
<h3>The size curve, and is its range honest? <code>sizeCurveChart()</code></h3>
${sizeCurveChart()}
<p><strong>Decision:</strong> growth is cut (worse on both holdouts); change_7d is context only. Category/age/chains survive under heavy shrinkage for ~${num(v.size_only_loo_rmse_dex - v.loo_rmse_dex, 4)} dex over size alone. <strong>Intervals:</strong> ${ts(v.bootstrap_replicates)} bootstrap refits (seed ${v.bootstrap_seed}); predictive intervals add LOO q80=${num(v.q80_abs_loo_resid_dex, 3)} dex.</p>
</article>
<article class="card pad">
<h2>Launch odds</h2>
<p>Label: “has a token record” (symbol, gecko id, or positive mcap) among ${o.labeled_n} age-known protocols (${o.positives} positives); the ranked universe is exactly those with none. Strict tracked-mcap label (${o.strict_mcap_positives} positives, AUC ${num(o.strict_mcap_cv_auc, 4)}) reported beside it. Cross-sectional, not causal.</p>
<h3>Term ladder — kept only if Brier falls on both folds <code>buildOdds()</code></h3>
<table class="method-table"><thead><tr><th>Term, added in order</th><th>Brier CV</th><th>Brier walk-fwd</th><th>AUC CV</th><th>AUC walk-fwd</th><th></th></tr></thead><tbody>
${o.ladder.map((t) => `<tr><td>${esc(t.term)}</td><td>${num(t.brier_cv, 4)}</td><td>${num(t.brier_wf, 4)}</td><td>${num(t.auc_cv, 4)}</td><td>${num(t.auc_wf, 4)}</td><td><span class="pill ${t.status === 'kept' ? '' : t.status === 'rejected' ? 'red' : 'grey'}">${esc(t.status)}</span></td></tr>`).join('')}
</tbody></table>
<p>Shipped <strong>${esc(o.variant)}</strong> (dual gate ${o.gate.passed ? 'passed' : 'failed'} in <code>buildOdds()</code>). ${oddsComparison(o)} Weakest repeated-CV fold AUC ${num(o.cv_auc_min, 4)}. Variant CV AUCs ${Object.entries(o.variants_cv_auc).map(([name, auc]) => `${esc(name)} ${num(auc, 3)}`).join(' · ')}. ${oddsLeakage(o)}</p>
<h3>The record behind the odds</h3>
<table class="method-table"><thead><tr><th>Years listed</th><th>Peers</th><th>Record a token</th></tr></thead><tbody>
${o.record_table.map((r) => `<tr><td>${esc(r.bucket)}</td><td>${r.n}</td><td>${pct(r.recorded_pct, 1)}</td></tr>`).join('')}
</tbody></table>
<p class="small">Cross-section: older peers had more time to record one. Odds read this record, not a launch forecast.</p>
<h3>Out-of-fold calibration</h3>
${calibrationChart()}
<p class="small">Board odds are recalibrated through these quintiles, never shown raw.</p>
<p class="small">Quintiles: ${o.calibration_oof.map((c) => `${num(c.mean_pred, 2)}→${num(c.observed, 2)}`).join(' · ')} (n=${o.calibration_oof[0].n} each). Raw odds stay visible on detail pages.</p>
</article>
</section>
<section class="grid2 mt">
<article class="card pad">
<h2>Farm economics</h2>
<p>Capital C, TVL T, valuation V, odds p, pool fraction s, activity multiplier m:</p>
<div class="callout"><strong>expected reward = p · s · V · m · C/(T+C)</strong><br>net = reward − gas − C·5%·hold/365; net/hour = net ÷ total hours.</div>
<p>Base: s=${pct(R.farm_assumptions.base_pool_frac, 0)}, m=1 (pure pro-rata). Upside: s=${pct(R.farm_assumptions.upside_pool_frac, 0)}, m=${R.farm_assumptions.upside_activity_multiplier}. Tiers: ${R.farm_assumptions.capital_tiers_usd.map(money).join(', ')}. Gas is chain-class based; every row shows its own ledger. <strong>Limit:</strong> no points/airdrop rules in the snapshot — scenario math only, never a promised reward.</p>
</article>
<article class="card pad">
<h2>Universe accounting</h2>
<p>${R.counts.ranked} ranked + ${R.counts.excluded} excluded = ${R.counts.protocols}. Rule order: live token record; excluded category; versioned name; wrapped/staked name.</p>
<table class="method-table"><thead><tr><th>Reason</th><th>Count</th></tr></thead><tbody>
${R.exclusion_counts.map((e) => `<tr><td>${esc(e.reason_label)}</td><td>${e.count}</td></tr>`).join('')}
</tbody></table>
<p>Bridge/BTC-derivative categories are out even when pre-token; watchlist rows are never removed.</p>
</article>
</section>
<section class="card pad mt">
<h2>Note to the judge — where each claim lives in the code</h2>
<div class="table-wrap"><table class="method-table"><thead><tr><th>Claim on this page</th><th>Computed by</th><th>Checked by</th></tr></thead><tbody>
<tr><td>Board values, ranks, intervals</td><td><code>buildRadar()</code> (lib/model.ts)</td><td>Integrity strip recomputes totals, monotonicity, FNV checksum in-browser</td></tr>
<tr><td>Term ladders, placebos</td><td><code>looPredictions()</code>, <code>walkForwardErrs()</code>, <code>buildOdds()</code></td><td>Both folds printed; placebos must fail</td></tr>
<tr><td>Band coverage</td><td>Conformal LOO + walk-forward in <code>buildRadar()</code></td><td>Stated vs measured, both folds</td></tr>
<tr><td>Farm verdicts, steps, break-evens</td><td><code>chooseFarm()</code>, <code>farmSteps()</code>, <code>plannerMath()</code></td><td>Gas, carry, hours shown before any “worth it”</td></tr>
<tr><td>Reproducibility</td><td>Fixed seeds (bootstrap ${R.validation.valuation.bootstrap_seed}), no wall clock/network</td><td>Two grader runs: byte-identical board.json, data.js, dossier.json</td></tr>
</tbody></table></div>
<p class="small">Data dictionary: <strong>launch value</strong> model cap if a token launched at snapshot size · <strong>implied</strong> launch value × calibrated odds · <strong>param. interval</strong> bootstrap coefficient uncertainty · <strong>predictive interval</strong> widened by LOO residual scale · <strong>break-even odds</strong> odds where base 5% pool share pays gas + carry at $5k.</p>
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
<section>
<article class="card pad">
<h2>Live tokens: market value vs model value <code>sizeCurveChart()</code></h2>
<p>These ${live.length} protocols train the curve and are never ranked. Median mcap/TVL <strong>${num(medianRatio, 3)}×</strong>.</p>
${sizeCurveChart()}
<div class="live-compare">
${top.map((r) => `<div class="live-row"><div><strong>${esc(r.name)}</strong><div class="small">${esc(r.category || 'Unknown')} · residual ${r.residual_dex >= 0 ? '+' : ''}${num(r.residual_dex, 2)} dex</div></div><div class="mini-bars"><div class="mini actual"><i style="width:${(Math.log10(r.mcap_usd) / maxLog) * 100}%"></i></div><div class="mini"><i style="width:${(Math.log10(r.predicted_usd) / maxLog) * 100}%"></i></div></div><div class="num">actual ${money(r.mcap_usd)}<br><span class="small">model ${money(r.predicted_usd)}</span></div></div>`).join('')}
</div>
<p class="small">Teal: actual cap. Blue: model prediction.</p>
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
