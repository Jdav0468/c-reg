const OWNER = "Jdav0468";
const REPO = "c-reg-book";
const FILE = "data/book.json";
const TOKEN_KEY = "creg.token";

const $ = (sel, root = document) => root.querySelector(sel);
const app = $("#app");

function money(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return sign + "$" + Math.floor(abs / 100).toLocaleString("en-US") + "." + String(abs % 100).padStart(2, "0");
}
function dollarsToCents(value) {
  const cleaned = String(value || "").replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
function todayIso() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
function monthKey(iso) { return iso && iso.length >= 7 ? iso.slice(0, 7) : ""; }
function shiftMonth(key, delta) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
function dueDate(key, day) {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return key + "-" + String(Math.min(Math.max(day, 1), last)).padStart(2, "0");
}
function shiftDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}
function formatMonth(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
function formatDay(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function formatLong(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
function formatSlash(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return m + "/" + d + "/" + y;
}
function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function unb64(text) {
  const bin = atob(String(text).replace(/\n/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function el(tag, attrs, children) {
  const node = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([key, value]) => {
    if (key === "class") node.className = value;
    else if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
    else if (value != null && value !== false) node.setAttribute(key, value);
  });
  (children || []).forEach((child) => {
    if (child == null || child === false) return;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  });
  return node;
}
function icon(paths) {
  return el("svg", {
    viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round",
    "aria-hidden": "true", html: paths
  });
}
const ICONS = {
  register: '<path d="M3 22h18"/><path d="M6 18V2h12v16"/><path d="M6 10h12"/>',
  bills: '<path d="M4 2h16v20l-4-2-4 2-4-2-4 2z"/><path d="M8 7h8"/><path d="M8 11h8"/>',
  subs: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  repeat: '<path d="M21 12a9 9 0 1 1-2.6-6.3L21 8"/><path d="M21 3v5h-5"/>',
  cards: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  loans: '<path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H8.5a1 1 0 0 0-.8.4L5 11l-5.16.86a1 1 0 0 0-.84.99V16h3"/><circle cx="7.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  spend: '<path d="M21 12a9 9 0 1 1-9-9"/><path d="M21 3v6h-6"/><path d="M21 12A9 9 0 0 0 12 3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
};

const SPEND = [
  ["House", /bank of amer/i],
  ["Utilities", /evergy|spire|water|city of st|optimum|abc disposal|abc trash/i],
  ["Insurance", /american family|aflac|gerber/i],
  ["Vehicles", /associated bank|union bank|nissan|american nat|ubt-|brono|bronco|anderson ford/i],
  ["Credit cards", /discover|chase|citi|american express|\bamex\b|upgrade|capital one/i],
  ["Gas", /phillips|speedy|casey|quick\s?trip|quicktrip|trex|shell|\bgas\b|cenex|qt\b/i],
  ["Groceries", /hy-?vee|price chopper|sam'?s|wal-?mart/i],
  ["Dining", /54th|blue sushi|revl|olive garden|chili|pizza|taco bell|hardee|red lobster|bandana|jake|fogo|trezo|jack stack|domino|schlotz|scholtz|genoe|dancing crab|buffalo wild|popcorn|popculture|cookie|sonic|comfort center|cascone/i],
  ["Amazon", /amazon/i],
  ["Home", /lowe|home depot|menard|home\s*goods|homegoods/i],
  ["Haircuts", /venmo-dana|dana hair|haircut/i],
  ["House cleaning", /sam cleaning|venmo-sam|venmo sam|house cleaning/i],
  ["Personal", /ameliore|kevin|nail|hair|venmo|spa|ulta|stitch|torrid|frazier|lanham|e-?cig|zeffy|planet fit|school|kohl|michael|east hills|north pointe/i],
  ["Cash", /\batm\b|cash/i]
];
const DEBIT = /lowe|hy-?\s?vee|54th|home\s*goods|homegoods|d\s*&\s*g|domino|sam'?s?\s*club|price\s*chopper|super\s*e-?\s*cig|east\s*hills\s*cleaners|phillips|kohl'?s?\b|country\s*cookie|speedy|palm\s*beach|north\s*pointe|kevin|chs\s*theat|door\s*dash|school\s*caf|school\s*cash|schlotz|josten|wal-?\s*mart|mccorkle|sweet\s*dream|casey|taco\s*bell|east\s*ridge\s*car\s*wash|hobby\s*lobby|lanham|ameliore|blue\s*sushi|revl|park\s*omaha|anderson\s*ford/i;
const ACH = /upgrade|discover|aflac|venmo|t-?mobile|spire|city of st\.?\s*joe|citi|chase|ro-?mac|st\.?\s*joe\s*express|bank of america|\bboa\b|optimum|associated bank|union bank|bronco|amazon|american water|evergy|america(?:n)? family|synchrony/i;

function categorize(payee, flow) {
  if (flow === "in") {
    if (/ro-?mac/i.test(payee)) return "Ro-Mac";
    if (/st\.?\s*joe/i.test(payee)) return "St. Joe Express";
    if (/deposit/i.test(payee)) return "Deposits";
    if (/reward|t-mobile/i.test(payee)) return "Rewards";
    return "Other income";
  }
  for (const [label, test] of SPEND) if (test.test(payee)) return label;
  return "Other";
}
function categoryOf(line) {
  if (line.category) return line.category;
  return categorize(line.payee, line.inCents > 0 && !line.outCents ? "in" : "out");
}
function registerNumber(line) {
  if (/venmo/i.test(line.payee)) return "ACH";
  if (line.checkNo) return line.checkNo;
  if (line.outCents > 0 && DEBIT.test(line.payee)) return "Debit";
  if (ACH.test(line.payee)) return "ACH";
  return "";
}
function payeeMatches(payee, match) {
  const hay = (payee || "").toLowerCase();
  return (match || "").toLowerCase().split("|").some((part) => part.trim() && hay.includes(part.trim()));
}

let token = localStorage.getItem(TOKEN_KEY) || "";
let book = null;
let sha = "";
let tab = "register";
let status = "";
let busy = false;
let month = "";
let flow = "all";
let query = "";
let entryOpen = false;
let showCalendar = false;
let showMenu = false;
let confirmDelete = false;
let direction = "out";
let editing = null;
let draft = { date: "", payee: "", amount: "", check: "" };

function linesInOrder(source) {
  return source.lines.slice().sort((a, b) => a.lineDate.localeCompare(b.lineDate) || a.id.localeCompare(b.id));
}
function withBalances(source) {
  let bal = source.openingCents;
  return linesInOrder(source).map((line) => {
    bal = bal - (line.outCents || 0) + (line.inCents || 0);
    return Object.assign({}, line, { balance: bal });
  });
}
function ending(source) {
  const rows = withBalances(source);
  return rows.length ? rows[rows.length - 1].balance : source.openingCents;
}

async function gh(method, path, body) {
  const res = await fetch("https://api.github.com" + path, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || "Could not reach the book");
    error.status = res.status;
    throw error;
  }
  return data;
}
async function loadBook() {
  const data = await gh("GET", "/repos/" + OWNER + "/" + REPO + "/contents/" + FILE + "?ref=main");
  sha = data.sha;
  book = JSON.parse(unb64(data.content));
  if (!Array.isArray(book.lines)) book.lines = [];
  if (!Array.isArray(book.bills)) book.bills = [];
  if (!Array.isArray(book.accounts)) book.accounts = [];
  if (!month) {
    const rows = withBalances(book);
    month = monthKey(rows.length ? rows[rows.length - 1].lineDate : todayIso());
  }
}
async function saveBook(message) {
  const data = await gh("PUT", "/repos/" + OWNER + "/" + REPO + "/contents/" + FILE, {
    message, content: b64(JSON.stringify(book, null, 2) + "\n"), sha, branch: "main"
  });
  sha = data.content.sha;
}

function dueSoon(rows) {
  const key = todayIso().slice(0, 7);
  const today = todayIso();
  const items = [];
  for (const bill of book.bills) {
    const due = dueDate(key, bill.dueDay);
    let paid = false;
    if (bill.fromDay) {
      const start = dueDate(key, bill.fromDay);
      paid = rows.some((row) => row.outCents > 0 && payeeMatches(row.payee, bill.match) && row.lineDate >= start && row.lineDate <= due);
    } else {
      const start = shiftDays(due, -7);
      const end = shiftDays(due, 5);
      paid = rows.some((row) => row.outCents > 0 && payeeMatches(row.payee, bill.match) && row.lineDate >= start && row.lineDate <= end);
    }
    if (paid || today > due) continue;
    items.push({ id: bill.id, name: bill.name, due, amount: bill.amount, payee: bill.name.replace(" — ", " ") });
  }
  items.sort((a, b) => a.due.localeCompare(b.due) || a.name.localeCompare(b.name));
  return items;
}

function paint() {
  app.replaceChildren();
  if (!token) return paintGate();
  if (!book) return paintLoading();
  paintBook();
}

function paintGate() {
  const input = el("input", { class: "field", type: "password", autocomplete: "off", placeholder: "Paste the key" });
  const note = el("p", { class: "note" });
  const form = el("form", { class: "card", onsubmit: (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    token = value;
    note.textContent = "Opening the book…";
    loadBook().then(() => {
      localStorage.setItem(TOKEN_KEY, token);
      status = "";
      paint();
    }).catch(() => {
      token = "";
      note.className = "note bad";
      note.textContent = "That key could not open the book. Use a key for the private c-reg-book repository only.";
    });
  }}, [
    el("p", { class: "muted" }, ["The household check register."]),
    el("label", { class: "muted" }, ["Key"]),
    input,
    el("button", { class: "add-line", type: "submit" }, ["Open the book"]),
    note
  ]);
  input.style.marginTop = "8px";
  app.append(el("main", { class: "shell gate" }, [
    el("h1", {}, ["C-Reg"]),
    form,
    el("ol", {}, [
      el("li", {}, ["On GitHub, open ", el("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener" }, ["this key page"]), "."]),
      el("li", {}, ["Name it C-Reg. Set the expiration to a year. Choose only the repository c-reg-book."]),
      el("li", {}, ["Under repository permissions, set Contents to Read and write. Generate the key."]),
      el("li", {}, ["Paste it above. Do the same paste once on your wife's phone. It stays on that phone."])
    ])
  ]));
}

function paintLoading() {
  app.append(el("main", { class: "shell" }, [el("p", { class: "brand" }, ["C-Reg"]), el("p", {}, ["Opening the book…"])]));
  loadBook().then(() => { status = ""; paint(); }).catch((error) => {
    if (error.status === 401 || error.status === 403) {
      token = "";
      localStorage.removeItem(TOKEN_KEY);
    }
    book = null;
    paintGate();
  });
}

function signOut() {
  localStorage.removeItem(TOKEN_KEY);
  token = "";
  book = null;
  paint();
}
function desktopIcon() {
  const link = location.href.split("#")[0];
  const page = "<!DOCTYPE html><html><head><meta charset='utf-8'><title>C-Reg</title><meta http-equiv='refresh' content='0; url=" + link + "'></head><body><a href='" + link + "'>Open C-Reg</a></body></html>";
  const url = URL.createObjectURL(new Blob([page], { type: "text/html" }));
  const anchor = el("a", { href: url, download: "C-Reg.html" });
  anchor.click();
  URL.revokeObjectURL(url);
}

function paintBook() {
  const rows = withBalances(book);
  const bal = ending(book);
  const asOf = rows.length ? rows[rows.length - 1].lineDate : book.asOf;
  const header = el("header", {}, [
    el("div", { class: "top" }, [
      el("p", { class: "brand" }, ["C-Reg"]),
      el("div", { class: "top-actions" }, [
        el("button", { class: "text-btn" + (showCalendar ? " on" : ""), type: "button", onclick: () => { tab = "register"; showCalendar = !showCalendar; paint(); } }, ["Calendar"]),
        el("button", { class: "text-btn hide-phone", type: "button", onclick: desktopIcon }, ["Desktop icon"]),
        el("button", { class: "text-btn", type: "button", onclick: signOut }, ["Sign out"]),
        menuButton()
      ])
    ])
  ]);
  if (tab === "register") header.append(upcoming(rows));
  if (showCalendar && tab === "register") header.append(calendar(rows));
  const main = el("main", { class: "shell" }, [header, tabs(), body(rows, bal, asOf)]);
  app.append(main);
  if (entryOpen) app.append(lineDialog());
}

function menuButton() {
  const box = el("div", { class: "menu-wrap" }, [
    el("button", { class: "icon-btn", type: "button", "aria-label": "More", onclick: () => { showMenu = !showMenu; paint(); } }, [icon(ICONS.more)])
  ]);
  if (showMenu) {
    box.append(el("div", { class: "menu" }, [
      el("button", { type: "button", onclick: () => { showMenu = false; desktopIcon(); } }, ["Desktop icon"]),
      el("button", { type: "button", onclick: signOut }, ["Sign out"])
    ]));
  }
  return box;
}

function upcoming(rows) {
  const items = dueSoon(rows);
  if (!items.length) return el("div", {});
  const list = el("div", { class: "scroller" });
  items.slice(0, 12).forEach((item) => {
    list.append(el("div", { class: "due" }, [
      el("strong", {}, [item.name]),
      el("p", { class: "when" }, [formatSlash(item.due)]),
      el("div", { class: "amtrow" }, [
        el("p", { class: "amt" }, [item.amount == null ? "Varies" : money(item.amount)]),
        el("button", { class: "mini", type: "button", onclick: () => {
          if (item.amount == null) {
            editing = null;
            direction = "out";
            draft = { date: item.due, payee: item.payee, amount: "", check: "", category: categorize(item.payee, "out") };
            entryOpen = true;
            confirmDelete = false;
            tab = "register";
            paint();
            return;
          }
          addLine({ date: item.due, payee: item.payee, check: "", payment: (item.amount / 100).toFixed(2), deposit: "" });
        } }, [item.amount == null ? "Enter" : "Add"])
      ])
    ]));
  });
  return el("section", { class: "upcoming" }, [
    el("div", { class: "upcoming-head" }, [
      el("h2", {}, ["Upcoming"]),
      el("button", { class: "linkish", type: "button", onclick: () => { tab = "bills"; paint(); } }, ["Bills"])
    ]),
    list
  ]);
}

function calendar(rows) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  const spent = new Set(rows.filter((row) => row.lineDate.startsWith(month) && row.outCents > 0).map((row) => row.lineDate));
  const grid = el("div", { class: "cal-grid" });
  ["S", "M", "T", "W", "T", "F", "S"].forEach((label, index) => grid.append(el("span", { class: "muted" }, [label + (index ? "" : "")])));
  for (let i = 0; i < first; i++) grid.append(el("span", {}, [""]));
  const today = todayIso();
  for (let day = 1; day <= count; day++) {
    const iso = dueDate(month, day);
    grid.append(el("button", {
      type: "button",
      class: (iso === today ? "today" : "") + (spent.has(iso) ? " spent" : ""),
      onclick: () => { query = ""; month = monthKey(iso); paint(); }
    }, [String(day)]));
  }
  return el("section", { class: "calendar" }, [el("p", {}, [formatMonth(month)]), grid]);
}

const TABS = [
  ["register", "Register", "Book", "register"],
  ["bills", "Bills", "Bills", "bills"],
  ["subs", "Subs", "Subs", "subs"],
  ["repeat", "Repeat", "Repeat", "repeat"],
  ["cards", "Cards", "Cards", "cards"],
  ["loans", "Loans", "Loans", "loans"],
  ["spend", "Spend", "Spend", "spend"]
];
function tabs() {
  return el("nav", { class: "tabs", "aria-label": "Sections" }, TABS.map(([id, label, short, glyph]) => el("button", {
    class: "tab" + (tab === id ? " on" : ""),
    type: "button",
    onclick: () => { tab = id; showMenu = false; paint(); }
  }, [
    icon(ICONS[glyph]),
    el("span", { class: "hide-phone" }, [label]),
    el("span", { class: "phone-only" }, [short])
  ])));
}

function body(rows, bal, asOf) {
  if (tab === "register") return registerView(rows, bal, asOf);
  if (tab === "bills") return billList();
  if (tab === "cards") return accountList("card", "Cards");
  if (tab === "loans") return accountList("loan", "Loans");
  if (tab === "spend") return spendView(rows);
  return el("section", { class: "panel" }, [el("p", { class: "muted" }, ["Nothing is listed here yet."])]);
}

function registerView(rows, bal, asOf) {
  const bounds = rows.reduce((acc, row) => {
    const key = monthKey(row.lineDate);
    if (!acc.first || key < acc.first) acc.first = key;
    if (!acc.last || key > acc.last) acc.last = key;
    return acc;
  }, { first: month, last: month });
  const box = el("section", {});
  box.append(entryForm());
  const monthbar = el("div", { class: "monthbar" }, [
    el("div", { class: "month-nav" }, [
      el("button", { class: "chev", type: "button", "aria-label": "Previous month", disabled: query || month <= bounds.first ? "true" : null, onclick: () => { month = shiftMonth(month, -1); paint(); } }, [icon(ICONS.left)]),
      el("p", { class: "month-label" }, [query.trim() ? "All dates" : formatMonth(month)]),
      el("button", { class: "chev", type: "button", "aria-label": "Next month", disabled: query || month >= bounds.last ? "true" : null, onclick: () => { month = shiftMonth(month, 1); paint(); } }, [icon(ICONS.right)])
    ])
  ]);
  box.append(monthbar);
  box.append(el("p", { class: "balance" + (bal < 0 ? " neg" : "") }, [money(bal)]));
  box.append(el("p", { class: "asof" }, [formatLong(asOf)]));
  const search = el("input", { class: "field", placeholder: "Search", "aria-label": "Search the register", value: query });
  search.addEventListener("input", () => { query = search.value; fillRows(rows); });
  box.append(el("div", { class: "search-wrap" }, [icon(ICONS.search), search]));
  const pills = el("div", { class: "pills" });
  [["all", "All"], ["out", "Out"], ["in", "In"], ["checks", "Checks"], ["debit", "Debit"], ["ach", "ACH"]].forEach(([id, label]) => {
    pills.append(el("button", { class: "pill" + (flow === id ? " on" : ""), type: "button", onclick: () => { flow = id; paint(); } }, [label]));
  });
  box.append(pills);
  box.append(el("div", { id: "rows" }));
  fillRows(rows, box);
  if (status) box.append(el("p", { class: "note" + (status === "Saved" ? "" : " bad") }, [status]));
  return box;
}

function visibleRows(rows) {
  const needle = query.trim().toLowerCase();
  const list = needle ? rows : rows.filter((row) => row.lineDate.startsWith(month));
  return list.filter((row) => {
    const number = registerNumber(row);
    if (flow === "out" && !(row.outCents > 0)) return false;
    if (flow === "in" && !(row.inCents > 0)) return false;
    if (flow === "checks" && (number === "Debit" || number === "ACH" || !number)) return false;
    if (flow === "debit" && number !== "Debit") return false;
    if (flow === "ach" && number !== "ACH") return false;
    if (!needle) return true;
    return [row.payee, categoryOf(row), row.checkNo, number, row.lineDate].join(" ").toLowerCase().includes(needle);
  }).slice().reverse();
}

function fillRows(rows, root) {
  const host = root ? $("#rows", root) : $("#rows");
  if (!host) return;
  const visible = visibleRows(rows);
  host.replaceChildren();
  if (!visible.length) {
    host.append(el("p", { class: "empty" }, [query.trim() ? "Nothing matches that search." : "No lines in " + formatMonth(month) + "."]));
    return;
  }
  const phone = el("ul", { class: "phone-list" });
  visible.forEach((row) => {
    const number = registerNumber(row);
    phone.append(el("li", {}, [el("button", { type: "button", onclick: () => startEdit(row) }, [
      el("span", { class: "phone-top" }, [
        el("span", { class: "muted num" }, [formatDay(row.lineDate)]),
        el("span", { class: "phone-amt " + (row.outCents > 0 ? "pay" : "dep") }, [row.outCents > 0 ? money(row.outCents) : "+" + money(row.inCents)])
      ]),
      el("span", { class: "phone-name" }, [row.payee || "—"]),
      el("span", { class: "phone-meta" }, [categoryOf(row) + (number ? " · " + (number === "Debit" || number === "ACH" ? number : "#" + number) : "") + " · " + money(row.balance)])
    ])]));
  });
  const table = el("table", { class: "register wide" }, [
    el("thead", {}, [el("tr", {}, ["Date", "#", "Description", "Category", "Withdrawal", "Deposit", "Balance"].map((label, index) => el("th", { class: index >= 4 ? "right" : "" }, [label])))])
  ]);
  const body = el("tbody", {});
  visible.forEach((row) => {
    body.append(el("tr", { tabindex: "0", onclick: () => startEdit(row) }, [
      el("td", { class: "muted num" }, [formatDay(row.lineDate)]),
      el("td", { class: "muted num" }, [registerNumber(row)]),
      el("td", { class: "desc" }, [row.payee || "—"]),
      el("td", { class: "muted" }, [categoryOf(row)]),
      el("td", { class: "right num pay" }, [row.outCents > 0 ? money(row.outCents) : ""]),
      el("td", { class: "right num dep" }, [row.inCents > 0 ? money(row.inCents) : ""]),
      el("td", { class: "right num" + (row.balance < 0 ? " neg" : "") }, [money(row.balance)])
    ]));
  });
  table.append(body);
  host.append(phone, table);
}

function startEdit(row) {
  editing = row.id;
  direction = row.inCents > 0 && !row.outCents ? "in" : "out";
  draft = {
    date: row.lineDate,
    payee: row.payee,
    amount: ((direction === "in" ? row.inCents : row.outCents) / 100).toFixed(2),
    check: row.checkNo || "",
    category: row.category || categoryOf(row)
  };
  entryOpen = true;
  confirmDelete = false;
  tab = "register";
  paint();
}

function closeLine() {
  if (busy) return;
  entryOpen = false;
  editing = null;
  confirmDelete = false;
  paint();
}

function categoryChoices() {
  const names = new Set(SPEND.map((item) => item[0]));
  ["Other", "Ro-Mac", "St. Joe Express", "Deposits", "Rewards", "Other income"].forEach((name) => names.add(name));
  (book.lines || []).forEach((line) => { if (line.category) names.add(line.category); });
  return [...names].sort((a, b) => a.localeCompare(b));
}

function chosenCategory(payee, flowName, category) {
  const trimmed = (category || "").trim();
  if (!trimmed) return "";
  if (trimmed.toLowerCase() === categorize(payee, flowName).toLowerCase()) return "";
  return trimmed;
}

function lineDialog() {
  const amount = el("input", { class: "field", inputmode: "decimal", placeholder: "0.00", value: draft.amount, required: "true" });
  const payee = el("input", { class: "field", placeholder: "Who was it?", value: draft.payee, required: "true" });
  const date = el("input", { class: "field", type: "date", value: draft.date || todayIso(), required: "true" });
  const check = el("input", { class: "field", placeholder: "Debit, ACH, or a check number", value: draft.check });
  const category = el("input", { class: "field", list: "categories", value: draft.category || "" });
  const list = el("datalist", { id: "categories" }, categoryChoices().map((name) => el("option", { value: name })));
  function read() {
    return {
      date: date.value,
      payee: payee.value,
      check: check.value,
      category: category.value,
      amount: amount.value,
      payment: direction === "out" ? amount.value : "",
      deposit: direction === "in" ? amount.value : ""
    };
  }
  const form = el("form", { onsubmit: (event) => {
    event.preventDefault();
    const payload = read();
    if (editing) saveEdit(payload);
    else addLine(payload);
  }});
  form.append(el("div", { class: "split" }, [
    el("button", { type: "button", class: direction === "out" ? "on-out" : "", onclick: () => { draft = Object.assign(read(), { amount: amount.value, category: category.value }); direction = "out"; paint(); } }, ["Withdrawal"]),
    el("button", { type: "button", class: direction === "in" ? "on-in" : "", onclick: () => { draft = Object.assign(read(), { amount: amount.value, category: category.value }); direction = "in"; paint(); } }, ["Deposit"])
  ]));
  form.append(
    el("label", {}, [el("span", {}, ["Date"]), date]),
    el("label", {}, [el("span", {}, ["Amount"]), amount]),
    el("label", {}, [el("span", {}, ["Description"]), payee]),
    el("label", {}, [el("span", {}, ["Number"]), check]),
    el("label", {}, [el("span", {}, ["Category"]), category]),
    list
  );
  form.append(el("button", { class: "add-line", type: "submit" }, [busy ? "Saving…" : editing ? "Save" : "Add"]));
  if (editing && confirmDelete) {
    form.append(el("p", { class: "note" }, ["Delete " + draft.payee + "?"]));
    form.append(el("div", { class: "entry-row" }, [
      el("button", { class: "add-line grow", type: "button", style: "background:var(--clay)", onclick: () => removeLine(editing) }, ["Delete"]),
      el("button", { class: "text-btn", type: "button", onclick: () => { confirmDelete = false; draft = read(); paint(); } }, ["Keep"])
    ]));
  } else if (editing) {
    form.append(el("button", { class: "danger", type: "button", onclick: () => { confirmDelete = true; draft = read(); paint(); } }, ["Delete"]));
  }
  if (status && status !== "Saving…" && status !== "Saved") form.append(el("p", { class: "note bad" }, [status]));
  const box = el("div", { class: "dialog", role: "dialog", "aria-label": editing ? "Edit line" : "New line" }, [
    el("div", { class: "dialog-head" }, [
      el("h2", {}, [editing ? "Edit line" : "New line"]),
      el("button", { class: "icon-btn", type: "button", "aria-label": "Close", onclick: closeLine }, ["×"])
    ]),
    el("p", { class: "muted" }, ["The book balance updates from this line forward."]),
    form
  ]);
  const shade = el("div", { class: "shade", onclick: (event) => { if (event.target === shade) closeLine(); } }, [box]);
  setTimeout(() => amount.focus(), 0);
  return shade;
}

function entryForm() {
  return el("form", { class: "dock" }, [
    el("button", { class: "add-line", type: "button", onclick: () => {
      editing = null;
      direction = "out";
      confirmDelete = false;
      draft = { date: todayIso(), payee: "", amount: "", check: "", category: "" };
      entryOpen = true;
      status = "";
      paint();
    } }, ["Add a line"])
  ]);
}

function billList() {
  const list = el("section", { class: "panel" }, [el("h2", { class: "brand" }, ["Bills"])]);
  book.bills.forEach((bill) => {
    list.append(el("div", { class: "bill-row" }, [
      el("div", {}, [el("strong", {}, [bill.name]), el("div", { class: "muted" }, ["Due day " + bill.dueDay + (bill.autopay ? " · Autopay" : "")])]),
      el("div", { class: "num" }, [bill.amount == null ? "Varies" : money(bill.amount)])
    ]));
  });
  return list;
}
function accountList(kind, title) {
  const list = el("section", { class: "panel" }, [el("h2", { class: "brand" }, [title])]);
  book.accounts.filter((account) => account.kind === kind).forEach((account) => {
    const extra = [];
    if (account.rate != null) extra.push(account.rate + "%");
    if (account.lender) extra.push(account.lender);
    if (account.limit) extra.push("Limit " + money(account.limit));
    list.append(el("div", { class: "bill-row" }, [
      el("div", {}, [el("strong", {}, [account.name]), extra.length ? el("div", { class: "muted" }, [extra.join(" · ")]) : null]),
      el("div", { class: "num" }, [money(account.balance)])
    ]));
  });
  return list;
}
function spendView(rows) {
  const totals = new Map();
  rows.filter((row) => row.lineDate.startsWith(month) && row.outCents > 0).forEach((row) => {
    const name = categoryOf(row);
    totals.set(name, (totals.get(name) || 0) + row.outCents);
  });
  const list = el("section", { class: "panel" }, [el("h2", { class: "brand" }, ["Spend · " + formatMonth(month)])]);
  [...totals.entries()].sort((a, b) => b[1] - a[1]).forEach(([name, cents]) => {
    list.append(el("div", { class: "bill-row" }, [el("strong", {}, [name]), el("div", { class: "num pay" }, [money(cents)])]));
  });
  if (!totals.size) list.append(el("p", { class: "muted" }, ["No spending in this month."]));
  return list;
}

async function addLine(draftLine) {
  draft.date = draftLine.date;
  draft.payee = draftLine.payee;
  draft.check = draftLine.check || "";
  draft.category = draftLine.category || "";
  draft.amount = direction === "in" ? draftLine.deposit : draftLine.payment;
  const payeeName = draftLine.payee.trim();
  const outCents = dollarsToCents(draftLine.payment) || 0;
  const inCents = dollarsToCents(draftLine.deposit) || 0;
  if (!payeeName || !draftLine.date || (draftLine.payment && dollarsToCents(draftLine.payment) == null) || (draftLine.deposit && dollarsToCents(draftLine.deposit) == null) || (outCents === 0 && inCents === 0)) {
    status = "Enter who it was and an amount like 42.50.";
    paint();
    return;
  }
  busy = true;
  status = "Saving…";
  paint();
  try {
    await loadBook();
    book.lines.push({
      id: uid(),
      lineDate: draftLine.date,
      payee: payeeName,
      checkNo: (draftLine.check || "").trim(),
      outCents,
      inCents,
      category: chosenCategory(payeeName, direction, draftLine.category)
    });
    await saveBook("Add " + payeeName);
    status = "Saved";
    entryOpen = false;
    month = monthKey(draftLine.date);
  } catch (error) {
    status = error.status === 409 ? "Someone else just saved. Try that line again." : "Could not save. The line is not in the book.";
  }
  busy = false;
  paint();
}
async function saveEdit(draftLine) {
  draft.date = draftLine.date;
  draft.payee = draftLine.payee;
  draft.check = draftLine.check || "";
  draft.category = draftLine.category || "";
  draft.amount = direction === "in" ? draftLine.deposit : draftLine.payment;
  const payeeName = draftLine.payee.trim();
  const outCents = dollarsToCents(draftLine.payment) || 0;
  const inCents = dollarsToCents(draftLine.deposit) || 0;
  if (!payeeName || !draftLine.date || (outCents === 0 && inCents === 0)) {
    status = "Enter who it was and an amount like 42.50.";
    paint();
    return;
  }
  const id = editing;
  busy = true;
  status = "Saving…";
  paint();
  try {
    await loadBook();
    const line = book.lines.find((item) => item.id === id);
    if (!line) throw new Error("missing");
    line.lineDate = draftLine.date;
    line.payee = payeeName;
    line.checkNo = (draftLine.check || "").trim();
    line.outCents = outCents;
    line.inCents = inCents;
    const category = chosenCategory(payeeName, direction, draftLine.category);
    if (category) line.category = category;
    else delete line.category;
    await saveBook("Update " + payeeName);
    status = "Saved";
    entryOpen = false;
    editing = null;
    month = monthKey(draftLine.date);
  } catch (error) {
    status = "Could not save that change.";
  }
  busy = false;
  paint();
}
async function removeLine(id) {
  busy = true;
  status = "Saving…";
  paint();
  try {
    await loadBook();
    book.lines = book.lines.filter((line) => line.id !== id);
    await saveBook("Remove a register line");
    status = "Saved";
    entryOpen = false;
    editing = null;
  } catch (error) {
    status = "Could not remove that line.";
  }
  busy = false;
  paint();
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && entryOpen) closeLine();
});

paint();
