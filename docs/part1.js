const OWNER = "Jdav0468";
const REPO = "c-reg-book";
const FILE = "data/book.json";
const TOKEN_KEY = "creg.token";
const $ = (sel, root = document) => root.querySelector(sel);
const app = $("#app");
let token = localStorage.getItem(TOKEN_KEY) || "";
let book = null;
let sha = "";
let tab = "register";
let status = "";
let busy = false;

function money(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return sign + "$" + Math.floor(abs / 100).toLocaleString("en-US") + "." + String(abs % 100).padStart(2, "0");
}
function dollarsToCents(value) {
  const cleaned = String(value || "").replace(/[$,\s]/g, "");
  if (!cleaned) return 0;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}
function prettyDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return months[m - 1] + " " + d + ", " + y;
}
function todayIso() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
function ordered(data) {
  return data.lines.slice().sort((a, b) => a.lineDate.localeCompare(b.lineDate) || a.id.localeCompare(b.id));
}
function withBalances(data) {
  let bal = data.openingCents;
  return ordered(data).map((line) => {
    bal = bal - line.outCents + line.inCents;
    return Object.assign({}, line, { balance: bal });
  });
}
function ending(data) {
  const rows = withBalances(data);
  return rows.length ? rows[rows.length - 1].balance : data.openingCents;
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
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
    else if (value != null) node.setAttribute(key, value);
  });
  (children || []).forEach((child) => {
    if (child == null || child === false) return;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  });
  return node;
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
}
async function saveBook(message) {
  const data = await gh("PUT", "/repos/" + OWNER + "/" + REPO + "/contents/" + FILE, {
    message,
    content: b64(JSON.stringify(book, null, 2) + "\n"),
    sha,
    branch: "main"
  });
  sha = data.content.sha;
}
function paint() {
  app.replaceChildren();
  if (!token) return paintGate();
  if (!book) return paintLoading();
  paintBook();
}
