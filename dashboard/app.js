// UNISSUED dashboard: ranked board, per-protocol detail with the full factor
// breakdown, a farm list, and the method — all from data.js, no network.
const { rows, meta } = window.UNISSUED;
const view = document.getElementById('view');
const money = (n) => n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B`
  : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : `$${Math.round(n / 1e3)}K`;
const pct = (x) => x === null ? '—'
  : `<span class="${x >= 0 ? 'up' : 'down'}">${x >= 0 ? '▲' : '▼'} ${Math.abs(x).toFixed(1)}%</span>`;
const maxVal = Math.max(...rows.map((r) => r.implied_value_usd));
const totalVal = rows.reduce((a, r) => a + r.implied_value_usd, 0);
const watchRows = rows.filter((r) => r.watchlist);

document.getElementById('stats').innerHTML = [
  [money(totalVal), 'total implied value, unissued'],
  [`${watchRows.length}`, 'watchlist protocols ≥ $50M TVL'],
  [`${meta.board_rows}`, 'protocols priced (no token recorded)'],
  [`${meta.global_median_multiple.toFixed(2)}×`, `global peer mcap/TVL median · ${meta.tokened_peers} peers`],
  [rows[0].name, `richest ghost · ${money(rows[0].implied_value_usd)}`],
].map(([v, k]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');

const cats = [...new Set(rows.map((r) => r.category))].sort();
const chains = [...new Set(rows.flatMap((r) => r.chains))].sort();
document.getElementById('cat').innerHTML += cats.map((c) => `<option>${c}</option>`).join('');
document.getElementById('chain').innerHTML += chains.map((c) => `<option>${c}</option>`).join('');
document.getElementById('foot').textContent =
  `Snapshot ${meta.as_of} · ${meta.source} · A protocol "records no token" in this data — that is a statement about the record, not proof none exists. Implied values are this board's claim, priced from tokened peers in the same snapshot.`;

function filtered() {
  const q = document.getElementById('q').value.toLowerCase();
  const cat = document.getElementById('cat').value;
  const chain = document.getElementById('chain').value;
  const watchOnly = document.getElementById('watchonly').checked;
  const sort = document.getElementById('sort').value;
  let out = rows.filter((r) =>
    (!q || r.name.toLowerCase().includes(q))
    && (!cat || r.category === cat)
    && (!chain || r.chains.includes(chain))
    && (!watchOnly || r.watchlist));
  const key = { value: 'implied_value_usd', tvl: 'tvl_usd', multiple: 'multiple' }[sort];
  if (key) out = [...out].sort((a, b) => b[key] - a[key]);
  if (sort === 'momentum') out = [...out].sort((a, b) => (b.change_7d ?? -99) - (a.change_7d ?? -99));
  return out;
}

function renderBoard() {
  const list = filtered().slice(0, 40);
  view.innerHTML = `<table><thead><tr>
    <th>#</th><th>Protocol (no token recorded)</th><th>Implied value if issued today</th>
    <th>TVL</th><th>7d</th><th>Peer multiple</th><th>Chains</th><th>Confidence</th>
    </tr></thead><tbody>${list.map((r) => `
    <tr class="row" data-slug="${r.slug}">
      <td class="rank">${r.rank}</td>
      <td><div class="pname">${r.name} ${r.watchlist ? '<span class="badge watch">WATCHLIST</span>' : ''}</div>
          <div class="pcat">${r.category} · listed ${r.listed_at || '—'}</div></td>
      <td><div class="val">${money(r.implied_value_usd)}</div>
          <div class="heat"><i style="width:${Math.max(2, 100 * r.implied_value_usd / maxVal)}%"></i></div></td>
      <td>${money(r.tvl_usd)}</td><td>${pct(r.change_7d)}</td>
      <td>${r.multiple.toFixed(2)}× <span class="pcat">(${r.peer_count} peers)</span></td>
      <td>${r.chains.slice(0, 3).map((c) => `<span class="badge">${c}</span>`).join('')}</td>
      <td><span class="badge ${r.confidence}">${r.confidence}</span></td>
    </tr>`).join('')}</tbody></table>`;
  view.querySelectorAll('tr.row').forEach((tr) =>
    tr.addEventListener('click', () => { location.hash = `#detail=${tr.dataset.slug}`; }));
}

