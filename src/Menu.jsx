import { useEffect, useState } from "react";
import { collection, onSnapshot, addDoc, deleteDoc, updateDoc, doc } from "firebase/firestore";
import { db } from "./firebase";
import { fmt } from "./Bills";

export default function Menu() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ name: "", category: "", price: "" });

  useEffect(() => onSnapshot(collection(db, "menu"), (s) =>
    setItems(s.docs.map((d) => ({ id: d.id, ...d.data() })))), []);

  const add = async () => {
    if (!f.name || !f.price) return;
    await addDoc(collection(db, "menu"), {
      name: f.name.trim(), category: f.category.trim() || "General", price: Number(f.price),
    });
    setF({ name: "", category: "", price: "" });
  };
  const editPrice = async (i) => {
    const p = prompt(`New price for ${i.name}`, i.price);
    if (p === null || p === "" || isNaN(Number(p))) return;
    await updateDoc(doc(db, "menu", i.id), { price: Number(p) });
  };
  const remove = (i) => confirm(`Delete ${i.name}?`) && deleteDoc(doc(db, "menu", i.id));

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl shadow-sm p-4 space-y-2">
        <h3 className="font-bold">Add item</h3>
        <input className="w-full border rounded-xl p-3" placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="w-full border rounded-xl p-3" placeholder="Category (e.g. Coffee)" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} />
        <input className="w-full border rounded-xl p-3" type="number" placeholder="Price ₹" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        <button onClick={add} className="w-full bg-amber-800 text-white rounded-xl p-3 font-semibold">Add</button>
      </div>
      {items.sort((a, b) => a.name.localeCompare(b.name)).map((i) => (
        <div key={i.id} className="bg-white rounded-2xl shadow-sm p-4 flex justify-between items-center">
          <div>
            <div className="font-semibold">{i.name}</div>
            <div className="text-xs text-stone-500">{i.category} · {fmt(i.price)}</div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => editPrice(i)} className="px-3 py-1 border rounded-lg text-sm">Edit price</button>
            <button onClick={() => remove(i)} className="px-3 py-1 border rounded-lg text-sm text-red-600">Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}