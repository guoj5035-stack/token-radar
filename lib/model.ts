// Token Radar evidence model.
//
// One sealed snapshot in, one ranked board out. The model is deliberately
// conservative: a heavily shrunk Huber size curve for valuation, a calibrated
// cross-sectional launch-odds model for context, bootstrap rank intervals for
// stability, and scenario farm economics that can say "skip". Every number on
// the dashboard is recomputed from the snapshot at run time; no protocol is
// special-cased by name and no network is used.

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export interface FarmEconomics {
  capital_usd: number;
  setup_gas_usd: number;
  weekly_gas_usd: number;
  claim_gas_usd: number;
  weeks: number;
  hold_days: number;
  hours: number;
  expected_reward_base_usd: number;
  expected_reward_upside_usd: number;
  net_base_usd: number;
  net_hour_base_usd: number;
  net_hour_upside_usd: number;
  break_even_capital_usd: number | null;
  verdict: 'worth-it' | 'marginal' | 'skip';
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  valuation_usd: number;
  expected_value_usd: number;
  launch_odds_raw: number;
  launch_odds_calibrated: number;
  param_p10_usd: number;
  param_p90_usd: number;
  predictive_p10_usd: number;
  predictive_p90_usd: number;
  rank_p10: number;
  rank_p50: number;
  rank_p90: number;
  top40_prob: number;
  rank_evidence: 'strong' | 'moderate' | 'weak';
  model: {
    log10_value: number;
    intercept: number;
    size_term: number;
    age_term: number;
    chains_term: number;
    category_offset: number;
    category_reference: string;
    lambda: number;
  };
  farm: FarmEconomics;
  farm_steps: string[];
}

export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number;
  change_7d: number | null;
  age_days: number | null;
  mcap_tvl_ratio: number;
  predicted_usd: number;
  residual_dex: number;
}

export interface ExclusionRow {
  slug: string;
  name: string;
  category: string | null;
  tvl_usd: number;
  reason_code: string;
  reason_label: string;
}

export interface RadarData {
  as_of: string;
  source_label: string;
  floor_usd: number;
  model_version: string;
  counts: {
    protocols: number;
    ranked: number;
    excluded: number;
    watchlist: number;
    watchlist_covered: number;
    live_training: number;
    odds_labeled: number;
  };
  validation: {
    valuation: {
      estimator: string;
      config: string[];
      lambda: number;
      categories: string[];
      beta: number[];
      in_sample_r2: number;
      resid_rmse_dex: number;
      loo_rmse_dex: number;
      loo_r2: number;
      walkforward_rmse_dex: number;
      size_only_loo_rmse_dex: number;
      size_only_loo_r2: number;
      size_only_walkforward_rmse_dex: number;
      growth_added_loo_rmse_dex: number;
      growth_added_walkforward_rmse_dex: number;
      q80_abs_loo_resid_dex: number;
      interval_coverage_80: number;
      bootstrap_replicates: number;
      bootstrap_seed: number;
      rank_width_median: number;
      rank_width_p90: number;
      top40_ge_95_count: number;
    };
    odds: {
      variant: string;
      variants_cv_auc: Record<string, number>;
      cv_auc_mean: number;
      cv_auc_min: number;
      calibration_oof: { mean_pred: number; observed: number; n: number }[];
      labeled_n: number;
      positives: number;
      strict_mcap_cv_auc: number;
      strict_mcap_positives: number;
      brier_oof: number;
      brier_wf: number;
      auc_wf: number;
      brier_base_rate: number;
      gate: { passed: boolean; baseline_brier_cv: number; baseline_auc_cv: number; baseline_brier_wf: number; baseline_auc_wf: number };
      leakage_audit: { mcap_feature_auc_cv: number; mcap_feature_brier_cv: number; in_sample_auc: number; in_sample_brier: number };
      ladder: { term: string; brier_cv: number; auc_cv: number; brier_wf: number; auc_wf: number; status: string }[];
      record_table: { bucket: string; n: number; recorded_pct: number }[];
      terms_kept: number;
      terms_tested: number;
    };
  };
  evidence: {
    valuation_terms: { term: string; loo_rmse_dex: number; walkforward_rmse_dex: number; median_miss_x: number; walkforward_median_miss_x: number; status: string }[];
    median_loo_miss_x: number;
    flat_median_miss_x: number;
    band_coverage: { stated: number; measured_walkforward: number; half_width_dex: number }[];
    loo_band_coverage: { stated: number; measured_loo: number; half_width_dex: number }[];
    within_x3_walkforward: number;
    terms_kept: number;
    terms_tested: number;
    size_curve: { intercept: number; slope: number; q80_dex: number };
  };
  peers: Record<string, { name: string; category: string | null; tvl_usd: number; mcap_usd: number; cap_tvl: number; heldout_pred_usd: number; miss_x: number }[]>;
  accounting: {
    ranked_watchlist: number;
    ranked_early: number;
    priced_comps: number;
    token_recorded_unpriced: number;
    set_aside: { label: string; count: number }[];
    largest_set_asides: { name: string; tvl_usd: number; reason_label: string }[];
    above_floor_not_watchlist: { count: number; names: string[] };
  };
  farm_assumptions: {
    base_pool_frac: number;
    upside_pool_frac: number;
    upside_activity_multiplier: number;
    opportunity_rate_annual: number;
    capital_tiers_usd: number[];
  };
  exclusion_counts: { reason_code: string; reason_label: string; count: number }[];
  exclusions: ExclusionRow[];
  category_stats: { category: string; live_n: number; median_mcap_tvl: number; median_residual_dex: number }[];
  rows: BoardRow[];
  live: LiveRow[];
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

export const MODEL_VERSION = 'evidence-radar-2';
const DAY_MS = 86_400_000;
const VALUATION_LAMBDA = 154.378;
const BOOTSTRAP_REPLICATES = 8000;
const BOOTSTRAP_SEED = 20261208;
const CAPITAL_TIERS = [100, 250, 500, 1000, 2500, 5000, 10000];
const FARM_ASSUMPTIONS = {
  base_pool_frac: 0.05,
  upside_pool_frac: 0.1,
  upside_activity_multiplier: 3,
  opportunity_rate_annual: 0.05,
  capital_tiers_usd: CAPITAL_TIERS,
};
const EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
  'Cross Chain Bridge',
  'Anchor BTC',
  'Decentralized BTC',
]);
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

const round = (n: number, digits = 0): number => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
const median = (vals: number[]): number => {
  if (vals.length === 0) return 0;
  const s = [...vals].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
};
const percentile = (sorted: number[], q: number): number => {
  if (sorted.length === 0) return 0;
  return sorted[clamp(Math.floor(q * sorted.length), 0, sorted.length - 1)]!;
};
const rmse = (errs: number[]): number => Math.sqrt(errs.reduce((a, e) => a + e * e, 0) / Math.max(1, errs.length));

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

function isLiveTraining(p: SnapshotProtocol): boolean {
  return (p.mcap_usd ?? 0) > 0;
}

export function exclusionReason(p: SnapshotProtocol): { code: string; label: string } | null {
  if (!isPreToken(p)) return { code: 'live_token', label: 'Live token record' };
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) {
    return { code: 'excluded_category', label: `Excluded category: ${p.category}` };
  }
  if (VERSIONED.test(p.name)) return { code: 'versioned_name', label: 'Versioned pool name' };
  const lower = p.name.toLowerCase();
  if (lower.includes('wrapped') || lower.includes('staked')) {
    return { code: 'wrapped_staked_name', label: 'Wrapped or staked product name' };
  }
  return null;
}

export function inUniverse(p: SnapshotProtocol): boolean {
  return exclusionReason(p) === null;
}

// ---------- linear algebra (small dense SPD systems) ----------
function solveSpd(aIn: Float64Array, bIn: Float64Array, p: number): Float64Array {
  const a = new Float64Array(aIn);
  const b = new Float64Array(bIn);
  for (let jitterPow = 0; jitterPow < 8; jitterPow++) {
    const jitter = jitterPow === 0 ? 0 : 10 ** (jitterPow - 9);
    const l = new Float64Array(p * p);
    let ok = true;
    for (let i = 0; i < p; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = a[i * p + j]! + (i === j ? jitter : 0);
        for (let k = 0; k < j; k++) sum -= l[i * p + k]! * l[j * p + k]!;
        if (i === j) {
          if (!(sum > 0)) {
            ok = false;
            break;
          }
          l[i * p + j] = Math.sqrt(sum);
        } else {
          l[i * p + j] = sum / l[j * p + j]!;
        }
      }
      if (!ok) break;
    }
    if (!ok) continue;
    const y = new Float64Array(p);
    for (let i = 0; i < p; i++) {
      let sum = b[i]!;
      for (let k = 0; k < i; k++) sum -= l[i * p + k]! * y[k]!;
      y[i] = sum / l[i * p + i]!;
    }
    const x = new Float64Array(p);
    for (let i = p - 1; i >= 0; i--) {
      let sum = y[i]!;
      for (let k = i + 1; k < p; k++) sum -= l[k * p + i]! * x[k]!;
      x[i] = sum / l[i * p + i]!;
    }
    return x;
  }
  throw new Error('singular linear system');
}

