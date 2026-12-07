/* 教師端：匯入學生歷程、建議分數、全班概況、規準、解答與課程說明 */
{
/* ---------- 路由 ---------- */
const VIEWS = ["grade", "rubric", "keys", "plan"];
function route() {
  const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : "grade";
  $$(".view").forEach(e => { e.hidden = e.id !== "v-" + v; });
  $$("nav.main a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + v));
  if (v === "grade") drawTeacher();
  window.scrollTo(0, 0);
}
addEventListener("hashchange", route);

/* ---------- 匯入與建議分數 ---------- */
let TD = LS.get("ppl-tdata", {}); if (!TD || typeof TD !== "object" || Array.isArray(TD)) TD = {};
let SC = LS.get("ppl-scores", {}); if (!SC || typeof SC !== "object" || Array.isArray(SC)) SC = {};
let openSid = null;
function ingest(o) {
  let n = 0;
  const add = (sid, rs) => {
    if (!sid || !Array.isArray(rs)) return;
    sid = String(sid).replace(/[<>"'&]/g, "").slice(0, 40);
    const cur = TD[sid] || (TD[sid] = []);
    rs.forEach(r => {
      if (!r || typeof r !== "object" || !Object.prototype.hasOwnProperty.call(TYPE, r.type)) return;
      const i = cur.findIndex(x => x.id === r.id);
      if (i < 0) { cur.push({ ...r, sid }); n++; }
      else if (String(r.at || "") > String(cur[i].at || "")) { cur[i] = { ...r, sid }; n++; }
    });
  };
  const one = x => {
    if (!x || typeof x !== "object") return;
    if (Array.isArray(x)) { x.forEach(one); return; }
    if (x.subs && typeof x.subs === "object") Object.entries(x.subs).forEach(([s, v]) => add(s, v && v.recs));
    else if (x.recs) add(x.sid, x.recs);
  };
  one(o); LS.set("ppl-tdata", TD); return n;
}
function parseMany(t) {
  const out = []; let depth = 0, start = -1, inStr = false, bs = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (bs) bs = false; else if (c === "\\") bs = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; continue; }
    if (c === "{") { if (depth === 0) start = i; depth++; }
    else if (c === "}" && depth > 0) { depth--; if (depth === 0 && start >= 0) { try { out.push(JSON.parse(t.slice(start, i + 1))); } catch (e) { } start = -1; } }
  }
  return out;
}
function evid(rs) {
  const c = t => rs.filter(r => r.type === t), ck = c("check"), pw = ck.filter(r => r.part === "power").pop();
  return { unit: new Set(c("unit").map(r => r.unit)).size, layout: ck.some(r => r.part === "layout"), power: !!pw, res: pw ? pw.res : "", help: c("help").length, ch: c("challenge").length, peer: c("peer").length, ref: c("reflect").length };
}
function suggest(rs) {
  const T = t => rs.filter(r => r.type === t), help = T("help"), ch = T("challenge").filter(r => r.score), peer = T("peer"), pw = T("check").filter(r => r.part === "power");
  const mx = a => a.length ? Math.max(...a) : 1;
  const desc = mx([...help.map(r => r.descQ ?? descQ(r.desc).score), ...peer.map(r => descQ(`${r.sym} ${r.checks}`).score), ...pw.map(r => { const n = (r.items || []).filter(i => i.ev && i.ev.length >= 2).length; return n >= 5 ? 3 : n >= 3 ? 2 : 1; })]);
  const hyp = mx([...ch.map(r => Math.round((r.score.hyp + r.score.eff) / 2)), ...help.map(r => { const h = r.hyps || [], ok = h.filter(x => x.test && x.test.length >= 4); return !h.length ? 1 : ok.length < h.length ? 2 : (h.length >= 2 || /\d/.test(ok.map(x => x.test).join("")) ? 4 : 3); })]);
  const judge = mx([...ch.map(r => r.score.ev), ...help.map(r => { const h = r.hyps || [], ev = x => x.test && /\d|量|測|比對|對照/.test(x.test); return h.some(x => x.v === "排除" && ev(x)) ? 4 : h.some(x => x.test && x.test.length >= 4) ? 3 : 2; }), ...peer.map(r => String(r.questions || "").split(/\n/).filter(x => x.trim()).length >= 2 ? 3 : 2)]);
  const fix = mx([...help.map(r => r.retest === "正常" ? (String(r.reflect || "").length >= 12 ? 4 : 3) : r.fix ? 2 : 1), ...ch.map(r => r.score.dx >= 3 ? (r.dx && r.dx.fix && r.dx.fix.length >= 8 ? 3 : 2) : 1), ...T("reflect").map(r => String(r.r3 || "").length >= 15 ? 3 : 2)]);
  return { desc: clamp(desc), hyp: clamp(hyp), judge: clamp(judge), fix: clamp(fix) };
}
const grade = a => a >= 3.5 ? "A" : a >= 3 ? "B" : a >= 2.5 ? "C" : a >= 1.75 ? "D" : "E";
function pathText(e) { return `${e.help ? "卡關路徑" : e.res === "正常" ? "一次成功" : e.power ? "通電不正常" : "尚未自檢"}<span class="note">學習單 ${e.unit}/4・檢核 ${[e.layout, e.power].filter(Boolean).length}/2・挑戰 ${e.ch}・卡關 ${e.help}・小助教 ${e.peer}${e.ref ? "・已反思" : ""}</span>`; }
function detailExtra(x) {
  const L = [];
  if (x.type === "unit") (x.answers || []).forEach((a, i) => L.push(`${i + 1}. ${a.q}\n→ ${a.a || "（未作答）"}`));
  if (x.type === "help") { L.push("描述：" + x.desc); (x.hyps || []).forEach(h => L.push(`假設「${h.c}」→ ${h.v}：${h.test}`)); L.push(`提示最深到第 ${x.lv || 1} 層（不計分）`); L.push("反思：" + x.reflect); }
  if (x.type === "challenge") { L.push(`診斷：${CAUSES[x.dx?.cause] || ""}／${x.dx?.comp || ""}；修正：${x.dx?.fix || ""}`); if (x.score) L.push(`正確 ${x.score.dx}、效率 ${x.score.eff}、假設 ${x.score.hyp}、證據 ${x.score.ev}`); }
  if (x.type === "peer") { L.push("提問：" + String(x.questions || "").replace(/\n/g, "／")); L.push("學到：" + (x.learn || "")); }
  if (x.type === "reflect") { L.push("① " + x.r1); L.push("② " + (x.r2 || "")); L.push("③ " + x.r3); }
  if (x.type === "check" && x.why) L.push("為什麼正常：" + x.why);
  return L.length ? `<span class="note" style="white-space:pre-line">${L.map(esc).join("\n")}</span>` : "";
}
function rowsData() {
  return Object.keys(TD).sort().map(sid => {
    const rs = TD[sid], e = evid(rs), sg = suggest(rs), f = SC[sid] || {};
    const fin = Object.fromEntries(DIMS.map(d => [d.k, f[d.k] || sg[d.k]])), avg = DIMS.reduce((a, d) => a + fin[d.k], 0) / DIMS.length;
    return { sid, rs, e, sg, fin, avg, comment: f.comment || "" };
  });
}
const ORDER = { unit: 0, check: 1, help: 2, peer: 3, challenge: 4, reflect: 5 };
function drawTeacher() {
  const rows = rowsData();
  if (!rows.length) { $("#t-over").innerHTML = `<div class="card"><p class="note" style="margin:0">還沒有資料。匯入學生的歷程檔，或先按「載入範例資料」看看介面。</p></div>`; $("#t-tablecard").hidden = true; return; }
  const n = rows.length, stuck = rows.filter(r => r.e.help).length, smooth = rows.filter(r => !r.e.help && r.e.res === "正常").length, chal = rows.filter(r => r.e.ch).length;
  const cnt = {}, cs = {}, us = { u1: 0, u2: 0, u3: 0, u4: 0 };
  rows.forEach(r => r.rs.forEach(x => {
    if (x.type === "help") { const f = (x.hyps || []).find(h => h.v === "成立"), k = f ? f.c : `${x.symName || "未知現象"}（原因未確認）`; cnt[k] = (cnt[k] || 0) + 1; }
    if (x.type === "challenge" && x.score) { const o = cs[x.case] || (cs[x.case] = { t: 0, ok: 0 }); o.t++; if (x.score.dx >= 3) o.ok++; }
  }));
  rows.forEach(r => { new Set(r.rs.filter(x => x.type === "unit").map(x => x.unit)).forEach(u => { if (u in us) us[u]++; }); });
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 6), mxc = top.length ? top[0][1] : 1;
  const bar = (label, val, w, txt) => `<div class="bar"><span>${esc(label)}</span><i style="width:${Math.max(4, w)}%"></i><span>${txt ?? val}</span></div>`;
  $("#t-over").innerHTML = `<div class="card"><h3>全班概況</h3><div class="stats"><div><b>${n}</b>位學生</div><div><b>${stuck}</b>位走卡關路徑</div><div><b>${smooth}</b>位一次成功</div><div><b>${chal}</b>位完成挑戰</div></div>
<div class="grid2" style="margin-top:14px"><div><h3>實際卡關的原因</h3>${top.length ? `<div class="bars">${top.map(([k, v]) => bar(k, v, v / mxc * 100)).join("")}</div>` : `<p class="note">目前沒有卡關紀錄。</p>`}</div>
<div><h3>挑戰題答對率</h3>${Object.keys(cs).length ? `<div class="bars">${CASES.filter(c => cs[c.id]).map(c => { const o = cs[c.id], p = Math.round(o.ok / o.t * 100); return bar(c.title, p, p, p + "%"); }).join("")}</div><p class="note">答對率低的病例，就是下一堂課要補強的概念。</p>` : `<p class="note">目前沒有挑戰紀錄。</p>`}</div></div>
<div class="grid2" style="margin-top:6px"><div><h3>各向度平均</h3><div class="bars">${DIMS.map(d => { const a = rows.reduce((s, r) => s + r.fin[d.k], 0) / n; return bar(d.n, a.toFixed(1), a / 4 * 100, a.toFixed(1)); }).join("")}</div></div>
<div><h3>學習單繳交</h3><div class="bars">${Object.entries(us).map(([u, v]) => bar(UNIT_NAMES[u], v, v / n * 100, `${v}/${n}`)).join("")}</div></div></div></div>`;
  $("#t-table").innerHTML = `<thead><tr><th>代號</th><th>證據路徑</th>${DIMS.map(d => `<th>${d.n}</th>`).join("")}<th>平均</th><th>等第</th></tr></thead><tbody>`
    + rows.map(r => `<tr><td><button type="button" class="btn ghost sm" data-open="${esc(r.sid)}" aria-expanded="${openSid === r.sid}">${esc(r.sid)}</button></td><td>${pathText(r.e)}</td>${DIMS.map(d => `<td><select data-s="${esc(r.sid)}" data-d="${d.k}" aria-label="${esc(r.sid)} ${d.n}">${[1, 2, 3, 4].map(v => `<option ${r.fin[d.k] === v ? "selected" : ""}>${v}</option>`).join("")}</select><span class="note">（${r.sg[d.k]}）</span></td>`).join("")}<td>${r.avg.toFixed(2)}</td><td><b>${grade(r.avg)}</b></td></tr>`
      + (openSid === r.sid ? `<tr class="detail"><td colspan="${DIMS.length + 4}"><ul class="recs">${r.rs.slice().sort((a, b) => (ORDER[a.type] - ORDER[b.type]) || String(a.at).localeCompare(String(b.at))).map(x => `<li><span class="tag">${TYPE[x.type]}</span><span class="grow">${esc(summary(x))}<br>${detailExtra(x)}</span><span class="note">${fmt(x.at)}</span></li>`).join("")}</ul><label class="fl">教師評語<textarea data-cm="${esc(r.sid)}">${esc(r.comment)}</textarea></label></td></tr>` : "")).join("") + `</tbody>`;
  $("#t-tablecard").hidden = false;
}
$("#t-table").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if (b) { openSid = openSid === b.dataset.open ? null : b.dataset.open; drawTeacher(); } });
$("#t-table").addEventListener("change", e => { const t = e.target; if (t.dataset.s) { (SC[t.dataset.s] = SC[t.dataset.s] || {})[t.dataset.d] = +t.value; drawTeacher(); } });
$("#t-table").addEventListener("input", e => { const t = e.target; if (t.dataset.cm) (SC[t.dataset.cm] = SC[t.dataset.cm] || {}).comment = t.value; });
$("#t-filebtn").onclick = () => $("#t-file").click();
$("#t-file").addEventListener("change", async e => {
  let n = 0, files = 0;
  for (const f of e.target.files) { try { parseMany(await f.text()).forEach(o => { n += ingest(o); }); files++; } catch (err) { } }
  e.target.value = ""; $("#t-msg").textContent = `讀取 ${files} 個檔案，新增或更新 ${n} 筆紀錄。`; drawTeacher();
});
$("#t-add").onclick = () => { const objs = parseMany($("#t-paste").value); let n = 0; objs.forEach(o => { n += ingest(o); }); $("#t-msg").textContent = objs.length ? `新增或更新 ${n} 筆紀錄。` : "讀不到紀錄，請確認貼上的是學生複製的完整文字。"; if (objs.length) $("#t-paste").value = ""; drawTeacher(); };
$("#t-demo").onclick = () => { const n = ingest(demo()); $("#t-msg").textContent = `已載入範例資料（3 位示範學生，${n} 筆紀錄）。`; drawTeacher(); };
$("#t-clear").onclick = function () {
  if (!this.dataset.arm) { this.dataset.arm = "1"; this.textContent = "確定清空這台電腦的匯入資料與評分？"; return; }
  delete this.dataset.arm; this.textContent = "清空"; TD = {}; SC = {}; openSid = null; LS.set("ppl-tdata", TD); LS.set("ppl-scores", SC); $("#t-msg").textContent = "已清空。"; drawTeacher();
};
$("#t-save").onclick = () => { $("#t-smsg").textContent = LS.set("ppl-scores", SC) ? "已存在這台電腦。換電腦前請下載評分表。" : "這台電腦無法儲存，請直接下載評分表。"; };
$("#t-csv").onclick = async () => {
  const rows = [["代號", "證據路徑", "學習單", "檢核站", "挑戰題數", "卡關紀錄", "小助教紀錄", "反思", ...DIMS.map(d => d.n), "平均", "等第", "評語"]];
  rowsData().forEach(r => rows.push([r.sid, r.e.help ? "卡關路徑" : r.e.res === "正常" ? "一次成功" : "其他", r.e.unit + "/4", [r.e.layout, r.e.power].filter(Boolean).length + "/2", r.e.ch, r.e.help, r.e.peer, r.e.ref ? "有" : "無", ...DIMS.map(d => r.fin[d.k]), r.avg.toFixed(2), grade(r.avg), r.comment]));
  const csv = "﻿" + rows.map(r => r.map(x => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  $("#t-smsg").textContent = await saveFile("派對燈評分表.csv", csv, "text/csv", "#t-exp", "#t-txt");
};

/* 範例資料：三位示範學生，分別走「卡關」「一次成功」「尚在起步」三種路徑 */
function demo() {
  const t = (d, h) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, 15, 0, 0); return x.toISOString(); };
  const id = (sid, k) => `demo-${sid}-${k}`;
  const chk = (sid, part, evs, extra, d) => ({ id: id(sid, part), type: "check", sid, at: t(d, 10), part, items: CHECKPOINTS[part].items.map((it, i) => ({ q: it.q, s: (evs[i] && evs[i][0]) || "通過", ev: it.ev ? ((evs[i] && evs[i][1]) || "已確認") : "" })), ...extra });
  const ch = (sid, cid, steps, dx, d) => { const c = CASES.find(k => k.id === cid), st = steps.map(([h, k]) => ({ h, chk: k, res: c.r[k] || CHECKS[k].ok })); return { id: id(sid, cid), type: "challenge", sid, at: t(d, 11), case: cid, title: c.title, steps: st, dx, score: scoreCase(c, st, dx) }; };
  const unit = (sid, u, as, d) => ({ id: id(sid, u), type: "unit", sid, at: t(d, 9), unit: u, answers: as.map(([q, a]) => ({ q, a })) });
  const A = "示範-01", B = "示範-02", C = "示範-03";
  const descA = "打開開關後，5 顆 LED 中第 2、4 顆不亮，其他 3 顆會隨音樂閃。電池量到 2.95 V，銲點有檢查過。";
  return [
    { sid: A, recs: [
      unit(A, "u1", [["小組查到的重點", "臺灣晶圓代工全球領先，1970 年代開始引進技術。"], ["水龍頭比喻", "基極是開關，集極是水塔，射極是出水口。"], ["和派對燈的關聯", "電晶體把麥克風的小訊號放大，才能讓 LED 閃。"]], 20),
      unit(A, "u2", [["拿走一個電晶體", "預測會比較暗；實際上燈一直亮，拍手也沒變化。"], ["接收訊號的元件", "麥克風"], ["幾階段放大", "兩階段，Tr2 先放大，再交給 Tr1。"]], 15),
      chk(A, "layout", [[, "翻面後對著窗戶看，Tr 的字是反的"], [, "比對 14 條，補畫 1 條 LED 的線"], [, "＋用紅筆標，E、B、C 寫在腳旁邊"], [, "Tr1 和 Tr2 中間"]], {}, 9),
      chk(A, "power", [[, "2.95"], [, "無"], [, "LED 長腳、電容白色帶"], [, "大約 20 個"], ["不確定", "忘了量"]], { pred: "會亮，因為布線圖檢查過了", res: "不正常", why: "" }, 7),
      { id: id(A, "help"), type: "help", sid: A, at: t(7, 11), stage: "board", stageName: STAGE("board").name, sym: "p3", symName: "只有部分 LED 亮", desc: descA, descQ: descQ(descA).score, volt: "2.95", done: [ALREADY[0], ALREADY[3]], obs: "不亮的兩顆都在電路板右邊，平邊好像朝不同方向", lv: 3,
        hyps: [{ c: "那顆 LED 的銲點空銲", t: "銲接", why: "右邊是最後銲的，比較趕", test: "導通檔量 LED2、LED4 兩腳都有嗶聲", v: "排除" }, { c: "不亮的 LED 極性接反", t: "極性腳位", why: "平邊方向和其他顆不一樣", test: "LED2、LED4 的平邊朝電源＋側，和其他 3 顆相反", v: "成立" }],        fix: "用吸錫器取下 LED2、LED4，轉向後重新銲接", retest: "正常", reflect: "下次每銲一顆 LED 就先對一次長腳方向，不要全部銲完才檢查" },
      ch(A, "k1", [["bat", "v"]], { cause: "bat", comp: "電池／電池盒", ev: [0], fix: "換一組新電池再測一次" }, 3),
      { id: id(A, "ref"), type: "reflect", sid: A, at: t(1, 12), r1: "兩顆 LED 不亮，我先排除空銲，再比對平邊發現接反。", r2: "提示說可能是空銲，但我用導通檔量了有嗶聲，就排除它，沒有照提示重銲。", r3: "先量電池，再看極性，最後才用導通檔測銲點。" }
    ] },
    { sid: B, recs: [
      unit(B, "u1", [["小組查到的重點", "半導體是電子產品的核心；臺灣在晶圓代工、封裝測試都很強。"], ["水龍頭比喻", "轉開關像給基極電流，水從水塔（集極）流到出水口（射極）。"], ["和派對燈的關聯", "麥克風訊號很小，要靠電晶體放大才推得動 LED。"]], 20),
      unit(B, "u2", [["拿走一個電晶體", "LED 一直亮、不會跟聲音閃，因為少了一級放大和控制。"], ["接收訊號的元件", "電容式麥克風"], ["幾階段放大", "兩階段"]], 15),
      unit(B, "u3", [["方向相反的原因", "元件在元件面、銲接在銅箔面，翻過來看方向就相反。"], ["好銲點", "光亮、像小山丘，包住金屬環，輕搖不會動。"], ["通電前三件事", "電池電壓、電源兩端不是 0 Ω、極性腳位，因為最常出錯也最危險。"]], 8),
      chk(B, "layout", [[, "描圖紙翻面後，和元件面的位置方向相反"], [, "15 條全部畫掉"], [, "＋號和 E、B、C 都有標"], [, "電晶體三支腳附近"]], {}, 9),
      chk(B, "power", [[, "3.02"], [, "Tr2 的 C 腳漏銲一條線，已補上"], [, "看長腳、白色帶、麥克風外殼腳"], [, "全部 22 個"], [, "讀數不是 0 Ω"]], { pred: "安靜時暗、拍手會閃，因為六項都檢查過", res: "正常", why: "電池 3.02 V、電源兩端沒有短路、22 個銲點都嗶，通電前就確定迴路是通的" }, 7),
      { id: id(B, "peer"), type: "peer", sid: B, at: t(6, 11), peer: "901-07", sym: "LED 一直亮，不會閃", questions: "安靜和放音樂時亮度有差嗎？\n你最近重銲過哪裡？\n電晶體 C、E 兩個銲點靠很近嗎？", checks: "一起用放大鏡看 Tr1，再用導通檔量 C、E", result: "Tr1 的 C、E 之間有錫橋，用吸錫器清掉後會閃了", learn: "用問的比直接幫他修更花時間，但他下次自己就會先看錫橋" },
      ch(B, "k3", [["short", "look"]], { cause: "short", comp: "電晶體", ev: [0], fix: "加熱吸掉錫橋，重新銲接 Tr1 的 C、E 腳" }, 4),
      ch(B, "k6", [["bat", "v"], ["pin", "tr"], ["map", "map"]], { cause: "map", comp: "電晶體", ev: [1, 2], fix: "描圖紙翻面重新核對，修正 E、C 的連線" }, 2),
      unit(B, "u4", [["材料與外型", "3 mm 椴木板做方盒，四面開窗貼描圖紙。"], ["孔位規劃", "開關在背面、麥克風孔在上面、底板用磁鐵可以打開換電池。"], ["最重要的一次修正", "Tr2 的 C 腳漏銲，通電前比對布線圖時發現。"]], 2),
      { id: id(B, "ref"), type: "reflect", sid: B, at: t(1, 13), r1: "我的作品一次成功，但挑戰題的鏡像陷阱讓我知道圖本身也可能錯。", r2: "小助教時我沒有直接說答案，先問他亮度有沒有變化。", r3: "電池 → 短路 → 極性腳位 → 逐線比對布線圖與電路圖。" }
    ] },
    { sid: C, recs: [
      unit(C, "u1", [["小組查到的重點", "台積電"], ["水龍頭比喻", ""], ["和派對燈的關聯", "會亮"]], 20),
      chk(C, "power", [[, "3.0"], [, "無"], [, "長腳"], [, "有測"], [, "沒量"]], { pred: "會亮", res: "正常", why: "因為打開就會亮了" }, 7),
      ch(C, "k1", [["?", "map"], ["wire", "board"], ["?", "led"], ["bat", "v"]], { cause: "bat", comp: "電池／電池盒", ev: [0, 1, 2, 3], fix: "換電池" }, 3)
    ] }
  ];
}

