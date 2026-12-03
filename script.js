"use strict";

/* ===== Config ===== */
const KEY = "pocketwise.v1", MAXP = 100000000, DEF_BUDGET = 1000000;
const DEF_GOAL = { name: "Laptop Fund", target: 5000000 };
const CATS = {
  expense: ["Food", "Transport", "Rent & stay", "Books", "Mobile", "Groceries", "Fun", "Other"],
  income: ["Scholarship", "Allowance", "Part-time", "Refund", "Other"],
};
const COLORS = ["#F5C451", "#6EC1FF", "#FF7A6B", "#B58CFF", "#3DDC97", "#FF9F5A", "#5EE0D6", "#9AA7A0"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PAGES = [["home", "Home", '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>'], ["dashboard", "Dashboard", '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>'],
  ["activity", "Activity", '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'], ["goals", "Goals", '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>']];
const SAY = {
  happy: "Badhiya! Tum limit ke andar ho. Aise hi chalte raho.",
  worry: "Dhyan se! Limit paas aa rahi hai, ab sochke kharch karo.",
  panic: "Arre! Limit cross ho gayi. Ab sirf zaroori kharche karo.",
};
const TIPS = [
  ["Pay Yourself First", "Paisa aate hi ek fixed hissa savings mein daal do, baaki se kharcha chalao."],
  ["Track Small Spends", "Chai, snacks aur recharge chhote lagte hain, par mahine ke end tak bahut ho jaate hain."],
  ["50/30/20 Rule", "Lagbhag 50% zaruratein, 30% shauk aur 20% savings. Apni income ke hisaab se badal lo."],
  ["Emergency Buffer", "Extra kharch se pehle kam se kam ek mahine ke zaroori kharche alag rakh lo."],
];
const SCENES = [
  ["happy", "💰", "Day 1: Stipend aaya", "Rohan ko ₹15,000 mile. Lagta hai ab sab kuch afford ho jayega!"],
  ["worry", "☕", "Day 15: Chai, snacks, recharge", "Chhote kharche note nahi kiye. Wallet halka hota gaya, par pata nahi kahan gaya."],
  ["panic", "🍜", "Day 28: Wallet khaali?", "Mahine ke end mein sirf ₹200 bache. Ab Maggi hi sahara hai."],
  ["relief", "🎯", "PocketWise ke saath", "Har kharcha note, limit set, graph check. Rohan ne is baar ₹3,000 bacha liye."],
];
const FEATS = [
  ["01", "Smart Dashboard", "Balance, income, kharcha aur 6 mahine ka graph ek hi screen par."],
  ["02", "Monthly Limit", "Limit set karo, Coiny batayega ki tum kitne safe ho."],
  ["03", "Goal Tracker", "Laptop ho ya trip, goal set karo aur dekho kitna bacha."],
  ["04", "100% Private", "Data sirf tumhare browser mein rehta hai. Koi login nahi."],
];

/* ===== Helpers ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = iso(new Date()), month = today.slice(0, 7);
const [TY, TM, TD] = today.split("-").map(Number);
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = (p) => {
  const sign = p < 0 ? "−" : ""; p = Math.abs(p);
  const f = p % 100 ? 2 : 0;
  return sign + "₹" + (p / 100).toLocaleString("en-IN", { minimumFractionDigits: f, maximumFractionDigits: f });
};
const short = (r) => r >= 1e5 ? "₹" + +(r / 1e5).toFixed(1) + "L" : r >= 1e3 ? "₹" + +(r / 1e3).toFixed(1) + "k" : "₹" + r;
const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const fmtDate = (s) => { const [, m, d] = s.split("-").map(Number); return `${d} ${MON[m - 1]}`; };
function validDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number), x = new Date(y, m - 1, d);
  return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d;
}

/* ===== Data layer (localStorage now; swap these for an API/database later) ===== */
function sample() {
  const at = (b, d) => iso(new Date(TY, TM - 1 - b, b ? d : Math.min(d, TD)));
  const rows = [
    [0, 1, "income", "Scholarship", "Semester stipend", 12000], [0, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [0, 5, "income", "Allowance", "Home transfer", 3000], [0, 7, "expense", "Food", "Canteen and chai", 860],
    [0, 10, "expense", "Mobile", "Prepaid recharge", 299], [0, 12, "expense", "Books", "Printouts and notes", 180],
    [0, 18, "expense", "Groceries", "Milk, eggs, Maggi", 640],
    [1, 1, "income", "Scholarship", "Semester stipend", 12000], [1, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [1, 9, "expense", "Food", "Mess extras", 2800], [1, 14, "expense", "Transport", "Autos and bus", 380], [1, 20, "expense", "Fun", "Weekend outing", 600],
    [2, 1, "income", "Scholarship", "Semester stipend", 12000], [2, 5, "income", "Allowance", "Home transfer", 3000],
    [2, 2, "expense", "Rent & stay", "Hostel room", 4200], [2, 8, "expense", "Food", "Mess extras", 3100], [2, 15, "expense", "Books", "Semester textbooks", 1500],
    [3, 1, "income", "Scholarship", "Semester stipend", 12000], [3, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [3, 10, "expense", "Food", "Mess extras", 2600], [3, 16, "expense", "Fun", "Trip with friends", 900],
    [4, 1, "income", "Scholarship", "Semester stipend", 12000], [4, 12, "income", "Part-time", "Weekend tutoring", 3000],
    [4, 2, "expense", "Rent & stay", "Hostel room", 4200], [4, 9, "expense", "Food", "Mess extras", 3300], [4, 21, "expense", "Fun", "Movie and snacks", 1200],
    [5, 1, "income", "Scholarship", "Semester stipend", 12000], [5, 2, "expense", "Rent & stay", "Hostel room", 4200],
    [5, 11, "expense", "Food", "Mess extras", 2900], [5, 18, "expense", "Transport", "Autos and bus", 500],
  ];
  return rows.map(([b, d, kind, cat, note, r], i) => ({ id: "s" + i, kind, cat, note, amt: Math.round(r * 100), date: at(b, d), t: i }));
}
const okAmt = (n) => Number.isInteger(n) && n > 0 && n <= MAXP;
const okTx = (x) => !!x && (x.kind === "income" || x.kind === "expense") && typeof x.id === "string" && typeof x.note === "string" &&
  typeof x.cat === "string" && CATS[x.kind].includes(x.cat) && okAmt(x.amt) && validDate(x.date) && Number.isFinite(x.t);
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.tx)) {
      const g = s.goal, gok = g && typeof g.name === "string" && g.name.trim() && g.name.length <= 30 && okAmt(g.target);
      return { budget: okAmt(s.budget) ? s.budget : DEF_BUDGET, goal: gok ? { name: g.name, target: g.target } : { ...DEF_GOAL }, tx: s.tx.filter(okTx), sample: s.sample === true };
    }
  } catch (e) { /* first visit or blocked storage */ }
  return { budget: DEF_BUDGET, goal: { ...DEF_GOAL }, tx: sample(), sample: true };
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* blocked or full */ } };
let state = load(), filter = "all", query = "", cur = "home";

