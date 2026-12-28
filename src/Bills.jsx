import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy, limit, doc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export const CAFE_NAME = "My Cafe";   // change to your cafe's name
export const TAX_PERCENT = 0;         // e.g. 5 for 5% GST
export const fmt = (n) => "₹" + Number(n).toFixed(2).replace(/\.00$/, "");
const when = (o) => (o.createdAt?.toDate ? o.createdAt.toDate() : new Date());

export function Bill({ order, onClose }) {
  const [o, setO] = useState(order);
  const code = o.id.slice(-5).toUpperCase();

  const pay = async (mode) => {
    await updateDoc(doc(db, "orders", o.id), { status: "paid", paymentMode: mode, paidAt: new Date() });
    setO({ ...o, status: "paid", paymentMode: mode });
  };

  const text = `${CAFE_NAME} - Bill #${code}\n` +
    o.items.map((i) => `${i.name} x${i.qty} = ${fmt(i.price * i.qty)}`).join("\n") +
    (o.tax > 0 ? `\nTax: ${fmt(o.tax)}` : "") + `\nTotal: ${fmt(o.total)}`;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl shadow p-5 space-y-3">
        <div className="text-center">
          <div className="text-xl font-bold">{CAFE_NAME}</div>
          <div className="text-xs text-stone-500">Bill #{code} · {when(o).toLocaleString()}</div>
          {o.table && <div className="text-sm">Table: {o.table}</div>}
        </div>
        <hr />
        {o.items.map((i) => (
          <div key={i.id} className="flex justify-between text-sm">
            <span>{i.name} × {i.qty}</span><span>{fmt(i.price * i.qty)}</span>
          </div>
        ))}
        <hr />
        <div className="flex justify-between text-sm"><span>Subtotal</span><span>{fmt(o.subtotal)}</span></div>
        {o.tax > 0 && <div className="flex justify-between text-sm"><span>Tax ({o.taxPercent}%)</span><span>{fmt(o.tax)}</span></div>}
        <div className="flex justify-between font-bold text-lg"><span>Total</span><span>{fmt(o.total)}</span></div>
        <div className="text-center text-sm">{o.status === "paid" ? `✅ Paid (${o.paymentMode})` : "⏳ Unpaid"}</div>
      </div>
      <div className="no-print space-y-2">
        {o.status !== "paid" && (
          <div className="flex gap-2">
            {["Cash", "UPI", "Card"].map((m) => (
              <button key={m} onClick={() => pay(m)} className="flex-1 bg-green-700 text-white rounded-xl p-3 text-sm">Paid: {m}</button>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="flex-1 border rounded-xl p-3 bg-white">🖨 Print</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"
            className="flex-1 border rounded-xl p-3 bg-white text-center">WhatsApp</a>
        </div>
        <button onClick={onClose} className="w-full p-3 text-stone-600">← Back</button>
      </div>
    </div>
  );
}

export default function Bills({ role }) {
  const [orders, setOrders] = useState([]);
  const [sel, setSel] = useState(null);

  useEffect(() => onSnapshot(
    query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(50)),
    (s) => setOrders(s.docs.map((d) => ({ id: d.id, ...d.data() })))
  ), []);

  if (sel) return <Bill order={sel} onClose={() => setSel(null)} />;

  const today = new Date().toDateString();
  const todayTotal = orders
    .filter((o) => o.status === "paid" && when(o).toDateString() === today)
    .reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-3">
      {role === "owner" && (
        <div className="bg-amber-800 text-white rounded-2xl p-4">
          <div className="text-sm opacity-80">Today's paid sales</div>
          <div className="text-2xl font-bold">{fmt(todayTotal)}</div>
        </div>
      )}
      {orders.map((o) => (
        <button key={o.id} onClick={() => setSel(o)}
          className="w-full bg-white rounded-2xl shadow-sm p-4 flex justify-between items-center text-left">
          <div>
            <div className="font-semibold">#{o.id.slice(-5).toUpperCase()} {o.table && `· ${o.table}`}</div>
            <div className="text-xs text-stone-500">{when(o).toLocaleString()}</div>
          </div>
          <div className="text-right">
            <div className="font-bold">{fmt(o.total)}</div>
            <div className="text-xs">{o.status === "paid" ? "✅ Paid" : "⏳ Unpaid"}</div>
          </div>
        </button>
      ))}
    </div>
  );
}