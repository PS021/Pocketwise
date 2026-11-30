"use strict";

/* ---------- Constants ---------- */
const KEY = "pocketwise.v1";
const MAX_PAISE = 100000000; // ₹10,00,000
const DEFAULT_BUDGET = 1000000; // ₹10,000
const CATS = {
  expense: ["Food", "Transport", "Rent & stay", "Books", "Mobile", "Groceries", "Fun", "Other"],
  income: ["Scholarship", "Allowance", "Part-time", "Refund", "Other"],
};
const TIPS = [
  ["Pay Yourself First", "Paisa aate hi ek fixed hissa savings mein daal do, baaki se kharcha chalao."],
  ["Track Small Spends", "Chai, snacks aur recharge chhote lagte hain, par mahine ke end tak bahut ho jaate hain. Sab note karo."],
  ["50/30/20 Rule", "Lagbhag 50% zaruratein, 30% shauk aur 20% savings. Apni income ke hisaab se badal lo."],
  ["Emergency Buffer", "Extra kharch se pehle kam se kam ek mahine ke zaroori kharche alag rakh lo."],
];

/* ---------- Helpers ---------- */
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = iso(new Date());
const month = today.slice(0, 7);
const [TY, TM, TD] = today.split("-").map(Number);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function inr(p) {
  const sign = p < 0 ? "−" : "";
  p = Math.abs(p);
  const frac = p % 100 ? 2 : 0;
  return sign + "₹" + (p / 100).toLocaleString("en-IN", { minimumFractionDigits: frac, maximumFractionDigits: frac });
}

function short(r) {
  if (r >= 100000) return "₹" + +(r / 100000).toFixed(1) + "L";
  if (r >= 1000) return "₹" + +(r / 1000).toFixed(1) + "k";
  return "₹" + r;
}

function validDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const x = new Date(y, m - 1, d);
  return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d;
}

function fmtDate(s) {
  const [, m, d] = s.split("-").map(Number);
  return `${d} ${MON[m - 1]}`;
}

