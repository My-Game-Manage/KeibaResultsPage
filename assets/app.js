"use strict";
const cfg = window.SITE_CONFIG || {};
const base = cfg.dataBaseUrl || "data/verification/";
const $ = id => document.getElementById(id);
const pct = v => v == null ? "—" : v.toFixed(1) + "%";
const yen = v => v == null ? "—" : Math.round(v).toLocaleString() + "円";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate = d => d && d.length === 8 ? `${d.slice(0,4)}/${d.slice(4,6)}/${d.slice(6)}` : (d || "");
let datasets = [];

function barRow(name, value, cap, nums, cls="") {
  const w = value == null ? 0 : Math.max(0, Math.min(100, value / cap * 100));
  return `<div class="row"><div>${esc(name)}</div><div class="bar ${cls}"><i style="width:${w}%"></i></div><div class="nums">${nums}</div></div>`;
}
function groupRows(obj, sortByPlace=true) {
  let entries = Object.entries(obj || {}).filter(([,v]) => v.races > 0);
  if (sortByPlace) entries.sort((a,b) => (b[1].honmei_place_rate ?? -1) - (a[1].honmei_place_rate ?? -1));
  if (!entries.length) return '<p class="muted">データがありません。</p>';
  return entries.map(([name,v]) => barRow(`${name}（${v.races}R）`, v.honmei_place_rate, 100,
    `◎勝率 ${pct(v.honmei_win_rate)} / 複勝率 ${pct(v.honmei_place_rate)} / 回収率 ${pct(v.roi)}`)).join("");
}
function render(d) {
  const o = d.overall || {};
  $("updated").textContent = `生成: ${d.generated_at || "—"} ／ ロジック: ${Object.entries(d.logic_versions||{}).map(([k,v])=>`${k}（${v}R）`).join("、") || "—"}`;
  $("cards").innerHTML = [
    ["対象レース", `${o.races ?? "—"}R`], ["◎勝率", pct(o.honmei_win_rate)],
    ["◎複勝率", pct(o.honmei_place_rate)], ["Aプラン回収率", pct(o.roi)],
    ["レース的中率", pct(o.hit_rate)], ["投資 → 回収", `${yen(o.bet)} → ${yen(o.return)}`],
  ].map(([l,v]) => `<div class="card"><div class="label">${l}</div><div class="value">${v}</div></div>`).join("");
  $("category").innerHTML = groupRows(d.by_category, false);
  $("venues").innerHTML = groupRows(d.by_venue);
  $("axis").innerHTML = groupRows(d.by_axis_rank);
  $("marks").innerHTML = Object.entries(d.by_mark || {}).map(([m,v]) =>
    barRow(`${m}（${v.count}頭）`, v.place_rate, 100, `勝率 ${pct(v.win_rate)} / 複勝率 ${pct(v.place_rate)}`)).join("")
    || '<p class="muted">データがありません。</p>';
  const bets = Object.entries(d.by_bet_type || {}).filter(([,v]) => v.races > 0);
  $("bettypes").innerHTML = bets.length ? bets.map(([name,v]) =>
    barRow(`${name}（${v.races}R）`, v.roi, 200, `的中率 ${pct(v.hit_rate)} / 回収率 ${pct(v.roi)}（バーは200%上限）`, "roi")).join("")
    : '<p class="muted">データがありません。</p>';
  const c = d.conditions || {};
  $("conditions").innerHTML =
    `<p>${esc(c.bet_plan || "")}。1点 ${esc(c.unit_yen ?? "—")}円。</p>` +
    `<p>集計期間: ${fmtDate(d.date_from)} 〜 ${fmtDate(d.date_to)}` +
    ((c.missing_dates || []).length ? ` ／ 集計外の日: ${c.missing_dates.map(fmtDate).join("、")}` : " ／ 集計外の日: なし") + "</p>";
}
function renderTrend() {
  const pts = datasets.filter(d => ["weekly","daily"].includes(d.period_type))
    .sort((a,b) => a.date_from.localeCompare(b.date_from));
  if (pts.length < 2) { $("trend").innerHTML = '<p class="muted">推移は2期間分たまると表示されます。</p>'; return; }
  const W=840,H=220,P=36;
  const line = (key,color) => {
    const vals = pts.map(d => d.overall?.[key]).filter(v => v != null);
    const max = Math.max(100, ...vals);
    const coords = pts.map((d,i) => {
      const v = d.overall?.[key]; if (v == null) return null;
      return `${P + i*(W-2*P)/(pts.length-1)},${H-P-(v/max)*(H-2*P)}`;
    }).filter(Boolean).join(" ");
    return `<polyline points="${coords}" style="stroke:${color}"/>`;
  };
  $("trend").innerHTML =
    `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="◎複勝率と回収率の推移">` +
    line("honmei_place_rate","#2e86c1") + line("roi","#b03a2e") +
    `<text x="${P}" y="16">◎複勝率（青）／ Aプラン回収率（赤）</text>` +
    `<text x="${P}" y="${H-8}">${fmtDate(pts[0].date_from)}</text>` +
    `<text x="${W-P-70}" y="${H-8}">${fmtDate(pts[pts.length-1].date_to)}</text></svg>` +
    `<p class="muted">${pts.map(d=>`${fmtDate(d.date_from)}〜${fmtDate(d.date_to)}（${d.period_type==="weekly"?"週次":"日次"} ${d.overall?.races ?? "—"}R）`).join(" ／ ")}</p>`;
}
async function main() {
  if (cfg.noteUrl) { const a=$("note-link"); a.href=cfg.noteUrl; a.hidden=false; }
  try {
    const idx = await (await fetch(base + "index.json", {cache:"no-cache"})).json();
    const entries = (idx.entries || []).filter(e => e.file && !e.error);
    datasets = await Promise.all(entries.map(async e => {
      const d = await (await fetch(base + e.file, {cache:"no-cache"})).json();
      d._file = e.file; return d;
    }));
    datasets.sort((a,b) => (b.date_to||"").localeCompare(a.date_to||""));
    if (!datasets.length) throw new Error("検証データがまだありません。data/verification/ にJSONを同期してください。");
    const sel = $("period");
    sel.innerHTML = datasets.map((d,i) =>
      `<option value="${i}">${d.period_type==="weekly"?"週次":d.period_type==="daily"?"日次":"期間"} ${fmtDate(d.date_from)}〜${fmtDate(d.date_to)}（${d.overall?.races ?? "—"}R）</option>`).join("");
    sel.onchange = () => render(datasets[Number(sel.value)]);
    render(datasets[0]); renderTrend();
  } catch (e) {
    const el = $("error"); el.hidden = false; el.textContent = "データを読み込めませんでした: " + e.message;
  }
}
main();
