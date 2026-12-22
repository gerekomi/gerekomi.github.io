import { buildModel, predict, availability, liveShares, regionOf, REGION_NAMES, LEVELS, addDays, seasonOf, openText, mergeRecords } from './lib/crowd.mjs';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const WD = '日月火水木金土';
const wd = d => WD[new Date(d + 'T00:00Z').getUTCDay()];
const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const STATIC = 'static' in document.documentElement.dataset; // 公開用に書き出した版（サーバーなし）
const DOWN = STATIC ? '情報を読み込めませんでした。時間をおいて開き直してください' : 'アプリのサーバーに接続できません';
let sortBy = 'quiet';
let D, M, shares, date, favs = new Set(store.get('favs', [])), openId = null, month = null;

const records = () => mergeRecords(D.visits, D.reports);
const guess = (d, r) => predict(M, d, r, { shares, visits: records(), factors: D.factors, resorts: D.resorts });
const inSeason = d => predict(M, d) != null;
const term = d => d && d >= `${seasonOf(D.today)}-07-01` ? md(d) : '不明';
const nice = x => x.toFixed(1);
// 混み具合は、リフト待ちに並ぶ人の数（5人中何人）で示す。色だけに頼らない
const men = n => `<span class="men" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<svg${i > n ? ' class="no"' : ''}><use href="#man"/></svg>`).join('')}</span>`;
const hot = l => l.n >= 4 ? ' hot' : '';
const wcls = d => D.holidays[d] || wd(d) === '日' ? 'sun' : wd(d) === '土' ? 'sat' : '';
const pole = (cm, big) => cm == null ? '<span class="sn un">積雪不明</span>' : `<span class="sn"><i class="pole" style="--d:${+cm}"></i><span><b>${+cm}</b>cm</span>${big || ''}</span>`;

function nextSaturday(t) { let d = t; while (wd(d) !== '土') d = addDays(d, 1); return d; }
async function load() {
  const r = await fetch(STATIC ? 'data.json' : '/api/data', { cache: 'no-cache' }); if (!r.ok) throw new Error('読み込み失敗');
  D = await r.json();
  if (STATIC) { // 書き出した日ではなく、見ている日を今日とする
    D.today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); if (date < D.today) date = null;
    D.resorts.forEach(r => { r.forecast = r.forecast.filter(f => f.date >= D.today); });
    $('#reload').hidden = true; $('#about').hidden = false; if (FORM) { $('#tell').href = formUrl(); $('#tell').hidden = false; }
  }
  M = buildModel(D.holidays, D.today); shares = D.edition !== 'personal' ? {} : liveShares(D.resorts); // 公式サイト版は主要施設だけなので地域の営業割合は使わない
  $('#source').innerHTML = D.edition !== 'personal' ? '営業状況・積雪の出典: 各スキー場の公式サイト（詳細画面にリンク）。天気: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>（CC BY 4.0、予報を日本語に置き換え）。' : '営業状況・積雪・天気の出典: <a href="https://surfsnow.jp/search/list/spl_snow.php" target="_blank" rel="noreferrer">SURF&amp;SNOW</a>（個人利用）。';
  date ??= nextSaturday(D.today);
  $('#date').min = D.today; $('#date').max = `${seasonOf(D.today) + 1}-05-31`;
  render(); showJob(D.job, D.fetchedAt); if (D.job.running) poll();
}
function showJob(j, at) {
  const el = $('#fresh'); el.className = j.error ? 'err' : ''; $('#reload').disabled = j.running;
  const when = at ? new Date(at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' 取得' : '未取得';
  el.textContent = j.running ? `最新情報を取得中 ${j.page}/${j.pages || '?'}` : j.error ? `更新できませんでした。${when}の情報を表示中（${j.error}）` : STATIC && Date.now() - at > 30 * 3600e3 ? `更新が止まっています。${when}の情報です` : when;
  if (STATIC && Date.now() - at > 30 * 3600e3) el.className = 'err';
}
// 開きっぱなしの画面に戻ったとき、裏で新しい取得があれば読み直す
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !D || polling) return;
  try { const j = await (await fetch(STATIC ? 'data.json' : '/api/job', { cache: 'no-cache' })).json(); if (j.fetchedAt !== D.fetchedAt || STATIC) await load(); } catch {}
});
let polling = false;
async function poll() {
  if (polling) return; polling = true;
  try { for (;;) { await new Promise(r => setTimeout(r, 1500)); const j = await (await fetch('/api/job')).json(); showJob(j, j.fetchedAt); if (!j.running) break; } await load(); }
  catch { $('#fresh').textContent = DOWN; $('#fresh').className = 'err'; $('#reload').disabled = false; } finally { polling = false; }
}

function render() {
  const pd = predict(M, date); $('#pick').innerHTML = `<b>${+date.slice(5, 7)}</b>月<b>${+date.slice(8)}</b>日<i>${wd(date)}曜</i>`; $('#date').value = date;
  $('#mood').textContent = pd ? `${/^(平日|[月火水木金土日]曜日?)$/.test(pd.reasons[0][0]) ? '' : `${pd.reasons[0][0]}。`}全国のめやすは「${pd.level.name}」` : '';
  document.body.className = D.edition !== 'personal' ? '' : 'p';
  const days = []; for (let i = 0, d = D.today; i < 45; i++, d = addDays(d, 1)) if (inSeason(d)) days.push(d);
  if (!days.includes(date) && inSeason(date)) days.push(date);
  const left = $('#strip').scrollLeft;
  $('#strip').innerHTML = days.map((d, i) => { const p = predict(M, d); return `<button type="button" class="${p.level.n < 4 ? 'q' : ''}${wcls(d) ? ' off' : ''}" data-d="${d}" aria-pressed="${d === date}" aria-label="${md(d)} ${wd(d)}曜 ${p.level.name}">${i === 0 || d.endsWith('-01') ? `<span class="m">${+d.slice(5, 7)}月</span>` : ''}<i style="--h:${Math.round(Math.min(p.x / 2.6, 1) * 72) + 2}"></i><b>${+d.slice(8)}</b><small>${wd(d)}</small></button>`; }).join('') || '<p>いまはシーズン外です。11月から5月の日を選べます。</p>';
  $('#strip').scrollLeft = left;
  const sel = $('#strip [aria-pressed=true]'), st = $('#strip');
  if (sel && (sel.offsetLeft - st.offsetLeft < left || sel.offsetLeft - st.offsetLeft + sel.offsetWidth > left + st.clientWidth)) st.scrollLeft = sel.offsetLeft - st.offsetLeft - st.clientWidth / 3;
  renderList(); if (openId) renderDetail();
}
// 開放割合が不明な所は混雑の補正がかからず、すいて見えやすい。そのことを必ず示す
const FORM = document.documentElement.dataset.form; // 混み具合の記録フォーム（公開版だけ）。スキー場と今日の日付を先に入れて開く
const formUrl = r => `${FORM}?usp=pp_url&entry.566148678=${D.today}${r ? `&entry.2089847127=${encodeURIComponent(r.name)}` : ''}`;
const tellBox = r => !FORM || r.status === 'before' ? '' : `<a class="tell" href="${esc(formUrl(r))}" target="_blank" rel="noreferrer">ここで滑った日の混み具合を教える<small>30秒、ログイン不要。別の日の記録は日付を直してください</small></a>`;
const parkOn = r => (r.park?.open ?? 0) + (r.park?.part ?? 0) > 0;
function parkBox(r) {
  const p = r.park; if (r.hold) return '<dt>パーク</dt><dd>このサイトには載せていません</dd>'; if (!p) return '<dt>パーク</dt><dd>状況は分かりません<small>公式サイトで確認してください</small></dd>';
  const names = p.names.filter(n => n !== 'パーク'), on = p.open + p.part, live = ['open', 'partial'].includes(r.status);
  return `<dt>パーク</dt><dd>${!on ? '閉まっています' : p.total === 1 ? '開いています' : `<b>${on}</b>${p.total ? ` / ${p.total}` : ''}${p.unit}が開いています`}${names.length ? `<small>${esc(names.join('、'))}</small>` : ''}${!on && live ? '<small>コースの途中に、アイテムだけ置いている場合があります</small>' : ''}<small>${md(p.date)} ${p.hour}時台の公式情報</small></dd>`;
}
const shareText = r => D.edition === 'personal' || !['open', 'partial'].includes(r.status) ? '' : openText(r.counts) || '開放コース数は不明';
function renderList() {
  const q = $('#q').value.trim().toLowerCase(), reg = $('#region').value, sort = sortBy, only = $('#only').checked && !q; // 名前で探しているときは、滑れない所も出す
  let rows = D.resorts.filter(r => (!reg || (ZONES[reg] ? ZONES[reg].includes(r.pref) : regionOf(r.pref) === reg)) && (!q || (r.name + r.pref).toLowerCase().includes(q)) && (!$('#fav').checked || favs.has(r.id)) && (!$('#park').checked || parkOn(r)))
    .map(r => ({ r, a: availability(r, date, D.today), p: guess(date, r) }));
  const maybe = rows.filter(x => x.a.due).length, shut = rows.filter(x => !x.a.ok && !x.a.due && x.r.status !== 'unknown').length, unk = rows.filter(x => x.r.status === 'unknown').length, all = rows.length;
  if (only) rows = rows.filter(x => x.a.ok);
  const rank = x => x.a.ok ? 0 : x.a.ok === null ? 1 : 2, snow = x => x.r.depth ?? -1, fresh = x => Math.max(0, x.r.history[0]?.diff ?? 0);
  rows.sort((a, b) => rank(a) - rank(b) || (sort === 'quiet' ? (a.p?.x ?? 9) - (b.p?.x ?? 9) || snow(b) - snow(a) : sort === 'snow' ? snow(b) - snow(a) : fresh(b) - fresh(a) || snow(b) - snow(a)));
  $('#count').textContent = `${rows.length}か所` + (rows.length < all ? `（${all}か所中）` : '') + (only && maybe ? `。ほかに${maybe}か所が、この日までに開く予定` : '') + (only && (shut || unk) && D.edition !== 'personal' ? `。${[shut && `オープン前や休業中の${shut}か所`, unk && `営業しているか分からない${unk}か所`].filter(Boolean).join('と、')}は、「滑れる所だけ」を外すと出ます` : '') + (q && $('#only').checked ? '。名前や県で探している間は、滑れない所や分からない所も出します' : '') + ($('#park').checked ? `。パークの状況が分かるのは、全国で${D.resorts.filter(r => r.park).length}か所だけです` : '');
  for (const b of $('#sort').children) b.setAttribute('aria-pressed', b.dataset.s === sort);
  const no = x => x.a.ok === false || !x.p, key = x => no(x) ? 'no' : x.a.ok === null ? 'na' : x.p.level.n, size = {}; rows.forEach(x => size[key(x)] = (size[key(x)] ?? 0) + 1);
  let was = null;
  $('#list').innerHTML = rows.map(x => {
    const { r, a, p } = x, w = r.forecast.find(f => f.date === date), df = r.history[0]?.diff, c = r.counts, k = key(x), grouped = sort === 'quiet';
    const head = grouped && k !== was ? `<li class="g${k > 3 ? ' hot' : ''}">${k === 'no' ? '滑れない見込み' : k === 'na' ? '営業するか未確認' : men(k) + p.level.name}<small>${size[k]}か所</small></li>` : ''; was = k;
    const live = ['open', 'partial'].includes(r.status), u = c?.unit === 'リフト' ? '本' : c?.unit;
    return `${head}<li><button type="button" class="row" data-id="${r.id}"><span class="nm">${favs.has(r.id) ? '★ ' : ''}${esc(r.name)}<small>${esc(r.pref)}${/^(現在)?営業中$/.test(a.text) ? '' : ` ${esc(a.text)}`}${parkOn(r) ? ' <span class="pk">パークあり</span>' : ''}</small></span>