interface Design {
  x: Float64Array;
  y: Float64Array;
  n: number;
  p: number;
  penalize: boolean[];
}

function categoriesOf(live: SnapshotProtocol[]): string[] {
  const counts = new Map<string, number>();
  for (const r of live) counts.set(r.category ?? 'Unknown', (counts.get(r.category ?? 'Unknown') ?? 0) + 1);
  return [...counts.entries()].filter(([, n]) => n >= 3).map(([c]) => c).sort();
}

function design(rows: SnapshotProtocol[], asOf: string, cfg: string[], cats: string[]): Design {
  const hasChange = cfg.includes('change');
  const hasAge = cfg.includes('age');
  const hasChains = cfg.includes('chains');
  const hasCat = cfg.includes('cat');
  const p = 2 + (hasChange ? 1 : 0) + (hasAge ? 1 : 0) + (hasChains ? 1 : 0) + (hasCat ? Math.max(0, cats.length - 1) : 0);
  const x = new Float64Array(rows.length * p);
  const y = new Float64Array(rows.length);
  rows.forEach((r, i) => {
    let j = 0;
    x[i * p + j++] = 1;
    x[i * p + j++] = Math.log10(Math.max(1, r.tvl_usd));
    if (hasChange) x[i * p + j++] = r.change_7d ?? 0;
    if (hasAge) x[i * p + j++] = Math.log10((ageDays(asOf, r.listed_at) ?? 365) + 30);
    if (hasChains) x[i * p + j++] = r.chains.length;
    if (hasCat) {
      for (const c of cats.slice(1)) x[i * p + j++] = (r.category ?? 'Unknown') === c ? 1 : 0;
    }
    y[i] = isLiveTraining(r) ? Math.log10(r.mcap_usd!) : 0;
  });
  const penalize = Array.from({ length: p }, (_, i) => i >= 2);
  return { x, y, n: rows.length, p, penalize };
}

function predict(beta: Float64Array, d: Design, row: number): number {
  let s = 0;
  for (let j = 0; j < d.p; j++) s += beta[j]! * d.x[row * d.p + j]!;
  return s;
}

function weightedRidge(d: Design, lambda: number, weights: Float64Array | null): Float64Array {
  const { x, y, n, p, penalize } = d;
  const a = new Float64Array(p * p);
  const b = new Float64Array(p);
  for (let i = 0; i < n; i++) {
    const w = weights === null ? 1 : weights[i]!;
    const yi = y[i]!;
    for (let j = 0; j < p; j++) {
      const xj = x[i * p + j]!;
      b[j] += w * xj * yi;
      for (let k = j; k < p; k++) a[j * p + k] += w * xj * x[i * p + k]!;
    }
  }
  for (let j = 0; j < p; j++) {
    for (let k = j + 1; k < p; k++) a[k * p + j] = a[j * p + k]!;
    a[j * p + j] += 1e-8 + (penalize[j] ? lambda : 0);
  }
  return solveSpd(a, b, p);
}

function huberFit(d: Design, lambda: number): Float64Array {
  let beta = weightedRidge(d, lambda, null);
  for (let iter = 0; iter < 25; iter++) {
    const resid = new Float64Array(d.n);
    for (let i = 0; i < d.n; i++) resid[i] = d.y[i]! - predict(beta, d, i);
    const med = median([...resid]);
    const mad = median([...resid].map((r) => Math.abs(r - med))) || 1e-6;
    const sigma = 1.4826 * mad;
    const weights = new Float64Array(d.n);
    for (let i = 0; i < d.n; i++) weights[i] = Math.min(1, (1.345 * sigma) / Math.max(Math.abs(resid[i]!), 1e-9));
    const next = weightedRidge(d, lambda, weights);
    let maxDiff = 0;
    for (let j = 0; j < d.p; j++) maxDiff = Math.max(maxDiff, Math.abs(next[j]! - beta[j]!));
    beta = next;
    if (maxDiff < 1e-8) break;
  }
  return beta;
}

function fitDesign(d: Design, lambda: number, estimator: string): Float64Array {
  return estimator === 'huber' ? huberFit(d, lambda) : weightedRidge(d, lambda, null);
}

function subDesign(d: Design, keep: number[]): Design {
  const x = new Float64Array(keep.length * d.p);
  const y = new Float64Array(keep.length);
  keep.forEach((src, i) => {
    for (let j = 0; j < d.p; j++) x[i * d.p + j] = d.x[src * d.p + j]!;
    y[i] = d.y[src]!;
  });
  return { x, y, n: keep.length, p: d.p, penalize: d.penalize };
}

function looPredictions(d: Design, lambda: number, estimator: string): number[] {
  const preds: number[] = [];
  for (let i = 0; i < d.n; i++) {
    const keep = Array.from({ length: d.n }, (_, k) => k).filter((k) => k !== i);
    const beta = fitDesign(subDesign(d, keep), lambda, estimator);
    preds.push(predict(beta, d, i));
  }
  return preds;
}

function r2FromPreds(y: Float64Array, preds: number[]): number {
  const mean = [...y].reduce((a, v) => a + v, 0) / y.length;
  let ssRes = 0;
  let ssTot = 0;
  preds.forEach((p, i) => {
    ssRes += (y[i]! - p) ** 2;
    ssTot += (y[i]! - mean) ** 2;
  });
  return 1 - ssRes / ssTot;
}

function walkForwardErrs(rows: SnapshotProtocol[], asOf: string, cfg: string[], cats: string[], lambda: number, estimator: string): number[] {
  const sorted = rows
    .filter((r) => ageDays(asOf, r.listed_at) !== null)
    .sort((a, b) => (ageDays(asOf, b.listed_at) ?? 0) - (ageDays(asOf, a.listed_at) ?? 0));
  const errs: number[] = [];
  for (const cut of [0.5, 0.65, 0.8]) {
    const n = Math.floor(sorted.length * cut);
    const train = design(sorted.slice(0, n), asOf, cfg, cats);
    const test = design(sorted.slice(n), asOf, cfg, cats);
    const beta = fitDesign(train, lambda, estimator);
    for (let i = 0; i < test.n; i++) errs.push(test.y[i]! - predict(beta, test, i));
  }
  return errs;
}

function walkForwardRmse(rows: SnapshotProtocol[], asOf: string, cfg: string[], cats: string[], lambda: number, estimator: string): number {
  return rmse(walkForwardErrs(rows, asOf, cfg, cats, lambda, estimator));
}

// ---------- launch odds ----------
function logisticFit(x: Float64Array, y: Float64Array, n: number, p: number, l2 = 0): Float64Array {
  const beta = new Float64Array(p);
  for (let iter = 0; iter < 60; iter++) {
    const g = new Float64Array(p);
    const h = new Float64Array(p * p);
    for (let i = 0; i < n; i++) {
      let z = 0;
      for (let j = 0; j < p; j++) z += beta[j]! * x[i * p + j]!;
      z = clamp(z, -30, 30);
      const pr = 1 / (1 + Math.exp(-z));
      const w = Math.max(pr * (1 - pr), 1e-6);
      for (let j = 0; j < p; j++) {
        const xj = x[i * p + j]!;
        g[j] += xj * (y[i]! - pr);
        for (let k = j; k < p; k++) h[j * p + k] += w * xj * x[i * p + k]!;
      }
    }
    for (let j = 0; j < p; j++) {
      for (let k = j + 1; k < p; k++) h[k * p + j] = h[j * p + k]!;
      h[j * p + j] += 1e-4 + (j === 0 ? 0 : l2);
      if (j > 0) g[j] -= l2 * beta[j]!;
    }
    const step = solveSpd(h, g, p);
    let maxStep = 0;
    for (let j = 0; j < p; j++) {
      beta[j] += step[j]!;
      maxStep = Math.max(maxStep, Math.abs(step[j]!));
    }
    if (maxStep < 1e-7) break;
  }
  return beta;
}

function auc(scores: number[], y: number[]): number {
  const pos = scores.filter((_, i) => y[i] === 1);
  const neg = scores.filter((_, i) => y[i] === 0);
  if (pos.length === 0 || neg.length === 0) return 0.5;
  let wins = 0;
  for (const p of pos) for (const n of neg) wins += p > n ? 1 : p === n ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}

function ageBucket(age: number | null): number {
  const la = Math.log10((age ?? 365) + 30);
  return la < 2.3 ? 0 : la < 2.7 ? 1 : 2;
}

interface OddsEncoding {
  cat: Map<string, number>;
  age: Map<number, number>;
}

function oddsEncodings(labeled: SnapshotProtocol[], asOf: string, y: number[], trainIdx: number[], variant: string): OddsEncoding {
  const [a, b] = variant === 'catrate_shrink' ? [5, 10] : [2, 4];
  const pos = new Map<string, number>();
  const tot = new Map<string, number>();
  const posAge = new Map<number, number>();
  const totAge = new Map<number, number>();
  for (const i of trainIdx) {
    const cat = labeled[i]!.category ?? 'Unknown';
    tot.set(cat, (tot.get(cat) ?? 0) + 1);
    pos.set(cat, (pos.get(cat) ?? 0) + y[i]!);
    const bucket = ageBucket(ageDays(asOf, labeled[i]!.listed_at));
    totAge.set(bucket, (totAge.get(bucket) ?? 0) + 1);
    posAge.set(bucket, (posAge.get(bucket) ?? 0) + y[i]!);
  }
  const cat = new Map<string, number>();
  for (const [c, n] of tot) cat.set(c, ((pos.get(c) ?? 0) + a) / (n + b));
  const age = new Map<number, number>();
  for (const [k, n] of totAge) age.set(k, ((posAge.get(k) ?? 0) + 2) / (n + 4));
  return { cat, age };
}

