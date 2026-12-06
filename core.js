/* 學生端與教師端共用的小工具 */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
const inClaude = !!(window.claude && typeof window.claude.use === "function");
const use = n => inClaude ? Promise.resolve().then(() => window.claude.use(n)).catch(() => null) : Promise.resolve(null);
const fmt = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }); };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = v => Math.max(1, Math.min(4, Math.round(v) || 1));
const STAGE = id => STAGES.find(s => s.id === id);
const SYM = (st, id) => STAGE(st)?.syms.find(s => s.id === id);
const TYPE = { unit: "單元學習單", check: "檢核站", help: "卡關求助", challenge: "故障診斷挑戰", peer: "小助教", reflect: "期末反思" };
const UNIT_NAMES = { u1: "單元一 認識電子元件", u2: "單元二 電路體驗", u3: "單元三 電路設計與製作", u4: "單元四 外殼製作與展示" };
const LAYERS = ["觀察", "診斷", "驗證"];

new MutationObserver(() => { for (const c of document.querySelectorAll(".stack td:not([data-l])")) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest("table").rows[0].cells[i]?.textContent || ""; } }).observe(document, { childList: true, subtree: true });

function toast(t, bad) { const e = $("#toast"); e.textContent = t; e.className = "toast show" + (bad ? " bad" : ""); clearTimeout(toast.h); toast.h = setTimeout(() => { e.className = "toast"; }, 2800); }

/* 問題描述清楚度：元件／數據／情況／已檢查，四項各 1 分 */
function descQ(t) {
  t = String(t || "");
  const P = [[/LED|電晶體|Tr ?[12]|麥克風|電容|電阻|銲點|電池|開關|導線|布線圖|腳/i, "說出是哪個元件或位置"], [/\d+(\.\d+)?\s*(V|伏|Ω|歐姆|k|顆|個|mm|次)/i, "加上數據（量到幾 V、幾顆 LED）"], [/當|時|拍手|音樂|安靜|晃|壓|打開|一直|之後/, "說明在什麼情況下發生"], [/量|測|檢查|比對|確認|換過|看過/, "寫出你已經檢查過什麼"]];
  const miss = P.filter(p => !p[0].test(t)).map(p => p[1]);
  return { score: 4 - miss.length, miss };
}

/* 故障診斷挑戰的計分：診斷正確度、排查效率、假設驅動、證據引用 */
function scoreCase(c, steps, dx) {
  const firstKey = steps.findIndex(s => c.key.includes(s.chk)), hit = firstKey >= 0;
  const okC = dx.cause === c.ans, alt = (c.alt || []).includes(dx.cause), okP = c.comp.includes(dx.comp);
  const d = okC && okP ? 4 : okC || (alt && okP) ? 3 : hit ? 2 : 1;
  const eff = !hit ? 1 : firstKey <= 1 ? 4 : firstKey <= 3 ? 3 : 2;
  const rel = steps.filter(s => s.h !== "?" && CHECKS[s.chk] && CHECKS[s.chk].rel.includes(s.h)).length, ratio = steps.length ? rel / steps.length : 0;
  const hyp = ratio >= 0.75 ? 4 : ratio >= 0.5 ? 3 : ratio >= 0.25 ? 2 : 1;
  const evKey = dx.ev.some(i => steps[i] && c.key.includes(steps[i].chk));
  const ev = evKey ? (dx.ev.length <= 3 ? 4 : 3) : dx.ev.length ? 2 : 1;
  return { dx: d, eff, hyp, ev };
}

function summary(r) {
  switch (r.type) {
    case "unit": { const a = r.answers || []; return `${UNIT_NAMES[r.unit] || "學習單"}：回答 ${a.filter(x => x.a).length}/${a.length} 題`; }
    case "check": { const P = CHECKPOINTS[r.part], it = r.items || []; return `${P ? P.name : "檢核"}：${it.filter(i => i.s === "通過").length}/${it.length} 項通過${r.res ? "｜通電" + r.res : ""}${r.fit ? "｜尺寸" + r.fit : ""}`; }
    case "help": return `${r.symName || ""}｜驗證 ${(r.hyps || []).length} 個假設｜再測${r.retest || ""}`;
    case "challenge": return `${r.title || ""}｜${r.score && r.score.dx >= 3 ? "診斷正確" : "診斷未正確"}｜檢查 ${(r.steps || []).length} 次`;
    case "peer": return `協助 ${r.peer || ""}：${r.sym || ""}`;
    case "reflect": return String(r.r1 || "").slice(0, 40);
    default: return "";
  }
}

function rubricTable() { return `<table class="rub stack"><thead><tr><th>向度</th>${[1, 2, 3, 4].map(n => `<th>${n} 分</th>`).join("")}</tr></thead><tbody>${DIMS.map(d => `<tr><td>${d.n}</td>${d.d.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`; }

/* 下載：Claude 內用 downloads，一般瀏覽器用連結，都不行就顯示文字讓人複製 */
const dlCap = { dl: null };
function showExport(text, box, ta) { $(ta).value = text; $(box).hidden = false; $(ta).focus(); $(ta).select(); }
async function saveFile(name, text, type, box, ta) {
  const blob = new Blob([text], { type });
  if (dlCap.dl) { try { await dlCap.dl.save({ filename: name, data: blob }); return "已送出下載。"; } catch (e) { showExport(text, box, ta); return "下載被取消或無法下載，請改用下方文字。"; } }
  if (!inClaude) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return "已下載。"; }
  showExport(text, box, ta); return "這裡無法直接下載，請改用下方文字。";
}
