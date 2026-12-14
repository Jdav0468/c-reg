function paintGate() {
  const input = el("input", { type: "password", autocomplete: "off", placeholder: "Paste the key" });
  const note = el("p", { class: "status muted" });
  const form = el("form", { class: "card", onsubmit: (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    token = value;
    note.textContent = "Opening the book\u2026";
    loadBook().then(() => {
      localStorage.setItem(TOKEN_KEY, token);
      status = "";
      paint();
    }).catch(() => {
      token = "";
      note.textContent = "That key could not open the book. Use a key for the private c-reg-book repository only.";
    });
  }}, [
    el("p", { class: "muted" }, ["The household check register."]),
    el("label", { class: "muted" }, ["Key"]),
    input,
    el("button", { class: "go", type: "submit", style: "margin-top:12px" }, ["Open the book"]),
    note
  ]);
  input.style.marginTop = "8px";
  app.append(el("main", { class: "wrap gate" }, [
    el("h1", {}, ["C-Reg"]),
    form,
    el("ol", { class: "steps muted" }, [
      el("li", {}, ["On GitHub, open ", el("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener" }, ["this key page"]), "."]),
      el("li", {}, ["Name it C-Reg. Set the expiration to a year. Choose only the repository c-reg-book."]),
      el("li", {}, ["Under repository permissions, set Contents to Read and write. Generate the key."]),
      el("li", {}, ["Paste it above. Do the same paste once on your wife's phone. It stays on that phone."])
    ])
  ]));
}
function paintLoading() {
  app.append(el("main", { class: "wrap" }, [el("p", {}, ["Opening the book\u2026"])]));
  loadBook().then(() => { status = ""; paint(); }).catch((error) => {
    if (error.status === 401) {
      token = "";
      localStorage.removeItem(TOKEN_KEY);
    }
    status = "Could not open the book.";
    book = null;
    paintGate();
    const note = $(".status");
    if (note) note.textContent = status;
  });
}
function paintBook() {
  const rows = withBalances(book);
  const bal = ending(book);
  app.append(el("main", { class: "wrap" }, [
    el("header", { class: "top" }, [
      el("div", { class: "brand" }, ["C-Reg"]),
      el("nav", {}, [
        el("button", { class: tab === "register" ? "on" : "", type: "button", onclick: () => { tab = "register"; paint(); } }, ["Register"]),
        el("button", { class: tab === "bills" ? "on" : "", type: "button", onclick: () => { tab = "bills"; paint(); } }, ["Bills"]),
        el("button", { class: "ghost", type: "button", onclick: () => { localStorage.removeItem(TOKEN_KEY); token = ""; book = null; paint(); } }, ["Sign out"])
      ])
    ]),
    tab === "bills" ? billsView() : registerView(rows, bal)
  ]));
}
function registerView(rows, bal) {
  const table = el("div", { class: "card" }, [
    el("p", { class: "muted", style: "margin:0" }, ["Checking"]),
    el("p", { class: "balance" + (bal < 0 ? " neg" : "") }, [money(bal)]),
    el("p", { class: "muted status" }, [status || "Brought forward " + money(book.openingCents) + " on " + prettyDate(book.asOf)])
  ]);
  table.append(el("div", { class: "row head" }, ["Date","Payee","Check","Payment","Deposit","Balance",""].map((label) => el("span", {}, [label]))));
  table.append(el("div", { class: "row" }, [
    el("span", { class: "muted" }, [prettyDate(book.asOf)]),
    el("span", {}, ["Balance brought forward"]),
    el("span", {}, [""]), el("span", {}, [""]), el("span", {}, [""]),
    el("span", { class: "num" }, [money(book.openingCents)]),
    el("span", {}, [""])
  ]));
  rows.forEach((line) => {
    table.append(el("div", { class: "row" }, [
      el("span", {}, [prettyDate(line.lineDate)]),
      el("span", {}, [line.payee]),
      el("span", {}, [line.checkNo || ""]),
      el("span", { class: "num pay" }, [line.outCents ? money(line.outCents) : ""]),
      el("span", { class: "num dep" }, [line.inCents ? money(line.inCents) : ""]),
      el("span", { class: "num" + (line.balance < 0 ? " neg" : "") }, [money(line.balance)]),
      el("button", { class: "x", type: "button", "aria-label": "Remove " + line.payee, onclick: () => removeLine(line.id) }, ["\u00d7"])
    ]));
  });
  const date = el("input", { type: "date", value: todayIso(), required: "true" });
  const payee = el("input", { class: "wide", placeholder: "Payee", required: "true" });
  const check = el("input", { placeholder: "Check #" });
  const payment = el("input", { inputmode: "decimal", placeholder: "Payment" });
  const deposit = el("input", { inputmode: "decimal", placeholder: "Deposit" });
  const form = el("form", { class: "add", onsubmit: (event) => {
    event.preventDefault();
    addLine({ date: date.value, payee: payee.value, check: check.value, payment: payment.value, deposit: deposit.value });
  }}, [date, payee, check, payment, deposit, el("button", { class: "go", type: "submit" }, [busy ? "Saving\u2026" : "Add"])]);
  return el("div", {}, [table, form]);
}
