import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import Order from "./Order";
import Bills, { CAFE_NAME } from "./Bills";
import Menu from "./Menu";

function Login() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try { await signInWithEmailAndPassword(auth, email, pw); }
    catch { setErr("Wrong email or password"); }
  };
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl shadow p-6 space-y-4">
        <h1 className="text-2xl font-bold text-amber-900">☕ {CAFE_NAME}</h1>
        <input className="w-full border rounded-xl p-3" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full border rounded-xl p-3" type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="w-full bg-amber-800 text-white rounded-xl p-3 font-semibold">Login</button>
        {err && <p className="text-red-600 text-sm">{err}</p>}
      </form>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("order");

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    setUser(u);
    if (u) {
      const s = await getDoc(doc(db, "users", u.uid));
      setRole(s.exists() ? s.data().role : "staff");
    }
    setLoading(false);
  }), []);

  if (loading) return <p className="p-6">Loading...</p>;
  if (!user) return <Login />;

  const tabs = [["order", "🧾", "Order"], ["bills", "💵", "Bills"], ...(role === "owner" ? [["menu", "☕", "Menu"]] : [])];

  return (
    <div className="max-w-2xl mx-auto min-h-screen pb-36">
      <header className="no-print flex justify-between items-center p-4 bg-amber-900 text-white">
        <div>
          <div className="font-bold">☕ {CAFE_NAME}</div>
          <div className="text-xs opacity-75">{user.email} · {role}</div>
        </div>
        <button onClick={() => signOut(auth)} className="text-sm underline">Logout</button>
      </header>
      <main className="p-4">
        {tab === "order" && <Order />}
        {tab === "bills" && <Bills role={role} />}
        {tab === "menu" && role === "owner" && <Menu />}
      </main>
      <nav className="no-print fixed bottom-0 inset-x-0 max-w-2xl mx-auto bg-white border-t flex">
        {tabs.map(([k, icon, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-1 py-3 text-sm ${tab === k ? "text-amber-900 font-bold" : "text-stone-500"}`}>
            <div className="text-xl">{icon}</div>{label}
          </button>
        ))}
      </nav>
    </div>
  );
}