<span class="co">${!live ? '' : c?.total ? `<b>${c.open}</b>/${c.total}${c.unit === 'リフト' ? '本のリフト' : u}${c.part ? `<em>一部だけ ${c.part}</em>` : ''}` : '<span class="un">コース数不明</span>'}</span>
${pole(r.depth, df > 0 ? `<small>前日+${df}</small>` : '')}<span class="wx">${esc(w?.weather ?? '')}</span>
<span class="x${no(x) ? '' : hot(p.level)}">${no(x) ? '<span class="un">予想なし</span>' : `${grouped && k !== 'na' ? '' : men(p.level.n) + `<span class="sr">${p.level.name} </span>`}<b>${nice(p.x)}</b>倍`}</span></button></li>`;
  }).join('') || `<li class="empty">${D.resorts.length ? `あてはまるスキー場がありません。${$('#park').checked ? 'いま開いているパークは見つかりませんでした。' : ''}${only ? '「滑れる所だけ」を外すと、オープン前の所も出ます。' : ''}` : '各スキー場の情報を集めています。1分ほどで出ます。'}</li>`;
}
const ZONES = { '関西': ['滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'], '奥美濃（岐阜）': ['岐阜県'], '長野': ['長野県'] }; // 地域より細かい絞り込み
function courseBox(r) { // 1コースを1本の印で示す
  const c = r.counts; if (r.hold) return '<dt>コース</dt><dd>このサイトには載せていません</dd>'; if (!c) return '<dt>コース</dt><dd>何コース開いているか読み取れません<small>公式サイトで確認してください</small></dd>';
  const u = c.unit === 'リフト' ? '本' : c.unit;
  return `<dt>${c.unit === 'リフト' ? 'リフト' : c.unit}</dt><dd><b>${c.open}</b> / ${c.total}${u}が${c.unit === 'リフト' ? '運行' : '滑走可'}${c.part ? `、一部だけ${c.part}${u}` : ''}<div class="runs" aria-hidden="true">${Array.from({ length: c.total }, (_, i) => `<i class="${i < c.open ? 'on' : i < c.open + c.part ? 'pt' : ''}"></i>`).join('')}</div><small>${md(c.date)} ${c.hour}時台の公式情報${c.unit === 'コース' ? '' : '。コース別の情報は公式サイトで確認してください'}${c.hour >= 15 || c.hour < 9 ? '。営業時間外は少なく出る所があります' : ''}</small></dd>`;
}
function calendar(r) {
  const n = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate(), first = WD.indexOf(wd(month + '-01'));
  let h = [...WD].map(c => `<span class="${c === '日' ? 'sun' : c === '土' ? 'sat' : ''}">${c}</span>`).join('') + '<i></i>'.repeat(first);
  for (let i = 1; i <= n; i++) { const d = `${month}-${String(i).padStart(2, '0')}`, p = guess(d, r); h += `<button type="button" data-d="${d}" class="l${p.level.n}${d < D.today ? ' past' : ''}" ${d < D.today ? 'disabled' : ''} aria-pressed="${d === date}" aria-label="${md(d)} ${p.level.name}">${i}</button>`; }
  return h;
}
function renderDetail() {
  const r = D.resorts.find(x => x.id === openId); if (!r) return;
  const p = guess(date, r), a = availability(r, date, D.today); month ??= date.slice(0, 7);
  const s = seasonOf(D.today), top = $('#detail').scrollTop, vd = $('#vdate')?.value || D.today, mine = D.visits.find(v => v.id === r.id && v.date === vd);
  const tone = n => n >= 4 ? ' hot' : '', bar = f => `<i class="${f < 1 ? 'dn' : ''}" style="--w:${Math.min(50, Math.abs(Math.log(f)) / Math.log(3) * 50).toFixed(1)}%"></i>`;
  $('#detail').innerHTML = `<div class="dh"><button type="button" data-a="fav" aria-pressed="${favs.has(r.id)}">${favs.has(r.id) ? '★ お気に入りから外す' : 'お気に入りに入れる'}</button><button type="button" data-a="close">閉じる</button></div><div class="d"><h2 id="dname">${esc(r.name)}</h2>