/* ===== Calculations ===== */
function sums() {
  let inc = 0, exp = 0, mi = 0, me = 0;
  for (const t of state.tx) {
    const m = t.date.startsWith(month);
    if (t.kind === "income") { inc += t.amt; if (m) mi += t.amt; } else { exp += t.amt; if (m) me += t.amt; }
  }
  return { inc, exp, bal: inc - exp, mi, me };
}
function series() {
  const out = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(TY, TM - 1 - i, 1);
    out.push({ key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, label: MON[d.getMonth()], inc: 0, exp: 0 });
  }
  for (const t of state.tx) { const m = out.find((x) => x.key === t.date.slice(0, 7)); if (m) m[t.kind === "income" ? "inc" : "exp"] += t.amt; }
  return out;
}
function byCat() {
  const o = {};
  for (const t of state.tx) if (t.kind === "expense" && t.date.startsWith(month)) o[t.cat] = (o[t.cat] || 0) + t.amt;
  return CATS.expense.map((c, i) => ({ c, v: o[c] || 0, col: COLORS[i] })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
}
const moodOf = () => { const u = sums().me / state.budget; return u > 1 ? "panic" : u >= 0.8 ? "worry" : "happy"; };
function insight(cur, prev) {
  if (!cur && !prev) return "Abhi tak koi kharcha add nahi hua.";
  if (!prev) return `Pichhle mahine koi kharcha nahi tha. Is mahine ${inr(cur)} kharch hua.`;
  const d = Math.round(((cur - prev) / prev) * 100);
  if (d === 0) return "Is mahine ka kharcha pichhle mahine ke barabar hai.";
  return `Is mahine ka kharcha pichhle mahine se ${Math.abs(d)}% ${d > 0 ? "zyada" : "kam"} hai (mahina abhi chal raha hai).`;
}

/* ===== Characters (inline SVG) ===== */
const MOUTH = { happy: "M44 76q16 14 32 0", worry: "M44 80q8-6 16 0t16 0", panic: "M50 76q10-10 20 0q-10 16-20 0z", relief: "M44 74q16 16 32 0" };
const sweat = '<path d="M96 28q7 11 0 16q-7-5 0-16z" fill="#7CC7FF"/>';
function coiny(m) {
  const r = m === "panic" ? 8 : 6;
  return `<svg viewBox="0 0 120 120" role="img" aria-label="Coiny mascot"><circle cx="60" cy="60" r="54" fill="url(#gold)"/><circle cx="60" cy="60" r="46" fill="none" stroke="#B98A1E" stroke-width="2" opacity=".5"/>
<text x="60" y="36" font-size="15" font-weight="700" text-anchor="middle" fill="#B98A1E">₹</text>
<ellipse cx="44" cy="56" rx="6" ry="${r + 1}" fill="#1B2A22"/><ellipse cx="76" cy="56" rx="6" ry="${r + 1}" fill="#1B2A22"/>
<circle cx="46" cy="53" r="2" fill="#fff"/><circle cx="78" cy="53" r="2" fill="#fff"/><circle cx="34" cy="70" r="6" fill="#F08A5D" opacity=".45"/><circle cx="86" cy="70" r="6" fill="#F08A5D" opacity=".45"/>
<path d="${MOUTH[m]}" stroke="#1B2A22" stroke-width="4" stroke-linecap="round" fill="${m === "panic" ? "#1B2A22" : "none"}"/>${m === "panic" || m === "worry" ? sweat : ""}</svg>`;
}
function kid(m) {
  const eyes = m === "relief" ? '<path d="M41 56q6-7 12 0M67 56q6-7 12 0" stroke="#1B2A22" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    : `<circle cx="47" cy="56" r="${m === "panic" ? 6 : 4.5}" fill="#1B2A22"/><circle cx="73" cy="56" r="${m === "panic" ? 6 : 4.5}" fill="#1B2A22"/>`;
  return `<svg viewBox="0 0 120 120" role="img" aria-label="Rohan"><path d="M16 120q4-32 44-32t44 32z" fill="#2E6F57"/><rect x="52" y="74" width="16" height="16" rx="6" fill="#D49A74"/>
<circle cx="60" cy="52" r="27" fill="#E7B48F"/><path d="M32 50q0-28 28-28t28 28q-14-14-28-14t-28 14z" fill="#1B2A22"/>${eyes}
<path d="${MOUTH[m]}" stroke="#1B2A22" stroke-width="3.5" stroke-linecap="round" fill="${m === "panic" ? "#1B2A22" : "none"}" transform="translate(0 -2)"/>${m === "panic" || m === "worry" ? sweat : ""}</svg>`;
}

/* ===== Views ===== */
const VIEWS = {
  home: () => `<section class="hero"><div><p class="eyebrow">Student Budget Tracker</p>
<h1>Month ke end tak <em>paisa bachao</em>, bina stress ke.</h1>
<p class="lead">PocketWise tumhara apna chhota CFO hai: income, kharcha aur goals, sab ek jagah. Na login, na bank link. Bas seedha kaam.</p>
<div class="cta"><a class="btn" href="#dashboard">Open Dashboard</a><button class="btn ghost" data-act="add" type="button">Add Transaction</button></div></div>
<div class="stage" id="stage"><div class="rig"><div class="coin">${Array.from({ length: 10 }, (_, k) => `<i style="--i:${k}"></i>`).join("")}<b>₹</b><b class="bk">₹</b></div>
<span class="chip c1">+₹12,000 Stipend</span><span class="chip c2">−₹860 Canteen</span><span class="chip c3">Goal 68% done</span></div></div></section>
<section class="sec"><h2>A Student's Story</h2><p class="cap">Har hostel student ki yahi kahani hai. Is baar ending badal sakti hai.</p>
<div class="story">${SCENES.map(([m, p, t, d]) => `<article class="scene rv"><div class="art">${kid(m)}<span class="prop" aria-hidden="true">${p}</span></div><p class="day">${t}</p><p>${d}</p></article>`).join("")}</div></section>
<section class="sec"><h2>Features</h2><p class="cap">Zaroori cheezein, bina extra bhaari features ke.</p>
<div class="feats">${FEATS.map(([n, t, d]) => `<article class="feat rv"><b>${n}</b><h3>${t}</h3><p>${d}</p></article>`).join("")}</div></section>
<section class="band rv"><h2>Aaj hi pehla transaction add karo</h2><a class="btn" href="#dashboard">Start Tracking</a></section>`,

  dashboard() {
    const s = sums(), m = moodOf(), used = Math.round((s.me / state.budget) * 100), sv = s.mi - s.me;
    const stat = (cls, lb, n, cap) => `<article class="stat ${cls}"><p class="lb">${lb}</p><p class="n" data-n="${n}">${inr(n)}</p><p class="cap">${cap}</p></article>`;
    return `<div class="page-h"><h1>Dashboard</h1></div>
${state.sample ? '<p class="note">Ye sirf sample preview hai. Apna pehla transaction add karo, sample apne aap hat jayega.</p>' : ""}
<div class="grid"><section class="card hello span12"><div class="mc">${coiny(m)}</div><div><p class="eyebrow">Coiny says</p><p class="say">${SAY[m]}</p></div></section>
${stat("main", "Total Balance", s.bal, "Ab tak ki total income minus kharcha.")}${stat("", "Income This Month", s.mi, "Is mahine kitna aaya.")}
${stat("", "Expenses This Month", s.me, "Is mahine kitna kharch hua.")}${stat("wide", "Saved This Month", sv, "Is mahine ki income minus kharcha.")}
<section class="card c8"><div class="head"><h2>Monthly Overview</h2><ul class="legend" aria-hidden="true"><li><i class="k"></i>Income</li><li><i class="k exp"></i>Expenses</li><li><i class="k lim"></i>Limit</li></ul></div>
<p class="cap">Pichhle 6 mahine ki income aur kharche ka comparison.</p><div id="chart"></div><p class="insight" id="insight"></p></section>
<section class="card c4"><h2>Monthly Limit</h2><p class="cap">Mahine ka maximum kharcha jo tum set karna chahte ho.</p><p class="n" data-n="${state.budget}">${inr(state.budget)}</p>
<div class="meter ${used > 100 ? "bad" : used >= 80 ? "warn" : ""}" id="meter" role="progressbar" aria-label="Budget used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, used)}"><span style="width:${Math.min(100, used)}%"></span></div>
<p class="cap" id="b-note">${s.me <= state.budget ? `${used}% use ho gaya. ${inr(state.budget - s.me)} abhi bacha hai.` : `Limit se ${inr(s.me - state.budget)} zyada kharch ho gaya hai.`}</p>
<form id="limit-form" novalidate><label for="b-in">New limit (₹)</label><div class="row"><input id="b-in" inputmode="numeric" autocomplete="off" placeholder="10000"><button class="btn" type="submit">Save Limit</button></div><p id="b-msg" class="msg" role="status"></p></form></section>
<section class="card c12"><h2>Where Your Money Went</h2><p class="cap">Is mahine ka kharcha category ke hisaab se.</p>${donut()}</section></div>`;
  },

  activity: () => `<div class="page-h"><h1>Activity</h1><p class="cap">Saare transactions ek jagah. Search karo, filter karo, delete karo.</p></div>
<section class="card"><div class="bar"><input id="q" type="search" placeholder="Note ya category search karo" aria-label="Search transactions" value="${esc(query)}">
<div class="tabs2">${[["all", "All"], ["income", "Income"], ["expense", "Expenses"]].map(([f, l]) => `<button type="button" data-f="${f}" class="${filter === f ? "on" : ""}" aria-pressed="${filter === f}">${l}</button>`).join("")}</div></div>
<p class="cap" id="count"></p><ul id="list"></ul></section><p class="foot"><button class="link" data-act="reset" type="button">Reset all data</button></p>`,

  goals() {
    const g = state.goal, bal = Math.max(0, sums().bal), pct = Math.min(100, Math.round((bal / g.target) * 100));
    const act = series().filter((d) => d.inc || d.exp), avg = act.length ? act.reduce((a, d) => a + d.inc - d.exp, 0) / act.length : 0;
    const C = 2 * Math.PI * 52, left = g.target - bal;
    const eta = left <= 0 ? "Mubarak ho! Tumhara goal complete ho gaya." : avg > 0 ? `Is speed se lagbhag ${Math.ceil(left / avg)} mahine mein goal poora hoga.` : "Abhi savings positive nahi hai. Pehle kharcha thoda kam karo.";
    return `<div class="page-h"><h1>Goals</h1><p class="cap">Ek goal chuno aur dekho kitna door ya kitna paas ho.</p></div>
<div class="grid"><section class="card c12 goal"><div class="ring"><svg viewBox="0 0 140 140" role="img" aria-label="Goal progress ${pct}%"><circle class="tr" cx="70" cy="70" r="52"/><circle class="pg" cx="70" cy="70" r="52" transform="rotate(-90 70 70)" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - pct / 100)).toFixed(2)}" style="--c:${C.toFixed(2)}"/></svg><div class="pc">${pct}%</div></div>
<div><div class="hello"><div class="mc">${coiny(pct >= 100 || avg > 0 ? "happy" : "worry")}</div><div><p class="eyebrow">Current Goal</p><p class="say" id="g-name-t">${esc(g.name)}</p></div></div>
<p class="cap" style="margin-top:10px">${inr(bal)} bacha hai, target ${inr(g.target)}.</p><p class="insight">${eta}</p>
<form id="goal-form" novalidate><label for="g-name">Goal name</label><input id="g-name" maxlength="30" value="${esc(g.name)}"><label for="g-amt">Target amount (₹)</label><input id="g-amt" inputmode="numeric" autocomplete="off" value="${g.target / 100}">
<p id="g-msg" class="msg" role="status"></p><button class="btn" type="submit">Save Goal</button></form></div></section>
<section class="card c12"><h2>Money Tips</h2><div class="tips">${TIPS.map(([t, d]) => `<div class="tip"><strong>${t}</strong><span class="muted">${d}</span></div>`).join("")}</div></section></div>`;
  },
};

function donut() {
  const d = byCat(), tot = d.reduce((a, x) => a + x.v, 0);
  if (!tot) return '<p class="cap">Is mahine abhi koi kharcha nahi hua.</p>';
  const C = 2 * Math.PI * 46; let acc = 0;
  const seg = d.map((x) => { const l = (x.v / tot) * C, r = `<circle cx="60" cy="60" r="46" fill="none" stroke="${x.col}" stroke-width="16" stroke-dasharray="${l.toFixed(2)} ${(C - l).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}"/>`; acc += l; return r; }).join("");
  return `<div class="don"><svg viewBox="0 0 120 120" role="img" aria-label="Category-wise expenses"><g transform="rotate(-90 60 60)">${seg}</g><text x="60" y="56" font-size="8" style="fill:var(--mu)">Total</text><text x="60" y="71" font-size="13" font-weight="700">${inr(tot)}</text></svg>
<ul class="lg">${d.map((x) => `<li><i style="background:${x.col}"></i>${x.c}<b>${inr(x.v)} (${Math.round((x.v / tot) * 100)}%)</b></li>`).join("")}</ul></div>`;
}

/* ===== Chart ===== */
const NS = "http://www.w3.org/2000/svg";
function s(tag, a, text) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; return e; }
function niceStep(max) {
  const raw = Math.max(max, 1000) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw);
}
function drawChart() {
  const host = $("#chart"); if (!host) return;
  const data = series(), W = Math.max(220, host.clientWidth || 340), H = 240, L = 46, R = 8, T = 12, B = 28, pw = W - L - R, ph = H - T - B;
  const lim = state.budget / 100, step = niceStep(Math.max(lim, ...data.map((d) => Math.max(d.inc, d.exp) / 100))), top = step * 4;
  const y = (r) => T + ph - (r / top) * ph;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": "Last 6 months chart. " + data.map((d) => `${d.label}: income ${inr(d.inc)}, expenses ${inr(d.exp)}`).join(". ") });
  for (let i = 0; i <= 4; i++) svg.append(s("line", { x1: L, x2: W - R, y1: y(step * i), y2: y(step * i), class: "grid-l" }), s("text", { x: L - 8, y: y(step * i) + 4, class: "ax", "text-anchor": "end" }, short(step * i)));
  const band = pw / data.length, bw = Math.min(24, (band - 12) / 2);
  data.forEach((d, i) => {
    const cx = L + band * i + band / 2;
    if (i === data.length - 1) svg.append(s("rect", { x: cx - band / 2 + 2, y: T, width: band - 4, height: ph, rx: 8, class: "now" }));
    [["inc", d.inc, cx - bw - 1.5, "Income"], ["exp", d.exp, cx + 1.5, "Expenses"]].forEach(([k, v, x, name]) => {
      if (!v) return;
      const h = Math.max(2, (v / 100 / top) * ph), bar = s("rect", { x, y: T + ph - h, width: bw, height: h, rx: 3, class: "g bar-" + k, style: `--d:${i}` });
      bar.append(s("title", {}, `${d.label} ${name}: ${inr(v)}`)); svg.append(bar);
    });
    svg.append(s("text", { x: cx, y: H - 8, class: "ax", "text-anchor": "middle" }, d.label));
  });
  svg.append(s("line", { x1: L, x2: W - R, y1: y(lim), y2: y(lim), class: "limit" }));
  host.replaceChildren(svg);
  $("#insight").textContent = insight(data[5].exp, data[4].exp);
}

