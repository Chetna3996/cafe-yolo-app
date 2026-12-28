import { useEffect, useState } from "react";
import { collection, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";
import { db, auth } from "./firebase";
import { Bill, fmt, TAX_PERCENT } from "./Bills";

export default function Order() {
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({});
  const [table, setTable] = useState("");
  const [cat, setCat] = useState("All");
  const [bill, setBill] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => onSnapshot(collection(db, "menu"), (s) =>
    setMenu(s.docs.map((d) => ({ id: d.id, ...d.data() })))), []);

  const cats = ["All", ...new Set(menu.map((m) => m.category))];
  const shown = menu
    .filter((m) => cat === "All" || m.category === cat)
    .sort((a, b) => a.name.localeCompare(b.name));
  const lines = menu.filter((m) => cart[m.id]).map((m) => ({ id: m.id, name: m.name, price: m.price, qty: cart[m.id] }));
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const tax = Math.round(subtotal * TAX_PERCENT) / 100;

  const change = (id, d) => setCart((c) => {
    const q = (c[id] || 0) + d;
    const n = { ...c };
    if (q <= 0) delete n[id]; else n[id] = q;
    return n;
  });

  const generate = async () => {
    if (!lines.length) return;
    setSaving(true);
    const order = {
      items: lines, table: table.trim(), subtotal, tax, taxPercent: TAX_PERCENT,
      total: subtotal + tax, status: "open",
      createdBy: auth.currentUser.email, createdAt: serverTimestamp(),
    };
    try {
      const ref = await addDoc(collection(db, "orders"), order);
      setBill({ id: ref.id, ...order, createdAt: null });
      setCart({}); setTable("");
    } catch (e) { alert("Could not save: " + e.message); }
    setSaving(false);
  };

  if (bill) return <Bill order={bill} onClose={() => setBill(null)} />;

  return (
    <div className="space-y-4">
      <input className="w-full border rounded-xl p-3 bg-white" placeholder="Table / customer (optional)"
        value={table} onChange={(e) => setTable(e.target.value)} />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {cats.map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={`px-4 py-2 rounded-full whitespace-nowrap text-sm ${cat === c ? "bg-amber-800 text-white" : "bg-white border"}`}>{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {shown.map((m) => (
          <button key={m.id} onClick={() => change(m.id, 1)}
            className="relative bg-white rounded-2xl shadow-sm p-4 text-left active:scale-95 transition">
            {cart[m.id] && <span className="absolute top-2 right-2 bg-amber-800 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">{cart[m.id]}</span>}
            <div className="font-semibold text-stone-800">{m.name}</div>
            <div className="text-amber-800 mt-1">{fmt(m.price)}</div>
          </button>
        ))}
      </div>
      {lines.length > 0 && (
        <>
          <div className="bg-white rounded-2xl shadow-sm p-4 space-y-2">
            <h3 className="font-bold">Current order</h3>
            {lines.map((l) => (
              <div key={l.id} className="flex items-center justify-between">
                <span>{l.name}</span>
                <span className="flex items-center gap-3">
                  <button onClick={() => change(l.id, -1)} className="w-8 h-8 rounded-full border">−</button>
                  {l.qty}
                  <button onClick={() => change(l.id, 1)} className="w-8 h-8 rounded-full border">+</button>
                  <span className="w-16 text-right">{fmt(l.price * l.qty)}</span>
                </span>
              </div>
            ))}
          </div>
          <div className="fixed bottom-16 inset-x-0 max-w-2xl mx-auto px-4">
            <button disabled={saving} onClick={generate}
              className="w-full bg-green-700 text-white rounded-2xl p-4 font-bold shadow-lg disabled:opacity-50">
              Generate Bill · {fmt(subtotal + tax)}
            </button>
          </div>
        </>
      )}
    </div>
  );
}