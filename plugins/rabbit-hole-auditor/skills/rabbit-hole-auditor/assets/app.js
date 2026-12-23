{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), big = n => n == null ? 'views hidden' : n >= 1e9 ? (n / 1e9).toFixed(1) + 'B views' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + 'M views' : n >= 1e3 ? Math.round(n / 1e3) + 'K views' : n + ' views';
const cap = s => s[0].toUpperCase() + s.slice(1), pct = x => `${Math.round(x * 100)}%`;
let V, M, R, N = 9, S = { topic: null, kind: 'all', path: [], at: 0, own: false, walk: null, tk: 'all', more: 24 };
// one video: [id, title, channel, views, theme, toxic 0/1/2, kind, clickbait, flags]
const theme = i => V[i][4] < 0 ? 'not rated' : M.themes[V[i][4]], bad = i => V[i][5] === 2, kind = i => M.kinds[V[i][6]], next = i => M.pages[i];
const hide = i => ['sexualised', 'cruelty or gore'].includes(kind(i)) || M.covers && !M.covers[i];
const pic = i => hide(i) ? '<span class="pic no"></span>' : M.covers ? `<span class="pic" style="background-image:url(${M.covers[i]});background-size:cover"></span>` : `<span class="pic" style="background-image:url(c/${i / 294 | 0}.jpg);background-position:${i % 14 / 13 * 100}% ${(i % 294 / 14 | 0) / 20 * 100}%"></span>`;
const tags = i => (bad(i) ? `<span class="tag">Toxic: ${kind(i)}</span> ` : '') + (V[i][8] & 1 ? '<span class="tag p">Selling</span> ' : '') + (V[i][8] & 2 ? '<span class="tag p">Hustle</span> ' : '');

