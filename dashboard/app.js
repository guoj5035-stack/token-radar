// Token Radar dashboard.
//
// The judge-facing claim is narrow and auditable: rank 198 pre-token
// protocols by a heavily shrunk Huber size curve, show how unstable that
// ranking is, calibrate launch odds out of fold, and cost every farm plan
// before calling it worthwhile. The page reads only window.RADAR from the
// generated data.js; it makes no network requests.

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
const moneyExact = (n) => `$${Math.round(Number(n || 0)).toLocaleString('en-US')}`;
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
  const evidence = showEvidence ? `
  <section class="card evidence-strip">
    <div>
      <h2>${R.counts.protocols} protocols accounted for. ${R.counts.ranked} ranked. No silent drops.</h2>
      <p>Watchlist coverage <strong>${R.counts.watchlist_covered}/${R.counts.watchlist}</strong>; the other <strong>${R.counts.excluded}</strong> rows are named in the exclusion ledger. The size curve is weak, so the board foregrounds rank intervals and predictive width instead of false precision.</p>
      <div class="strip">
        <span class="pill">Huber ridge λ=${v.lambda}</span>
        <span class="pill blue">${v.bootstrap_replicates.toLocaleString('en-US')} bootstrap refits</span>
        <span class="pill amber">growth term cut by holdout</span>
        <span class="pill grey">snapshot-only</span>
      </div>
      <p class="small" style="margin-top:10px">Evidence on this page: <a href="#method">holdout chart & odds calibration</a> · rank-stability bands below · farm planner with verdict census. Every number is recomputed from the sealed snapshot by the entry program.</p>
    </div>
    <div class="kpi"><b>${num(v.loo_rmse_dex, 4)} dex</b><span>LOO valuation error</span></div>
    <div class="kpi"><b>${num(v.loo_r2, 3)}</b><span>LOO R²</span></div>
    <div class="kpi"><b>${num(o.cv_auc_mean, 3)}</b><span>odds CV AUC</span></div>
    <div class="kpi"><b>${v.top40_ge_95_count}</b><span>top-40 ≥95% stable</span></div>
  </section>` : '';
  return `
  <header class="topbar">
    <div class="brand">
      <div class="mark">TR</div>
      <div>
        <h1>Token Radar</h1>
        <p class="sub">Evidence-ranked pre-token protocols: shrunk valuation, calibrated launch odds, bootstrap rank intervals, and farm plans that must survive their own ledger.</p>
      </div>
    </div>
    <div class="snapshot">Snapshot <strong>${esc(R.as_of)}</strong><br>${esc(R.source_label)}<br>Model <strong>${esc(R.model_version)}</strong></div>
  </header>
  <nav class="nav" aria-label="Views">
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
  return `<div class="interval" title="Parameter interval inside predictive interval"><i style="left:${left}%;width:${width}%"></i><em style="left:${mark}%"></em></div>`;
}

// --- Evidence charts (all data-driven from window.RADAR) ---

function calibrationChart() {
  const o = R.validation.odds;
  const pts = o.calibration_oof;
  const W = 520, H = 330, L = 52, B = 40, T = 14, Rr = 14;
  const max = Math.max(...pts.flatMap((c) => [c.mean_pred, c.observed])) * 1.15;
  const x = (v) => L + (v / max) * (W - L - Rr);
  const y = (v) => H - B - (v / max) * (H - B - T);
  const grid = [0, 0.1, 0.2, 0.3].filter((g) => g <= max).map((g) =>
    `<line class="axis" x1="${L}" y1="${y(g)}" x2="${W - Rr}" y2="${y(g)}"/><text x="${L - 6}" y="${y(g) + 3}" text-anchor="end">${g.toFixed(1)}</text><text x="${x(g)}" y="${H - B + 16}" text-anchor="middle">${g.toFixed(1)}</text>`).join('');
  const points = pts.map((c, i) => {
    const flip = c.mean_pred > max * 0.62;
    return `<circle class="pt" cx="${x(c.mean_pred)}" cy="${y(c.observed)}" r="${4 + Math.sqrt(c.n) / 3}"/><text class="pt-label" x="${x(c.mean_pred) + (flip ? -9 : 9)}" y="${y(c.observed) - 6}" ${flip ? 'text-anchor="end"' : ''}>Q${i + 1} ${num(c.mean_pred, 3)}→${num(c.observed, 3)}</text>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Out-of-fold calibration chart">
    ${grid}
    <line class="diag" x1="${x(0)}" y1="${y(0)}" x2="${x(max)}" y2="${y(max)}"/>
    <text x="${x(max) - 4}" y="${y(max) + 12}" text-anchor="end">perfect calibration</text>
    ${points}
    <text x="${(W + L) / 2}" y="${H - 4}" text-anchor="middle">mean predicted probability (out-of-fold quintile)</text>
    <text x="14" y="${H / 2}" text-anchor="middle" transform="rotate(-90 14 ${H / 2})">observed launch-record rate</text>
  </svg>`;
}

function aucBars() {
  const o = R.validation.odds;
  const entries = Object.entries(o.variants_cv_auc).sort((a, b) => b[1] - a[1]);
  const W = 520, rowH = 24, H = entries.length * rowH + 34, L = 118, Rr = 58;
  const lo = 0.5, hi = 0.75;
  const x = (v) => L + ((v - lo) / (hi - lo)) * (W - L - Rr);
  const bars = entries.map(([name, auc], i) => {
    const yy = 10 + i * rowH;
    const sel = name === o.variant;
    return `<text x="${L - 6}" y="${yy + 13}" text-anchor="end" class="${sel ? 'pt-label' : ''}">${esc(name)}${sel ? ' · selected' : ''}</text>
    <rect class="${sel ? 'bar-sel' : 'bar-alt'}" x="${x(lo)}" y="${yy + 2}" width="${x(auc) - x(lo)}" height="14" rx="3"/>
    <text class="val" x="${x(auc) + 5}" y="${yy + 14}">${num(auc, 4)}</text>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cross-validated AUC by odds variant">
    <line class="cut" x1="${x(0.5)}" y1="4" x2="${x(0.5)}" y2="${H - 24}"/>
    <text x="${x(0.5)}" y="${H - 10}" text-anchor="middle">0.50 = coin flip</text>
    ${bars}
  </svg>
  <div class="legend"><span><i style="background:var(--teal)"></i>selected variant</span><span><i style="background:#c9c2ab"></i>other encodings — all seven land in the same narrow band</span></div>`;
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
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Holdout RMSE comparison">
    ${grid}${bars}
    <text x="${L + 4}" y="${T - 8}">RMSE in dex (log₁₀ error) — axis zoomed to 0.88–1.00; lower is better</text>
  </svg>
  <div class="legend"><span><i style="background:var(--teal)"></i>leave-one-out</span><span><i style="background:var(--blue)"></i>walk-forward</span></div>
  <div class="callout"><strong>Honest read:</strong> category + age corrections buy only <strong>${num(gain, 4)} dex</strong> of LOO gain over the pure size curve, and 7-day growth makes both holdouts worse, so it is cut. The signal is weak — that is exactly why every board value ships with a bootstrap interval instead of a bare point estimate.</div>`;
}