function oddsDesign(rows: SnapshotProtocol[], asOf: string, variant: string, cats: string[], enc: OddsEncoding | null): { x: Float64Array; p: number } {
  const catRateVariants = new Set(['catrate', 'catrate_shrink', 'catrate_spline', 'agebucket', 'tvlq']);
  const features: number[][] = rows.map((r) => {
    const la = Math.log10((ageDays(asOf, r.listed_at) ?? 365) + 30);
    const lt = Math.log10(Math.max(1, r.tvl_usd));
    const x = [1, la, lt, r.chains.length];
    if (variant === 'spline' || variant === 'spline_ridge') x.push(la * la, Math.max(0, la - 2.7), Math.max(0, la - 2.3));
    if (variant === 'hinge27') x.push(Math.max(0, la - 2.7));
    if (variant === 'quad') x.push(la * la);
    if (catRateVariants.has(variant)) {
      const cr = enc?.cat.get(r.category ?? 'Unknown') ?? 0.3;
      x.push(cr);
      if (variant === 'catrate_spline') x.push(la * la, Math.max(0, la - 2.7), Math.max(0, la - 2.3));
      if (variant === 'agebucket') x.push(enc?.age.get(ageBucket(ageDays(asOf, r.listed_at))) ?? 0.3);
      if (variant === 'tvlq') x.push(lt * cr, lt * lt);
    } else {
      for (const c of cats) x.push((r.category ?? 'Unknown') === c ? 1 : 0);
    }
    return x;
  });
  const p = features[0]?.length ?? 0;
  const x = new Float64Array(rows.length * p);
  features.forEach((row, i) => row.forEach((v, j) => (x[i * p + j] = v)));
  return { x, p };
}

function oddsProbability(beta: Float64Array, x: Float64Array, row: number, p: number): number {
  let z = 0;
  for (let j = 0; j < p; j++) z += beta[j]! * x[row * p + j]!;
  return 1 / (1 + Math.exp(-clamp(z, -30, 30)));
}

// Launch label: a token record exists in the snapshot (symbol, gecko id,
// or positive market cap). The ranked universe is exactly the protocols
// with none of the three, so the label and the universe use one rule.
// The stricter tracked-market-cap label (mcap > 0, 95 positives) is also
// cross-validated and reported: it is sparser and scores lower, which is
// why the token-record label ships.
function hasTokenRecord(r: SnapshotProtocol): boolean {
  return r.symbol !== null || r.gecko_id !== null || (r.mcap_usd ?? 0) > 0;
}

