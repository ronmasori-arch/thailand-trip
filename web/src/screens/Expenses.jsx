import { useMemo, useState } from "react";
import { num } from "../lib/format.js";
import { netsFor, recordedNets, simplify } from "../lib/money.js";
import { supabase } from "../lib/supabase.js";
import { rate } from "../lib/fx.js";
import { saveRow, toast } from "../lib/edit.js";

const STORE = "thailand-platform-expenses";

function loadExtra() {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "[]");
  } catch {
    return [];
  }
}

export default function Expenses({ trip, refresh }) {
  const [extra, setExtra] = useState(loadExtra);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("THB");
  const [paidBy, setPaidBy] = useState(trip.members[0]?.id || "");
  const [who, setWho] = useState(() => trip.members.map((member) => member.id));
  const [mode, setMode] = useState("equal");
  const [weights, setWeights] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [settled, setSettled] = useState([]);

  function toggle(id) {
    setWho((list) => list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  }

  async function add(event) {
    event.preventDefault();
    const value = Number(amount);
    if (!title.trim() || !Number.isFinite(value) || value <= 0 || !who.length) return;
    const parts = weights.split(",").map((part) => Number(part.trim()));
    let splits;
    if (mode === "exact") {
      if (parts.length !== who.length || Math.abs(parts.reduce((s, n) => s + n, 0) - value) > 0.05) return toast("הסכומים חייבים להסתכם לסך");
      splits = who.map((memberId, index) => ({ memberId, share: parts[index], weight: parts[index] }));
    } else if (mode === "percent") {
      if (parts.length !== who.length || Math.abs(parts.reduce((s, n) => s + n, 0) - 100) > 0.05) return toast("האחוזים חייבים להסתכם ל־100");
      splits = who.map((memberId, index) => ({ memberId, share: Math.round(value * parts[index]) / 100, weight: parts[index] }));
    } else if (mode === "shares") {
      if (parts.length !== who.length || parts.some((n) => !Number.isFinite(n))) return toast("חסרות מנות");
      const totalW = parts.reduce((s, n) => s + n, 0);
      splits = who.map((memberId, index) => ({ memberId, share: Math.round((value * parts[index] / totalW) * 100) / 100, weight: parts[index] }));
    } else {
      const share = Math.round((value / who.length) * 100) / 100;
      splits = who.map((memberId, index) => ({
        memberId,
        share: index === who.length - 1 ? Math.round((value - share * (who.length - 1)) * 100) / 100 : share,
      }));
    }
    const id = crypto.randomUUID();
    const fx = await rate(currency, currency === "THB" ? "ILS" : "THB").catch(() => null);
    const saved = await saveRow("expenses", {
      id,
      trip_id: trip.id,
      paid_by: paidBy,
      title: title.trim(),
      amount: value,
      currency,
      split_mode: mode,
      fx_rate: fx?.rate || null,
      fx_date: fx?.date || null,
      fx_base: currency,
    });
    if (!saved) return;
    for (const split of splits) {
      const row = await saveRow("expense_splits", {
        trip_id: trip.id, expense_id: id, member_id: split.memberId, share_amount: split.share,
      });
      if (!row) return;
    }
    setTitle("");
    setAmount("");
    toast("נשמר");
    refresh?.();
  }
  async function importLocal() {
    if (!supabase || !trip.id) return;
    for (const row of extra) {
      const { error } = await supabase.from("expenses").upsert({
        id: row.id, trip_id: trip.id, title: row.title, amount: row.amount, currency: row.currency, split_mode: "equal",
      });
      if (error) return toast(error.message);
    }
    localStorage.removeItem(STORE);
    setExtra([]);
    toast("יובאו ההוצאות המקומיות");
  }

  const names = Object.fromEntries(trip.members.map((member) => [member.id, member.name]));
  const byCurrency = useMemo(() => {
    const groups = {};
    for (const expense of extra) {
      groups[expense.currency] = groups[expense.currency] || [];
      groups[expense.currency].push(expense);
    }
    return groups;
  }, [extra]);

  const ilsNets = combinedIls(trip, extra, settled);
  return (
    <div className="stack">
      <Balance
        members={trip.members}
        nets={ilsNets}
        onSettle={(row) => {
          setSettled((rows) => [...rows, { ...row, currency: "ILS" }]);
          saveRow("settlements", { trip_id: trip.id, from_member: row.from, to_member: row.to, amount: row.amount, currency: "ILS" });
        }}
      />
      <section className="card">
        <p className="kicker">סיכום שנשמר, 26/11</p>
        <h2>מה שכבר שולם</h2>
        <ul className="plain">
          {trip.money.paid.map((row) => (
            <li key={row.who}><strong>{row.who}</strong> · <bdi className="num">{num(row.ils)}</bdi> ₪</li>
          ))}
        </ul>
        <p className="muted">{trip.money.note}</p>
        <h3>חובות שרשומים</h3>
        <ul className="plain">
          {trip.money.debts.map((row) => (
            <li key={row.text}>{row.text}: <bdi className="num">{num(row.ils)}</bdi> ₪</li>
          ))}
        </ul>
        <p className="muted">{trip.money.debtNote}</p>
      </section>
      <section className="card">
        <h2>תקציב</h2>
        <form className="stack" onSubmit={async (event) => {
          event.preventDefault();
          const total = Number(new FormData(event.currentTarget).get("budget"));
          if (!Number.isFinite(total) || !supabase) return;
          await supabase.from("trips").update({ budget_total: total }).eq("id", trip.id);
        }}>
          <label>סכום<input name="budget" inputMode="decimal" defaultValue={trip.budget_total || ""} /></label>
          <button className="btn" type="submit">שמירה</button>
        </form>
        {trip.budget_total ? <div style={{ height: 12, background: "#123", borderRadius: 8 }}><div style={{ height: "100%", width: `${Math.min(100, (extra.reduce((s, row) => s + Number(row.amount || 0), 0) / Number(trip.budget_total)) * 100)}%`, background: "#ff6a3d" }} /></div> : null}
      </section>
      {extra.length ? <p className="muted">יש הוצאות שנשמרו רק במכשיר הזה. <button type="button" className="btn" onClick={importLocal}>ייבא הוצאות מקומיות</button></p> : null}
      <section className="card">
        <h2>הוצאות</h2>
        {(trip.expenses || []).length ? (
          <ul className="plain">
            {(trip.expenses || []).map((row) => (
              <li key={row.id}>
                {row.title} · <bdi className="num">{num(row.amount)}</bdi> {row.currency}
                <form onSubmit={async (event) => {
                  event.preventDefault();
                  const amount = Number(new FormData(event.currentTarget).get("amount"));
                  if (!Number.isFinite(amount)) return toast("סכום לא תקין");
                  if (await saveRow("expenses", { id: row.id, amount }, { update: true })) { toast("נשמר"); refresh?.(); }
                }}>
                  <input name="amount" inputMode="decimal" defaultValue={row.amount} aria-label="סכום" />
                  <button className="btn" type="submit">עריכה</button>
                </form>
                <button type="button" className="btn" onClick={async () => { if (await removeRow("expenses", row)) { toast("נמחק"); refresh?.(); } }}>מחק</button>
              </li>
            ))}
          </ul>
        ) : <p className="muted">אין הוצאות בחשבון.</p>}
      </section>
      <form className="card stack" onSubmit={add}>
        <h2>הוצאה חדשה</h2>
        <label>על מה<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
        <label>סכום<input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} required /></label>
        <label>מטבע
          <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
            <option value="THB">באט</option>
            <option value="ILS">שקל</option>
          </select>
        </label>
        <label>שילם
          <select value={paidBy} onChange={(event) => setPaidBy(event.target.value)}>
            {trip.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
          </select>
        </label>
        <label>חלוקה
          <select value={mode} onChange={(event) => setMode(event.target.value)}>
            <option value="equal">שווה</option>
            <option value="exact">סכומים</option>
            <option value="percent">אחוזים</option>
            <option value="shares">מנות</option>
          </select>
        </label>
        {mode !== "equal" ? <label>ערכים לפי הסדר, מופרדים בפסיק<input value={weights} onChange={(event) => setWeights(event.target.value)} /></label> : null}
        <fieldset>
          <legend>מתחלק בין</legend>
          {trip.members.map((member) => (
            <label key={member.id} className="check">
              <input type="checkbox" checked={who.includes(member.id)} onChange={() => toggle(member.id)} /> {member.name}
            </label>
          ))}
        </fieldset>
        <button className="btn coral" type="submit">הוספה</button>
      </form>
      {Object.entries(byCurrency).filter(([code]) => code !== "ILS").map(([code, expenses]) => {
        const transfers = simplify(netsFor(trip.members, expenses));
        return (
          <section key={code} className="card">
            <h2>איזון ב{code === "ILS" ? "שקלים" : "באט"}</h2>
            <ul className="plain">
              {expenses.map((expense) => (
                <li key={expense.id}>{expense.title} · <bdi className="num">{num(expense.amount)}</bdi> · שילם {names[expense.paidBy]}</li>
              ))}
            </ul>
            <button type="button" className="btn" onClick={() => setShowAll((v) => !v)}>{showAll ? "הצג מפושט" : "הצג הכול"}</button>
            {showAll ? (
              <ul className="plain">
                {Object.entries(netsFor(trip.members, expenses)).map(([id, value]) => (
                  <li key={id}>{names[id]} · <bdi className="num">{num(value)}</bdi></li>
                ))}
              </ul>
            ) : transfers.length ? (
              <ul className="plain">
                {transfers.map((row) => (
                  <li key={`${row.from}-${row.to}`}>
                    {names[row.from]} מעביר ל{names[row.to]} <bdi className="num">{num(row.amount)}</bdi>
                    <button type="button" className="btn" onClick={() => { setSettled((rows) => [...rows, { ...row, currency: code }]); saveRow("settlements", { trip_id: trip.id, from_member: row.from, to_member: row.to, amount: row.amount, currency: code }); }}>סמן כשולם</button>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">מאוזן.</p>}
          </section>
        );
      })}
    </div>
  );
}

function combinedIls(trip, extra, settled) {
  const nets = recordedNets(trip.members, trip.money?.debts);
  const live = netsFor(trip.members, extra.filter((row) => row.currency === "ILS"));
  for (const [id, value] of Object.entries(live)) nets[id] = (nets[id] || 0) + value;
  for (const row of [...(trip.settlements || []), ...settled].filter((item) => !item.currency || item.currency === "ILS")) {
    const from = row.from_member || row.from;
    const to = row.to_member || row.to;
    if (nets[from] == null || nets[to] == null) continue;
    nets[from] += Number(row.amount) || 0;
    nets[to] -= Number(row.amount) || 0;
  }
  return nets;
}

function Balance({ members, nets, onSettle }) {
  const transfers = simplify(nets);
  return (
    <section className="card">
      <h2>יתרה מחושבת</h2>
      <p className="muted">מחושב מחדש מהחובות השמורים ומההוצאות שנוספו כאן.</p>
      <ul className="plain">
        {members.map((member) => (
          <li key={member.id}>{member.name} · <bdi className="num">{num(nets[member.id] || 0)}</bdi> ₪</li>
        ))}
      </ul>
      {transfers.length ? (
        <ul className="plain">
          {transfers.map((row) => (
            <li key={`${row.from}-${row.to}`}>
              {members.find((member) => member.id === row.from)?.name} מעביר ל{members.find((member) => member.id === row.to)?.name} <bdi className="num">{num(row.amount)}</bdi>
              <button type="button" className="btn" onClick={() => onSettle(row)}>סמן כשולם</button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">מאוזן.</p>}
    </section>
  );
}
