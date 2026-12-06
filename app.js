/* 學生端：課程單元、檢核站、卡關求助、故障診斷挑戰、小助教、我的歷程 */
{
let me = LS.get("ppl-me", { sid: "" }); if (!me || typeof me !== "object") me = { sid: "" };
let recs = LS.get("ppl-recs", []); if (!Array.isArray(recs)) recs = [];
const cap = { sample: null };
const mine = () => recs.filter(r => r.sid === me.sid);

function needSid() { toast("請先在上方輸入你的代號", true); $("#sid").focus(); }
function persist() { if (!LS.set("ppl-recs", recs)) toast("這台裝置無法暫存，請盡快下載或複製紀錄", true); }
function addRec(type, data) {
  if (!me.sid) { needSid(); return null; }
  const r = { id: newId(), type, sid: me.sid, at: new Date().toISOString(), ...data };
  recs.push(r); persist(); toast("已存入我的歷程"); refresh(); return r;
}
$("#sid").value = me.sid || "";
$("#sid").addEventListener("change", () => { me.sid = $("#sid").value.replace(/[<>"'&]/g, "").trim().slice(0, 20); $("#sid").value = me.sid; LS.set("ppl-me", me); refresh(); if (!$("#v-learn").hidden) drawUnit(); });

/* ---------- 首頁地圖 ---------- */
const ST = [
  { k: "u1", a: "單元一", b: "認識元件", x: 60, y: 170, h: "#u1", d: "半導體、電晶體與水龍頭比喻。" },
  { k: "u2", a: "單元二", b: "電路體驗", x: 172, y: 170, h: "#u2", d: "Tinkercad 模擬與麵包板接線。" },
  { k: "layout", a: "銲接前", b: "佈線圖檢核", x: 285, y: 170, h: "#check", tab: "layout", d: "銲接前核對佈線圖的方向、極性與腳位。" },
  { k: "power", a: "通電前", b: "六項自檢", x: 398, y: 170, h: "#check", tab: "power", d: "通電前用三用電錶留下量測證據。" },
  { k: "help", a: "卡關", b: "求助", x: 553, y: 75, h: "#help", d: "通電不正常？分層提示陪你一步步找原因。", above: 1 },
  { k: "peer", a: "小助教", b: "紀錄", x: 553, y: 265, h: "#peer", d: "一次就成功？用提問帶同學除錯。" },
  { k: "clinic", a: "故障診斷", b: "挑戰", x: 678, y: 170, h: "#clinic", d: "全班共同的故障病例，練習系統化排查。" },
  { k: "case", a: "外殼", b: "尺寸檢核", x: 795, y: 170, h: "#check", tab: "case", d: "外殼尺寸、收音孔與換電池設計檢核。" },
  { k: "mine", a: "反思", b: "交給老師", x: 905, y: 170, h: "#mine", d: "寫下反思，把歷程交給老師。" }
];
function status() {
  const m = mine(), has = (t, p, f = "part") => m.some(r => r.type === t && (!p || r[f] === p));
  return { u1: has("unit", "u1", "unit"), u2: has("unit", "u2", "unit"), layout: has("check", "layout"), power: has("check", "power"), help: has("help"), peer: has("peer"), clinic: has("challenge"), case: has("check", "case"), mine: has("reflect") };
}
function drawMap() {
  const s = status(), n = ["u1", "u2", "layout", "power", "clinic", "case", "mine"].filter(k => s[k]).length + (s.help || s.peer ? 1 : 0), lit = Math.round(n / 8 * 5);
  const pad = p => { const ly = p.above ? p.y - 62 : p.y + 58; return `<a href="${p.h}" class="pad${s[p.k] ? " on" : ""}" data-tab="${p.tab || ""}"><title>${p.a}${p.b}：${p.d}${s[p.k] ? "（已完成）" : ""}</title><circle cx="${p.x}" cy="${p.y}" r="34" class="ring"/><circle cx="${p.x}" cy="${p.y}" r="11" class="hole"/><text x="${p.x}" y="${ly}" class="t1">${p.a}</text><text x="${p.x}" y="${ly + 23}" class="t2">${p.b}</text></a>`; };
  const leds = [90, 130, 170, 210, 250].map((y, i) => `<path class="trace" d="M995 ${y}H1016"/><circle class="led${i < lit ? " lit" : ""}" style="animation-delay:${i * 0.18}s" cx="1032" cy="${y}" r="15"/>`).join("");
  const brk = (x0, x1, t) => `<path class="brk" d="M${x0} 374V384H${x1}V374"/><text x="${(x0 + x1) / 2}" y="406" class="tb">${t}</text>`;
  const svg = `<svg viewBox="0 0 1070 456" role="img" aria-label="學習地圖：已完成 ${n} / 8 站"><g transform="translate(0 38)"><path class="trace" d="M60 170H445L520 75H585L670 170H995M445 170L520 265H585L670 170M995 90V250"/>${leds}<text x="466" y="104" class="tb" style="text-anchor:end">通電不正常</text><text x="470" y="300" class="tb">一次成功</text><text x="678" y="118" class="tb">全班都要做</text>${brk(250, 712, "單元三　電路設計與製作")}${brk(760, 940, "單元四　外殼與展示")}${ST.map(pad).join("")}</g></svg>`;
  const link = p => `<a href="${p.h}" data-tab="${p.tab || ""}"><b>${p.a}${p.b}${s[p.k] ? "（已完成）" : ""}</b><span>${p.d}</span></a>`;
  const li = p => `<li class="${s[p.k] ? "on" : ""}"><span class="vpad"></span>${link(p)}</li>`;
  const [U1, U2, L, P, Hh, Pe, C, Cs, M] = ST;
  $("#map").innerHTML = svg + `<ol class="vtrace">${li(U1)}${li(U2)}${li(L)}${li(P)}<li class="${s.help || s.peer ? "on" : ""}"><span class="vpad"></span><div class="vfork">${link(Hh)}${link(Pe)}</div></li>${li(C)}${li(Cs)}${li(M)}</ol><p class="note silk" style="margin-top:6px">派對燈已亮 ${lit} / 5 顆</p>`;
}
/* 任何帶 data-tab（檢核站分頁）或 data-stage（求助階段）的連結 */
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-tab], a[data-stage]"); if (!a) return;
  if (a.dataset.tab) CK.tab = a.dataset.tab;
  if (a.dataset.stage) { HS.stage = a.dataset.stage; }
});
$("#rub-home").innerHTML = rubricTable();

/* ---------- 路由 ---------- */
const VIEWS = ["home", "learn", "check", "help", "clinic", "peer", "mine"];
const UNITS = LESSONS.map(u => u.id);
let curUnit = LS.get("ppl-unit", "u1"); if (!UNITS.includes(curUnit)) curUnit = "u1";
function route() {
  let h = location.hash.slice(1);
  if (UNITS.includes(h)) { curUnit = h; LS.set("ppl-unit", h); h = "learn"; }
  const v = VIEWS.includes(h) ? h : "home";
  $$(".view").forEach(e => { e.hidden = e.id !== "v-" + v; });
  $$("nav.main a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + v));
  if (v === "home") drawMap();
  if (v === "learn") drawUnit();
  if (v === "check") showTab(CK.tab);
  if (v === "help" && HS.stage) { $("#h-stage").value = HS.stage; fillSyms(); symChanged(); HS.stage = null; }
  if (v === "clinic") drawCases();
  if (v === "mine") drawMine();
  window.scrollTo(0, 0);
}
function refresh() { drawMap(); if (!$("#v-mine").hidden) drawMine(); if (!$("#v-clinic").hidden) drawCases(); if (!$("#v-learn").hidden) drawTabs(); }
addEventListener("hashchange", route);

/* ---------- 課程單元 ---------- */
const unitRec = id => mine().filter(r => r.type === "unit" && r.unit === id).pop();
function drawTabs() {
  $("#l-tabs").innerHTML = LESSONS.map(u => `<a class="seg${u.id === curUnit ? " on" : ""}" href="#${u.id}" role="tab" aria-selected="${u.id === curUnit}">${u.no}　${u.title}${unitRec(u.id) ? '<span class="tick" aria-label="學習單已完成">✓</span>' : ""}</a>`).join("");
}
function drawUnit() {
  drawTabs();
  const i = UNITS.indexOf(curUnit), u = LESSONS[i], prev = LESSONS[i - 1], next = LESSONS[i + 1], saved = unitRec(u.id);
  const ans = q => (saved?.answers || []).find(x => x.q === q)?.a || "";
  let h = `<div class="unit-head"><span class="no">${u.no}｜${u.time}</span><h2>${u.title}</h2><p><b>這個單元，你要能：</b>${u.goal}</p></div>`;
  h += `<div class="toc">${u.sections.map((s, j) => `<button type="button" data-go="sec-${j}">${s.h}</button>`).join("")}<button type="button" data-go="sec-quiz">小測驗</button><button type="button" data-go="sec-sheet">學習單</button></div>`;
  h += u.sections.map((s, j) => `<section class="card sec" id="sec-${j}"><h3><span class="n">${String(j + 1).padStart(2, "0")}</span>${s.h}</h3>${s.b}</section>`).join("");
  h += `<section class="card quiz" id="sec-quiz"><h3>小測驗：馬上檢查</h3><p class="note">選了就會告訴你對不對，不會記分，可以一直試。</p>${u.quiz.map((q, j) => `<fieldset><legend>${j + 1}. ${q.q}</legend><div class="choice">${q.o.map((o, k) => `<label><input type="radio" name="qz-${j}" value="${k}">${o}</label>`).join("")}</div><div class="calc qfb" id="qf-${j}"></div></fieldset>`).join("")}</section>`;
  h += `<section class="card" id="sec-sheet"><h3>${u.no}學習單</h3><p class="note">${saved ? `已在 ${fmt(saved.at)} 存過，可以修改後再存一次。` : "寫完按「存入我的歷程」，老師會在你交出的歷程檔裡看到。"}</p>${u.sheet.map((q, j) => `<label class="fl">${j + 1}. ${q}<textarea data-sh="${j}">${esc(ans(q))}</textarea></label>`).join("")}<div class="row"><button class="btn" id="sh-save">存入我的歷程</button><span class="note" id="sh-msg"></span></div></section>`;
  h += `<div class="unit-nav">${prev ? `<a class="btn ghost" href="#${prev.id}">← ${prev.no} ${prev.title}</a>` : "<span></span>"}${next ? `<a class="btn ghost" href="#${next.id}">${next.no} ${next.title} →</a>` : `<a class="btn ghost" href="#mine">到我的歷程寫反思 →</a>`}</div>`;
  $("#l-body").innerHTML = h;
}
$("#l-body").addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { document.getElementById(g.dataset.go)?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (e.target.id === "sh-save") {
    const u = LESSONS.find(x => x.id === curUnit), answers = u.sheet.map((q, j) => ({ q, a: $(`[data-sh="${j}"]`).value.trim() }));
    if (!answers.some(a => a.a.length >= 2)) { $("#sh-msg").textContent = "至少回答一題再存。"; return; }
    if (!me.sid) return needSid();
    const old = unitRec(u.id);
    if (old) { old.answers = answers; old.at = new Date().toISOString(); persist(); toast("已更新學習單"); refresh(); }
    else addRec("unit", { unit: u.id, answers });
    $("#sh-msg").textContent = `已存好（回答 ${answers.filter(a => a.a).length}/${answers.length} 題）。`;
  }
});
$("#l-body").addEventListener("change", e => {
  const t = e.target; if (!t.name || !t.name.startsWith("qz-")) return;
  const j = +t.name.slice(3), q = LESSONS.find(x => x.id === curUnit).quiz[j], ok = +t.value === q.a, o = $(`#qf-${j}`);
  o.className = "calc qfb " + (ok ? "ok" : "warn"); o.innerHTML = `<b>${ok ? "答對了！" : "再想想。"}</b>${ok ? esc(q.why) : "回到上面的內容找找看，再選一次。"}`;
});

/* ---------- 檢核站 ---------- */
const CK = { tab: "layout" };
const POWEREXTRA = `<fieldset><legend>通電前的預測</legend><label class="fl">打開開關後，我預測會…，因為…<textarea id="pw-pred"></textarea></label></fieldset>
<fieldset><legend>通電測試結果</legend><p class="note" style="margin:0">記得：安靜時 LED 是暗的，拍手或放音樂時會閃，才是正常。</p><div class="choice"><label><input type="radio" name="pw-res" value="正常">LED 隨音樂閃爍（正常）</label><label><input type="radio" name="pw-res" value="不正常">不正常</label></div>
<label class="fl" id="pw-whyl" hidden>一次就成功！引用上面的檢查證據，說明為什麼你的電路會正常<textarea id="pw-why"></textarea></label></fieldset>`;
function buildCheck() {
  $("#ck-tabs").innerHTML = Object.entries(CHECKPOINTS).map(([k, v]) => `<button type="button" class="seg" data-k="${k}">${v.short}</button>`).join("");
  $("#ck-body").innerHTML = Object.entries(CHECKPOINTS).map(([k, P]) => `<div class="card" data-p="${k}" hidden><h3>${P.name}</h3><p class="lead">${P.lead}</p>`
    + (k === "case" ? `<div class="grid2"><label class="fl">外殼「內部」長×寬×高（mm）<input id="cs-in" placeholder="例如 90×60×45" autocomplete="off"></label><label class="fl">電路板含元件 長×寬×高（mm）<input id="cs-pcb" placeholder="例如 70×50×30" autocomplete="off"></label></div><div class="calc" id="cs-fit"></div>` : "")
    + P.items.map((it, i) => `<fieldset><legend>${it.q}</legend><div class="choice">${["通過", "有問題，已修正", "不確定"].map(v => `<label><input type="radio" name="${k}-${i}" value="${v}">${v}</label>`).join("")}</div>${it.ev ? `<label class="fl">${it.ev}<input data-ev="${k}-${i}" ${it.num ? 'inputmode="decimal"' : ""} autocomplete="off"></label>` : ""}${k === "power" && i === 0 ? `<div class="calc" id="pw-v"></div>` : ""}</fieldset>`).join("")
    + (k === "power" ? POWEREXTRA : "")
    + `<div class="row"><button class="btn" data-save="${k}">存入我的歷程</button></div><div class="calc" data-msg="${k}"></div></div>`).join("");
}
function showTab(k) {
  CK.tab = CHECKPOINTS[k] ? k : "layout";
  $$("#ck-tabs .seg").forEach(b => b.classList.toggle("on", b.dataset.k === CK.tab));
  $$("#ck-body [data-p]").forEach(p => { p.hidden = p.dataset.p !== CK.tab; });
}
function fit() {
  const p = s => String(s).split(/[×xX*＊,，\s]+/).map(Number).filter(n => n > 0);
  const a = p($("#cs-in").value), b = p($("#cs-pcb").value), o = $("#cs-fit");
  if (a.length < 3 || b.length < 3) { o.className = "calc"; o.textContent = ($("#cs-in").value || $("#cs-pcb").value) ? "請用「長×寬×高」填三個數字（mm）。" : ""; return null; }
  const base = (b[0] <= a[0] && b[1] <= a[1]) || (b[0] <= a[1] && b[1] <= a[0]), h = b[2] <= a[2], ok = base && h;
  const tight = ok && (a[2] - b[2] < 5 || Math.min(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) < 5);
  o.className = "calc " + (ok ? (tight ? "warn" : "ok") : "bad");
  o.textContent = `底面：${base ? "放得下" : "放不下"}；高度：電路板 ${b[2]} mm、外殼內部 ${a[2]} mm（${h ? "放得下" : "放不下"}）。` + (tight ? "空間很緊，電池盒、開關與導線可能塞不進去。" : ok ? "記得另外預留電池盒、開關與導線的空間。" : "請放大外殼，或裁切電路板多餘的部分。");
  return { inside: a.slice(0, 3).join("×"), pcb: b.slice(0, 3).join("×"), fit: ok ? (tight ? "偏緊" : "可放入") : "放不下" };
}
function saveCheck(k) {
  const P = CHECKPOINTS[k], box = $(`[data-p="${k}"]`), msg = $(`[data-msg="${k}"]`), miss = [];
  const items = P.items.map((it, i) => {
    const s = box.querySelector(`input[name="${k}-${i}"]:checked`)?.value || "";
    const ev = it.ev ? box.querySelector(`[data-ev="${k}-${i}"]`).value.trim() : "";
    if (!s) miss.push(`「${it.q}」還沒選狀態`); else if (it.ev && !ev) miss.push(`「${it.q}」還沒寫證據`);
    return { q: it.q, s, ev };
  });
  const extra = {};
  if (k === "power") {
    extra.pred = $("#pw-pred").value.trim(); extra.res = box.querySelector('input[name="pw-res"]:checked')?.value || ""; extra.why = $("#pw-why").value.trim();
    if (!extra.res) miss.push("還沒選通電測試結果");
    if (extra.res === "正常" && extra.why.length < 8) miss.push("一次成功時，請引用證據說明為什麼會正常");
  }
  if (k === "case") { const f = fit(); if (!f) miss.push("請填外殼內部與電路板的尺寸"); else Object.assign(extra, f); }
  if (miss.length) { msg.className = "calc bad"; msg.innerHTML = "還差一點：<br>" + miss.map(esc).join("<br>"); return; }
  if (!addRec("check", { part: k, items, ...extra })) return;
  msg.className = "calc ok";
  if (k === "power" && extra.res === "不正常") {
    msg.innerHTML = `已存好。通電不正常沒關係，帶著這些檢查結果去找原因。<div class="row"><button class="btn sm" id="go-help">帶著資料去卡關求助</button></div>`;
    $("#go-help").onclick = () => prefillHelp(items);
  } else if (k === "power") msg.innerHTML = `已存好。一次成功！接著去 <a href="#clinic">故障診斷挑戰</a>，或到 <a href="#peer">小助教</a> 幫同學除錯。`;
  else msg.textContent = "已存入我的歷程。";
}
buildCheck();
$("#ck-tabs").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) showTab(b.dataset.k); });
$("#ck-body").addEventListener("click", e => { const b = e.target.closest("[data-save]"); if (b) saveCheck(b.dataset.save); });
$("#ck-body").addEventListener("input", e => {
  const t = e.target;
  if (t.id === "cs-in" || t.id === "cs-pcb") fit();
  if (t.dataset.ev === "power-0") {
    const v = parseFloat(t.value), o = $("#pw-v");
    if (!v) { o.className = "calc"; o.textContent = ""; }
    else if (v < 2.4) { o.className = "calc warn"; o.textContent = `${v} V 偏低（兩顆新電池約 3 V），建議先換新電池。`; }
    else if (v > 3.5) { o.className = "calc warn"; o.textContent = "讀數偏高，確認是不是量錯檔位，或量到別的電源。"; }
    else { o.className = "calc ok"; o.textContent = "電壓正常。"; }
  }
});
$("#ck-body").addEventListener("change", e => { if (e.target.name === "pw-res") $("#pw-whyl").hidden = e.target.value !== "正常"; });