/* ---------- 評分規準頁 ---------- */
$("#rub-t").innerHTML = rubricTable();
$("#ev-map").innerHTML = `<table class="mini stack"><thead><tr><th>向度</th><th>卡關路徑</th><th>一次成功路徑</th><th>全班共同</th></tr></thead><tbody>
<tr><td>問題描述</td><td>求助時的問題描述（元件、位置、情況、數據）</td><td>小助教紀錄中描述同學作品的現象與檢查</td><td>通電前自檢每一項寫下的量測證據</td></tr>
<tr><td>假設與驗證</td><td>每個假設都有對應的檢查與結果</td><td>小助教帶同學排查的步驟</td><td>故障診斷挑戰的排查效率與假設驅動</td></tr>
<tr><td>判斷提示與證據</td><td>選擇懷疑原因的理由；用實測排除或確認提示列出的原因</td><td>以提問引導、不直接給答案</td><td>挑戰題引用的證據是否為關鍵檢查</td></tr>
<tr><td>修正與反思</td><td>修正後再測結果與預防策略</td><td>說明「為什麼會正常」並引用證據</td><td>挑戰題的修正方式、期末反思的排查順序</td></tr></tbody></table>`;

/* ---------- 解答與提示庫頁 ---------- */
$("#k-circuit").innerHTML = `<h3>電路運作與故障對照（依授課簡報電路圖）</h3>
<p>R1 4.7 kΩ 供電給麥克風，訊號經 C1（1 μF/50 V）進入 Tr2 基極；R2 1 MΩ 給 Tr2 偏壓；R3 10 kΩ 接在 Tr2 集極，也就是 Tr1 的基極；Tr1 集極帶 5 顆並聯 LED；C2 47 μF/16 V 跨接電源。<b>安靜時 Tr2 導通、把 Tr1 關住，LED 是暗的；有聲音時 Tr1 跟著導通，LED 才閃。</b></p>
<div class="scroll"><table class="mini"><thead><tr><th>故障</th><th>學生看到的現象</th><th>對應病例／提示</th></tr></thead><tbody>
<tr><td>Tr1 的 C、E 錫橋</td><td>LED 一直全亮，不隨聲音變化</td><td>病例「停不下來的派對」；提示「LED 一直亮」</td></tr>
<tr><td>R2 空銲或漏接（Tr2 不導通）</td><td>LED 一直亮，不隨聲音變化</td><td>提示「LED 一直亮」</td></tr>
<tr><td>Tr2 的 C、E 錫橋</td><td>LED 完全不亮，拍手也沒反應</td><td>病例「靜悄悄的派對」；提示「LED 完全不亮」</td></tr>
<tr><td>麥克風正負接反</td><td>LED 一直暗著，對聲音沒反應</td><td>病例「聽不見音樂的燈」</td></tr>
<tr><td>R2、R3 位置對調</td><td>LED 很暗</td><td>提示「LED 很暗」</td></tr>
<tr><td>C2 或電池接反、電源短路</td><td>元件發燙、焦味（立即斷電）</td><td>提示「元件或電池發燙」</td></tr>
<tr><td>拿走一個電晶體（單元二觀察）</td><td>拿走 Tr2：Tr1 基極經 R3 一直有電流，LED 一直亮、不隨聲音變化。拿走 Tr1：LED 不亮。</td><td>單元二學習單</td></tr></tbody></table></div>
<p class="note">學生常以為「安靜時應該亮」，通電測試前可先提醒正常現象是「安靜暗、有聲音閃」。</p>`;
$("#k-cases").innerHTML = `<table class="mini stack"><thead><tr><th>病例</th><th>症狀</th><th>答案</th><th>關鍵檢查</th><th>修正與心法</th></tr></thead><tbody>${CASES.map(c => `<tr><td>${c.title}<br><span class="tag ${c.lv === "入門" ? "ok" : c.lv === "挑戰" ? "bad" : "warn"}">${c.lv}</span></td><td>${c.sym}</td><td>${CAUSES[c.ans]}（${c.comp.join("或")}）${c.alt ? `<span class="note">可部分接受：${c.alt.map(a => CAUSES[a]).join("、")}</span>` : ""}</td><td>${c.key.map(k => CHECKS[k].n).join("、")}</td><td>${c.fix}<span class="note">${c.tip}</span></td></tr>`).join("")}</tbody></table>`;
$("#k-hints").innerHTML = STAGES.map(st => `<details><summary><b>${st.name}</b>（${st.syms.length} 種現象）</summary>${st.syms.map(s => `<h3>${s.name}${s.danger ? ' <span class="tag bad">安全</span>' : ""}</h3><p class="note">觀察提示：${s.obs.join("／")}</p><div class="scroll"><table class="mini"><thead><tr><th>可能原因</th><th>診斷說明</th><th>驗證方式</th></tr></thead><tbody>${s.causes.map(c => `<tr><td>${c.c}</td><td>${c.w}</td><td>${c.v}</td></tr>`).join("")}</tbody></table></div>`).join("")}</details>`).join("");