<p class="now">${esc(r.pref)}、${r.label === '-' && r.note ? '' : `${esc(r.label === '-' ? '営業状況は不明' : r.label)}。`}${r.url || STATIC ? `${r.note ? `${esc(r.note)}。` : ''}${r.via ? `${esc(r.via)}の情報。` : ''}${r.updated ? `${r.via ? '更新は' : '公式の更新は'}${esc(r.updated.slice(5).replace('-', '/'))}。` : ''}${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noreferrer">公式サイトを見る</a>` : ''}` : `営業予定 ${term(r.openDate)}〜${term(r.closeDate)}。<a href="https://surfsnow.jp/guide/htm/${r.id}we.htm" target="_blank" rel="noreferrer">詳しい積雪と天気</a>`}</p>
${!p ? '' : `<div class="verdict${tone(p.level.n)}"><p>${md(date)}（${wd(date)}）の予想</p><strong>${p.level.name}${men(p.level.n)}</strong><p>このスキー場の普段の日の約${nice(p.x)}倍${a.ok ? '' : `。ただし${r.hold ? '営業しているかは未確認' : esc(a.text)}`}</p></div>`}
${tellBox(r)}
<dl class="facts">${D.edition !== 'personal' ? courseBox(r) + parkBox(r) : ''}<dt>積雪</dt><dd>${r.hold ? 'このサイトには載せていません' : pole(r.depth)}${r.depths?.length > 1 ? `<small>${esc(r.depths.map(d => `${d.place} ${d.cm}cm`).join('、'))}</small>` : ''}</dd></dl>
${!p ? '' : `<h3>なぜこの予想か</h3><ul class="why"><li class="hd" aria-hidden="true"><span></span><span><span>空く</span><span>混む</span></span><span></span></li>${p.reasons.map(([t, f]) => `<li><span>${esc(t)}</span>${bar(f)}<b>×${f.toFixed(2)}</b></li>`).join('')}</ul>${shareText(r) === '開放コース数は不明' ? '<p class="note">開いているコース数が読み取れないので、予想に入っていません。コースが少ない時期は、これより混むかもしれません。</p>' : ''}`}
${r.hold ? '<p class="note">積雪と開いているコース数は、この予想に入っていません。</p>' : ''}
<div class="mh"><h3>${+month.slice(5)}月の混み方</h3><button type="button" data-a="prev" ${month <= D.today.slice(0, 7) || month <= `${s}-11` ? 'disabled' : ''}>前の月</button><button type="button" data-a="next" ${month >= `${s + 1}-05` ? 'disabled' : ''}>次の月</button></div><div class="cal">${calendar(r)}</div>
<div class="legend">${LEVELS.map(l => `<span><i class="l${l.n}"></i>${l.name}</span>`).join('')}</div>
${r.forecast.length ? `<h3>天気予報</h3><div class="scroll"><table><tr>${r.forecast.map(f => `<th class="${wcls(f.date)}">${md(f.date)} ${wd(f.date)}</th>`).join('')}</tr><tr>${r.forecast.map(f => `<td>${esc(f.weather ?? '-')}</td>`).join('')}</tr><tr>${r.forecast.map(f => `<td>${f.high ?? '-'}° / ${f.low ?? '-'}°</td>`).join('')}</tr></table></div>` : ''}
${r.history.length ? `<h3>ここ数日の積雪</h3><div class="scroll"><table><tr>${r.history.slice(0, 7).map(f => `<th>${md(f.date)}</th>`).join('')}</tr><tr>${r.history.slice(0, 7).map(f => `<td>${f.depth == null ? '-' : f.depth + 'cm'}</td>`).join('')}</tr><tr>${r.history.slice(0, 7).map(f => `<td>${esc(f.label)}</td>`).join('')}</tr></table></div>` : ''}
${STATIC ? (n => n ? `<p class="note">この予想には、実際に行った人の記録${n}件を反映しています。</p>` : '')(D.factors?.[r.id]?.n) : `<h3>行った日はどうでしたか</h3><p class="note">選ぶと、このスキー場の予想に反映されます。もう一度押すと取り消せます。</p>
<label class="note">滑った日 <input type="date" id="vdate" value="${vd}" max="${D.today}"></label>
<div class="rate">${LEVELS.map(l => `<button type="button" data-rate="${l.n}" aria-pressed="${mine?.level === l.n}">${men(l.n)}${l.name}</button>`).join('')}</div><p class="note" id="vmsg" role="status">これまでの記録 ${D.visits.filter(v => v.id === r.id).length}件${(n => n ? `、サークルの記録 ${n}件` : '')((D.reports ?? []).filter(v => v.id === r.id).reduce((a, v) => a + v.people, 0))}</p>`}</div>`;
  $('#detail').scrollTop = top;
}