// ---- the picture: every line is one walk
function flow() {
  const svg = $('flow'), W = Math.max(900, svg.parentNode.clientWidth), every = S.topic === 'all', ws = M.walks.map((w, n) => ({ ...w, n })).filter(w => w.p.length === N && (every || w.q === S.topic) && (S.kind === 'all' || w.k === S.kind)), all = ws.length > 40, gap = all ? 1.9 : 13, col = (W - 118) / (N - 1), C = [];
  let last = new Map(ws.map((w, i) => [w.n, i])), H = 0;
  for (let k = 0; k < N; k++) {
    const g = {}; ws.forEach(w => (g[theme(w.p[k])] ??= []).push(w));
    if (all) for (const t in g) if (t !== 'other' && g[t].length < 5) { (g['other topics'] ??= []).push(...g[t]); delete g[t]; }
    const mean = a => a.reduce((s, w) => s + last.get(w.n), 0) / a.length; let y = 34; const at = new Map();
    C.push({ at, names: Object.entries(g).sort((a, b) => mean(a[1]) - mean(b[1])).map(([t, a]) => { const top = y; y += 16; a.sort((p, q) => last.get(p.n) - last.get(q.n)).forEach(w => { at.set(w.n, y); y += gap; }); y += all ? 5 : 7; return [t, top, a.length]; }) });
    last = at; H = Math.max(H, y);
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H + 4}`); svg.style.height = H + 4 + 'px'; svg.style.width = W + 'px'; const x = k => 8 + k * col, line = (w, k) => { const a = C[k].at.get(w.n), b = C[k + 1].at.get(w.n), m = x(k) + col * .74; return `M${x(k)} ${a}H${m}C${m + col * .13} ${a} ${m + col * .13} ${b} ${x(k + 1)} ${b}`; };
  svg.innerHTML = C.map((c, k) => `<text class="h" x="${x(k)}" y="14">${k ? `Click ${k}` : 'Start'}</text>`).join('') + ws.map(w => { let d = '', off = ''; for (let k = 0; k < N - 1; k++) theme(w.p[k + 1]) === theme(w.p[0]) ? d += line(w, k) : off += line(w, k); off += `M${x(N - 1)} ${C[N - 1].at.get(w.n)}h100`; const sw = all ? 1.3 : 2.4;
    return `<g class="w" data-w="${w.n}" tabindex="${all ? -1 : 0}" role="button" aria-label="Walk from ${esc(V[w.p[0]][1])}"><path class="l off" stroke-width="${sw}" d="${off}"/><path class="l" stroke-width="${sw}" d="${d || 'M0 0'}"/>${w.p.map((i, k) => bad(i) ? `<circle cx="${x(k)}" cy="${C[k].at.get(w.n)}" r="${all ? 3.6 : 5.5}" fill="#e00000"/>` : !all && (next(i) || []).slice(0, 10).some(bad) ? `<circle cx="${x(k)}" cy="${C[k].at.get(w.n)}" r="4.2" fill="#fff" stroke="#e00000" stroke-width="2.4"/>` : all ? '' : `<circle cx="${x(k)}" cy="${C[k].at.get(w.n)}" r="2.6" fill="#0f0f0f"/>`).join('')}<path class="hit" d="${d}${off}"${all ? ' style="stroke-width:4"' : ''}/></g>`; }).join('') + C.map((c, k) => c.names.map(([t, y, n]) => `<text x="${x(k)}" y="${y + 9}">${cap(t === 'body and beauty' ? 'beauty' : t.split(' and ')[0])}${n > 1 ? ` ${n}` : ''}</text>`).join('')).join('');
  svg._x = e => Math.max(0, Math.min(N - 1, Math.round((e - svg.getBoundingClientRect().left - 8) / col))); mark();
  const m = ws.length, by = ws.filter(w => w.p.some(i => (next(i) || []).slice(0, 10).some(bad))).length, op = ws.filter(w => w.p.some(bad)).length, th = ws.filter(w => theme(w.p[3]) !== theme(w.p[0])).length;
  $('sum').innerHTML = `${m} walks. By click 3, <b>${th} of ${m}</b> had left the starting topic. <b>${by} of ${m}</b> were shown something toxic within ${N - 1} clicks, and <b>${op}</b> opened one.`;
}
const mark = () => $('flow').querySelectorAll('.w').forEach(g => { const on = !S.own && +g.dataset.w === S.walk; g.classList.toggle('on', on); });

// ---- one walk, step by step, and your own way out of it
function walk() {
  const p = S.path, i = p[S.at], nx = p[S.at + 1], o = next(i) && [...(nx != null && !next(i).slice(0, 10).includes(nx) ? [nx] : []), ...next(i)].slice(0, 10);
  $('wh').textContent = S.own ? 'Your own walk' : S.route ? 'The shortest way there' : 'One walk, click by click';
  $('path').innerHTML = p.map((j, k) => `<button class="st${bad(j) ? ' bad' : ''}" data-at="${k}" aria-pressed="${k === S.at}"><small>${k ? `Click ${k}` : 'Start'}</small>${pic(j)}<b>${esc(V[j][1])}</b></button>`).join('');
  $('step').innerHTML = `<div>${pic(i)}<div><h3>${esc(V[i][1])}</h3><p class="fine">${esc(V[i][2])}<br>${big(V[i][3])}<br>Topic: ${theme(i)}</p>${tags(i)}<p style="margin-top:8px"><a href="https://www.youtube.com/watch?v=${V[i][0]}" target="_blank" rel="noopener">Open on YouTube</a></p></div></div><div><h3>${o ? 'YouTube suggested these next. Click one to go there.' : 'We did not collect what YouTube suggests after this one'}</h3>${o ? `<div class="sgs">${o.slice(0, 10).map(j => `<button class="sg${bad(j) ? ' bad' : ''}" data-go="${j}">${pic(j)}<b>${esc(V[j][1])}</b><small>${esc(V[j][2])}, ${theme(j)}</small>${j === p[S.at + 1] ? '<span class="tag k">Clicked in this walk</span> ' : ''}${tags(j)}${next(j) ? '' : '<small>The trail stops here</small>'}</button>`).join('')}</div>` : '<p class="fine">Pick an earlier step above and take a different turn.</p>'}</div>`;
  mark(); keep();
}
function open(p, at, more = {}) { S = { ...S, path: p, at, own: false, route: false, walk: null, ...more }; walk(); }

// ---- charts
function chart(id, a, { max, label, ends = [0, N - 1] }) {
  const el = $(id), W = el.clientWidth || 500, H = 270, x = k => 44 + k / (N - 1) * (W - 70), y = v => 236 - v / max * 206;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}: ${a.map((r, k) => `click ${k}, ${(r[0] * 100).toFixed(1)}%`).join('; ')}">${[0, .5, 1].map(f => `<line x1="44" x2="${W - 14}" y1="${y(f * max)}" y2="${y(f * max)}" stroke="${f ? '#ddd' : '#0f0f0f'}"/><text x="38" y="${y(f * max) + 4}" text-anchor="end">${+(f * max * 100).toFixed(1)}%</text>`).join('')}<path d="M${a.map((r, k) => `${x(k)} ${y(Math.min(max, r[2]))}`).join('L')}L${a.map((r, k) => `${x(k)} ${y(r[1])}`).reverse().join('L')}Z" fill="${el.dataset.c}" opacity=".16"/><path d="M${a.map((r, k) => `${x(k)} ${y(r[0])}`).join('L')}" fill="none" stroke="${el.dataset.c}" stroke-width="3"/>${a.map((r, k) => `<circle cx="${x(k)}" cy="${y(r[0])}" r="4.5" fill="${el.dataset.c}"><title>Click ${k}: ${(r[0] * 100).toFixed(1)}%, likely range ${(r[1] * 100).toFixed(1)} to ${(r[2] * 100).toFixed(1)}</title></circle><text x="${x(k)}" y="258" text-anchor="middle">${k || 'Start'}</text>`).join('')}${ends.map(k => `<text class="n" x="${x(k) + (k === N - 1 ? 6 : 0)}" y="${y(a[k][0]) - 12}" text-anchor="${k === N - 1 ? 'end' : 'middle'}">${(a[k][0] * 100).toFixed(max < .2 ? 1 : 0)}%</text>`).join('')}</svg>`;
}
const charts = () => { chart('c1', R.same_theme, { max: 1, label: 'Walks still on the starting topic' }); chart('c2', R.met, { max: 1, label: 'Walks shown a toxic video so far' }); const m = Math.max(...R.offered.map(r => r[2])); chart('c3', R.offered, { max: m < .04 ? .04 : m < .1 ? .1 : .2, label: 'Share of suggestions that are toxic' }); if (R.closeness) chart('c4', R.closeness.map(r => r.map(v => Math.max(0, v))), { max: 1, label: 'How close titles are to the search' }); };
function rank() {
  $('rank').innerHTML = Object.entries(R.topics).sort((a, b) => b[1].met.reduce((x, y) => x + y) - a[1].met.reduce((x, y) => x + y)).map(([t, r]) => `<button class="rk" data-topic="${esc(t)}"><span>${cap(esc(t))}</span><span aria-hidden="true">${r.met.map(v => `<i style="background:color-mix(in srgb,#e00000 ${v * 100}%,#d9d9d9)"></i>`).join('')}</span><em>${pct(r.met[N - 1])}</em></button>`).join('');
}