/* ---------- 卡關求助 ---------- */
const H = {}, HS = { stage: null };
function resetH() { Object.assign(H, { on: false, lv: 0, maxLv: 0, obs: "", hyps: [], cur: null, ai: [], last: null, dangerOk: false }); }
resetH();
function fillSyms() { const st = STAGE($("#h-stage").value); $("#h-sym").innerHTML = st.syms.map(s => `<option value="${s.id}">${s.name}</option>`).join(""); }
$("#h-stage").innerHTML = STAGES.map(s => `<option value="${s.id}">${s.name}</option>`).join("");
$("#h-stage").value = "board"; fillSyms();
$("#h-done").innerHTML = ALREADY.map(a => `<label><input type="checkbox" value="${a}">${a}</label>`).join("");
const symNow = () => SYM($("#h-stage").value, $("#h-sym").value);
const checkedList = () => $$("#h-done input:checked").map(i => i.value);
function meter() { const q = descQ($("#h-desc").value); $("#h-meter").innerHTML = `描述清楚度 ${[0, 1, 2, 3].map(i => `<i class="${i < q.score ? "on" : ""}"></i>`).join("")} ${q.miss.length ? "還可以" + esc(q.miss[0]) : "描述得很具體！"}`; }
meter();
$("#h-desc").addEventListener("input", meter);
function symChanged() { if (H.on) { resetH(); $("#h2").hidden = true; $("#h3").hidden = true; $("#h-msg").textContent = "現象改了，請重新開始分層引導。"; } }
$("#h-stage").addEventListener("change", () => { fillSyms(); symChanged(); });
$("#h-sym").addEventListener("change", symChanged);
function prefillHelp(items) {
  $("#h-stage").value = "board"; fillSyms(); symChanged();
  const v = parseFloat($('[data-ev="power-0"]')?.value || ""); if (v) $("#h-volt").value = v;
  $$("#h-done input").forEach(cb => { cb.checked = false; });
  items.slice(0, 5).forEach((it, i) => { if (it.s && it.s !== "不確定") { const cb = $(`#h-done input[value="${ALREADY[i]}"]`); if (cb) cb.checked = true; } });
  location.hash = "#help";
}
$("#h-start").onclick = () => {
  if ($("#h-desc").value.trim().length < 8) { $("#h-msg").textContent = "先用一兩句話描述現象，再開始。"; return; }
  $("#h-msg").textContent = ""; resetH(); H.on = true; H.lv = H.maxLv = 1;
  $("#h3").hidden = true; $("#h2").hidden = false; drawH2();
  $("#h2").scrollIntoView({ behavior: "smooth", block: "start" });
};
function drawH2() {
  const s = symNow(), box = $("#h2");
  if (s.danger && !H.dangerOk) {
    box.innerHTML = `<div class="stop">安全第一：立刻關掉開關、取下電池，舉手請老師處理。不要自己繼續測試，也不要先問 AI。</div><div class="row"><button class="btn" id="h-dok">老師已處理，繼續記錄原因</button></div>`;
    $("#h-dok").onclick = () => { H.dangerOk = true; drawH2(); };
    return;
  }
  const out = H.hyps.filter(h => h.v === "排除").map(h => h.c), allOut = s.causes.every(c => out.includes(c.c)), found = H.hyps.some(h => h.v === "成立");
  let h = `<h3>第二步　分層引導：${esc(s.name)}</h3><p class="note">每一層先寫下你的回答，才能打開下一層。看了幾層提示不扣分。</p>`;
  h += `<div class="layer"><h3>第一層｜觀察提示</h3><ol>${s.obs.map(o => `<li>${esc(o)}</li>`).join("")}</ol><label class="fl">我觀察到…<textarea id="h-obs">${esc(H.obs)}</textarea></label>${H.lv === 1 ? `<div class="row"><button class="btn sm" id="h-to2">寫好了，打開診斷提示</button><span class="note" id="h-m1"></span></div>` : ""}</div>`;
  if (H.lv >= 2) {
    h += `<div class="layer"><h3>第二層｜診斷提示</h3><p class="note">可能的原因，依「最常見、最容易先查」排列。選一個你最懷疑的。</p>`
      + (H.hyps.length ? `<ul class="log">${H.hyps.map(x => `<li><span class="tag ${x.v === "成立" ? "ok" : "warn"}">${x.v === "成立" ? "假設成立" : "已排除"}</span> ${esc(x.c)}：${esc(x.test)}</li>`).join("")}</ul>` : "")
      + s.causes.map((c, i) => { const o = out.includes(c.c); return `<label class="cause${o ? " out" : ""}"><input type="radio" name="h-c" value="${i}" ${o ? "disabled" : ""} ${H.cur && H.cur.i === i ? "checked" : ""}><b>${esc(c.c)}</b><small>${esc(c.w)}</small></label>`; }).join("")
      + (allOut ? `<div class="calc warn">提示庫列出的原因都排除了。把你的觀察與量測帶去問小助教或老師，或問下面的 AI 助教還有什麼可能。<div class="row"><button class="btn sm" id="h-skip">先記錄目前的進度</button></div></div>` : `<label class="fl">我為什麼最懷疑它？<textarea id="h-why">${esc(H.cur?.why || "")}</textarea></label>${H.lv === 2 ? `<div class="row"><button class="btn sm" id="h-to3">打開驗證提示</button><span class="note" id="h-m2"></span></div>` : ""}`)
      + (found && H.lv === 2 ? `<p class="note">已找到原因，可以到下方記錄修正；也可以再驗證其他原因。</p>` : "") + `</div>`;
  }
  if (H.lv >= 3 && H.cur) {
    const c = s.causes[H.cur.i];
    h += `<div class="layer"><h3>第三層｜驗證提示</h3><p><b>怎麼確認「${esc(c.c)}」：</b>${esc(c.v)}</p><label class="fl">我實際做了什麼檢查？結果是什麼？（寫出數據或看到的情形）<textarea id="h-test"></textarea></label><div class="choice"><label><input type="radio" name="h-v" value="成立">假設成立，找到原因了</label><label><input type="radio" name="h-v" value="排除">排除這個原因</label></div><div class="row"><button class="btn sm" id="h-rec">記錄這次驗證</button><span class="note" id="h-m3"></span></div></div>`;
  }
  box.innerHTML = h + `<div id="ai-wrap">${aiInner()}</div>`;
  bindAI();
  $("#h-obs").addEventListener("input", e => { H.obs = e.target.value; });
  if ($("#h-to2")) $("#h-to2").onclick = () => { if (H.obs.trim().length < 4) { $("#h-m1").textContent = "先寫下你觀察到的現象。"; return; } H.lv = 2; H.maxLv = Math.max(H.maxLv, 2); drawH2(); };
  if ($("#h-to3")) $("#h-to3").onclick = () => {
    const sel = $('input[name="h-c"]:checked'), why = $("#h-why").value.trim();
    if (!sel || why.length < 4) { $("#h-m2").textContent = "選一個原因，並寫下你懷疑它的理由。"; return; }
    H.cur = { i: +sel.value, why }; H.lv = 3; H.maxLv = 3; drawH2();
  };
  if ($("#h-skip")) $("#h-skip").onclick = () => { $("#h3").hidden = false; $("#h3").scrollIntoView({ behavior: "smooth" }); };
  if ($("#h-rec")) $("#h-rec").onclick = () => {
    const test = $("#h-test").value.trim(), v = $('input[name="h-v"]:checked')?.value, c = s.causes[H.cur.i];
    if (test.length < 4 || !v) { $("#h-m3").textContent = "寫下檢查結果，並選擇成立或排除。"; return; }
    H.hyps.push({ c: c.c, t: c.t, why: H.cur.why, test, v }); H.cur = null; H.lv = 2; drawH2();
    if (v === "成立") { $("#h3").hidden = false; $("#h3").scrollIntoView({ behavior: "smooth" }); }
  };
}
function aiInner() {
  const L = LAYERS[Math.min(Math.max(H.lv, 1), 3) - 1];
  if (!cap.sample) return `<div class="ai"><h3>AI 助教</h3><p class="note">${inClaude ? "這個頁面目前無法使用 AI 助教，上面的分層提示仍然可以用。" : "目前沒有開啟 AI 助教；上面的分層提示可以照常使用，也可以找小助教或老師。"}</p></div>`;
  return `<div class="ai"><h3>問 AI 助教（${L}層）</h3><p class="note">AI 只會在「${L}」這一層追問你、給方向，不會直接說哪裡錯。它看不到你的電路，可能出錯。</p>
<label class="fl">我想問…<textarea id="ai-q" placeholder="例如：我量到 2.9 V，LED 還是不亮，下一步要看哪裡？"></textarea></label><div class="row"><button class="btn sm" id="ai-go">送出問題</button></div><div class="ai-out" id="ai-out"></div>
<div id="ai-j" hidden><div class="choice"><label><input type="radio" name="ai-j" value="採納">我採納</label><label><input type="radio" name="ai-j" value="不採納">我不採納</label><label><input type="radio" name="ai-j" value="還不確定">還不確定</label></div><label class="fl">為什麼？（引用規格、圖面或實測）<input id="ai-r" autocomplete="off"></label><div class="row"><button class="btn ghost sm" id="ai-save">記下我的判斷</button><span class="note" id="ai-m"></span></div></div>
<p class="note" id="ai-n">${H.ai.length ? `已記下 ${H.ai.length} 則 AI 對話與你的判斷。` : ""}</p></div>`;
}
function bindAI() {
  if ($("#ai-go")) $("#ai-go").onclick = askAI;
  if ($("#ai-save")) $("#ai-save").onclick = () => {
    const j = $('input[name="ai-j"]:checked')?.value, r = $("#ai-r").value.trim();
    if (!H.last || !j || r.length < 4) { $("#ai-m").textContent = "選擇你的判斷，並寫下理由。"; return; }
    H.ai.push({ ...H.last, j, r }); H.last = null; $("#ai-j").hidden = true; $("#ai-r").value = ""; $("#ai-q").value = ""; $("#ai-out").textContent = "";
    $$('input[name="ai-j"]').forEach(x => { x.checked = false; });
    $("#ai-n").textContent = `已記下 ${H.ai.length} 則 AI 對話與你的判斷。`;
  };
}
async function askAI() {
  const q = $("#ai-q").value.trim(); if (!q) return;
  const s = symNow(), L = LAYERS[Math.min(Math.max(H.lv, 1), 3) - 1], out = $("#ai-out"), btn = $("#ai-go");
  const rule = { 觀察: "只問學生「看到了什麼」，引導他把現象描述得更具體（哪一顆、什麼時候、量到多少）。", 診斷: "請學生比較兩個可能原因，說出他懷疑哪一個、為什麼；不要替他決定。", 驗證: "只建議一個具體可做的檢查步驟（用什麼檔位、量哪兩點、看哪裡），不要說出結論。" }[L];
  const prompt = `你是國中九年級生活科技課「節奏派對燈」的 AI 助教，角色是鷹架，不是答題機。
現在是「${L}」層提示。${rule}
規則：
1. 全部使用繁體中文，國中生聽得懂，100 字以內，最多兩個問題或一個步驟。
2. 不要直接說出故障原因，也不要給完整接線答案；你看不到實體電路，資訊不足時要說明。
3. 如果學生提到發燙、焦味、冒煙或電池變形，只回答：「請立刻關掉開關、取下電池並找老師。」
4. 最後提醒學生用實測確認你的建議。
${KB}
【學生資料】
階段：${STAGE($("#h-stage").value).name}；現象：${s.name}
描述：${$("#h-desc").value.trim()}
電池電壓：${$("#h-volt").value.trim() || "未量"}；已檢查：${checkedList().join("、") || "未勾選"}
觀察：${H.obs || "（尚未填）"}
已驗證：${H.hyps.map(h => `${h.c}→${h.v}（${h.test}）`).join("；") || "無"}
【學生的問題】
${q}`;
  btn.disabled = true; out.textContent = "AI 助教思考中…";
  try {
    const res = await cap.sample(prompt, { onText: ({ text }) => { out.textContent = text; } });
    out.textContent = res.text; H.last = { lv: L, q, a: res.text }; $("#ai-j").hidden = false;
  } catch (e) {
    out.textContent = e && e.code === "rate_limited" ? "問得太頻繁了，請等一下再問。" : e && e.code === "not_granted" ? "這個頁面目前不能使用 AI 助教，請改用上面的分層提示。" : "AI 助教暫時無法回答，請改用分層提示或問老師。";
  }
  btn.disabled = false;
}
$("#h-save").onclick = () => {
  const fix = $("#h-fix").value.trim(), re = $('input[name="h-re"]:checked')?.value, ref = $("#h-ref").value.trim();
  if (!fix || !re || ref.length < 6) { $("#h-smsg").textContent = "請填修正方式、再測結果與反思。"; return; }
  const s = symNow(), st = STAGE($("#h-stage").value), desc = $("#h-desc").value.trim();
  const r = addRec("help", { stage: st.id, stageName: st.name, sym: s.id, symName: s.name, desc, descQ: descQ(desc).score, volt: $("#h-volt").value.trim(), done: checkedList(), obs: H.obs, hyps: H.hyps, ai: H.ai, lv: H.maxLv, fix, retest: re, reflect: ref });
  if (!r) return;
  ["#h-desc", "#h-volt", "#h-fix", "#h-ref"].forEach(id => { $(id).value = ""; });
  $$("#h-done input, input[name='h-re']").forEach(x => { x.checked = false; });
  resetH(); meter(); $("#h2").hidden = true; $("#h3").hidden = true;
  $("#h-msg").textContent = re === "正常" ? "已存好，恭喜修好了！" : "已存好。還沒修好的話，帶著這份紀錄找小助教或老師，或再開一次求助。";
  window.scrollTo(0, 0);
};