$('#region').innerHTML = '<option value="">全国</option>' + [...Object.keys(ZONES), ...REGION_NAMES].map(r => `<option>${r}</option>`).join('');
$('#region').value = store.get('region', '');
const setDate = d => { if (d && d >= D.today && inSeason(d)) { date = d; month = d.slice(0, 7); } render(); };
$('#strip').onclick = e => { const b = e.target.closest('[data-d]'); if (b) setDate(b.dataset.d); };
$('#date').onchange = e => setDate(e.target.value);
for (const id of ['#q', '#region', '#only', '#fav', '#park']) $(id).addEventListener('input', () => { store.set('region', $('#region').value); if (D) renderList(); });
$('#sort').onclick = e => { const b = e.target.closest('[data-s]'); if (b && D) { sortBy = b.dataset.s; renderList(); } };
$('#list').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; openId = b.dataset.id; month = date.slice(0, 7); $('#detail').innerHTML = ''; renderDetail(); $('#detail').showModal(); $('#detail').scrollTop = 0; };
$('#detail').addEventListener('close', () => { openId = null; });
$('#detail').addEventListener('change', e => { if (e.target.id === 'vdate') renderDetail(); });
$('#detail').onclick = async e => {
  if (e.target === $('#detail')) return $('#detail').close();
  const b = e.target.closest('button'); if (!b) return;
  const { a, d, rate } = b.dataset;
  if (a === 'close') $('#detail').close();
  else if (a === 'fav') { favs.has(openId) ? favs.delete(openId) : favs.add(openId); store.set('favs', [...favs]); render(); }
  else if (a === 'prev' || a === 'next') { const [y, m] = month.split('-').map(Number); month = new Date(Date.UTC(y, m - 1 + (a === 'next' ? 1 : -1), 1)).toISOString().slice(0, 7); renderDetail(); }
  else if (d) setDate(d);
  else if (rate) {
    const vdate = $('#vdate').value, was = D.visits.find(v => v.id === openId && v.date === vdate)?.level;
    try {
      const r = await fetch('/api/visits', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: openId, date: vdate, level: was === +rate ? null : +rate }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error); D.visits = j; render();
    } catch (err) { $('#vmsg').textContent = `記録できませんでした: ${err.message}`; }
  }
};
$('#reload').onclick = async () => {
  try { const j = await (await fetch('/api/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json(); if (j.running) { showJob(j, D.fetchedAt); poll(); } else { $('#fresh').className = ''; $('#fresh').textContent = '10分以内に取得済みです'; } }
  catch { $('#fresh').textContent = DOWN; $('#fresh').className = 'err'; }
};
load().catch(() => { $('#fresh').textContent = DOWN; $('#fresh').className = 'err'; });
