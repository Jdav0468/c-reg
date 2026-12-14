function billsView() {
  const bills = el("section", { class: "card" }, [el("h2", { style: "margin:0 0 8px;font-family:Georgia,serif;font-weight:500" }, ["Bills"])]);
  (book.bills || []).forEach((bill) => {
    bills.append(el("div", { class: "bill" }, [
      el("div", {}, [
        el("strong", {}, [bill.name]),
        el("div", { class: "muted" }, ["Due day " + bill.dueDay + (bill.autopay ? " \u00b7 Autopay" : "")])
      ]),
      el("div", {}, [bill.amount == null ? "Varies" : money(bill.amount)])
    ]));
  });
  const accounts = el("section", { class: "card", style: "margin-top:12px" }, [el("h2", { style: "margin:0 0 8px;font-family:Georgia,serif;font-weight:500" }, ["Cards and loans"])]);
  (book.accounts || []).forEach((account) => {
    const extra = [account.kind === "loan" ? "Loan" : "Card"];
    if (account.rate != null) extra.push(account.rate + "%");
    if (account.lender) extra.push(account.lender);
    accounts.append(el("div", { class: "bill" }, [
      el("div", {}, [el("strong", {}, [account.name]), el("div", { class: "muted" }, [extra.join(" \u00b7 ")])]),
      el("div", { class: "num" }, [money(account.balance)])
    ]));
  });
  return el("div", {}, [bills, accounts]);
}
async function addLine(draft) {
  const payeeName = draft.payee.trim();
  const outCents = dollarsToCents(draft.payment);
  const inCents = dollarsToCents(draft.deposit);
  if (!payeeName || !draft.date || outCents == null || inCents == null || (outCents === 0 && inCents === 0)) {
    status = "Enter a payee and a payment or a deposit.";
    paint();
    return;
  }
  busy = true;
  status = "Saving\u2026";
  paint();
  const line = { id: uid(), lineDate: draft.date, payee: payeeName, checkNo: draft.check.trim(), outCents, inCents };
  try {
    await loadBook();
    book.lines.push(line);
    await saveBook("Add " + payeeName);
    status = "Saved";
  } catch (error) {
    status = error.status === 409 ? "Someone else just saved. Try that line again." : "Could not save. The line is not in the book.";
  }
  busy = false;
  paint();
}
async function removeLine(id) {
  busy = true;
  status = "Saving\u2026";
  paint();
  try {
    await loadBook();
    book.lines = book.lines.filter((line) => line.id !== id);
    await saveBook("Remove a register line");
    status = "Saved";
  } catch (error) {
    status = "Could not remove that line.";
  }
  busy = false;
  paint();
}
paint();
