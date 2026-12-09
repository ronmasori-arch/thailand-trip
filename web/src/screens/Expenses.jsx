import { useMemo, useState } from "react";
import { num } from "../lib/format.js";
import { netsFor, simplify } from "../lib/money.js";
import { supabase } from "../lib/supabase.js";
import { rate } from "../lib/fx.js";
import { toast } from "../lib/edit.js";

const STORE = "thailand-platform-expenses";

function loadExtra() {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "[]");
  } catch {
    return [];
  }
}

export default function Expenses({ trip }) {
  const [extra, setExtra] = useState(loadExtra);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("THB");
  const [paidBy, setPaidBy] = useState(trip.members[0]?.id || "");
  const [who, setWho] = useState(() => trip.members.map((member) => member.id));

  function toggle(id) {
    setWho((list) => list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  }

  async function add(event) {
    event.preventDefault();
    const value = Number(amount);
    if (!title.trim() || !Number.isFinite(value) || value <= 0 || !who.length) return;
    const share = Math.round((value / who.length) * 100) / 100;
    const next = [...extra, {
      id: crypto.randomUUID(),
      title: title.trim(),
      amount: value,
      currency,
      paidBy,
      splits: who.map((memberId, index) => ({
        memberId,
        share: index === who.length - 1 ? Math.round((value - share * (who.length - 1)) * 100) / 100 : share,
      })),
    }];
    setExtra(next);
    localStorage.setItem(STORE, JSON.stringify(next));
    setTitle("");
    setAmount("");
    const fx = await rate(currency, currency === "THB" ? "ILS" : "THB").catch(() => null);
    if (supabase && trip.id) {
      await supabase.from("expenses").upsert({
        id: next[next.length - 1].id,
        trip_id: trip.id,
        title: title.trim(),
        amount: value,
        currency,
        split_mode: "equal",
        fx_rate: fx?.rate || null,
        fx_date: fx?.date || null,
        fx_base: currency,
      });
    }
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

  return (
    <div className="stack">
      <section className="card">
        <p className="kicker">עד 26/11</p>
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
      {extra.length ? <button type="button" className="btn" onClick={importLocal}>ייבא הוצאות מקומיות</button> : null}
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
        <fieldset>
          <legend>מתחלק בין</legend>
          {trip.members.map((member) => (
            <label key={member.id} className="check">
              <input type="checkbox" checked={who.includes(member.id)} onChange={() => toggle(member.id)} /> {member.name}
            </label>
          ))}
        </fieldset>
        <button className="btn coral" type="submit">הוספה וחלוקה שווה</button>
      </form>
      {Object.entries(byCurrency).map(([code, expenses]) => {
        const transfers = simplify(netsFor(trip.members, expenses));
        return (
          <section key={code} className="card">
            <h2>איזון ב{code === "ILS" ? "שקלים" : "באט"}</h2>
            <ul className="plain">
              {expenses.map((expense) => (
                <li key={expense.id}>{expense.title} · <bdi className="num">{num(expense.amount)}</bdi> · שילם {names[expense.paidBy]}</li>
              ))}
            </ul>
            {transfers.length ? (
              <ul className="plain">
                {transfers.map((row) => (
                  <li key={`${row.from}-${row.to}`}>{names[row.from]} מעביר ל{names[row.to]} <bdi className="num">{num(row.amount)}</bdi></li>
                ))}
              </ul>
            ) : <p className="muted">מאוזן.</p>}
          </section>
        );
      })}
    </div>
  );
}