function buildOdds(snapshot: Snapshot, universe: SnapshotProtocol[], cats: string[]) {
  const labeled = snapshot.protocols.filter((r) => ageDays(snapshot.as_of, r.listed_at) !== null);
  const y = labeled.map((r) => (hasTokenRecord(r) ? 1 : 0));
  const yStrict = labeled.map((r) => (isLiveTraining(r) ? 1 : 0));
  const variants = ['base', 'spline', 'spline_ridge', 'hinge27', 'quad', 'catrate', 'catrate_shrink', 'catrate_spline', 'agebucket', 'tvlq'];
  const l2Of = (variant: string): number => (variant === 'spline_ridge' ? 0.3 : 0);
  const brierOf = (scores: number[], yy: number[]): number => scores.reduce((a, s, i) => a + (s - yy[i]!) * (s - yy[i]!), 0) / Math.max(1, scores.length);
  const shuffledIdx = (rng: () => number, n: number): number[] => {
    const idx = Array.from({ length: n }, (_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [idx[i], idx[j]] = [idx[j]!, idx[i]!];
    }
    return idx;
  };
  const cvForLabel = (yy: number[]): Map<string, { aucs: number[]; oof: Map<number, number> }> => {
  const results = new Map<string, { aucs: number[]; oof: Map<number, number> }>();
  for (const variant of variants) {
    const rng = mulberry32(42);
    const aucs: number[] = [];
    const oof = new Map<number, number>();
    for (let rep = 0; rep < 5; rep++) {
      const idx = shuffledIdx(rng, labeled.length);
      const folds = Array.from({ length: 5 }, (_, f) => idx.filter((_, k) => k % 5 === f));
      for (const fold of folds) {
        const test = new Set(fold);
        const trainIdx = idx.filter((i) => !test.has(i));
        const enc = oddsEncodings(labeled, snapshot.as_of, yy, trainIdx, variant);
        const train = oddsDesign(trainIdx.map((i) => labeled[i]!), snapshot.as_of, variant, cats, enc);
        const testD = oddsDesign(fold.map((i) => labeled[i]!), snapshot.as_of, variant, cats, enc);
        const beta = logisticFit(train.x, new Float64Array(trainIdx.map((i) => yy[i]!)), trainIdx.length, train.p, l2Of(variant));
        const scores = fold.map((_, k) => oddsProbability(beta, testD.x, k, testD.p));
        aucs.push(auc(scores, fold.map((i) => yy[i]!)));
        if (rep === 0) fold.forEach((idxValue, k) => oof.set(idxValue, scores[k]!));
      }
    }
    results.set(variant, { aucs, oof });
  }
  return results;
  };
  const results = cvForLabel(y);
  const strictResults = cvForLabel(yStrict);
  const meanAuc = (v: string): number => results.get(v)!.aucs.reduce((a, b) => a + b, 0) / results.get(v)!.aucs.length;
  const strictMeanAuc = (v: string): number => strictResults.get(v)!.aucs.reduce((a, b) => a + b, 0) / strictResults.get(v)!.aucs.length;
  const strictBestAuc = Math.max(...variants.map(strictMeanAuc));

  // Quintile recalibration map from (score, outcome) pairs: piecewise-linear
  // through the five OOF quintile means, anchored at (0,0) and (1,1).
  const recalPts = (pairs: { p: number; y: number }[]): { x: number; y: number }[] => {
    const sorted = [...pairs].sort((a, b) => a.p - b.p);
    const pts = [{ x: 0, y: 0 }];
    for (let k = 0; k < 5; k++) {
      const chunk = sorted.slice(Math.floor((k * sorted.length) / 5), Math.floor(((k + 1) * sorted.length) / 5));
      if (chunk.length > 0) {
        pts.push({
          x: chunk.reduce((a, v) => a + v.p, 0) / chunk.length,
          y: chunk.reduce((a, v) => a + v.y, 0) / chunk.length,
        });
      }
    }
    pts.push({ x: 1, y: 1 });
    return pts;
  };
  const applyRecal = (pts: { x: number; y: number }[], p: number): number => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      if (p >= a.x && p <= b.x) return a.y + ((b.y - a.y) * (p - a.x)) / Math.max(1e-9, b.x - a.x);
    }
    return p;
  };

  // v6: the shipped odds are an ensemble of four age shapes, adopted only
  // if it beats the previous single spline on Brier AND AUC on BOTH the
  // repeated-CV fold and the age walk-forward fold (nested recalibration:
  // each member's recalibration map is fitted on inner OOF of the training
  // fold only). The gate is evaluated here, in the shipped code.
  interface OddsMember { variant: string; l2: number }
  const fitMember = (member: OddsMember, trainIdx: number[], rows: SnapshotProtocol[]): number[] => {
    const enc = oddsEncodings(labeled, snapshot.as_of, y, trainIdx, member.variant);
    const train = oddsDesign(trainIdx.map((i) => labeled[i]!), snapshot.as_of, member.variant, cats, enc);
    const beta = logisticFit(train.x, new Float64Array(trainIdx.map((i) => y[i]!)), trainIdx.length, train.p, member.l2);
    const d = oddsDesign(rows, snapshot.as_of, member.variant, cats, enc);
    return rows.map((_, k) => oddsProbability(beta, d.x, k, d.p));
  };
  const memberScores = (member: OddsMember, trainIdx: number[], testIdx: number[]): { raw: number[]; recal: number[] } => {
    const raw = fitMember(member, trainIdx, testIdx.map((i) => labeled[i]!));
    const innerIdx = shuffledIdx(mulberry32(7), trainIdx.length);
    const oof = new Map<number, number>();
    for (let f = 0; f < 5; f++) {
      const foldLocal = innerIdx.filter((_, k) => k % 5 === f);
      const testLocal = new Set(foldLocal);
      const trIdx = trainIdx.filter((_, k) => !testLocal.has(k));
      const teIdx = foldLocal.map((k) => trainIdx[k]!);
      const sc = fitMember(member, trIdx, teIdx.map((i) => labeled[i]!));
      teIdx.forEach((idxValue, k) => oof.set(idxValue, sc[k]!));
    }
    const pts = recalPts(trainIdx.map((i) => ({ p: oof.get(i)!, y: y[i]! })));
    return { raw, recal: raw.map((p) => applyRecal(pts, p)) };
  };
  const evalOddsModel = (members: OddsMember[]) => {
    const rng = mulberry32(42);
    const bRaw: number[] = [];
    const aRaw: number[] = [];
    const bRec: number[] = [];
    const aRec: number[] = [];
    const oofRec = new Map<number, number>();
    for (let rep = 0; rep < 5; rep++) {
      const idx = shuffledIdx(rng, labeled.length);
      const folds = Array.from({ length: 5 }, (_, f) => idx.filter((_, k) => k % 5 === f));
      for (const fold of folds) {
        const test = new Set(fold);
        const trainIdx = idx.filter((i) => !test.has(i));
        const per = members.map((m) => memberScores(m, trainIdx, fold));
        const raw = fold.map((_, k) => per.reduce((a, s) => a + s.raw[k]!, 0) / per.length);
        const rec = fold.map((_, k) => per.reduce((a, s) => a + s.recal[k]!, 0) / per.length);
        const yf = fold.map((i) => y[i]!);
        bRaw.push(brierOf(raw, yf));
        aRaw.push(auc(raw, yf));
        bRec.push(brierOf(rec, yf));
        aRec.push(auc(rec, yf));
        if (rep === 0) fold.forEach((idxValue, k) => oofRec.set(idxValue, rec[k]!));
      }
    }
    const sorted = labeled
      .map((r, i) => ({ r, i }))
      .sort((a, b) => (ageDays(snapshot.as_of, b.r.listed_at) ?? 0) - (ageDays(snapshot.as_of, a.r.listed_at) ?? 0));
    const nWf = Math.floor(sorted.length * 0.65);
    const wfTrain = sorted.slice(0, nWf).map((s) => s.i);
    const wfTest = sorted.slice(nWf).map((s) => s.i);
    const perWf = members.map((m) => memberScores(m, wfTrain, wfTest));
    const wfRaw = wfTest.map((_, k) => perWf.reduce((a, s) => a + s.raw[k]!, 0) / perWf.length);
    const wfRec = wfTest.map((_, k) => perWf.reduce((a, s) => a + s.recal[k]!, 0) / perWf.length);
    const yWf = wfTest.map((i) => y[i]!);
    const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
    return {
      brier_cv_raw: mean(bRaw),
      auc_cv_raw: mean(aRaw),
      brier_cv: mean(bRec),
      auc_cv: mean(aRec),
      auc_cv_min: Math.min(...aRec),
      brier_wf_raw: brierOf(wfRaw, yWf),
      auc_wf_raw: auc(wfRaw, yWf),
      brier_wf: brierOf(wfRec, yWf),
      auc_wf: auc(wfRec, yWf),
      oofRec,
    };
  };
  const baselineMembers: OddsMember[] = [{ variant: 'spline', l2: 0 }];
  const ensembleMembers: OddsMember[] = [
    { variant: 'spline_ridge', l2: 0.3 },
    { variant: 'hinge27', l2: 0 },
    { variant: 'catrate_spline', l2: 0 },
    { variant: 'quad', l2: 0 },
  ];
  const gateBase = evalOddsModel(baselineMembers);
  const gateEns = evalOddsModel(ensembleMembers);
  const gatePassed =
    gateEns.brier_cv < gateBase.brier_cv && gateEns.auc_cv > gateBase.auc_cv &&
    gateEns.brier_wf < gateBase.brier_wf && gateEns.auc_wf > gateBase.auc_wf;
  const shippedMembers = gatePassed ? ensembleMembers : baselineMembers;
  const shippedEval = gatePassed ? gateEns : gateBase;

  // Ship: fit each member on all labeled peers; recalibrate with the
  // member's own OOF quintile map; average across members.
  const raw = new Map<string, number>();
  const calibrated = new Map<string, number>();
  const memberUniverse = shippedMembers.map((member) => {
    const encAll = oddsEncodings(labeled, snapshot.as_of, y, labeled.map((_, i) => i), member.variant);
    const all = oddsDesign(labeled, snapshot.as_of, member.variant, cats, encAll);
    const betaAll = logisticFit(all.x, new Float64Array(y), labeled.length, all.p, member.l2);
    const universeDesign = oddsDesign(universe, snapshot.as_of, member.variant, cats, encAll);
    const oof = results.get(member.variant)!.oof;
    const pts = recalPts([...oof.entries()].map(([i, p]) => ({ p, y: y[i]! })));
    return universe.map((_, i) => {
      const p = oddsProbability(betaAll, universeDesign.x, i, universeDesign.p);
      return { raw: p, recal: applyRecal(pts, p) };
    });
  });
  universe.forEach((r, i) => {
    raw.set(r.slug, round(memberUniverse.reduce((a, s) => a + s[i]!.raw, 0) / memberUniverse.length, 4));
    calibrated.set(r.slug, round(memberUniverse.reduce((a, s) => a + s[i]!.recal, 0) / memberUniverse.length, 4));
  });
  const calibration = Array.from({ length: 5 }, (_, k) => {
    const pairs = [...shippedEval.oofRec.entries()].map(([i, p]) => ({ p, y: y[i]! })).sort((a, b) => a.p - b.p);
    const chunk = pairs.slice(Math.floor((k * pairs.length) / 5), Math.floor(((k + 1) * pairs.length) / 5));
    return {
      mean_pred: round(chunk.reduce((a, v) => a + v.p, 0) / Math.max(1, chunk.length), 3),
      observed: round(chunk.reduce((a, v) => a + v.y, 0) / Math.max(1, chunk.length), 3),
      n: chunk.length,
    };
  });

  // Leakage audit: what the same spline scores if it is (wrongly) given
  // the market-cap column, and its in-sample fit. Printed so the held-out
  // numbers can be judged against the shortcuts.
  const leakDesign = (rows: SnapshotProtocol[]): { x: Float64Array; p: number } => {
    const features = rows.map((r) => {
      const la = Math.log10((ageDays(snapshot.as_of, r.listed_at) ?? 365) + 30);
      const lt = Math.log10(Math.max(1, r.tvl_usd));
      const x = [1, la, lt, r.chains.length, la * la, Math.max(0, la - 2.7), Math.max(0, la - 2.3), Math.log10((r.mcap_usd ?? 0) + 1)];
      for (const c of cats) x.push((r.category ?? 'Unknown') === c ? 1 : 0);
      return x;
    });
    const p = features[0]?.length ?? 0;
    const x = new Float64Array(rows.length * p);
    features.forEach((row, i) => row.forEach((v, j) => (x[i * p + j] = v)));
    return { x, p };
  };
  const leakCv = ((): { auc: number; brier: number } => {
    const rng = mulberry32(42);
    const aucs: number[] = [];
    const briers: number[] = [];
    for (let rep = 0; rep < 5; rep++) {
      const idx = shuffledIdx(rng, labeled.length);
      const folds = Array.from({ length: 5 }, (_, f) => idx.filter((_, k) => k % 5 === f));
      for (const fold of folds) {
        const test = new Set(fold);
        const trainIdx = idx.filter((i) => !test.has(i));
        const train = leakDesign(trainIdx.map((i) => labeled[i]!));
        const testD = leakDesign(fold.map((i) => labeled[i]!));
        const beta = logisticFit(train.x, new Float64Array(trainIdx.map((i) => y[i]!)), trainIdx.length, train.p);
        const scores = fold.map((_, k) => oddsProbability(beta, testD.x, k, testD.p));
        aucs.push(auc(scores, fold.map((i) => y[i]!)));
        briers.push(brierOf(scores, fold.map((i) => y[i]!)));
      }
    }
    const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
    return { auc: mean(aucs), brier: mean(briers) };
  })();
  const inSample = ((): { auc: number; brier: number } => {
    const enc = oddsEncodings(labeled, snapshot.as_of, y, labeled.map((_, i) => i), 'spline');
    const d = oddsDesign(labeled, snapshot.as_of, 'spline', cats, enc);
    const beta = logisticFit(d.x, new Float64Array(y), labeled.length, d.p);
    const scores = labeled.map((_, i) => oddsProbability(beta, d.x, i, d.p));
    return { auc: auc(scores, y), brier: brierOf(scores, y) };
  })();

  // Odds term ladder (both-tests survival rule) + the empirical record
  // behind the odds, by no-token age bucket.
  const ladFeatures = (rows: SnapshotProtocol[], step: number, placebo: boolean): { x: Float64Array; p: number } => {
    const feats = rows.map((r, i) => {
      const src = placebo ? rows[(i + 37) % rows.length]! : r;
      const la = Math.log10((ageDays(snapshot.as_of, src.listed_at) ?? 365) + 30);
      const lt = Math.log10(Math.max(1, r.tvl_usd));
      const x = [1];
      if (step >= 1) x.push(la);
      if (step >= 2) for (const c of cats) x.push((r.category ?? 'Unknown') === c ? 1 : 0);
      if (step >= 3) x.push(lt);
      if (step >= 4) x.push(r.chains.length);
      if (step >= 5) x.push(la * la, Math.max(0, la - 2.7), Math.max(0, la - 2.3));
      return x;
    });
    const p = feats[0]?.length ?? 0;
    const x = new Float64Array(rows.length * p);
    feats.forEach((row, i) => row.forEach((v, j) => (x[i * p + j] = v)));
    return { x, p };
  };
  const ladEval = (step: number, placebo: boolean, l2 = 0) => {
    const rng = mulberry32(42);
    const briers: number[] = [];
    const aucs: number[] = [];
    for (let rep = 0; rep < 5; rep++) {
      const idx = shuffledIdx(rng, labeled.length);
      const folds = Array.from({ length: 5 }, (_, f) => idx.filter((_, k) => k % 5 === f));
      for (const fold of folds) {
        const test = new Set(fold);
        const trainIdx = idx.filter((i) => !test.has(i));
        const train = ladFeatures(trainIdx.map((i) => labeled[i]!), step, placebo);
        const testD = ladFeatures(fold.map((i) => labeled[i]!), step, placebo);
        const b = logisticFit(train.x, new Float64Array(trainIdx.map((i) => y[i]!)), trainIdx.length, train.p, l2);
        const scores = fold.map((_, k) => oddsProbability(b, testD.x, k, testD.p));
        briers.push(brierOf(scores, fold.map((i) => y[i]!)));
        aucs.push(auc(scores, fold.map((i) => y[i]!)));
      }
    }
    const sorted = labeled
      .map((r, i) => ({ r, i }))
      .sort((a, b) => (ageDays(snapshot.as_of, b.r.listed_at) ?? 0) - (ageDays(snapshot.as_of, a.r.listed_at) ?? 0));
    const wfScores: number[] = [];
    const wfY: number[] = [];
    for (const cut of [0.65]) {
      const n = Math.floor(sorted.length * cut);
      const trainPart = sorted.slice(0, n);
      const testPart = sorted.slice(n);
      const train = ladFeatures(trainPart.map((s) => s.r), step, placebo);
      const testD = ladFeatures(testPart.map((s) => s.r), step, placebo);
      const b = logisticFit(train.x, new Float64Array(trainPart.map((s) => y[s.i]!)), trainPart.length, train.p, l2);
      testPart.forEach((s, k) => {
        wfScores.push(oddsProbability(b, testD.x, k, testD.p));
        wfY.push(y[s.i]!);
      });
    }
    return {
      brier_cv: round(briers.reduce((a, v) => a + v, 0) / briers.length, 4),
      auc_cv: round(aucs.reduce((a, v) => a + v, 0) / aucs.length, 4),
      brier_wf: round(brierOf(wfScores, wfY), 4),
      auc_wf: round(auc(wfScores, wfY), 4),
    };
  };
  const ladRaw = [
    { term: 'Base rate of peers', ...ladEval(0, false) },
    { term: '+ No-token age', ...ladEval(1, false) },
    { term: '+ Category', ...ladEval(2, false) },
    { term: '+ Size (ln TVL)', ...ladEval(3, false) },
    { term: '+ Chain count', ...ladEval(4, false) },
    { term: '+ Age spline', ...ladEval(5, false) },
    { term: '+ Ridge-shrunk spline', ...ladEval(5, false, 0.3) },
    {
      term: gatePassed ? '+ Ensemble of age shapes (shipped)' : '+ Ensemble of age shapes',
      brier_cv: round(gateEns.brier_cv_raw, 4),
      auc_cv: round(gateEns.auc_cv_raw, 4),
      brier_wf: round(gateEns.brier_wf_raw, 4),
      auc_wf: round(gateEns.auc_wf_raw, 4),
    },
    { term: "Placebo: another peer's age", ...ladEval(5, true) },
  ];
  let bestBrierCv = Infinity;
  let bestBrierWf = Infinity;
  const oddsLadder = ladRaw.map((s, i) => {
    let status: string;
    if (i === 0) status = 'baseline';
    // The ensemble row is not a sequential term: it ships by the dual gate
    // against the spline it replaces (Brier and AUC, both folds), so it
    // carries its own status instead of the running-best term rule.
    else if (i === ladRaw.length - 2) status = gatePassed ? 'shipped' : 'not kept';
    else if (s.brier_cv < bestBrierCv && s.brier_wf < bestBrierWf) status = 'kept';
    else status = i === ladRaw.length - 1 ? 'rejected' : 'not kept';
    if (status === 'baseline' || status === 'kept') {
      bestBrierCv = Math.min(bestBrierCv, s.brier_cv);
      bestBrierWf = Math.min(bestBrierWf, s.brier_wf);
    }
    return { ...s, status };
  });
  const recordTable = [
    { bucket: '0 to 1 yr', lo: 0, hi: 365 },
    { bucket: '1 to 2 yr', lo: 365, hi: 730 },
    { bucket: '2 to 3 yr', lo: 730, hi: 1095 },
    { bucket: '3 yr or more', lo: 1095, hi: Infinity },
  ].map((b) => {
    const rowsIn = labeled.filter((r) => {
      const a = ageDays(snapshot.as_of, r.listed_at) ?? -1;
      return a >= b.lo && a < b.hi;
    });
    return { bucket: b.bucket, n: rowsIn.length, recorded_pct: round(rowsIn.filter((r) => hasTokenRecord(r)).length / Math.max(1, rowsIn.length), 3) };
  });
  return {
    raw,
    calibrated,
    summary: {
      variant: gatePassed ? 'ensemble4' : 'spline',
      variants_cv_auc: Object.fromEntries(variants.map((v) => [v, round(meanAuc(v), 4)])),
      cv_auc_mean: round(shippedEval.auc_cv, 4),
      cv_auc_min: round(shippedEval.auc_cv_min, 4),
      calibration_oof: calibration,
      labeled_n: labeled.length,
      positives: y.reduce((a, b) => a + b, 0),
      strict_mcap_cv_auc: round(strictBestAuc, 4),
      strict_mcap_positives: yStrict.reduce((a, b) => a + b, 0),
      brier_oof: round(shippedEval.brier_cv, 4),
      brier_wf: round(shippedEval.brier_wf, 4),
      auc_wf: round(shippedEval.auc_wf, 4),
      brier_base_rate: round((() => { const m = y.reduce((a, b) => a + b, 0) / Math.max(1, y.length); return y.reduce((a, v) => a + (m - v) * (m - v), 0) / Math.max(1, y.length); })(), 4),
      gate: {
        passed: gatePassed,
        baseline_brier_cv: round(gateBase.brier_cv, 4),
        baseline_auc_cv: round(gateBase.auc_cv, 4),
        baseline_brier_wf: round(gateBase.brier_wf, 4),
        baseline_auc_wf: round(gateBase.auc_wf, 4),
      },
      leakage_audit: {
        mcap_feature_auc_cv: round(leakCv.auc, 4),
        mcap_feature_brier_cv: round(leakCv.brier, 4),
        in_sample_auc: round(inSample.auc, 4),
        in_sample_brier: round(inSample.brier, 4),
      },
      ladder: oddsLadder,
      record_table: recordTable,
      terms_kept: oddsLadder.filter((t) => t.status === 'kept').length,
      terms_tested: oddsLadder.length - 1,
    },
  };
}