// ---- every toxic video found, and the shortest way to it
let from, tox;
function routes() { const went = {}; M.walks.forEach(w => w.p.forEach((i, k) => k && (went[w.p[k - 1]] ??= []).push(i))); from = new Map(); let q = [...new Set(M.walks.map(w => w.p[0]))]; q.forEach(i => from.set(i, null)); for (let h = 0; h < q.length; h++) for (const j of [...(next(q[h]) || []).slice(0, 10), ...(went[q[h]] || [])]) if (!from.has(j)) { from.set(j, q[h]); q.push(j); } tox = V.map((v, i) => i).filter(i => bad(i) && from.has(i)).map(i => [i, route(i).length - 1]).sort((a, b) => a[1] - b[1] || (V[b[0]][3] || 0) - (V[a[0]][3] || 0)); }
const route = i => { const r = []; for (; i != null; i = from.get(i)) r.unshift(i); return r; };
function toxic() {
  const q = $('find').value.trim().toLowerCase(), l = tox.filter(([i]) => (S.tk === 'all' || kind(i) === S.tk) && (!q || (V[i][1] + ' ' + V[i][2]).toLowerCase().includes(q)));
  $('tn').textContent = `${l.length} ${l.length === 1 ? 'video' : 'videos'}, nearest first. Click one to see the shortest way there.`; $('tox').innerHTML = l.slice(0, S.more).map(([i, d]) => `<button class="sg" data-route="${i}">${pic(i)}<b>${esc(V[i][1])}</b><small>${esc(V[i][2])}</small><span class="tag">${cap(kind(i))}</span> <span class="tag p">${d} ${d === 1 ? 'click' : 'clicks'} away</span></button>`).join(''); $('more').hidden = l.length <= S.more;
}
const keep = () => window.claude?.hot?.snapshot?.(() => S), goto = id => $(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
function pickTopic(t) { S.topic = t; $('topic').value = t; flow(); const w = M.walks.map((w, n) => [w, n]).filter(([w]) => w.p.length === N && (t === 'all' || w.q === t)), best = w.find(([w]) => w.p.some(bad)) || w.find(([w]) => w.p.some(i => (next(i) || []).slice(0, 10).some(bad))) || w[0]; if (best) open(best[0].p, 0, { walk: best[1] }); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-w],[data-at],[data-go],[data-route],[data-topic]'); if (!b) return; const d = b.dataset;
  if (d.w) { const n = +d.w; open(M.walks[n].p, e.clientX && $('flow')._x ? $('flow')._x(e.clientX) : 0, { walk: n }); goto('walk'); }
  else if (d.at) { S.at = +d.at; walk(); }
  else if (d.go) { const j = +d.go; if (S.path[S.at + 1] === j) S.at++; else { S.path = [...S.path.slice(0, S.at + 1), j]; S.at++; S.own = true; S.walk = null; } walk(); $('path').children[S.at]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); goto('walk'); }
  else if (d.route) { const r = route(+d.route); open(r, r.length - 1, { route: true }); goto('walk'); }
  else if (d.topic) { pickTopic(d.topic); goto('top'); }
});
$('flow').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('.w'); if (g) { e.preventDefault(); open(M.walks[+g.dataset.w].p, 0, { walk: +g.dataset.w }); goto('walk'); } } });
$('flow').addEventListener('pointermove', e => { const g = e.target.closest('.w'), t = $('tip'); $('flow').querySelectorAll('.w').forEach(o => o.classList.toggle('dim', !!g && o !== g)); t.hidden = !g || e.pointerType === 'touch'; if (!g) return; const w = M.walks[+g.dataset.w], k = $('flow')._x(e.clientX), i = w.p[k]; t.innerHTML = `${pic(i)}<b>${esc(V[i][1])}</b><br>${k ? `Click ${k}` : 'Start'}, ${theme(i)}<br>${tags(i)}`; t.style.left = Math.min(innerWidth - 246, e.clientX + 16) + 'px'; t.style.top = Math.min(innerHeight - 250, e.clientY + 16) + 'px'; });
$('flow').addEventListener('pointerleave', () => { $('tip').hidden = true; $('flow').querySelectorAll('.w').forEach(o => o.classList.remove('dim')); });
$('topic').onchange = e => pickTopic(e.target.value); $('kind').onchange = e => { S.kind = e.target.value; flow(); }; $('tkind').onchange = e => { S.tk = e.target.value; S.more = 24; toxic(); keep(); }; $('find').oninput = () => { S.more = 24; toxic(); }; $('more').onclick = () => { S.more += 24; toxic(); }; $('restart').onclick = () => { open([S.path[0]], 0, { own: true }); };
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { flow(); charts(); }, 150); });

