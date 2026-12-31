"use strict";

const app = document.querySelector("#app");
let projects = [];
let cleanup = () => {};
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl = value => {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, location.href);
    return ["http:", "https:"].includes(url.protocol) ? value : "";
  } catch { return ""; }
};
const route = (type, id) => `#/${type}/${encodeURIComponent(id)}`;
const cover = p => safeUrl(p.image)
  ? `<img src="${esc(safeUrl(p.image))}" alt="${esc(p.title)} の作品画像" loading="lazy">`
  : '<span class="placeholder">NO IMAGE</span>';
function localVideo(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const path = value.trim();
  if (/^(?:[a-z][a-z\d+.-]*:|[\/\\])/i.test(path) || path.includes("\\")) return "";
  try {
    return /\.mp4$/i.test(new URL(path, location.href).pathname) ? path : "";
  } catch { return ""; }
}
function home(site) {
  app.innerHTML = `<section class="hero"><div class="eyebrow">Unity works</div><h1>${esc(site.title || "Game Portfolio")}</h1><p>${esc(site.description || "")}</p></section>
    <section class="works" aria-labelledby="works-title"><div class="section-head"><h2 id="works-title">作品一覧</h2><span class="count">${projects.length} works</span></div>
    <div class="grid">${projects.map((p, i) => `<article class="card"><a class="card-link" href="${route("work",p.id)}"><div class="cover">${cover(p)}</div><div class="card-body"><div class="card-top"><span class="card-index">Work ${String(i+1).padStart(2,"0")}</span><span class="arrow" aria-hidden="true">↗</span></div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></div></a></article>`).join("") || '<p class="status">掲載作品はありません。</p>'}</div></section>`;
  document.title = site.title || "Game Portfolio";
}
function detail(p) {
  const video = localVideo(p.video);
  const play = typeof p.playUrl === "string" && p.playUrl.startsWith("#/play/") ? p.playUrl : safeUrl(p.playUrl);
  const github = safeUrl(p.githubUrl);
  const facts = [["制作期間",p.period],["チーム人数",p.team],["使用技術",Array.isArray(p.technology) ? p.technology.join(" / ") : p.technology],["自分の担当箇所",p.role]];
  app.innerHTML = `<article class="page"><a class="back" href="#/">← 作品一覧に戻る</a><div class="eyebrow">Work details</div><h1>${esc(p.title)}</h1><p class="intro">${esc(p.description)}</p>
    ${p.image && safeUrl(p.image) ? `<div class="detail-image">${cover(p)}</div>` : ""}
    <dl class="facts">${facts.filter(([,v]) => v).map(([k,v]) => `<div class="fact"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    ${video ? `<section class="detail-section"><h2>プレイ動画</h2><div class="video"><video src="${esc(video)}" controls playsinline preload="metadata" aria-label="${esc(p.title)} のプレイ動画">お使いのブラウザは動画再生に対応していません。</video></div></section>` : ""}
    ${play || github ? `<div class="actions">${play ? `<a class="button" href="${esc(play)}">ゲームをプレイ →</a>` : ""}${github ? `<a class="button secondary" href="${esc(github)}" target="_blank" rel="noopener noreferrer">GitHub リポジトリ ↗</a>` : ""}</div>` : ""}</article>`;
  document.title = `${p.title} | Game Portfolio`;
}
function playPage(p) {
  app.innerHTML = `<section class="page"><a class="back" href="${route("work",p.id)}">← 作品詳細に戻る</a><div class="eyebrow">Game player</div><h1>${esc(p.title)}</h1><div class="game-frame"><canvas id="game-canvas" width="960" height="540" tabindex="0" aria-label="ゲーム画面"></canvas><div class="loading" role="status"><span>読み込み中…</span><progress max="1" value="0"></progress></div></div><p class="game-note" id="game-note"></p></section>`;
  document.title = `${p.title} | Game Portfolio`;
  const canvas = document.querySelector("#game-canvas");
  const loading = document.querySelector(".loading");
  const note = document.querySelector("#game-note");
  let cancelled = false, instance;
  cleanup = () => { cancelled = true; if (instance) instance.Quit().catch(() => {}); };
  if (p.demo === true) {
    loading.hidden = true;
    note.textContent = "操作デモです。青い領域をクリックまたはタップしてください。";
    const ctx = canvas.getContext("2d");
    let score = 0, x = 480, y = 270;
    function draw() {
      ctx.fillStyle = "#202328"; ctx.fillRect(0,0,960,540);
      ctx.fillStyle = "#315b9a"; ctx.fillRect(x-45,y-45,90,90);
      ctx.fillStyle = "#fff"; ctx.font = "26px sans-serif"; ctx.fillText(`Score: ${score}`,24,42);
    }
    canvas.addEventListener("pointerdown", e => {
      const r = canvas.getBoundingClientRect(), px = (e.clientX-r.left)*960/r.width, py = (e.clientY-r.top)*540/r.height;
      if (Math.abs(px-x)<=45 && Math.abs(py-y)<=45) { score++; x = 60+Math.random()*840; y = 60+Math.random()*420; draw(); }
    });
    draw(); return;
  }
  const u = p.unity;
  if (!u || ![u.loaderUrl,u.dataUrl,u.frameworkUrl,u.codeUrl].every(safeUrl)) {
    loading.textContent = "WebGL ビルドが設定されていません。"; return;
  }
  const script = document.createElement("script");
  script.src = safeUrl(u.loaderUrl);
  script.onload = () => {
    if (cancelled) return;
    if (typeof createUnityInstance !== "function") { loading.textContent = "Unity ローダーを確認してください。"; return; }
    createUnityInstance(canvas, {dataUrl:u.dataUrl, frameworkUrl:u.frameworkUrl, codeUrl:u.codeUrl, streamingAssetsUrl:u.streamingAssetsUrl || "StreamingAssets", companyName:u.companyName || "Portfolio", productName:p.title, productVersion:u.productVersion || "1.0"}, progress => {
      if (!cancelled) loading.querySelector("progress").value = progress;
    }).then(result => {
      instance = result;
      if (cancelled) { result.Quit().catch(() => {}); return; }
      loading.hidden = true;
    }).catch(error => { if (!cancelled) loading.textContent = `読み込みに失敗しました。${error.message || ""}`; });
  };
  script.onerror = () => { if (!cancelled) loading.textContent = "Unity ローダーを読み込めませんでした。"; };
  document.head.appendChild(script);
}
let site = {};
function render() {
  cleanup(); cleanup = () => {};
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (!parts.length) { home(site); window.scrollTo(0,0); return; }
  let id;
  try { id = decodeURIComponent(parts[1] || ""); } catch { id = ""; }
  const p = projects.find(item => item.id === id);
  if (parts.length === 2 && p && parts[0] === "work") detail(p);
  else if (parts.length === 2 && p && parts[0] === "play" && p.playUrl === route("play",p.id)) playPage(p);
  else app.innerHTML = '<section class="page"><h1>ページが見つかりません</h1><a class="back" href="#/">← 作品一覧に戻る</a></section>';
  window.scrollTo(0,0);
}
fetch("./data/projects.json").then(response => {
  if (!response.ok) throw new Error("作品データを取得できませんでした。");
  return response.json();
}).then(data => {
  if (!Array.isArray(data.projects)) throw new Error("projects の形式を確認してください。");
  projects = data.projects.filter(p => p && typeof p.id === "string" && /^[a-z0-9-]+$/.test(p.id) && typeof p.title === "string");
  site = data.site || {};
  const link = document.querySelector("#profile-link");
  if (safeUrl(site.githubUrl)) { link.href = safeUrl(site.githubUrl); link.target = "_blank"; link.rel = "noopener noreferrer"; link.hidden = false; }
  render(); window.addEventListener("hashchange", render);
}).catch(error => { app.innerHTML = `<p class="status" role="alert">${esc(error.message)} ローカルでは HTTP サーバーから開いてください。</p>`; });