/* ===== Router and page effects ===== */
function countUp() {
  $$("[data-n]").forEach((el) => {
    const to = +el.dataset.n;
    if (RM || !to) { el.textContent = inr(to); return; }
    const t0 = performance.now(); el.textContent = inr(0);
    (function f(t) {
      if (!el.isConnected) return;
      const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3);
      el.textContent = k < 1 ? inr(Math.round((to * e) / 100) * 100) : inr(to);
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  });
}
const io = "IntersectionObserver" in window && !RM ? new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: 0.15 }) : null;
function tilt() {
  const st = $("#stage"); if (!st || RM) return;
  const set = (x, y) => { st.style.setProperty("--ry", x * 26 + "deg"); st.style.setProperty("--rx", -y * 26 + "deg"); };
  st.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = st.getBoundingClientRect(); set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
  st.addEventListener("pointerleave", () => set(-0.46, -0.3));
}
function refreshList() {
  const ul = $("#list"); if (!ul) return;
  const q = query.trim().toLowerCase();
  const rows = state.tx.filter((t) => (filter === "all" || t.kind === filter) && (!q || t.note.toLowerCase().includes(q) || t.cat.toLowerCase().includes(q)))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.t - a.t));
  $("#count").textContent = `${rows.length} entries`;
  ul.innerHTML = rows.length ? rows.slice(0, 100).map((t) => `<li><i style="background:${t.kind === "income" ? "var(--mint)" : COLORS[CATS.expense.indexOf(t.cat)]}"></i><div class="info"><strong>${esc(t.note || t.cat)}</strong><span class="muted">${esc(t.cat)}, ${fmtDate(t.date)}</span></div>
<span class="amt ${t.kind}">${t.kind === "income" ? "+" : "−"}${inr(t.amt)}</span><button class="icon" type="button" data-act="del" data-id="${esc(t.id)}" aria-label="Delete ${esc(t.note || t.cat)}">Delete</button></li>`).join("")
    : `<li class="cap">${state.tx.length ? "Koi match nahi mila." : "Abhi koi transaction nahi hai. Pehla transaction add karke shuru karo."}</li>`;
}
function route(anim = true) {
  const h = location.hash.slice(1); cur = PAGES.some((p) => p[0] === h) ? h : "home";
  const v = $("#view"); v.innerHTML = VIEWS[cur]();
  if (anim) { v.classList.remove("enter"); void v.offsetWidth; v.classList.add("enter"); scrollTo(0, 0); }
  document.title = cur === "home" ? "PocketWise | Student Budget Tracker" : PAGES.find((p) => p[0] === cur)[1] + " | PocketWise";
  $$("[data-p]").forEach((a) => (a.dataset.p === cur ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  countUp(); drawChart(); refreshList(); tilt();
  $$(".rv").forEach((x) => (io ? io.observe(x) : x.classList.add("in")));
}

/* ===== Dialogs, toast, forms ===== */
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); }
function say(sel, text, ok) { const m = $(sel); m.textContent = text; m.className = "msg " + (ok ? "ok" : "err"); }
function ask(msg, onYes) {
  const d = $("#confirm");
  if (!d.showModal) { if (confirm(msg)) onYes(); return; }
  $("#confirm-msg").textContent = msg; d.returnValue = ""; d.onclose = () => { if (d.returnValue === "yes") onYes(); }; d.showModal();
}
function fillCats(kind) { $("#category").replaceChildren(...CATS[kind].map((c) => { const o = document.createElement("option"); o.value = o.textContent = c; return o; })); }
function openAdd() {
  $("#add-form").reset(); fillCats("expense"); $("#date").value = today; $("#date").max = today; $("#form-msg").textContent = "";
  $("#add").showModal(); $("#amount").focus();
}
const FORMS = {
  "add-form"() {
    const fail = (m) => say("#form-msg", m, false), kind = $('input[name="kind"]:checked').value, raw = $("#amount").value.replace(/[₹,\s]/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return fail("Amount number mein daalo, jaise 250 ya 99.50.");
    const amt = Math.round(parseFloat(raw) * 100);
    if (amt <= 0 || amt > MAXP) return fail("Amount 0 se zyada aur ₹10,00,000 tak hona chahiye.");
    const cat = $("#category").value; if (!CATS[kind].includes(cat)) return fail("Category chuno.");
    const note = $("#note").value.trim().replace(/\s+/g, " "); if (note.length > 60) return fail("Note 60 characters se chhota rakho.");
    const date = $("#date").value; if (!validDate(date) || date > today) return fail("Aaj ya usse pehle ki date chuno.");
    if (state.sample) { state.tx = []; state.sample = false; }
    state.tx.push({ id: "t" + Date.now() + Math.random().toString(36).slice(2, 6), kind, cat, note, amt, date, t: Date.now() });
    save(); $("#add").close(); route(false); toast("Transaction add ho gaya.");
  },
  "limit-form"() {
    const v = $("#b-in").value.replace(/[₹,\s]/g, "");
    if (!/^\d+$/.test(v) || +v < 1 || +v * 100 > MAXP) return say("#b-msg", "1 se 10,00,000 ke beech ka poora number daalo.", false);
    state.budget = +v * 100; save(); route(false); say("#b-msg", "Limit save ho gayi.", true);
  },
  "goal-form"() {
    const n = $("#g-name").value.trim().replace(/\s+/g, " "), v = $("#g-amt").value.replace(/[₹,\s]/g, "");
    if (!n || n.length > 30) return say("#g-msg", "Goal ka naam 1 se 30 characters ka rakho.", false);
    if (!/^\d+$/.test(v) || +v < 1 || +v * 100 > MAXP) return say("#g-msg", "1 se 10,00,000 ke beech ka poora number daalo.", false);
    state.goal = { name: n, target: +v * 100 }; save(); route(false); say("#g-msg", "Goal save ho gaya.", true);
  },
};
document.addEventListener("submit", (e) => { const h = FORMS[e.target.id]; if (h) { e.preventDefault(); h(); } });
document.addEventListener("input", (e) => { if (e.target.id === "q") { query = e.target.value; refreshList(); } });
document.addEventListener("change", (e) => { if (e.target.name === "kind") fillCats(e.target.value); });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act],[data-f]"); if (!b) return;
  if (b.dataset.f) { filter = b.dataset.f; $$("[data-f]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); refreshList(); return; }
  const a = b.dataset.act;
  if (a === "add") openAdd();
  else if (a === "close") $("#add").close();
  else if (a === "del") { const t = state.tx.find((x) => x.id === b.dataset.id); if (t) ask(`Ye ${t.kind} (${inr(t.amt)}) delete karna hai? Ye wapas nahi aayega.`, () => { state.tx = state.tx.filter((x) => x.id !== t.id); save(); refreshList(); toast("Transaction delete ho gaya."); }); }
  else if (a === "reset") ask("Saare transactions delete karke limit aur goal reset karne hain? Ye wapas nahi aayega.", () => { state = { budget: DEF_BUDGET, goal: { ...DEF_GOAL }, tx: [], sample: false }; save(); route(false); });
});

/* ===== Start ===== */
$("#nav").innerHTML = PAGES.map(([k, l]) => `<a href="#${k}" data-p="${k}">${l}</a>`).join("");
$("#tabs").innerHTML = PAGES.map(([k, l, p]) => `<a href="#${k}" data-p="${k}">${ic(p)}${l}</a>`).join("");
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawChart, 120); });
addEventListener("hashchange", () => route());
route();