/* ---------- 課程與使用說明頁 ---------- */
const PLAN = [
  ["單元一 認識電子元件", "1 節", "Engage／Explore／Explain：成品展示、查詢臺灣半導體產業、水龍頭比喻電晶體", "課程單元一、學習單（三題）、小測驗", "提醒學生與教材比對，不直接給定性結論"],
  ["單元二 電路體驗", "3 節", "Explore／Elaborate：Tinkercad 模擬 → 麵包板實接 → 拿走一個電晶體的對照觀察", "課程單元二（七個步驟圖）、學習單、卡關求助（模擬／麵包板）", "模擬不亮時提示電源方向、開關與 LED 極性，不給完整接線圖"],
  ["單元三 電路設計與製作", "5 節", "Explain／Elaborate／Enrich：鏡像布線圖、銲接四步驟、通電測試與除錯求助階梯", "檢核站（銲接前、通電前）、卡關求助、故障診斷挑戰、小助教", "觀察 → 診斷 → 驗證分層引導；學生須以三用電錶實測確認"],
  ["單元四 外殼製作與展示", "4 節", "Explore／Evaluate：外殼設計、工具安全、作品發表與後設反思", "檢核站（外殼前尺寸比對）、學習單、期末反思、交給老師", "檢核容納尺寸與收音孔位；回顧歷程紀錄寫反思"]
];
$("#p-units").innerHTML = `<table class="mini stack"><thead><tr><th>單元</th><th>節數</th><th>6E 與主要活動</th><th>學生端的對應功能</th><th>平台的角色</th></tr></thead><tbody>${PLAN.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

/* ---------- 啟動 ---------- */
route();
use("downloads").then(dl => { dlCap.dl = dl; });
}