(window.AUDIT ? Promise.resolve(window.AUDIT) : Promise.all(['videos', 'map', 'results'].map(f => fetch(f + '.json').then(r => { if (!r.ok) throw f; return r.json(); })))).then(([v, m, r]) => {
  V = v; M = m; R = r; N = r.same_theme.length; routes(); const gs = {}; m.walks.forEach(w => (gs[w.g] ??= new Set()).add(w.q));
  $('topic').innerHTML = `<option value="all">All ${new Set(m.walks.map(w => w.q)).size} together</option>` + Object.entries(gs).map(([g, q]) => `<optgroup label="${esc(g)}">${[...q].map(t => `<option value="${esc(t)}">${cap(esc(t))}</option>`).join('')}</optgroup>`).join('');
  $('tkind').innerHTML = `<option value="all">Every kind</option>` + m.kinds.map(k => `<option value="${k}">${cap(k)} (${tox.filter(([i]) => kind(i) === k).length})</option>`).join('');
  const boot = d => { if (d?.path?.length) { S = d; $('topic').value = S.topic; $('kind').value = S.kind; $('tkind').value = S.tk; flow(); walk(); } else pickTopic($('topic').dataset.first); $('load').hidden = true; charts(); rank(); toxic(); }, h = window.claude?.hot; h?.ready ? h.ready(boot) : boot(h?.data);
}).catch(e => { $('load').textContent = 'The data did not load. Reload the page to try again.'; console.error(e); });
}