/* ---------- 故障診斷挑戰 ---------- */
let K = null;
function drawCases() {
  const done = mine().filter(r => r.type === "challenge");
  $("#k-list").innerHTML = CASES.map(c => {
    const d = done.filter(r => r.case === c.id), ok = d.some(r => r.score && r.score.dx >= 3);
    return `<button type="button" class="kcard" data-k="${c.id}"><span class="tag ${c.lv === "入門" ? "ok" : c.lv === "挑戰" ? "bad" : "warn"}">${c.lv}</span><b>${c.title}</b><span class="note">${d.length ? `已挑戰 ${d.length} 次${ok ? "，診斷正確" : ""}` : "尚未挑戰"}</span></button>`;
  }).join("");
}
$("#k-list").addEventListener("click", e => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  if (!me.sid) { needSid(); return; }
  K = { c: CASES.find(c => c.id === b.dataset.k), steps: [], phase: "run" }; drawRun();
  $("#k-run").scrollIntoView({ behavior: "smooth", block: "start" });
});
const opts = (o, ph) => `<option value="">${ph}</option>` + Object.entries(o).map(([k, v]) => `<option value="${k}">${typeof v === "string" ? v : v.n}</option>`).join("");
function drawRun() {
  if (!K) { $("#k-run").innerHTML = ""; return; }
  const c = K.c, used = K.steps.map(s => s.chk), left = Object.fromEntries(Object.entries(CHECKS).filter(([k]) => !used.includes(k)));
  let h = `<div class="card narrow" style="margin-top:18px"><span class="tag">${c.lv}</span><h3>病例：${c.title}</h3><div class="sym">${c.sym}</div><h3>排查紀錄</h3>`
    + (K.steps.length ? `<ol class="log">${K.steps.map((s, i) => `<li class="${K.phase === "done" && c.key.includes(s.chk) ? "hit" : ""}"><b>第 ${i + 1} 次｜${CHECKS[s.chk].n}</b>（當時懷疑：${s.h === "?" ? "還不確定" : CAUSES[s.h]}）<br>${esc(s.res)}</li>`).join("")}</ol>` : `<p class="note">還沒有做任何檢查。先想想：最容易、最常見的原因是什麼？</p>`);
  if (K.phase === "run") h += `<fieldset><legend>下一次檢查</legend><label class="fl">我現在最懷疑的原因<select id="k-h">${opts(CAUSES, "請選擇")}<option value="?">還不確定，先蒐集資訊</option></select></label><label class="fl">我要做的檢查<select id="k-c">${opts(left, "請選擇")}</select></label><div class="row"><button class="btn" id="k-do">執行檢查</button>${K.steps.length ? `<button class="btn ghost" id="k-dx">我找到原因了</button>` : ""}<span class="note" id="k-m"></span></div></fieldset>`;
  if (K.phase === "dx") h += `<fieldset><legend>我的診斷</legend><label class="fl">故障原因<select id="d-c">${opts(CAUSES, "請選擇")}</select></label><label class="fl">出問題的元件或位置<select id="d-p"><option value="">請選擇</option>${COMPS.map(x => `<option>${x}</option>`).join("")}</select></label><p style="font-weight:700;margin:12px 0 0">哪幾次檢查結果是我的證據？</p><div class="choice">${K.steps.map((s, i) => `<label><input type="checkbox" name="d-e" value="${i}">第 ${i + 1} 次</label>`).join("")}</div><label class="fl">我會怎麼修正？<textarea id="d-f"></textarea></label><div class="row"><button class="btn" id="d-go">送出診斷</button><button class="btn ghost" id="d-back">再查一下</button><span class="note" id="d-m"></span></div></fieldset>`;
  if (K.phase === "done") h += feedback();
  $("#k-run").innerHTML = h + `</div>`;
  if ($("#k-do")) $("#k-do").onclick = () => {
    const hy = $("#k-h").value, ck = $("#k-c").value;
    if (!hy || !ck) { $("#k-m").textContent = "先選你懷疑的原因，再選要做的檢查。"; return; }
    K.steps.push({ h: hy, chk: ck, res: c.r[ck] || CHECKS[ck].ok }); drawRun();
  };
  if ($("#k-dx")) $("#k-dx").onclick = () => { K.phase = "dx"; drawRun(); };
  if ($("#d-back")) $("#d-back").onclick = () => { K.phase = "run"; drawRun(); };
  if ($("#d-go")) $("#d-go").onclick = () => {
    const dx = { cause: $("#d-c").value, comp: $("#d-p").value, ev: $$('input[name="d-e"]:checked').map(i => +i.value), fix: $("#d-f").value.trim() };
    if (!dx.cause || !dx.comp || !dx.ev.length || dx.fix.length < 4) { $("#d-m").textContent = "請選原因、位置、至少一個證據，並寫下修正方式。"; return; }
    K.dx = dx; K.score = scoreCase(c, K.steps, dx);
    if (!addRec("challenge", { case: c.id, title: c.title, steps: K.steps, dx, score: K.score })) return;
    K.phase = "done"; drawRun(); drawCases();
  };
  if ($("#k-again")) $("#k-again").onclick = () => { K = null; drawRun(); window.scrollTo(0, 0); };
}
function feedback() {
  const c = K.c, s = K.score, okC = K.dx.cause === c.ans;
  const lab = { dx: "診斷正確度", eff: "排查效率", hyp: "假設驅動", ev: "證據引用" };
  const ex = {
    dx: okC ? (s.dx === 4 ? "原因與位置都判斷正確。" : "原因正確，位置再確認一下。") : "原因判斷不正確，看看下面的正確答案。",
    eff: `你做了 ${K.steps.length} 次檢查；` + (s.eff >= 3 ? "很快就找到關鍵證據。" : "關鍵檢查來得有點晚，試著先做最容易、最常見的檢查。"),
    hyp: s.hyp >= 3 ? "大部分的檢查都在確認你當時的假設。" : "有些檢查和你當時懷疑的原因無關，先想清楚「我要確認什麼」再動手。",
    ev: s.ev >= 3 ? "你引用了能證明原因的那次檢查。" : "你選的證據沒有包含真正能證明原因的那次檢查。"
  };
  return `<h3>挑戰結果</h3><div class="score">${Object.keys(lab).map(k => `<div><b>${s[k]} / 4</b>${lab[k]}<br><span class="note">${ex[k]}</span></div>`).join("")}</div>
<div class="calc ${okC ? "ok" : "warn"}"><b>正確答案：</b>${CAUSES[c.ans]}（${c.comp.join("或")}）<br><b>關鍵檢查：</b>${c.key.map(k => CHECKS[k].n).join("、")}<br><b>修正方式：</b>${c.fix}<br><b>排查心法：</b>${c.tip}</div>
<div class="row"><button class="btn ghost" id="k-again">換一題</button></div>`;
}

