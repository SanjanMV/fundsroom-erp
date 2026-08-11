import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Boxes, FileCheck2, ShieldCheck } from "lucide-react";

const facts = [
  { icon: Boxes, value: "100%", label: "inventory visibility", detail: "Know what is moving before the next order arrives." },
  { icon: FileCheck2, value: "1 click", label: "to export invoices", detail: "Turn a confirmed challan into a shareable PDF." },
  { icon: ShieldCheck, value: "4 roles", label: "with controlled access", detail: "Give every team member the right operational view." },
];

export default function Login() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">("login"),
    [name, setName] = useState(""),
    [requestedRole, setRequestedRole] = useState("SALES"),
    [email, setEmail] = useState("admin@fundsroom.local"),
    [password, setPassword] = useState("Password@123"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [factIndex, setFactIndex] = useState(0),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    if (searchParams.get("mode") === "signup") setMode("signup");
  }, [searchParams]);
  useEffect(() => {
    const timer = window.setInterval(() => setFactIndex((index) => (index + 1) % facts.length), 4200);
    return () => window.clearInterval(timer);
  }, []);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      if (mode === "login") {
        await login(email, password);
        nav("/dashboard");
      } else {
        await register(name, email, password, requestedRole);
        setMode("login");
        setPassword("");
        setNotice("Account created successfully. An administrator must approve it before you can sign in.");
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || (err.response ? "The request could not be completed." : "Cannot reach the backend on port 4000.\n\nRun these commands in a new VS Code terminal:\ncd backend\nnpm run dev\n\nKeep that terminal open, then refresh this page."));
      setEmail("");
      setPassword("");
      if (mode === "signup") setName("");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="login-shell min-h-screen flex items-center justify-center p-4">
      <Link to="/" className="login-home-link">← Back to overview</Link>
      <div className="login-visual" aria-label="Fundsroom project highlights">
        <div className="visual-rings"><span/><span/><span/><div className="visual-logo">F</div></div>
        <div className="visual-kicker">FUNDSROOM / OPERATIONS</div>
        <h1>Make every<br/><strong>next move count.</strong></h1>
        <p>One shared rhythm for customer work, stock, approvals, and sales documents.</p>
        <div className="fact-card" key={factIndex}><div className="fact-icon">{(() => { const Icon = facts[factIndex].icon; return <Icon size={18}/>; })()}</div><div><strong>{facts[factIndex].value}</strong><span>{facts[factIndex].label}</span><small>{facts[factIndex].detail}</small></div><ArrowUpRight size={18} className="fact-arrow"/></div>
        <div className="fact-dots">{facts.map((fact, index) => <span key={fact.label} className={index === factIndex ? "active" : ""}/>)}</div>
      </div>
      <div className="bg-white rounded-2xl w-full max-w-md p-8 shadow-2xl">
        <div className="login-brand"><span className="brand-mark">F</span><div><div className="text-2xl font-bold mb-1">Fundsroom ERP</div><p className="text-slate-500">Secure operations portal</p></div></div>
        <p className="login-explainer">Sign in to manage customers, inventory, challans, and approvals.</p>
        <div className="grid grid-cols-2 bg-slate-100 rounded-lg p-1 mb-6 text-sm">
          <button type="button" className={`py-2 rounded-md ${mode === "login" ? "bg-white shadow-sm font-semibold" : "text-slate-500"}`} onClick={() => { setMode("login"); setError(""); setNotice(""); }}>Sign in</button>
          <button type="button" className={`py-2 rounded-md ${mode === "signup" ? "bg-white shadow-sm font-semibold" : "text-slate-500"}`} onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>Create account</button>
        </div>
        {notice && <div role="status" className="auth-notice p-3 rounded-lg mb-4 text-sm">{notice}</div>}
        {error && (
            <div role="alert" className="auth-error bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">
              <div>{error}</div>
              {error.startsWith("Cannot reach the backend") && <button type="button" className="auth-retry" onClick={() => window.location.reload()}>Retry connection</button>}
            </div>
        )}
        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && <label className="block text-sm font-medium">Full name<input required minLength={2} className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} /></label>}
          {mode === "signup" && <label className="block text-sm font-medium">Requested role<select className="input mt-1" value={requestedRole} onChange={(e) => setRequestedRole(e.target.value)}><option value="SALES">Sales</option><option value="WAREHOUSE">Warehouse</option><option value="ACCOUNTS">Accounts</option><option value="ADMIN">Admin</option></select></label>}
          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              required
              className="input mt-1"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              required
              minLength={8}
              className="input mt-1"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button disabled={loading} className="btn btn-primary w-full">
            {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        {mode === "signup" ? <div className="mt-6 text-xs text-slate-500">Your requested role must be approved by an administrator before you can sign in.</div> : <div className="mt-6 text-xs text-slate-500">Demo: admin@fundsroom.local / Password@123</div>}
      </div>
    </div>
  );
}