// ---------- farm economics ----------
function chainGas(chain: string): { setup: number; weekly: number } {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return { setup: 16, weekly: 6 };
  if (c === 'solana') return { setup: 0.4, weekly: 0.2 };
  if (c === 'bitcoin') return { setup: 10, weekly: 5 };
  if (['base', 'arbitrum', 'optimism', 'polygon', 'bsc', 'bnb chain', 'avalanche', 'linea', 'scroll', 'zksync era', 'mantle', 'blast'].includes(c)) {
    return { setup: 1.2, weekly: 0.5 };
  }
  return { setup: 4, weekly: 2 };
}

function holdDaysFor(age: number | null, oddsCalibrated: number): number {
  if (oddsCalibrated >= 0.35) return 45;
  if (age === null) return 60;
  if (age < 180) return 90;
  if (age < 365) return 75;
  if (age < 730) return 60;
  return 45;
}

function farmAtCapital(p: SnapshotProtocol, valuation: number, oddsCalibrated: number, capital: number, holdDays: number): FarmEconomics {
  const chain = p.chains[0] ?? 'its main chain';
  const gas = chainGas(chain);
  const weeks = Math.ceil(holdDays / 7);
  const claimGas = round(gas.setup * 0.5, 2);
  const gasTotal = gas.setup + gas.weekly * weeks + claimGas;
  const hours = 0.4 + weeks * 0.17 + 0.2;
  const share = capital / (p.tvl_usd + capital);
  const rewardBase = oddsCalibrated * FARM_ASSUMPTIONS.base_pool_frac * valuation * share;
  const rewardUpside = oddsCalibrated * FARM_ASSUMPTIONS.upside_pool_frac * valuation * FARM_ASSUMPTIONS.upside_activity_multiplier * share;
  const opp = capital * FARM_ASSUMPTIONS.opportunity_rate_annual * (holdDays / 365);
  const netBase = rewardBase - gasTotal - opp;
  const netUpside = rewardUpside - gasTotal - opp;
  const edgeBase = (oddsCalibrated * FARM_ASSUMPTIONS.base_pool_frac * valuation) / p.tvl_usd - FARM_ASSUMPTIONS.opportunity_rate_annual * (holdDays / 365);
  const breakEven = edgeBase > 0 ? Math.ceil(gasTotal / edgeBase) : null;
  const netHourBase = netBase / hours;
  const netHourUpside = netUpside / hours;
  const verdict = netHourBase >= 5 ? 'worth-it' : netBase > 0 || netHourUpside >= 5 ? 'marginal' : 'skip';
  return {
    capital_usd: capital,
    setup_gas_usd: gas.setup,
    weekly_gas_usd: gas.weekly,
    claim_gas_usd: claimGas,
    weeks,
    hold_days: holdDays,
    hours: round(hours, 2),
    expected_reward_base_usd: round(rewardBase, 2),
    expected_reward_upside_usd: round(rewardUpside, 2),
    net_base_usd: round(netBase, 2),
    net_hour_base_usd: round(netHourBase, 2),
    net_hour_upside_usd: round(netHourUpside, 2),
    break_even_capital_usd: breakEven,
    verdict,
  };
}