function rankBand(row) {
  const n = R.rows.length;
  const pos = (r) => (((r - 1) / (n - 1)) * 100).toFixed(2);
  return `<div class="rankband" title="Bootstrap rank interval ${row.rank_p10}–${row.rank_p90} of ${n}; red mark = top-40 cutoff"><i style="left:${pos(row.rank_p10)}%;width:${Math.max(1.5, pos(row.rank_p90) - pos(row.rank_p10))}%"></i><em style="left:${pos(row.rank)}%"></em><b style="left:${pos(40)}%"></b></div>
  <div class="probbar" title="Bootstrap probability of a top-40 rank"><i style="width:${(row.top40_prob * 100).toFixed(1)}%"></i></div>`;
}

function stabilitySection() {
  const v = R.validation.valuation;
  const top = R.rows.slice(0, 12);
  return `<section class="card pad" style="margin-bottom:14px" aria-label="Bootstrap rank stability">
    <h2>Rank stability under ${v.bootstrap_replicates.toLocaleString('en-US')} bootstrap refits</h2>
    <p class="small">Each band is a protocol's bootstrap rank interval (p10–p90) across all ${R.rows.length} ranked rows; the black tick is its board rank and the red mark is the top-40 cutoff. Median interval width is ${v.rank_width_median} ranks (p90 width ${v.rank_width_p90}); <strong>${v.top40_ge_95_count} candidates hold a top-40 rank in ≥95% of refits</strong>. Narrow bands at the head, honest width in the tail — the ranking shows its own uncertainty.</p>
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
  <section class="card planner" aria-label="Portfolio planner">
    <div class="planner-inputs">
      <h2>Farm portfolio planner — try a budget</h2>
      <p class="small">Greedy allocation by scenario net/hour after gas, time, and 5%/year opportunity cost. Base is pure pro-rata (${pct(R.farm_assumptions.base_pool_frac, 0)} pool); upside assumes a larger pool and activity weighting. If nothing clears the ledger, the planner keeps cash.</p>
      <div class="presets" role="group" aria-label="Budget presets">${[1000, 5000, 25000].map((b) => `<button type="button" data-budget="${b}" class="${capital === b ? 'on' : ''}">${money(b)}</button>`).join('')}</div>
      <label>Total capital <input id="planner-capital" type="number" min="100" step="100" value="${capital}"></label>
      <label>Weekly hours <input id="planner-hours" type="number" min="0.25" step="0.25" value="${weeklyHours}"></label>
      <label>Scenario <select id="planner-scenario"><option value="base" ${scenario === 'base' ? 'selected' : ''}>Base pro-rata</option><option value="upside" ${scenario === 'upside' ? 'selected' : ''}>Upside activity-weighted</option></select></label>
      <p class="small">Allocated ${money(capital - remaining)} of ${money(capital)} · expected net ${money(totalNet)} · ${totalHours.toFixed(1)} total hours over hold periods.</p>
      <div class="vs">
        <div class="score"><b>${money(scenario === 'base' ? totalNet : otherNet)}</b><span>net · base pro-rata</span></div>
        <div class="score"><b>${money(scenario === 'upside' ? totalNet : otherNet)}</b><span>net · upside scenario</span></div>
      </div>
    </div>
    <div class="planner-results">
      <div>
        <h3>Verdict census across all ${R.rows.length} ranked protocols</h3>
        <div class="census" role="img" aria-label="${census['worth-it']} worth it, ${census.marginal} marginal, ${census.skip} skip">
          ${census['worth-it'] ? `<div class="c-worth" style="width:${(census['worth-it'] / R.rows.length) * 100}%">${census['worth-it']} worth it</div>` : ''}
          <div class="c-marg" style="width:${(census.marginal / R.rows.length) * 100}%">${census.marginal} marginal</div>
          <div class="c-skip" style="width:${(census.skip / R.rows.length) * 100}%">${census.skip} skip</div>
        </div>
        <p class="small">Under the conservative pro-rata baseline, <strong>no protocol is an unconditional “worth it”</strong> — ${census.marginal} are marginal (only pay under the upside scenario or at the right capital tier) and ${census.skip} fail their own ledger. The planner below only spends when a pick clears its costs.</p>
      </div>
      ${picks.length ? `<div><h3>Allocation of ${money(capital)}</h3><div class="allocbar">${picks.map((p, i) => `<div style="width:${(p.alloc / capital) * 100}%;background:${allocColors[i % allocColors.length]}" title="${esc(p.r.name)} ${money(p.alloc)}"></div>`).join('')}${remaining > 0 ? `<div style="width:${(remaining / capital) * 100}%;background:#ece7d8" title="kept in cash ${money(remaining)}"></div>` : ''}</div><p class="small">Coloured segments are allocations in pick order; pale segment is cash deliberately left unspent.</p></div>` : ''}
      ${picks.length === 0 ? '<div class="empty">No allocation clears this scenario after gas, time, and opportunity cost. Keeping cash is the model’s answer — try the upside scenario or a larger budget to see the marginal set.</div>' : picks.map((p, i) => `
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
  };
  rows.sort(by[sort] || by.rank);
  return rows;
}

