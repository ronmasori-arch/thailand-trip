export function simplify(nets) {
  const debtors = [];
  const creditors = [];
  for (const [id, value] of Object.entries(nets)) {
    const rounded = Math.round(value * 100) / 100;
    if (rounded > 0.009) creditors.push({ id, amount: rounded });
    else if (rounded < -0.009) debtors.push({ id, amount: -rounded });
  }
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);
  const rows = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    rows.push({ from: debtors[i].id, to: creditors[j].id, amount: Math.round(pay * 100) / 100 });
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount < 0.01) i += 1;
    if (creditors[j].amount < 0.01) j += 1;
  }
  return rows;
}

export function recordedNets(members, debts) {
  const nets = Object.fromEntries(members.map((member) => [member.id, 0]));
  const byName = Object.fromEntries(members.map((member) => [member.name, member.id]));
  for (const row of debts || []) {
    const match = String(row.text || "").match(/^(.+?)\s+חייב(?:ת)?\s+ל(.+)$/);
    if (!match) continue;
    const from = byName[match[1].trim()];
    const to = byName[match[2].trim()];
    const amount = Number(row.ils) || 0;
    if (!from || !to) continue;
    nets[from] -= amount;
    nets[to] += amount;
  }
  return nets;
}

export function netsFor(members, expenses) {
  const nets = Object.fromEntries(members.map((member) => [member.id, 0]));
  for (const expense of expenses) {
    if (nets[expense.paidBy] == null) continue;
    nets[expense.paidBy] += Number(expense.amount) || 0;
    for (const split of expense.splits || []) {
      if (nets[split.memberId] == null) continue;
      nets[split.memberId] -= Number(split.share) || 0;
    }
  }
  return nets;
}