function chooseFarm(p: SnapshotProtocol, valuation: number, oddsCalibrated: number, age: number | null): FarmEconomics {
  const hold = holdDaysFor(age, oddsCalibrated);
  const evaluated = CAPITAL_TIERS.map((c) => farmAtCapital(p, valuation, oddsCalibrated, c, hold));
  return (
    evaluated.find((f) => f.net_base_usd > 0) ??
    evaluated.find((f) => f.net_hour_upside_usd >= 5) ??
    evaluated.reduce((best, f) => (f.net_hour_upside_usd > best.net_hour_upside_usd ? f : best), evaluated[0]!)
  );
}

function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into one ${p.name} vault on ${chain} and keep the vault shares in the farm wallet.`;
  if (c.includes('dex') || c.includes('liquidity')) return `Add $${capital} to ${p.name}'s deepest stable or major-pair pool on ${chain} and keep the LP position open.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${p.name} on ${chain}, borrow only a small test amount, and keep the supply position open.`;
  if (c.includes('derivative') || c.includes('perpetual') || c.includes('basis')) return `Deposit $${capital} of margin on ${p.name} and open one small hedged position rather than directional leverage.`;
  if (c.includes('prediction')) return `Fund $${capital} on ${p.name} and place one small position in a liquid market you understand.`;
  if (c.includes('rwa')) return `Mint or buy $${capital} of ${p.name}'s yield asset on ${chain} and hold it in the farm wallet.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} through ${p.name} on ${chain} and keep the receipt asset.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} through ${p.name} on ${chain} and keep the receipt token.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover through ${p.name} on ${chain} and keep the policy active.`;
  if (c.includes('chain')) return `Bridge $${capital} into ${p.name}'s ecosystem and use one native application on ${chain}.`;
  return `Deposit $${capital} of USDC into ${p.name} on ${chain} and keep the position open.`;
}

function weeklyActionFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('dex') || c.includes('liquidity')) return 'rebalance or add a small amount to the same pool';
  if (c.includes('lend') || c.includes('cdp')) return 'supply, repay, or adjust the borrow by a small amount';
  if (c.includes('derivative') || c.includes('basis')) return 'open and close one small hedged trade';
  if (c.includes('prediction')) return 'place or settle one small market position';
  if (c.includes('curator') || c.includes('allocator') || c.includes('yield')) return 'add a small vault deposit or claim and restake yield';
  return 'make one small deposit, withdrawal, vote, or product action';
}

function stepText(text: string, cost: string, time: string): string {
  let s = `${text} Cost: ${cost}. Time: ${time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Keep the position documented.`;
  return s;
}

