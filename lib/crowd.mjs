// 混雑予想モデル。サーバーとブラウザで共用（依存なし）。根拠と仮定は docs/model.md
export const DAY = 864e5;
const t = iso => Date.parse(iso);
export const addDays = (iso, n) => new Date(t(iso) + n * DAY).toISOString().slice(0, 10);
const dow = iso => new Date(t(iso)).getUTCDay();
const md = iso => iso.slice(5);

// 長野県「スキー・スケート場の利用者統計」月別延べ利用者数（千人）: 11月,12月,1月,2月,3月,4-5月
export const NAGANO = {
  2023: [31, 669, 1812, 2024, 1133, 156],
  2024: [31, 782, 1946, 2006, 1177, 169],
  2025: [39, 879, 2001, 1977, 1091, 117],
};
// 地域・施設ごとの月別実績（千人、列は同上、年はシーズン開始年）。出典は docs/model.md
export const PROFILES = {
  長野県全体: NAGANO,
  北アルプス: { 2023: [0.4, 218.1, 525.8, 540.2, 286.6, 62.6], 2024: [0.8, 266.9, 593.9, 576.4, 330.1, 82.3], 2025: [0, 320.1, 643.6, 592.8, 316.8, 44.1] },
  北信: { 2023: [2.2, 189.9, 551, 697.9, 417.6, 79.6], 2024: [3, 256, 644.7, 684.7, 460, 99.8], 2025: [7.4, 244.4, 547.3, 568.7, 356.6, 63.7] },
  長野地域: { 2023: [0, 23.4, 120, 127.1, 60.4, 0], 2024: [0, 44.6, 141.2, 129.9, 70.3, 0.8], 2025: [0, 38.8, 138.1, 125.4, 55.3, 0] },
  上田地域: { 2023: [0.4, 65.7, 164.9, 174.5, 108.4, 4], 2024: [0.4, 76.7, 188.3, 185.7, 113.3, 5.1], 2025: [3.9, 83.6, 202.1, 196.6, 109.9, 3.7] },
  諏訪地域: { 2023: [0, 36.7, 121, 129.1, 62.6, 2.4], 2024: [0, 38.9, 129.7, 142.3, 64.7, 2.5], 2025: [0, 36.1, 123.2, 125, 54.1, 1.6] },
  湯沢町: { 2024: [0, 213.4, 562.2, 537.7, 457.2, 84], 2025: [0, 223.6, 550, 575.8, 447.8, 60.8] },
  安比高原: { 2022: [0, 37.1, 70.7, 71.9, 50.9, 4.5], 2023: [0, 51.5, 90.3, 89.4, 55, 8.3] },
  磐梯猪苗代: { 2022: [0, 83.1, 192.1, 187.5, 97.8, 11.7] },
};
// ---- ここから仮定値（公開された日別実績が見つからないため） ----
export const W = { weekday: 1, fri: 1.1, sat: 3.0, sun: 2.6, holiday: 2.6, longFirst: 3.0, longMid: 3.6, longLast: 2.3 };
const NEWYEAR = { '12-28': 1.7, '12-29': 2.7, '12-30': 3.0, '12-31': 2.5, '01-01': 1.9, '01-02': 3.2, '01-03': 3.0, '01-04': 1.9 };
const OPEN_SHARE = [0.1, 0.55, 1, 1, 0.9, 0.2]; // 例年その月に営業している施設の割合
const LUNAR = { 2024: '2024-02-10', 2025: '2025-01-29', 2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13', 2030: '2030-02-03' };
const REGIONS = {
  北海道: ['北海道'], 東北: ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'],
  関東: ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'],
  甲信越: ['新潟県', '山梨県', '長野県'], 東海北陸: ['富山県', '石川県', '福井県', '岐阜県', '静岡県', '愛知県', '三重県'],
  西日本: ['滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県'],
};
export const REGION_NAMES = Object.keys(REGIONS);
export const regionOf = pref => REGION_NAMES.find(r => REGIONS[r].includes(pref)) ?? 'その他';
// 週末への偏り: 日帰り客中心の地域は強く、滞在・訪日客が多い地域は弱い
const SWING = { 北海道: 0.75, 東北: 1, 関東: 1.15, 甲信越: 1, 東海北陸: 1.1, 西日本: 1.15 };

export const LEVELS = [
  { n: 1, max: 0.65, name: '空いている' }, { n: 2, max: 1.0, name: 'やや空き' }, { n: 3, max: 1.4, name: 'ふつう' },
  { n: 4, max: 2.25, name: '混雑' }, { n: 5, max: Infinity, name: '大混雑' },
];
export const levelOf = x => LEVELS.find(l => x < l.max);
const LEVEL_MID = [0, 0.45, 0.8, 1.2, 1.75, 2.7];

export const seasonOf = iso => +iso.slice(0, 4) - (+iso.slice(5, 7) < 7 ? 1 : 0);
const bucket = iso => ({ 11: 0, 12: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 })[+iso.slice(5, 7)] ?? null;

export function dayType(iso, hol) {
  const off = d => dow(d) === 0 || dow(d) === 6 || !!hol[d];
  const ny = NEWYEAR[md(iso)];
  let w, why;
  if (!off(iso)) { w = dow(iso) === 5 ? W.fri : W.weekday; why = '平日'; }
  else {
    let a = iso, b = iso;
    while (off(addDays(a, -1))) a = addDays(a, -1);
    while (off(addDays(b, 1))) b = addDays(b, 1);
    const len = (t(b) - t(a)) / DAY + 1;
    if (len >= 3) { [w, why] = iso === a ? [W.longFirst, `${len}連休の初日`] : iso === b ? [W.longLast, `${len}連休の最終日`] : [W.longMid, `${len}連休の中日`]; }
    else if (hol[iso]) [w, why] = [W.holiday, `祝日（${hol[iso]}）`];
    else [w, why] = dow(iso) === 6 ? [W.sat, '土曜日'] : [W.sun, '日曜日'];
  }
  if (ny) return { w: Math.max(ny, md(iso) >= '01-02' || md(iso) <= '12-30' && md(iso) > '12-01' ? w : 0), why: '年末年始' };
  if (why === '平日') {
    const m = md(iso);
    if (m >= '12-25' || m <= '01-07') return { w: w * 1.4, why: '平日（冬休み期間）' };
    if (m >= '02-10' && m <= '03-31') return { w: w * 1.15, why: '平日（学生の春休み期間）' };
  }
  return { w, why };
}
const seasonDays = s => { const o = []; for (let d = `${s}-11-01`; d <= `${s + 1}-05-31`; d = addDays(d, 1)) o.push(d); return o; };

// 月別実績 ÷ その月の「重み付き日数」で、曜日の影響を除いた月の水準を求める
export function calibrate(hol, seasons = Object.keys(NAGANO).map(Number), weight = d => dayType(d, hol).w, data = NAGANO) {
  const base = [0, 0, 0, 0, 0, 0];
  for (const s of seasons) {
    const total = data[s].reduce((a, b) => a + b), sum = [0, 0, 0, 0, 0, 0];
    for (const d of seasonDays(s)) sum[bucket(d)] += weight(d);
    base.forEach((_, i) => base[i] += data[s][i] / total / sum[i] / seasons.length);
  }
  return base;
}

export function buildModel(hol, today) {
  const profiles = Object.fromEntries(Object.entries(PROFILES).map(([k, data]) => [k, level(hol, today, data)]));
  return { hol, today, profiles, ...profiles.長野県全体 };
}
function level(hol, today, data) {
  const base = calibrate(hol, Object.keys(data).map(Number), undefined, data).map((b, i) => b / OPEN_SHARE[i]);
  const core = seasonDays(seasonOf(today)).filter(d => { const b = bucket(d); return b >= 1 && b <= 4; });
  const mean = core.reduce((a, d) => a + levelAt(base, d) * dayType(d, hol).w, 0) / core.length;
  const norm = base.map(b => b / mean);
  // mid: 12〜3月の水準の平均。理由の倍率を「平均より多い/少ない」で見せるための基準
  return { base: norm, mid: core.reduce((a, d) => a + levelAt(norm, d), 0) / core.length };
}
// 月の境目で段差が出ないよう、各月の中心日どうしを直線でつなぐ
function levelAt(base, iso) {
  const s = seasonOf(iso);
  const nodes = [`${s}-11-15`, `${s}-12-16`, `${s + 1}-01-16`, `${s + 1}-02-14`, `${s + 1}-03-16`, `${s + 1}-04-30`].map(t), x = t(iso);
  if (x <= nodes[0]) return base[0];
  for (let i = 1; i < 6; i++) if (x <= nodes[i]) return base[i - 1] + (base[i] - base[i - 1]) * (x - nodes[i - 1]) / (nodes[i] - nodes[i - 1]);
  return base[5];
}

const isOpen = r => r.status === 'open' || r.status === 'partial';
export function liveShares(resorts) {
  const g = {};
  for (const r of resorts) {
    if (r.status === 'unknown' || r.status === 'ended') continue;
    const x = g[regionOf(r.pref)] ??= { open: 0, total: 0 }; x.total++; if (isOpen(r)) x.open++;
  }
  return g;
}

export function weatherFactor(w, busy) {
  if (!w) return null;
  if (/暴風|大雪/.test(w)) return [0.8, `予報「${w}」で客足が鈍る`];
  if (/雨/.test(w)) return [/一時|時々|のち/.test(w) ? 0.85 : 0.7, `予報「${w}」で客足が鈍る`];
  if (/^晴/.test(w) && busy) return [1.1, `予報「${w}」で客足が伸びる`];
  return null;
}

// 開いているコース・リフトが少ないほど、同じ客数でも混む。倍率の強さは仮定（日別の実績が集まれば検証できる）
const USUAL_OPEN = 0.8, SQUEEZE = 0.4;
// 「46コース中3コース開放」。一部開放は別に数える
export const openText = c => !c?.total ? '' : `${c.total}${c.unit === 'リフト' ? '本のリフト' : c.unit}中` + (c.unit === 'リフト' ? `${c.open}本が運行` : c.open && c.part ? `${c.open}${c.unit}開放＋一部開放${c.part}` : c.part ? `${c.part}${c.unit}が一部開放` : `${c.open}${c.unit}開放`);
export function openFactor(resort, iso, today) {
  const share = resort.openShare, ahead = (t(iso) - t(today)) / DAY;
  if (share == null || !(share > 0) || ahead < 0) return null;
  const f = Math.min(2, Math.max(0.9, (share / USUAL_OPEN) ** -SQUEEZE));
  // 先の日付ほど、また雪が降る予報ほど、コースは増えるはずなので現況の影響を弱める
  const snow = (resort.forecast ?? []).filter(d => d.date > today && d.date <= iso).reduce((a, d) => a + (d.snow ?? 0), 0);
  const keep = 0.5 ** (ahead / 7) * Math.max(0.3, 1 - snow / 80);
  return { f: f ** keep, share, snow, keep };
}

// 積雪が少ないと客足は鈍る。海外の研究2本で確認された向き。強さは仮定（研究の推定0.5乗より弱い0.2乗、80cmで頭打ち）
const FULL_DEPTH = 80, DEPTH_POWER = 0.2;
const snowKnown = (r, date) => { const s = r.forecast?.find(d => d.date === date)?.snow ?? r.history?.find(h => h.date === addDays(date, 1))?.diff; return s == null ? null : Math.max(0, s); };
const snowOn = (r, date) => snowKnown(r, date) ?? 0; // 予報の降雪量。なければ翌朝の積雪の増加分
export function depthFactor(resort, iso, today) {
  const ahead = (t(iso) - t(today)) / DAY; if (resort.depth == null || ahead < 0) return null;
  let add = 0; for (let d = today; d < iso && ahead <= 30; d = addDays(d, 1)) add += snowOn(resort, d);
  const depth = resort.depth + add / 2; // 降った雪は沈むので半分だけ積もるとみる
  return { f: Math.max(0.75, (Math.min(FULL_DEPTH, Math.max(1, depth)) / FULL_DEPTH) ** DEPTH_POWER) ** (0.5 ** (ahead / 14)), depth: Math.round(depth), add };
}
// 前日までの新雪。研究では有意な効果が見つかっていないため、日帰り客の多い所だけ最大1割にとどめる
export function freshFactor(resort, iso, today, swing) {
  if (t(iso) < t(today) || swing < 0.9 || /雨/.test(resort.forecast?.find(d => d.date === iso)?.weather ?? '')) return null;
  const cm = snowOn(resort, addDays(iso, -1)) + snowOn(resort, addDays(iso, -2)) / 2;
  return cm < 5 ? null : { f: 1 + 0.1 * Math.min(1, cm / 20), cm: Math.round(cm) };
}

// 周辺で営業中のスキー場と比べた雪の多さ。客は雪の良い近隣へ流れるとみる（利用者の見立て。強さは仮定で未検証）
const NEAR_KM = 80, MIN_PEERS = 2, peerCache = new WeakMap();
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180));
const median = a => { a = [...a].sort((x, y) => x - y); return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2; };
const freshCm = (r, iso) => { const a = snowKnown(r, addDays(iso, -1)), b = snowKnown(r, addDays(iso, -2)); return a == null && b == null ? null : (a ?? 0) + (b ?? 0) / 2; };
export function relativeSnow(resorts, resort, iso, today, swing = 1) {
  const ahead = (t(iso) - t(today)) / DAY; if (!resorts || ahead < 0 || ahead > 30) return null;
  let c = peerCache.get(resorts); if (!c) peerCache.set(resorts, c = { day: new Map(), near: new Map() });
  const key = iso + today;
  if (!c.day.has(key)) c.day.set(key, new Map(resorts.filter(r => isOpen(r) && availability(r, iso, today).ok).map(r => [r.id, { depth: depthFactor(r, iso, today)?.depth ?? null, fresh: freshCm(r, iso) }])));
  if (!c.near.has(resort.id)) { // 距離が分かる相手は80km以内。どちらかの位置が不明なら同じ県（広い北海道は除く）
    const both = r => resort.lat && r.lat, near = resorts.filter(r => r.id !== resort.id && (both(r) ? km(resort, r) <= NEAR_KM : r.pref && r.pref === resort.pref && r.pref !== '北海道'));
    c.near.set(resort.id, { ids: near.map(r => r.id), where: near.every(both) ? `${NEAR_KM}km以内` : '同じ県内など' });
  }
  const day = c.day.get(key), { ids, where } = c.near.get(resort.id), out = { where };
  const own = { depth: depthFactor(resort, iso, today)?.depth ?? null, fresh: freshCm(resort, iso) }, peers = k => ids.map(i => day.get(i)?.[k]).filter(v => v != null);
  const D = peers('depth'), F = peers('fresh');
  if (own.depth != null && D.length >= MIN_PEERS) { const mid = median(D), f = Math.min(1.1, Math.max(0.92, (Math.max(10, own.depth) / Math.max(10, mid)) ** 0.12)) ** (0.5 ** (ahead / 14)); out.depth = { f, own: own.depth, mid: Math.round(mid), n: D.length }; }
  if (own.fresh != null && F.length >= MIN_PEERS) { const mid = median(F), gap = own.fresh - mid, rain = /雨/.test(resort.forecast?.find(d => d.date === iso)?.weather ?? '');
    if (Math.abs(gap) >= 3 && !(gap > 0 && rain)) out.fresh = { f: 1 + (gap > 0 ? 0.15 : 0.1) * Math.max(-1, Math.min(1, gap / 20)) * (swing < 0.9 ? 0.5 : 1), own: Math.round(own.fresh), mid: Math.round(mid), n: F.length }; } // 滞在客の多い所は半分
  return out;
}