/* ---------- Storage ---------- */
function sample() {
  const at = (back, day) => iso(new Date(TY, TM - 1 - back, back ? day : Math.min(day, TD)));
  const rows = [ // [months ago, day, type, category, note, rupees]
    [0, 1, "income", "Scholarship", "Semester stipend", 12000],
    [0, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [0, 5, "income", "Allowance", "Home transfer", 3000],
    [0, 7, "expense", "Food", "Canteen and chai", 860],
    [0, 10, "expense", "Mobile", "Prepaid recharge", 299],
    [0, 12, "expense", "Books", "Printouts and notes", 180],
    [0, 18, "expense", "Groceries", "Milk, eggs, Maggi", 640],
    [1, 1, "income", "Scholarship", "Semester stipend", 12000],
    [1, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [1, 9, "expense", "Food", "Mess extras", 2800],
    [1, 14, "expense", "Transport", "Autos and bus", 380],
    [1, 20, "expense", "Fun", "Weekend outing", 600],
    [2, 1, "income", "Scholarship", "Semester stipend", 12000],
    [2, 5, "income", "Allowance", "Home transfer", 3000],
    [2, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [2, 8, "expense", "Food", "Mess extras", 3100],
    [2, 15, "expense", "Books", "Semester textbooks", 1500],
    [3, 1, "income", "Scholarship", "Semester stipend", 12000],
    [3, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [3, 10, "expense", "Food", "Mess extras", 2600],
    [3, 16, "expense", "Fun", "Trip with friends", 900],
    [4, 1, "income", "Scholarship", "Semester stipend", 12000],
    [4, 12, "income", "Part-time", "Weekend tutoring", 3000],
    [4, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [4, 9, "expense", "Food", "Mess extras", 3300],
    [4, 21, "expense", "Fun", "Movie and snacks", 1200],
    [5, 1, "income", "Scholarship", "Semester stipend", 12000],
    [5, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [5, 11, "expense", "Food", "Mess extras", 2900],
    [5, 18, "expense", "Transport", "Autos and bus", 500],
  ];
  return rows.map(([b, d, kind, cat, note, r], i) => ({
    id: "s" + i, kind, cat, note, amt: Math.round(r * 100), date: at(b, d), t: i,
  }));
}

function okTx(x) {
  return !!x && (x.kind === "income" || x.kind === "expense") &&
    typeof x.id === "string" && typeof x.cat === "string" && typeof x.note === "string" &&
    Number.isInteger(x.amt) && x.amt > 0 && x.amt <= MAX_PAISE &&
    validDate(x.date) && Number.isFinite(x.t);
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.tx)) {
      const ok = Number.isInteger(s.budget) && s.budget > 0 && s.budget <= MAX_PAISE;
      return { budget: ok ? s.budget : DEFAULT_BUDGET, tx: s.tx.filter(okTx) };
    }
  } catch (e) { /* first visit or blocked storage */ }
  return { budget: DEFAULT_BUDGET, tx: [] };
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast("Data save nahi ho paya. Browser storage band ya full hai."); }
}

/* ---------- Toast (with optional Undo) ---------- */
let toastTimer;
function toast(msg, undo) {
  const t = $("toast"), b = $("toast-undo");
  $("toast-msg").textContent = msg;
  b.hidden = !undo;
  b.onclick = () => { clearTimeout(toastTimer); t.hidden = true; if (undo) undo(); };
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 6000);
}

/* ---------- Theme ---------- */
function paintTheme(t) {
  document.documentElement.dataset.theme = t;
  $("theme").textContent = t === "dark" ? "☀" : "☾";
  $("theme").setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
}

/* ---------- Download helper (CSV and backup) ---------- */
function download(name, text, type) {
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

let state = load();
const isDemo = () => !state.tx.length;            // no real data yet: show a faded sample
const view = () => (isDemo() ? sample() : state.tx);
let filter = "all";
let lastAdded = "";

/* ---------- Confirm dialog ---------- */
function ask(msg, onYes, label = "Delete") {
  const d = $("confirm");
  if (!d.showModal) { if (window.confirm(msg)) onYes(); return; }
  $("confirm-msg").textContent = msg;
  $("confirm-yes").textContent = label;
  d.returnValue = "";
  d.onclose = () => { if (d.returnValue === "yes") onYes(); };
  d.showModal();
}

/* ---------- Chart (last 6 months, income vs expenses, with limit line) ---------- */
const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  return e;
}

function monthSeries() {
  const out = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(TY, TM - 1 - i, 1);
    out.push({
      key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`,
      label: MON[d.getMonth()],
      inc: 0,
      exp: 0,
    });
  }
  for (const t of view()) {
    const m = out.find((x) => x.key === t.date.slice(0, 7));
    if (m) m[t.kind === "income" ? "inc" : "exp"] += t.amt;
  }
  return out;
}

function niceStep(max) {
  const raw = Math.max(max, 1000) / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw);
}

function drawChart(data) {
  const host = $("chart");
  const W = Math.max(220, host.clientWidth || 340), H = 240;
  const L = 46, R = 8, T = 12, B = 28, pw = W - L - R, ph = H - T - B;
  const lim = state.budget / 100;
  const step = niceStep(Math.max(lim, ...data.map((d) => Math.max(d.inc, d.exp) / 100)));
  const top = step * 4;
  const y = (r) => T + ph - (r / top) * ph;
  const summary = data.map((d) => `${d.label}: income ${inr(d.inc)}, expenses ${inr(d.exp)}`).join(". ");
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": "Last 6 months chart. " + summary });
  for (let i = 0; i <= 4; i++) {
    const v = step * i;
    svg.append(
      s("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "grid" }),
      s("text", { x: L - 8, y: y(v) + 4, class: "ax", "text-anchor": "end" }, short(v)),
    );
  }
  const band = pw / data.length, bw = Math.min(24, (band - 12) / 2);
  data.forEach((d, i) => {
    const cx = L + band * i + band / 2;
    if (i === data.length - 1) svg.append(s("rect", { x: cx - band / 2 + 2, y: T, width: band - 4, height: ph, rx: 8, class: "now" }));
    [["inc", d.inc, cx - bw - 1.5, "Income"], ["exp", d.exp, cx + 1.5, "Expenses"]].forEach(([k, v, x, name]) => {
      if (!v) return;
      const h = Math.max(2, (v / 100 / top) * ph);
      const bar = s("rect", { x, y: T + ph - h, width: bw, height: h, rx: 3, class: "bar-" + k });
      bar.append(s("title", {}, `${d.label} ${name}: ${inr(v)}`));
      svg.append(bar);
    });
    svg.append(s("text", { x: cx, y: H - 8, class: "ax", "text-anchor": "middle" }, d.label));
  });
  svg.append(s("line", { x1: L, x2: W - R, y1: y(lim), y2: y(lim), class: "limit" }));
  host.replaceChildren(svg);
}

function insight(cur, prev) {
  if (!cur && !prev) return "Abhi tak koi kharcha add nahi hua.";
  if (!prev) return `Pichhle mahine koi kharcha nahi tha. Is mahine ${inr(cur)} kharch hua.`;
  const d = Math.round(((cur - prev) / prev) * 100);
  if (d === 0) return "Is mahine ka kharcha pichhle mahine ke barabar hai.";
  return `Is mahine ka kharcha pichhle mahine se ${Math.abs(d)}% ${d > 0 ? "zyada" : "kam"} hai (mahina abhi chal raha hai).`;
}

/* ---------- Count-up numbers ---------- */
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const shown = {};
function countTo(id, target) {
  const node = $(id), from = shown[id] ?? 0;
  shown[id] = target;
  if (calm || from === target) { node.textContent = inr(target); return; }
  const t0 = performance.now();
  (function tick(now) {
    const k = Math.min(1, (now - t0) / 500);
    node.textContent = inr(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

/* ---------- This month's spending by category ---------- */
function drawBreakdown() {
  const sums = {};
  let total = 0;
  for (const t of view()) {
    if (t.kind === "expense" && t.date.startsWith(month)) { sums[t.cat] = (sums[t.cat] || 0) + t.amt; total += t.amt; }
  }
  const host = $("breakdown");
  host.replaceChildren();
  const list = Object.entries(sums).sort((a, b) => b[1] - a[1]);
  if (!list.length) { host.append(el("p", "cap", "Is mahine abhi koi kharcha nahi hai. Expense add karoge to yahan category-wise dikhega.")); return; }
  for (const [cat, amt] of list) {
    const pct = Math.round((amt / total) * 100);
    const row = el("div", "bk");
    const top = el("div", "bk-top");
    top.append(el("span", "", cat), el("span", "muted", `${inr(amt)} (${pct}%)`));
    const bar = el("div", "bk-bar");
    const fill = el("span");
    fill.style.width = pct + "%";
    bar.append(fill);
    row.append(top, bar);
    host.append(row);
  }
}

/* ---------- Transaction list (search + filters) ---------- */
const ICON = { Food: "🍜", Transport: "🚌", "Rent & stay": "🏠", Books: "📚", Mobile: "📱", Groceries: "🛒", Fun: "🎬", Other: "🧾", Scholarship: "🎓", Allowance: "💌", "Part-time": "💼", Refund: "↩️" };

function renderList() {
  const q = $("q").value.trim().toLowerCase(), fc = $("fcat").value, demo = isDemo();
  const rows = view()
    .filter((t) => (filter === "all" || t.kind === filter) && (fc === "all" || t.cat === fc) &&
      (!q || (t.note + " " + t.cat).toLowerCase().includes(q)))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.t - a.t))
    .slice(0, 50);
  const ul = $("list");
  ul.replaceChildren();
  if (!rows.length) {
    const li = el("li", "empty");
    li.append(el("span", "cap", "Koi transaction match nahi hua. Search ya filter badal ke dekho."));
    ul.append(li);
  }
  for (const t of rows) {
    const li = el("li", t.id === lastAdded ? "fresh" : "");
    const info = el("div", "info");
    info.append(el("strong", "", t.note || t.cat), el("span", "muted", `${t.cat}, ${fmtDate(t.date)}`));
    const amt = el("span", "amt " + t.kind, (t.kind === "income" ? "+" : "−") + inr(t.amt));
    li.append(el("span", "ico", ICON[t.cat] || "🧾"), info, amt);
    if (!demo) {
      const del = el("button", "icon", "Delete");
      del.type = "button";
      del.setAttribute("aria-label", "Delete " + (t.note || t.cat));
      del.onclick = () => {
        const i = state.tx.findIndex((x) => x.id === t.id);
        if (i < 0) return;
        const [gone] = state.tx.splice(i, 1);
        save();
        render();
        toast("Transaction delete ho gaya.", () => { state.tx.push(gone); save(); render(); });
      };
      li.append(del);
    }
    ul.append(li);
  }
}

/* ---------- Render ---------- */
function render() {
  let inc = 0, exp = 0, mInc = 0, mExp = 0;
  for (const t of view()) {
    const inMonth = t.date.startsWith(month);
    if (t.kind === "income") { inc += t.amt; if (inMonth) mInc += t.amt; }
    else { exp += t.amt; if (inMonth) mExp += t.amt; }
  }
  $("month").textContent = new Date(TY, TM - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  countTo("balance", inc - exp);
  countTo("m-inc", mInc);
  countTo("m-exp", mExp);
  drawBreakdown();
  document.body.classList.toggle("demo", isDemo());
  $("demo-note").hidden = !isDemo();

  const used = Math.round((mExp / state.budget) * 100);
  $("b-amt").textContent = inr(state.budget);
  $("b-fill").style.width = Math.min(100, used) + "%";
  $("meter").className = "meter" + (used > 100 ? " bad" : used >= 80 ? " warn" : "");
  $("meter").setAttribute("aria-valuenow", Math.min(100, used));
  $("b-note").textContent = mExp <= state.budget
    ? `${used}% use ho gaya. ${inr(state.budget - mExp)} bacha hai, yaani lagbhag ${inr(Math.floor((state.budget - mExp) / (new Date(TY, TM, 0).getDate() - TD + 1) / 100) * 100)} per din.`
    : `Limit se ${inr(mExp - state.budget)} zyada kharch ho gaya hai.`;

  const data = monthSeries();
  drawChart(data);
  $("insight").textContent = insight(data[5].exp, data[4].exp);

  renderList();
}

function fillFilterCats() {
  const all = ["all", ...new Set([...CATS.expense, ...CATS.income])];
  $("fcat").replaceChildren(...all.map((c) => { const o = el("option", "", c === "all" ? "All categories" : c); o.value = c; return o; }));
}

function fillCats(kind) {
  $("category").replaceChildren(...CATS[kind].map((c) => { const o = el("option", "", c); o.value = c; return o; }));
}

function say(id, text, ok) {
  const m = $(id);
  m.textContent = text;
  m.className = "msg " + (ok ? "ok" : "err");
}

/* ---------- Events ---------- */
document.querySelectorAll('input[name="kind"]').forEach((r) =>
  r.addEventListener("change", () => fillCats(r.value)));

$("tx-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const fail = (m) => say("form-msg", m, false);
  const kind = document.querySelector('input[name="kind"]:checked').value;
  const raw = $("amount").value.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return fail("Amount number mein daalo, jaise 250 ya 99.50.");
  const amt = Math.round(parseFloat(raw) * 100);
  if (amt <= 0 || amt > MAX_PAISE) return fail("Amount 0 se zyada aur ₹10,00,000 tak hona chahiye.");
  const cat = $("category").value;
  if (!CATS[kind].includes(cat)) return fail("Category chuno.");
  const note = $("note").value.trim().replace(/\s+/g, " ");
  if (note.length > 60) return fail("Note 60 characters se chhota rakho.");
  const date = $("date").value;
  if (!validDate(date) || date > today) return fail("Aaj ya usse pehle ki date chuno.");
  lastAdded = "t" + Date.now() + Math.random().toString(36).slice(2, 6);
  state.tx.push({ id: lastAdded, kind, cat, note, amt, date, t: Date.now() });
  save();
  $("amount").value = "";
  $("note").value = "";
  render();
  say("form-msg", "Transaction add ho gaya.", true);
  lastAdded = "";
});

$("b-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("b-in").value.replace(/[₹,\s]/g, "");
  if (!/^\d+$/.test(v) || +v < 1 || +v * 100 > MAX_PAISE) {
    say("b-msg", "1 se 10,00,000 ke beech ka poora number daalo.", false);
    return;
  }
  state.budget = +v * 100;
  $("b-in").value = "";
  save();
  render();
  say("b-msg", "Limit save ho gayi.", true);
});

$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  filter = b.dataset.f;
  document.querySelectorAll("#tabs button").forEach((x) => {
    x.classList.toggle("on", x === b);
    x.setAttribute("aria-pressed", String(x === b));
  });
  render();
});

$("reset").addEventListener("click", () =>
  ask("Saare transactions delete karke limit reset karni hai? Ye wapas nahi aayega.", () => {
    state = { budget: DEFAULT_BUDGET, tx: [] };
    save();
    render();
  }));

$("q").addEventListener("input", renderList);
$("fcat").addEventListener("change", renderList);

$("theme").addEventListener("click", () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  paintTheme(t);
  try { localStorage.setItem("pocketwise.theme", t); } catch (e) { /* ignore */ }
});

$("export-csv").addEventListener("click", () => {
  if (!state.tx.length) { toast("Export ke liye pehle koi transaction add karo."); return; }
  const cell = (v) => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const lines = ["Date,Type,Category,Note,Amount (INR)"].concat(
    [...state.tx].sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((t) => [t.date, t.kind, t.cat, t.note, (t.amt / 100).toFixed(2)].map(cell).join(",")));
  download(`pocketwise-${today}.csv`, "\ufeff" + lines.join("\r\n"), "text/csv;charset=utf-8");
});

$("backup").addEventListener("click", () =>
  download(`pocketwise-backup-${today}.json`, JSON.stringify({ app: "pocketwise", v: 1, budget: state.budget, tx: state.tx }, null, 2), "application/json"));

$("restore").addEventListener("click", () => $("import").click());
$("import").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    if (f.size > 5e6) throw new Error("big");
    const d = JSON.parse(await f.text());
    const tx = (Array.isArray(d.tx) ? d.tx : []).filter(okTx);
    if (!tx.length) throw new Error("empty");
    const budget = Number.isInteger(d.budget) && d.budget > 0 && d.budget <= MAX_PAISE ? d.budget : DEFAULT_BUDGET;
    ask(`${tx.length} transactions restore karne hain? Abhi ka data replace ho jayega.`, () => {
      state = { budget, tx };
      save();
      render();
      toast("Backup restore ho gaya.");
    }, "Restore");
  } catch (err) { toast("Ye valid PocketWise backup file nahi hai."); }
});

// If the app stays open past midnight, reload so "today" and the month are correct.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && iso(new Date()) !== today) location.reload();
});

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => drawChart(monthSeries()), 120);
});

/* ---------- Start ---------- */
$("date").value = today;
$("date").max = today;
fillCats("expense");
fillFilterCats();
paintTheme(document.documentElement.dataset.theme || "light");
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
for (const [title, text] of TIPS) {
  const tip = el("div", "tip");
  tip.append(el("strong", "", title), el("span", "muted", text));
  $("tips").append(tip);
}
render();