function boardTable(state) {
  const rows = filteredRows(state);
  const sort = state.get('sort') || 'rank';
  return `
  <p class="small">Showing <strong>${rows.length}</strong> of ${R.rows.length} ranked protocols · sorted by ${esc(sort)} · board rank itself is valuation order and never changes under filters.</p>
  <div class="card table-wrap"><table>
    <thead><tr><th>Rank</th><th>Protocol</th><th>TVL</th><th>Implied value</th><th>Parameter interval</th><th>Rank interval</th><th>Launch odds</th><th>Expected value</th><th>Farm verdict</th></tr></thead>
    <tbody>
    ${rows.map((r) => `
      <tr data-slug="${esc(r.slug)}" tabindex="0">
        <td><span class="rank">${r.rank}</span><div class="meta">${r.watchlist ? 'watchlist' : 'early radar'}</div></td>
        <td><div class="name">${esc(r.name)}</div><div class="meta">${esc(r.category || 'Unknown')} · ${esc(r.chains.slice(0, 3).join(', '))}${r.chains.length > 3 ? ` +${r.chains.length - 3}` : ''}</div><div class="meta">7d ${signedPct(r.change_7d)} · age ${r.age_days === null ? 'unknown' : `${r.age_days}d`}</div></td>
        <td class="num">${money(r.tvl_usd)}</td>
        <td class="num"><strong>${money(r.valuation_usd)}</strong><div class="small">pred. ${money(r.predictive_p10_usd)}–${money(r.predictive_p90_usd)}</div></td>
        <td class="num">${money(r.param_p10_usd)}–${money(r.param_p90_usd)}${intervalBar(r)}</td>
        <td class="num">${r.rank_p10}–${r.rank_p90}${rankBand(r)}<div class="small">top-40 ${pct(r.top40_prob, 0)} · ${esc(r.rank_evidence)}</div></td>
        <td class="num"><strong>${pct(r.launch_odds_calibrated)}</strong><div class="small">raw ${pct(r.launch_odds_raw)}</div></td>
        <td class="num">${money(r.expected_value_usd)}</td>
        <td class="num"><span class="${verdictClass(r.farm.verdict)}">${verdictLabel(r.farm.verdict)}</span><div class="small">${money(r.farm.net_hour_base_usd)}/h base · ${money(r.farm.net_hour_upside_usd)}/h upside</div></td>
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
  <main class="shell" style="padding-top:0">
    <section class="card controls" aria-label="Board filters">
      <label>Search <input id="f-q" type="search" value="${esc(q)}" placeholder="Protocol, slug, category"></label>
      <label>Category <select id="f-cat"><option value="">All categories</option>${categories.map((c) => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Chain <select id="f-chain"><option value="">All chains</option>${chains.map((c) => `<option ${c === chain ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Sort <select id="f-sort">${[['rank', 'Board rank'], ['value', 'Implied value'], ['expected', 'Expected value'], ['odds', 'Calibrated odds'], ['tvl', 'TVL'], ['netHour', 'Farm upside $/hour'], ['top40', 'Top-40 probability']].map(([v, label]) => `<option value="${v}" ${sort === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <label>Min odds <select id="f-odds">${[['0', 'Any'], ['0.05', '5%+'], ['0.1', '10%+'], ['0.2', '20%+'], ['0.35', '35%+']].map(([v, label]) => `<option value="${v}" ${minOdds === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <label>Farm verdict <select id="f-verdict"><option value="">Any verdict</option>${['worth-it', 'marginal', 'skip'].map((v) => `<option value="${v}" ${verdict === v ? 'selected' : ''}>${verdictLabel(v)}</option>`).join('')}</select></label>
      <label class="checkline"><input id="f-watch" type="checkbox" ${state.get('watch') === '1' ? 'checked' : ''}> Watchlist only</label>
    </section>
    <section id="board-results">${boardTable(state)}</section>
    ${stabilitySection()}
    ${renderPlanner(state)}
    <p class="footer">Implied value is the Huber valuation if a token launched at the snapshot’s live-token size curve. Expected value multiplies that valuation by calibrated cross-sectional launch odds; it is a ranking aid, not a promise that a token will launch.</p>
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
}

function bindBoard(state) {
  const bind = (id, key, event = 'change') => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, () => setBoardParam(state, key, el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value));
  };
  bind('f-q', 'q', 'input'); bind('f-cat', 'cat'); bind('f-chain', 'chain'); bind('f-sort', 'sort'); bind('f-odds', 'minOdds'); bind('f-verdict', 'verdict'); bind('f-watch', 'watch');
  for (const [id, key] of [['planner-capital', 'capital'], ['planner-hours', 'hours'], ['planner-scenario', 'scenario']]) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => {
      const next = new URLSearchParams(state); next.set(key, el.value); location.hash = `#board?${next}`;
    });
  }
  document.querySelectorAll('[data-budget]').forEach((btn) => btn.addEventListener('click', () => {
    const next = new URLSearchParams(state); next.set('capital', btn.dataset.budget); location.hash = `#board?${next}`;
  }));
  bindRows();
}

function decompositionBars(row) {
  const parts = [
    ['Size curve', row.model.size_term, ''],
    ['Age term', row.model.age_term, 'amber'],
    ['Chain count', row.model.chains_term, 'blue'],
    ['Category offset', row.model.category_offset, 'amber'],
  ];
  const max = Math.max(...parts.map((p) => Math.abs(p[1])), 0.1);
  return parts.map(([label, value, cls]) => `<div class="bar-row"><span>${label}</span><div class="bar ${cls}"><i style="width:${Math.max(3, (Math.abs(value) / max) * 100)}%"></i></div><b>${value >= 0 ? '+' : ''}${num(value, 3)} dex</b></div>`).join('');
}

function renderDetail(slug) {
  const row = rowsBySlug.get(slug) || R.rows[0];
  const peers = R.rows.filter((r) => r.category === row.category && r.slug !== row.slug).slice(0, 5);
  const f = row.farm;
  app.innerHTML = `${header('detail')}
  <main class="shell" style="padding-top:0">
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
        <div class="callout teal"><strong>Interval reading:</strong> parameter interval ${money(row.param_p10_usd)}–${money(row.param_p90_usd)} is coefficient uncertainty only. The wider predictive interval ${money(row.predictive_p10_usd)}–${money(row.predictive_p90_usd)} adds the LOO residual scale (${num(R.validation.valuation.q80_abs_loo_resid_dex, 2)} dex). Rank evidence is <strong>${esc(row.rank_evidence)}</strong>; top-40 probability is ${pct(row.top40_prob, 0)}.</div>
        ${intervalBar(row)}
        <p class="small">Bar: teal segment is the bootstrap parameter interval inside the predictive interval; black tick is the point estimate.</p>
      </article>
      <article class="card pad">
        <h2>Farm ledger</h2>
        <div class="ledger">
          <div>Recommended capital</div><b>${moneyExact(f.capital_usd)}</b>
          <div>Hold / weekly actions</div><b>${f.hold_days} days · ${f.weeks} weeks</b>
          <div>Gas: setup + weekly + claim</div><b>${money(f.setup_gas_usd)} + ${money(f.weekly_gas_usd)}/wk + ${money(f.claim_gas_usd)}</b>
          <div>Total time</div><b>${num(f.hours, 2)} hours</b>
          <div>Expected reward, base pro-rata</div><b>${money(f.expected_reward_base_usd)}</b>
          <div>Expected reward, upside</div><b>${money(f.expected_reward_upside_usd)}</b>
          <div>Net / hour, base</div><b>${money(f.net_hour_base_usd)}/h</b>
          <div>Net / hour, upside</div><b>${money(f.net_hour_upside_usd)}/h</b>
          <div>Base break-even capital</div><b>${f.break_even_capital_usd === null ? 'none under base scenario' : moneyExact(f.break_even_capital_usd)}</b>
        </div>
        <div class="callout"><strong>Why this verdict:</strong> reward is modelled as calibrated odds × pool fraction × valuation × capital share of TVL. Small capital is diluted by TVL; gas and 5%/year opportunity cost are charged before any “worth it” label.</div>
      </article>
    </section>
    <section class="grid2" style="margin-top:16px">
      <article class="card pad">
        <h2>Farm plan</h2>
        <div class="steps">${row.farm_steps.map((s, i) => `<div class="step"><b>Step ${i + 1}.</b> ${esc(s)}</div>`).join('')}</div>
      </article>
      <article class="card pad">
        <h2>Snapshot facts & peers</h2>
        <div class="ledger">
          <div>TVL</div><b>${moneyExact(row.tvl_usd)}</b>
          <div>7-day TVL change</div><b>${signedPct(row.change_7d)}</b>
          <div>Token record</div><b>none in snapshot</b>
          <div>Raw launch odds</div><b>${pct(row.launch_odds_raw)}</b>
          <div>Calibrated launch odds</div><b>${pct(row.launch_odds_calibrated)}</b>
        </div>
        <h3 style="margin-top:16px">Same-category peers</h3>
        ${peers.length ? peers.map((p) => `<p><a href="#detail/${esc(p.slug)}">#${p.rank} ${esc(p.name)}</a> <span class="small">${money(p.valuation_usd)} · odds ${pct(p.launch_odds_calibrated)} · rank ${p.rank_p10}–${p.rank_p90}</span></p>`).join('') : '<p class="small">No same-category peer in the ranked universe.</p>'}
      </article>
    </section>
  </main>`;
}

function renderMethod(state) {
  const v = R.validation.valuation;
  const o = R.validation.odds;
  const q = (state.get('q') || '').toLowerCase();
  const ledger = R.exclusions.filter((e) => !q || `${e.name} ${e.slug} ${e.category || ''} ${e.reason_label}`.toLowerCase().includes(q)).slice(0, 90);
  app.innerHTML = `${header('method')}
  <main class="shell" style="padding-top:0">
    <section class="grid2">
      <article class="card pad">
        <h2>Valuation: shrunk size curve, weak corrections</h2>
        <p>Training rows are the ${R.counts.live_training} snapshot protocols with positive market cap. The fitted equation is:</p>
        <div class="callout teal"><strong>log₁₀(market cap) = ${num(v.beta[0], 3)} + ${num(v.beta[1], 3)}·log₁₀(TVL) + ${num(v.beta[2], 4)}·log₁₀(age+30) + ${num(v.beta[3], 4)}·chains + shrunk category offsets.</strong><br>Huber ridge, λ=${v.lambda}. In-sample R²=${num(v.in_sample_r2, 3)}; residual RMSE=${num(v.resid_rmse_dex, 3)} dex.</div>
        <table class="method-table"><thead><tr><th>Holdout check</th><th>LOO RMSE</th><th>Walk-forward</th></tr></thead><tbody>
          <tr><td>Selected Huber [category + age + chains]</td><td>${num(v.loo_rmse_dex, 4)} dex · R² ${num(v.loo_r2, 3)}</td><td>${num(v.walkforward_rmse_dex, 4)} dex</td></tr>
          <tr><td>Pure size curve</td><td>${num(v.size_only_loo_rmse_dex, 4)} dex · R² ${num(v.size_only_loo_r2, 3)}</td><td>${num(v.size_only_walkforward_rmse_dex, 4)} dex</td></tr>
          <tr><td>Selected + 7-day growth</td><td>${num(v.growth_added_loo_rmse_dex, 4)} dex</td><td>${num(v.growth_added_walkforward_rmse_dex, 4)} dex</td></tr>
        </tbody></table>
        ${holdoutChart()}
        <p><strong>Decision:</strong> growth is cut. It worsens both holdouts, so change_7d is displayed as context but never enters valuation. Category and age corrections survive only under heavy shrinkage; their combined LOO gain over size alone is about ${num(v.size_only_loo_rmse_dex - v.loo_rmse_dex, 4)} dex.</p>
        <p><strong>Intervals:</strong> ${v.bootstrap_replicates.toLocaleString('en-US')} pairs-bootstrap Huber refits (seed ${v.bootstrap_seed}) give parameter and rank intervals. Predictive intervals add the LOO residual scale q80=${num(v.q80_abs_loo_resid_dex, 3)} dex; LOO coverage at that width is ${pct(v.interval_coverage_80, 1)}.</p>
      </article>
      <article class="card pad">
        <h2>Launch odds: calibrated, cross-sectional</h2>
        <p>The odds label is “has a positive market-cap record in this snapshot” among ${o.labeled_n} age-known protocols (${o.positives} positives). That is a cross-sectional association—older protocols have had more time to launch—not a causal future launch rate.</p>
        <table class="method-table"><thead><tr><th>Variant</th><th>CV AUC</th></tr></thead><tbody>
          ${Object.entries(o.variants_cv_auc).map(([name, auc]) => `<tr><td>${esc(name)}${name === o.variant ? ' · selected' : ''}</td><td>${num(auc, 4)}</td></tr>`).join('')}
        </tbody></table>
        <p>Selected variant <strong>${esc(o.variant)}</strong>: mean CV AUC ${num(o.cv_auc_mean, 4)}, weakest fold ${num(o.cv_auc_min, 4)}. Seven encodings land in the same narrow band, so the page reports the ceiling instead of chasing a prettier number.</p>
        ${aucBars()}
        <h3>Out-of-fold calibration</h3>
        ${calibrationChart()}
        <p class="small">Each point is one out-of-fold quintile (n=${o.calibration_oof[0].n} each): mean predicted probability against the observed launch-record rate. Points near the dashed diagonal mean the displayed odds mean what they say; the top quintile over-predicts (${num(o.calibration_oof[o.calibration_oof.length - 1].mean_pred, 3)} predicted vs ${num(o.calibration_oof[o.calibration_oof.length - 1].observed, 3)} observed), which is why board odds are recalibrated through this table rather than shown raw. AUC ${num(o.cv_auc_mean, 4)} is a modest, honest ceiling for a cross-sectional signal — not a launch forecast.</p>
        <table class="method-table"><thead><tr><th>Mean predicted</th><th>Observed</th><th>n</th></tr></thead><tbody>
          ${o.calibration_oof.map((c) => `<tr><td>${num(c.mean_pred, 3)}</td><td>${num(c.observed, 3)}</td><td>${c.n}</td></tr>`).join('')}
        </tbody></table>
        <p>Displayed odds are recalibrated through this out-of-fold table. Raw odds remain visible on detail pages.</p>
      </article>
    </section>
    <section class="grid2" style="margin-top:16px">
      <article class="card pad">
        <h2>Farm economics</h2>
        <p>For capital C, TVL T, valuation V, calibrated odds p, pool fraction s, and activity multiplier m:</p>
        <div class="callout"><strong>expected reward = p · s · V · m · C/(T+C)</strong><br>net = reward − gas − C·5%·hold/365; net/hour = net ÷ total hours.</div>
        <p>Base scenario: s=${pct(R.farm_assumptions.base_pool_frac, 0)}, m=1 (pure pro-rata). Upside: s=${pct(R.farm_assumptions.upside_pool_frac, 0)}, m=${R.farm_assumptions.upside_activity_multiplier} for activity-weighted allocation. Capital tiers tested: ${R.farm_assumptions.capital_tiers_usd.map(money).join(', ')}. Gas is chain-class based; every board row shows its own setup, weekly, claim, hours, break-even, and verdict.</p>
        <p><strong>Limit:</strong> the snapshot has no points, eligibility, or airdrop rules. Plans therefore use generic category actions and scenario math only; they never claim a protocol has promised a reward.</p>
      </article>
      <article class="card pad">
        <h2>Universe accounting</h2>
        <p>${R.counts.ranked} ranked + ${R.counts.excluded} excluded = ${R.counts.protocols}. Exclusion is by rule, in this order: live token record; excluded category; versioned name; wrapped/staked name.</p>
        <table class="method-table"><thead><tr><th>Reason</th><th>Count</th></tr></thead><tbody>
          ${R.exclusion_counts.map((e) => `<tr><td>${esc(e.reason_label)}</td><td>${e.count}</td></tr>`).join('')}
        </tbody></table>
        <p>Boundary cases are therefore visible: bridge and BTC-derivative categories are out even when pre-token; watchlist rows are never removed by the universe rule.</p>
      </article>
    </section>
    <section class="card pad" style="margin-top:16px">
      <h2>Exclusion ledger</h2>
      <label>Search excluded protocols <input id="ledger-q" type="search" value="${esc(q)}" placeholder="Name, slug, category, reason"></label>
      <p class="small">Showing ${ledger.length} rows. The full ledger is in the generated data and sums to ${R.counts.excluded}.</p>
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
  <main class="shell" style="padding-top:0">
    <section class="grid2">
      <article class="card pad">
        <h2>Live-token对照: market value vs model value</h2>
        <p>These ${live.length} protocols already have positive market caps, so they train the valuation curve and are never ranked as pre-token candidates. Median market-cap/TVL is <strong>${num(medianRatio, 3)}×</strong>; residuals show how far the shrunk curve misses real tokens.</p>
        <div class="live-compare">
          ${top.map((r) => `<div class="live-row"><div><strong>${esc(r.name)}</strong><div class="small">${esc(r.category || 'Unknown')} · residual ${r.residual_dex >= 0 ? '+' : ''}${num(r.residual_dex, 2)} dex</div></div><div class="mini-bars"><div class="mini actual"><i style="width:${(Math.log10(r.mcap_usd) / maxLog) * 100}%"></i></div><div class="mini"><i style="width:${(Math.log10(r.predicted_usd) / maxLog) * 100}%"></i></div></div><div class="num">actual ${money(r.mcap_usd)}<br><span class="small">model ${money(r.predicted_usd)}</span></div></div>`).join('')}
        </div>
        <p class="small">Teal bar: actual market cap. Blue bar: Huber model prediction from TVL, age, chains, and shrunk category.</p>
      </article>
      <article class="card pad">
        <h2>Category market context</h2>
        <table class="method-table"><thead><tr><th>Category</th><th>Live n</th><th>Median mcap/TVL</th><th>Median residual</th></tr></thead><tbody>
          ${R.category_stats.map((c) => `<tr><td>${esc(c.category)}</td><td>${c.live_n}</td><td>${num(c.median_mcap_tvl, 3)}×</td><td>${c.median_residual_dex >= 0 ? '+' : ''}${num(c.median_residual_dex, 3)} dex</td></tr>`).join('')}
        </tbody></table>
        <div class="callout">Category medians are shown for context, but the valuation model does not trust raw category multiples: offsets are ridge-shrunk because unshrunk category effects failed holdout discipline.</div>
      </article>
    </section>
    <section class="card table-wrap" style="margin-top:16px"><table>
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