// 自分の記録がある日はそれを優先し、ない日はサークルの記録を使う
export const mergeRecords = (visits, reports = []) => [...visits, ...reports.filter(x => !visits.some(v => v.id === x.id && v.date === x.date))];
export function visitFactor(visits, predictBase) {
  if (!visits?.length) return 1;
  const res = visits.map(v => Math.log(LEVEL_MID[v.level] / predictBase(v.date))).filter(Number.isFinite);
  if (!res.length) return 1;
  const f = Math.exp(res.reduce((a, b) => a + b, 0) / (res.length + 4)); // 記録が少ないうちは控えめに効かせる
  return Math.min(1.8, Math.max(0.55, f));
}

// 戻り値 x: そのスキー場の「シーズン平均の日」を1とした混み具合。reasons: [説明, 倍率]
export function predict(model, iso, resort = null, ctx = {}) {
  const b = bucket(iso); if (b == null) return null;
  const dt = dayType(iso, model.hol), region = resort ? regionOf(resort.pref) : null;
  const pf = model.profiles[resort?.area] ? resort.area : '長野県全体', prof = model.profiles[pf];
  const reasons = [];
  const w = dt.w > 1 ? 1 + (dt.w - 1) * (resort?.swing ?? SWING[region] ?? 1) : dt.w;
  const lv = levelAt(prof.base, iso);
  let x = lv * w;
  reasons.push([dt.why + (dt.w > 1.5 && resort?.swingWhy ? `（${resort.swingWhy}）` : ''), w * prof.mid], [`この時期の水準（${pf}の実績）`, lv / prof.mid]);
  if (resort) {
    const lny = LUNAR[iso.slice(0, 4)], gap = lny ? (t(iso) - t(lny)) / DAY : 99;
    if (gap >= -1 && gap <= 7 && (region === '北海道' || /白馬|八方|五竜|47|栂池|つがいけ|野沢|志賀|妙高|湯沢|蔵王/.test(resort.name))) { x *= 1.2; reasons.push(['春節で訪日客が増える時期', 1.2]); }
    const ahead = (t(iso) - t(model.today)) / DAY, live = ctx.shares?.[region];
    if (live?.total >= 5 && ahead >= 0) {
      const ratio = OPEN_SHARE[b] / Math.max(0.03, live.open / live.total);
      const f = Math.min(1.4, Math.max(0.85, ratio ** 0.35)) ** (0.5 ** (ahead / 10)); // 先の日付ほど現況の影響を弱める
      if (Math.abs(f - 1) >= 0.03) { x *= f; reasons.push([`${region}で営業中は${live.total}か所中${live.open}か所${f > 1 ? '。客が集中' : '。客が分散'}`, f]); }
    }
    const op = openFactor(resort, iso, model.today);
    if (op && Math.abs(op.f - 1) >= 0.02) { x *= op.f; reasons.push([`いまは${openText(resort.counts) || `全体の約${Math.round(op.share * 100)}%が開放`}${op.f > 1 ? '。客が集中' : ''}${op.snow >= 10 ? `（この日までの降雪予報 約${Math.round(op.snow)}cmを考慮）` : ''}`, op.f]); }
    const dp = depthFactor(resort, iso, model.today);
    if (dp && dp.f <= 0.98) { x *= dp.f; reasons.push([`積雪が少なめで客足が鈍る（${dp.add >= 2 ? '予報の雪を足して' : ''}約${dp.depth}cm）`, dp.f]); }
    const fr = freshFactor(resort, iso, model.today, resort.swing ?? SWING[region] ?? 1);
    if (fr) { x *= fr.f; reasons.push([`直前の新雪 約${fr.cm}cmで日帰り客が増える`, fr.f]); }
    const rel = relativeSnow(ctx.resorts, resort, iso, model.today, resort.swing ?? SWING[region] ?? 1);
    for (const [k, name] of [['depth', '積雪'], ['fresh', '新雪']]) { const v = rel?.[k];
      if (v && Math.abs(v.f - 1) >= 0.01) { x *= v.f; reasons.push([`周辺より${name}が${v.f > 1 ? '多く、客が集まる' : '少なく、客が流れる'}（ここ約${v.own}cm、${rel.where}の${v.n}か所の中央値 約${v.mid}cm）`, v.f]); } }
    const wx = weatherFactor(resort.forecast?.find(d => d.date === iso)?.weather, dt.w > 2);
    if (wx) { x *= wx[0]; reasons.push([wx[1], wx[0]]); }
    const f = ctx.factors ? ctx.factors[resort.id]?.f ?? 1 : ctx.visits ? visitFactor(ctx.visits.filter(v => v.id === resort.id), d => predict(model, d, resort)?.x) : 1;
    if (Math.abs(f - 1) >= 0.03) { x *= f; reasons.push(['実際に行った人の記録による補正', f]); }
  }
  return { x, level: levelOf(x), reasons };
}