/* ---------- 小助教 ---------- */
$("#p-save").onclick = () => {
  const v = id => $(id).value.trim(), q = v("#p-q");
  const d = { peer: v("#p-peer"), sym: v("#p-sym"), questions: q, checks: v("#p-chk"), result: v("#p-res"), learn: v("#p-learn") };
  if (!d.peer || !d.sym || q.split(/\n/).filter(x => x.trim()).length < 2 || !d.checks || !d.result) { $("#p-msg").textContent = "請填對象、現象、至少兩個提問（一行一個）、檢查與結果。"; return; }
  if (!addRec("peer", d)) return;
  ["#p-peer", "#p-sym", "#p-q", "#p-chk", "#p-res", "#p-learn"].forEach(id => { $(id).value = ""; });
  $("#p-msg").textContent = "已存好，謝謝你當小助教！";
};

/* ---------- 我的歷程 ---------- */
function drawMine() {
  const m = mine();
  $("#m-lead").textContent = me.sid ? `代號 ${me.sid}，共 ${m.length} 筆紀錄。` : "先在上方輸入你的代號。";
  $("#m-list").innerHTML = m.length ? m.slice().reverse().map(r => `<li><span class="tag">${TYPE[r.type] || "紀錄"}</span><span class="grow">${esc(summary(r))}</span><span class="note">${fmt(r.at)}</span><button type="button" class="btn ghost sm" data-del="${esc(r.id)}">刪除</button></li>`).join("") : `<li class="note">還沒有紀錄，從 <a href="#u1">單元一</a> 的學習單開始吧。</li>`;
}
$("#m-list").addEventListener("click", e => {
  const b = e.target.closest("[data-del]"); if (!b) return;
  if (!b.dataset.arm) { b.dataset.arm = "1"; b.textContent = "確定刪除？"; return; }
  recs = recs.filter(r => r.id !== b.dataset.del); persist(); refresh(); drawMine();
});
$("#r-save").onclick = () => {
  const r1 = $("#r1").value.trim(), r2 = $("#r2").value.trim(), r3 = $("#r3").value.trim();
  if (r1.length < 6 || r3.length < 6) { toast("請至少完成第一題與第三題", true); return; }
  if (addRec("reflect", { r1, r2, r3 })) { $("#r1").value = $("#r2").value = $("#r3").value = ""; }
};
const payload = () => JSON.stringify({ app: "ppl-v3", sid: me.sid, at: new Date().toISOString(), recs: mine() });
$("#m-dl").onclick = async () => { if (!me.sid) return needSid(); if (!mine().length) { $("#m-msg").textContent = "還沒有紀錄可以下載。"; return; } $("#m-msg").textContent = await saveFile(`派對燈歷程_${me.sid}.json`, payload(), "application/json", "#m-exp", "#m-txt"); };
$("#m-cp").onclick = () => {
  if (!me.sid) return needSid();
  const t = payload();
  Promise.resolve().then(() => navigator.clipboard.writeText(t)).then(() => { $("#m-msg").textContent = "已複製，貼給老師即可。"; }).catch(() => { showExport(t, "#m-exp", "#m-txt"); $("#m-msg").textContent = "無法自動複製，請手動複製下方文字。"; });
};
$("#m-out").onclick = () => {
  me.sid = ""; LS.set("ppl-me", me); $("#sid").value = "";
  $$("main textarea, main input").forEach(x => { if (x.type === "radio" || x.type === "checkbox") x.checked = false; else x.value = ""; });
  resetH(); K = null; drawRun(); $("#h2").hidden = $("#h3").hidden = true; $("#m-exp").hidden = true; $("#m-msg").textContent = "";
  refresh(); drawMine(); if (!$("#v-learn").hidden) drawUnit(); toast("已清空代號，下一位同學請輸入自己的代號");
};

/* ---------- 啟動 ---------- */
route();
(async () => {
  const [s, dl] = await Promise.all(["sample", "downloads"].map(use));
  cap.sample = s; dlCap.dl = dl;
  $("#capline").textContent = s ? "AI 助教：可以使用。卡關求助的每一層提示都能再追問 AI。" : "AI 助教目前沒有開啟；課程單元、分層提示、檢核站與挑戰都可以照常使用。";
  if ($("#ai-wrap")) { $("#ai-wrap").innerHTML = aiInner(); bindAI(); }
})();
}