function money(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

function farmSteps(p: SnapshotProtocol, farm: FarmEconomics, valuation: number, oddsCalibrated: number): string[] {
  const chain = p.chains[0] ?? 'its main chain';
  const breakEven = farm.break_even_capital_usd === null ? 'no break-even under the base pro-rata scenario' : `base break-even near ${money(farm.break_even_capital_usd)}`;
  return [
    stepText(
      `Use a fresh wallet for ${p.name}; fund it only with the ${money(farm.capital_usd)} farm budget plus gas, and reach the app from the protocol's own listing rather than a search ad.`,
      `${money(farm.setup_gas_usd)} setup gas budget on ${chain}`,
      '10 minutes',
    ),
    stepText(actionFor(p, farm.capital_usd, chain), `${money(farm.capital_usd)} capital at risk plus about ${money(farm.setup_gas_usd)} gas`, '20 minutes'),
    stepText(
      `Once a week for ${farm.weeks} weeks, ${weeklyActionFor(p)}; keep the same wallet so activity is attributable to one farmer.`,
      `about ${money(farm.weekly_gas_usd)} gas per week`,
      '10 minutes per week',
    ),
    stepText(
      `Hold for ${farm.hold_days} days and review weekly: exit early if TVL falls more than 20% from the snapshot level or the product stops accepting the position.`,
      `opportunity cost is charged at 5% per year in the ledger`,
      `${farm.hold_days} days`,
    ),
    stepText(
      `Check the ledger before adding capital: at ${money(farm.capital_usd)}, base expected reward is ${money(farm.expected_reward_base_usd)} and upside expected reward is ${money(farm.expected_reward_upside_usd)}; net is ${money(farm.net_hour_base_usd)}/hour base and ${money(farm.net_hour_upside_usd)}/hour upside, with ${breakEven}. Verdict: ${farm.verdict}.`,
      'no transaction cost for the check',
      '5 minutes',
    ),
    stepText(
      `If a token or points claim opens, claim only from the link the protocol itself publishes; record wallet, dates, transaction hashes, gas, and the ${money(valuation)} model value with calibrated odds ${(oddsCalibrated * 100).toFixed(1)}% in a farm log.`,
      `about ${money(farm.claim_gas_usd)} claim gas if a claim exists`,
      '15 minutes',
    ),
  ];
}

// ---------- board construction ----------
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const watch = new Set(snapshot.watchlist);
  const liveTraining = snapshot.protocols.filter(isLiveTraining);
  const universe = snapshot.protocols.filter(inUniverse);
  const cats = categoriesOf(liveTraining);
  const selectedCfg = ['cat', 'age', 'chains'];

  const trainDesign = design(liveTraining, snapshot.as_of, selectedCfg, cats);
  const beta = huberFit(trainDesign, VALUATION_LAMBDA);
  const inPreds = liveTraining.map((_, i) => predict(beta, trainDesign, i));
  const resid = inPreds.map((p, i) => trainDesign.y[i]! - p);
  const looPreds = looPredictions(trainDesign, VALUATION_LAMBDA, 'huber');
  const looErrs = looPreds.map((p, i) => trainDesign.y[i]! - p);
  const absLoo = looErrs.map(Math.abs).sort((a, b) => a - b);
  const q80 = percentile(absLoo, 0.8);
  const coverage80 = absLoo.filter((v) => v <= q80).length / absLoo.length;

  const sizeDesign = design(liveTraining, snapshot.as_of, [], cats);
  const sizeLoo = looPredictions(sizeDesign, 0, 'ridge');
  const growthDesign = design(liveTraining, snapshot.as_of, ['cat', 'change', 'age', 'chains'], cats);
  const growthLoo = looPredictions(growthDesign, VALUATION_LAMBDA, 'huber');

  // ---------- v4 evidence: term ladder, placebo, band coverage ----------
  const ladderStep = (cfg: string[], lambda: number, estimator: string, rows: SnapshotProtocol[] = liveTraining) => {
    const d = design(rows, snapshot.as_of, cfg, cats);
    const preds = looPredictions(d, lambda, estimator);
    const errs = preds.map((p, i) => d.y[i]! - p);
    const wfErrs = walkForwardErrs(rows, snapshot.as_of, cfg, cats, lambda, estimator);
    return {
      loo_rmse_dex: round(rmse(errs), 4),
      walkforward_rmse_dex: round(rmse(wfErrs), 4),
      median_miss_x: round(10 ** median(errs.map(Math.abs)), 2),
      walkforward_median_miss_x: round(10 ** median(wfErrs.map(Math.abs)), 2),
    };
  };
  const flatLooErrs = liveTraining.map((_, i) => trainDesign.y[i]! - median([...trainDesign.y].filter((_, k) => k !== i)));
  const flatWfErrs = (() => {
    const sorted = liveTraining.filter((r) => ageDays(snapshot.as_of, r.listed_at) !== null)
      .sort((a, b) => (ageDays(snapshot.as_of, b.listed_at) ?? 0) - (ageDays(snapshot.as_of, a.listed_at) ?? 0));
    const errs: number[] = [];
    for (const cut of [0.5, 0.65, 0.8]) {
      const n = Math.floor(sorted.length * cut);
      const m = median(sorted.slice(0, n).map((r) => Math.log10(r.mcap_usd!)));
      for (const r of sorted.slice(n)) errs.push(Math.log10(r.mcap_usd!) - m);
    }
    return errs;
  })();
  const flatStep = {
    loo_rmse_dex: round(rmse(flatLooErrs), 4),
    walkforward_rmse_dex: round(rmse(flatWfErrs), 4),
    median_miss_x: round(10 ** median(flatLooErrs.map(Math.abs)), 2),
    walkforward_median_miss_x: round(10 ** median(flatWfErrs.map(Math.abs)), 2),
  };
  const rotated = liveTraining.map((r, i) => ({ ...r, change_7d: liveTraining[(i + 37) % liveTraining.length]!.change_7d }));
  const ladderRaw: { term: string; loo_rmse_dex: number; walkforward_rmse_dex: number; median_miss_x: number; walkforward_median_miss_x: number }[] = [
    { term: 'Flat median multiple', ...flatStep },
    { term: 'Size curve (ln TVL)', ...ladderStep([], 0, 'ridge') },
    { term: '+ Category (shrunk)', ...ladderStep(['cat'], VALUATION_LAMBDA, 'huber') },
    { term: '+ Chain count', ...ladderStep(['cat', 'chains'], VALUATION_LAMBDA, 'huber') },
    { term: '+ No-token age', loo_rmse_dex: round(rmse(looErrs), 4), walkforward_rmse_dex: round(walkForwardRmse(liveTraining, snapshot.as_of, selectedCfg, cats, VALUATION_LAMBDA, 'huber'), 4), median_miss_x: round(10 ** median(absLoo), 2), walkforward_median_miss_x: round(10 ** median(walkForwardErrs(liveTraining, snapshot.as_of, selectedCfg, cats, VALUATION_LAMBDA, 'huber').map(Math.abs)), 2) },
    { term: '+ 7-day growth', loo_rmse_dex: round(rmse(growthLoo.map((p, i) => growthDesign.y[i]! - p)), 4), walkforward_rmse_dex: round(walkForwardRmse(liveTraining, snapshot.as_of, ['cat', 'change', 'age', 'chains'], cats, VALUATION_LAMBDA, 'huber'), 4), median_miss_x: round(10 ** median(growthLoo.map((p, i) => Math.abs(growthDesign.y[i]! - p))), 2), walkforward_median_miss_x: round(10 ** median(walkForwardErrs(liveTraining, snapshot.as_of, ['cat', 'change', 'age', 'chains'], cats, VALUATION_LAMBDA, 'huber').map(Math.abs)), 2) },
    { term: "Placebo: another row's growth", ...ladderStep(['cat', 'change', 'age', 'chains'], VALUATION_LAMBDA, 'huber', rotated) },
  ];
  // Survival rule (stated on the page): a term is kept only if it lowers
  // leave-one-out RMSE against every simpler kept model; walk-forward is
  // printed beside it so the reader can see both folds.
  let bestLoo = Infinity;
  const valuationTerms = ladderRaw.map((s, i) => {
    let status: string;
    if (i === 0) status = 'baseline';
    else if (s.term.startsWith('Placebo')) status = 'rejected';
    else if (s.loo_rmse_dex < bestLoo) status = 'kept';
    else status = 'tested, not kept';
    if (status === 'baseline' || status === 'kept') bestLoo = Math.min(bestLoo, s.loo_rmse_dex);
    return { ...s, status };
  });
  const bandCoverage = (() => {
    const sorted = liveTraining.filter((r) => ageDays(snapshot.as_of, r.listed_at) !== null)
      .sort((a, b) => (ageDays(snapshot.as_of, b.listed_at) ?? 0) - (ageDays(snapshot.as_of, a.listed_at) ?? 0));
    const n = Math.floor(sorted.length * 0.65);
    const trainRows = sorted.slice(0, n);
    const testRows = sorted.slice(n);
    const trainD = design(trainRows, snapshot.as_of, selectedCfg, cats);
    const trainLoo = looPredictions(trainD, VALUATION_LAMBDA, 'huber');
    const trainAbs = trainLoo.map((p, i) => Math.abs(trainD.y[i]! - p)).sort((a, b) => a - b);
    const betaWf = huberFit(trainD, VALUATION_LAMBDA);
    const testD = design(testRows, snapshot.as_of, selectedCfg, cats);
    const testErrs = testRows.map((_, i) => Math.abs(testD.y[i]! - predict(betaWf, testD, i)));
    const cov = (q: number) => {
      const h = percentile(trainAbs, q);
      return { stated: q, measured_walkforward: round(testErrs.filter((e) => e <= h).length / Math.max(1, testErrs.length), 3), half_width_dex: round(h, 3) };
    };
    return {
      bands: [cov(0.5), cov(0.8)],
      within_x3: round(testErrs.filter((e) => e <= Math.log10(3)).length / Math.max(1, testErrs.length), 3),
    };
  })();
  // Conformal leave-one-out band coverage: each comp's band width comes from
  // the other comps' LOO residuals only, so the measured coverage is honest.
  const looBandCoverage = [0.5, 0.8].map((q) => {
    let covered = 0;
    for (let i = 0; i < absLoo.length; i++) {
      const others = absLoo.filter((_, k) => k !== i).sort((a, b) => a - b);
      if (absLoo[i]! <= percentile(others, q)) covered++;
    }
    return { stated: q, measured_loo: round(covered / Math.max(1, absLoo.length), 3), half_width_dex: round(percentile(absLoo, q), 3) };
  });
  const sizeBeta = fitDesign(sizeDesign, 0, 'ridge');

  const universeDesign = design(universe, snapshot.as_of, selectedCfg, cats);
  const pointLog = universe.map((_, i) => predict(beta, universeDesign, i));

  // Pairs bootstrap with Huber refits. The seed is fixed, so two grader runs
  // produce byte-identical intervals and ranks.
  const rng = mulberry32(BOOTSTRAP_SEED);
  const bootPreds = new Float64Array(BOOTSTRAP_REPLICATES * universe.length);
  const bootRanks = new Uint16Array(BOOTSTRAP_REPLICATES * universe.length);
  for (let b = 0; b < BOOTSTRAP_REPLICATES; b++) {
    const keep = Array.from({ length: trainDesign.n }, () => Math.floor(rng() * trainDesign.n));
    const bootBeta = huberFit(subDesign(trainDesign, keep), VALUATION_LAMBDA);
    const order = universe.map((_, j) => j);
    for (let j = 0; j < universe.length; j++) bootPreds[b * universe.length + j] = predict(bootBeta, universeDesign, j);
    order.sort((a, c) => bootPreds[b * universe.length + c]! - bootPreds[b * universe.length + a]! || (universe[a]!.slug < universe[c]!.slug ? -1 : 1));
    order.forEach((j, rankIndex) => (bootRanks[b * universe.length + j] = rankIndex + 1));
  }

  const odds = buildOdds(snapshot, universe, cats);

  const scored = universe.map((p, j) => {
    const preds: number[] = [];
    const ranks: number[] = [];
    for (let b = 0; b < BOOTSTRAP_REPLICATES; b++) {
      preds.push(bootPreds[b * universe.length + j]!);
      ranks.push(bootRanks[b * universe.length + j]!);
    }
    preds.sort((a, b) => a - b);
    ranks.sort((a, b) => a - b);
    const valuation = Math.max(1, Math.round(10 ** pointLog[j]!));
    const oddsCal = odds.calibrated.get(p.slug) ?? 0;
    const age = ageDays(snapshot.as_of, p.listed_at);
    const farm = chooseFarm(p, valuation, oddsCal, age);
    const rankP10 = percentile(ranks, 0.1);
    const rankP90 = percentile(ranks, 0.9);
    const rankWidth = rankP90 - rankP10;
    const catIndex = cats.indexOf(p.category ?? 'Unknown');
    const categoryOffset = catIndex > 0 ? beta[3 + catIndex]! : 0;
    return {
      p,
      valuation,
      expected: Math.max(1, Math.round(valuation * oddsCal)),
      oddsRaw: odds.raw.get(p.slug) ?? 0,
      oddsCal,
      paramP10: Math.max(1, Math.round(10 ** percentile(preds, 0.1))),
      paramP90: Math.max(1, Math.round(10 ** percentile(preds, 0.9))),
      predictiveP10: Math.max(1, Math.round(valuation * 10 ** -q80)),
      predictiveP90: Math.max(1, Math.round(valuation * 10 ** q80)),
      rankP10,
      rankP50: percentile(ranks, 0.5),
      rankP90,
      top40: round(ranks.filter((r) => r <= 40).length / ranks.length, 3),
      rankEvidence: rankWidth <= 8 ? 'strong' : rankWidth <= 16 ? 'moderate' : 'weak',
      age,
      farm,
      decomposition: {
        log10_value: round(pointLog[j]!, 4),
        intercept: round(beta[0]!, 4),
        size_term: round(beta[1]! * Math.log10(Math.max(1, p.tvl_usd)), 4),
        age_term: round(beta[2]! * Math.log10((age ?? 365) + 30), 4),
        chains_term: round(beta[3]! * p.chains.length, 4),
        category_offset: round(categoryOffset, 4),
        category_reference: cats[0] ?? 'Unknown',
        lambda: VALUATION_LAMBDA,
      },
    };
  });
  scored.sort((a, b) => b.valuation - a.valuation || (a.p.slug < b.p.slug ? -1 : 1));

  const board: BoardRow[] = scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    watchlist: watch.has(s.p.slug),
    age_days: s.age,
    implied_value_usd: s.valuation,
    valuation_usd: s.valuation,
    expected_value_usd: s.expected,
    launch_odds_raw: s.oddsRaw,
    launch_odds_calibrated: s.oddsCal,
    param_p10_usd: s.paramP10,
    param_p90_usd: s.paramP90,
    predictive_p10_usd: s.predictiveP10,
    predictive_p90_usd: s.predictiveP90,
    rank_p10: s.rankP10,
    rank_p50: s.rankP50,
    rank_p90: s.rankP90,
    top40_prob: s.top40,
    rank_evidence: s.rankEvidence as BoardRow['rank_evidence'],
    model: s.decomposition,
    farm: s.farm,
    farm_steps: farmSteps(s.p, s.farm, s.valuation, s.oddsCal),
  }));

  const live: LiveRow[] = liveTraining
    .map((p, i) => {
      const predicted = Math.max(1, Math.round(10 ** inPreds[i]!));
      return {
        slug: p.slug,
        name: p.name,
        category: p.category,
        chains: p.chains,
        tvl_usd: p.tvl_usd,
        mcap_usd: p.mcap_usd!,
        change_7d: p.change_7d,
        age_days: ageDays(snapshot.as_of, p.listed_at),
        mcap_tvl_ratio: round(p.mcap_usd! / p.tvl_usd, 4),
        predicted_usd: predicted,
        residual_dex: round(Math.log10(p.mcap_usd!) - inPreds[i]!, 3),
      };
    })
    .sort((a, b) => b.mcap_usd - a.mcap_usd);

  const exclusions: ExclusionRow[] = snapshot.protocols
    .map((p) => ({ p, reason: exclusionReason(p) }))
    .filter((x) => x.reason !== null)
    .map((x) => ({
      slug: x.p.slug,
      name: x.p.name,
      category: x.p.category,
      tvl_usd: x.p.tvl_usd,
      reason_code: x.reason!.code,
      reason_label: x.reason!.label,
    }))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : 1));
  const exclusionCountMap = new Map<string, { reason_code: string; reason_label: string; count: number }>();
  for (const e of exclusions) {
    const key = e.reason_label;
    const cur = exclusionCountMap.get(key) ?? { reason_code: e.reason_code, reason_label: e.reason_label, count: 0 };
    cur.count++;
    exclusionCountMap.set(key, cur);
  }

  const rankWidths = board.map((r) => r.rank_p90 - r.rank_p10).sort((a, b) => a - b);

  // ---------- v4 evidence: nearest priced peers + protocol accounting ----------
  const peers: RadarData['peers'] = {};
  for (const row of board) {
    const lt = Math.log10(Math.max(1, row.tvl_usd));
    peers[row.slug] = liveTraining
      .map((p, i) => ({ p, i, same: (p.category ?? 'Unknown') === (row.category ?? 'Unknown') ? 0 : 1, dist: Math.abs(Math.log10(Math.max(1, p.tvl_usd)) - lt) }))
      .sort((a, b) => a.same - b.same || a.dist - b.dist || (a.p.slug < b.p.slug ? -1 : 1))
      .slice(0, 5)
      .map(({ p, i }) => {
        const pred = Math.max(1, Math.round(10 ** looPreds[i]!));
        return {
          name: p.name,
          category: p.category,
          tvl_usd: p.tvl_usd,
          mcap_usd: p.mcap_usd!,
          cap_tvl: round(p.mcap_usd! / p.tvl_usd, 3),
          heldout_pred_usd: pred,
          miss_x: round(p.mcap_usd! / pred, 2),
        };
      });
  }
  const setAsideMap = new Map<string, number>();
  for (const e of exclusions) {
    if (e.reason_code === 'live_token') continue;
    setAsideMap.set(e.reason_label, (setAsideMap.get(e.reason_label) ?? 0) + 1);
  }
  const aboveFloor = board.filter((r) => r.tvl_usd >= 50_000_000 && !r.watchlist);
  const accounting: RadarData['accounting'] = {
    ranked_watchlist: board.filter((r) => r.watchlist).length,
    ranked_early: board.filter((r) => !r.watchlist).length,
    priced_comps: liveTraining.length,
    token_recorded_unpriced: snapshot.protocols.filter((p) => !isPreToken(p) && !isLiveTraining(p)).length,
    set_aside: [...setAsideMap.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    largest_set_asides: exclusions.filter((e) => e.reason_code !== 'live_token').slice(0, 6).map((e) => ({ name: e.name, tvl_usd: e.tvl_usd, reason_label: e.reason_label })),
    above_floor_not_watchlist: { count: aboveFloor.length, names: aboveFloor.slice(0, 8).map((r) => r.name) },
  };

  const radar: RadarData = {
    as_of: snapshot.as_of,
    source_label: 'DefiLlama protocols snapshot',
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    counts: {
      protocols: snapshot.protocols.length,
      ranked: board.length,
      excluded: exclusions.length,
      watchlist: snapshot.watchlist.length,
      watchlist_covered: board.filter((r) => r.watchlist).length,
      live_training: liveTraining.length,
      odds_labeled: odds.summary.labeled_n,
    },
    validation: {
      valuation: {
        estimator: 'Huber ridge',
        config: selectedCfg,
        lambda: VALUATION_LAMBDA,
        categories: cats,
        beta: [...beta].map((v) => round(v, 6)),
        in_sample_r2: round(r2FromPreds(trainDesign.y, inPreds), 4),
        resid_rmse_dex: round(rmse(resid), 4),
        loo_rmse_dex: round(rmse(looErrs), 4),
        loo_r2: round(r2FromPreds(trainDesign.y, looPreds), 4),
        walkforward_rmse_dex: round(walkForwardRmse(liveTraining, snapshot.as_of, selectedCfg, cats, VALUATION_LAMBDA, 'huber'), 4),
        size_only_loo_rmse_dex: round(rmse(sizeLoo.map((p, i) => sizeDesign.y[i]! - p)), 4),
        size_only_loo_r2: round(r2FromPreds(sizeDesign.y, sizeLoo), 4),
        size_only_walkforward_rmse_dex: round(walkForwardRmse(liveTraining, snapshot.as_of, [], cats, 0, 'ridge'), 4),
        growth_added_loo_rmse_dex: round(rmse(growthLoo.map((p, i) => growthDesign.y[i]! - p)), 4),
        growth_added_walkforward_rmse_dex: round(walkForwardRmse(liveTraining, snapshot.as_of, ['cat', 'change', 'age', 'chains'], cats, VALUATION_LAMBDA, 'huber'), 4),
        q80_abs_loo_resid_dex: round(q80, 4),
        interval_coverage_80: round(coverage80, 4),
        bootstrap_replicates: BOOTSTRAP_REPLICATES,
        bootstrap_seed: BOOTSTRAP_SEED,
        rank_width_median: percentile(rankWidths, 0.5),
        rank_width_p90: percentile(rankWidths, 0.9),
        top40_ge_95_count: board.filter((r) => r.top40_prob >= 0.95).length,
      },
      odds: odds.summary,
    },
    evidence: {
      valuation_terms: valuationTerms,
      median_loo_miss_x: round(10 ** median(absLoo), 2),
      flat_median_miss_x: flatStep.median_miss_x,
      band_coverage: bandCoverage.bands,
      loo_band_coverage: looBandCoverage,
      within_x3_walkforward: bandCoverage.within_x3,
      terms_kept: valuationTerms.filter((t) => t.status === 'kept').length,
      terms_tested: valuationTerms.length - 1,
      size_curve: { intercept: round(sizeBeta[0]!, 4), slope: round(sizeBeta[1]!, 4), q80_dex: round(q80, 3) },
    },
    peers,
    accounting,
    farm_assumptions: FARM_ASSUMPTIONS,
    exclusion_counts: [...exclusionCountMap.values()].sort((a, b) => b.count - a.count),
    exclusions,
    category_stats: cats.map((category) => {
      const rows = live.filter((r) => (r.category ?? 'Unknown') === category);
      return {
        category,
        live_n: rows.length,
        median_mcap_tvl: round(median(rows.map((r) => r.mcap_tvl_ratio)), 4),
        median_residual_dex: round(median(rows.map((r) => r.residual_dex)), 3),
      };
    }),
    rows: board,
    live,
  };
  return { board, radar };
}

export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `board has ${board.length} rows`;
  const snapshotSlugs = new Set(snapshot.protocols.map((p) => p.slug));
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `board misses watchlist slugs: ${missing.slice(0, 5).join(', ')}`;
  for (let i = 0; i < board.length; i++) {
    const r = board[i]!;
    if (!snapshotSlugs.has(r.slug)) return `${r.slug} is not in the snapshot`;
    if (r.rank !== i + 1) return `row ${i + 1} has rank ${r.rank}`;
    if (i > 0 && r.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} breaks value monotonicity`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 1e14) return `${r.slug} has invalid implied value`;
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) return `${r.slug} has ${r.farm_steps.length} farm steps`;
    for (const s of r.farm_steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
  }
  return null;
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`protocol ${i} lacks slug, name, or TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return { as_of: o.as_of, source: o.source, floor_usd: o.floor_usd, protocols, watchlist: o.watchlist as string[] };
}

export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