// その日に滑れる見込み
export function availability(r, iso, today) {
  // 出典には昨季以前の日付が残っている施設があるため、今季の日付だけ使う
  const cur = d => d && d >= `${seasonOf(today)}-07-01` ? d : null, openDate = cur(r.openDate), closeDate = cur(r.closeDate);
  if (closeDate && iso > closeDate) return { ok: false, text: '営業予定期間の後' };
  if (r.status === 'ended') return today.slice(5) >= '02-01' && today.slice(5) < '07-01' ? { ok: false, text: 'シーズン終了' } : { ok: null, text: '今季の情報なし' };
  if (isOpen(r)) return { ok: true, text: iso === today ? r.label : '現在営業中' };
  const unknown = r.status === 'unknown' && openDate && openDate <= iso ? '営業予定期間内' : r.usual ? `目安は${r.usual}から` : '状況不明'; // 公式の予定では営業している時期だが、当日の営業は確認できていない
  if (iso === today) return { ok: false, text: r.label === '-' ? unknown : r.label };
  if (r.status === 'unknown') return { ok: null, text: unknown };
  if (openDate && iso < openDate) return { ok: false, text: `${+openDate.slice(5, 7)}/${+openDate.slice(8)} オープン予定` };
  if (openDate && openDate > today) return { ok: null, due: true, text: `${+openDate.slice(5, 7)}/${+openDate.slice(8)} オープン予定` };
  return { ok: null, text: `いまは${r.label}。要確認` };
}