function renderDetail(slug) {
  const r = rows.find((x) => x.slug === slug) || rows[0];
  view.innerHTML = `<a class="back" href="#board">← back to board</a>
  <div class="detail" style="margin-top:14px">
    <div class="panel">
      <div class="pcat">RANK #${r.rank} · ${r.category.toUpperCase()} ${r.watchlist ? '· WATCHLIST' : ''}</div>
      <h2>${r.name}</h2>
      <div class="big-val">${money(r.implied_value_usd)}</div>
      <div class="pcat">implied value if the token issued today, record unchanged</div>
      <h3>The pricing, factor by factor</h3>
      <div class="factor"><span>TVL recorded</span><b>${money(r.tvl_usd)}</b></div>
      <div class="factor"><span>${r.category} peer mcap/TVL multiple (${r.peer_count} tokened peers)</span><b>${r.multiple.toFixed(3)}×</b></div>
      <div class="factor"><span>Momentum (7d ${r.change_7d === null ? 'unreported' : r.change_7d.toFixed(1) + '%'})</span><b>${r.momentum.toFixed(3)}×</b></div>
      <div class="factor"><span>Age / launch optionality (listed ${r.listed_at || '—'})</span><b>${r.age_factor.toFixed(3)}×</b></div>
      <div class="factor"><span>Chain breadth (${r.chains.length} chains)</span><b>${r.breadth.toFixed(3)}×</b></div>
      <div class="factor"><span>Confidence</span><b>${r.confidence}</b></div>
      <h3>Thesis</h3><p class="thesis">${r.thesis}</p>
      <p class="thesis" style="margin-top:10px">Chains: ${r.chains.join(', ')}. ${r.name} records no token in this snapshot; the board prices the ghost, it does not promise the issuance.</p>
    </div>
    <div class="panel">
      <h3 style="margin-top:0">How to farm ${r.name}</h3>
      <ol class="steps">${r.farm_steps.map((s) => `<li>${s}</li>`).join('')}</ol>
    </div>
  </div>`;
}

function renderFarm() {
  const top = watchRows.slice(0, 6);
  view.innerHTML = `<div class="method"><h2>The farm list</h2>
    <p>Six richest ghosts, in order. Farm duration, not snapshots: every retroactive distribution in this market has paid the wallet that was still there, sized sanely, on one identity.</p></div>`
    + top.map((r) => `<div class="farm-card">
        <h3>#${r.rank} ${r.name} <span>${money(r.implied_value_usd)} implied</span>
        <span class="pcat">· ${r.category} · TVL ${money(r.tvl_usd)} · ${pct(r.change_7d)} 7d</span></h3>
        <ol class="steps" style="margin-top:12px">${r.farm_steps.slice(1, 4).map((s) => `<li>${s}</li>`).join('')}</ol>
      </div>`).join('');
}

function renderMethod() {
  view.innerHTML = `<div class="method">
    <h2>Method: pricing a ghost</h2>
    <p>Every protocol on this board records <b>no token</b> in the snapshot. The question is not whether or when one is issued — it is what the token would be worth <b>if the record stayed exactly as it is</b>.</p>
    <p><code>implied = TVL × category peer multiple × momentum × age × chain breadth</code></p>
    <p><b>Peer multiple.</b> For each category, take every protocol in the same snapshot that <i>does</i> have a token and at least $20M TVL, compute its market-cap-to-TVL ratio, and use the median — shrunk toward the global median (${meta.global_median_multiple.toFixed(3)}× across ${meta.tokened_peers} peers) when a category has few peers, so one loud outlier cannot price a whole sector.</p>
    <p><b>Momentum.</b> The 7-day TVL change, damped and clamped to 0.82–1.22×: a protocol bleeding TVL is a worse ghost, a surging one is a better story, but a week is not a destiny.</p>
    <p><b>Age.</b> Young listings carry launch optionality (up to 1.18×); a protocol listed for years without a token has told you something, and the factor decays to 0.78×.</p>
    <p><b>Breadth.</b> Each additional chain adds 1.2%, capped at eight: distribution surface is worth money at issuance.</p>
    <p><b>Coverage.</b> The board prices all ${watchRows.length} watchlist protocols (≥$50M TVL, no token recorded, not a wrapped/staked product of a tokened parent) plus every other no-token protocol in the snapshot — ${rows.length} rows in all, each with concrete farm steps for its category.</p>
    <p><b>Honesty.</b> "Records no token" is a statement about DefiLlama's record on ${meta.as_of}, never proof that none exists. Implied value is this board's claim, derived in the open from the same bytes everyone else grades.</p>
  </div>`;
}

function route() {
  const hash = location.hash || '#board';
  document.querySelectorAll('nav a').forEach((a) =>
    a.classList.toggle('active', hash.startsWith('#' + a.dataset.nav)));
  document.getElementById('controls').style.display = hash.startsWith('#board') || hash === '' ? 'flex' : 'none';
  if (hash.startsWith('#detail=')) renderDetail(hash.slice(8));
  else if (hash.startsWith('#farm')) renderFarm();
  else if (hash.startsWith('#method')) renderMethod();
  else renderBoard();
}
for (const id of ['q', 'cat', 'chain', 'watchonly', 'sort']) {
  document.getElementById(id).addEventListener('input', renderBoard);
}
window.addEventListener('hashchange', route);
route();
