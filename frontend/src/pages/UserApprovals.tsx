import { useEffect, useState } from "react";
import { api, unwrap } from "../services/api";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type PendingUser = {
  id: string;
  name: string;
  email: string;
  requestedRole: string;
  status: string;
  createdAt: string;
};

export default function UserApprovals() {
  const { user } = useAuth();
  if (user?.role !== "ADMIN") return <Navigate to="/dashboard" replace />;
  const [users, setUsers] = useState<PendingUser[]>([]);
  const [message, setMessage] = useState("");
  const load = () => api.get("/users/pending").then((r) => setUsers(unwrap<PendingUser[]>(r)));
  useEffect(() => { load(); }, []);
  const review = async (id: string, action: "approve" | "reject") => {
    try {
      await api.post(`/users/${id}/${action}`);
      setMessage(`Account ${action}d.`);
      load();
    } catch (err: any) {
      setMessage(err.response?.data?.error?.message || "Could not review account");
    }
  };
  return <div>
    <div className="workspace-heading mb-5"><div><span className="section-kicker">ADMIN / ACCESS CONTROL</span><h1 className="text-2xl font-bold">User approvals</h1><p className="text-slate-500">Review requested roles before accounts can access the portal.</p></div></div>
    {message && <div className="mb-4 bg-slate-900 text-white p-3 rounded-lg text-sm">{message}</div>}
    <div className="card overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50"><tr><th className="text-left p-4">Name</th><th className="text-left p-4">Email</th><th className="text-left p-4">Requested role</th><th className="text-left p-4">Requested</th><th className="text-left p-4">Actions</th></tr></thead><tbody className="divide-y">{users.map((u) => <tr key={u.id}><td className="p-4 font-semibold">{u.name}</td><td className="p-4">{u.email}</td><td className="p-4">{u.requestedRole}</td><td className="p-4">{new Date(u.createdAt).toLocaleString()}</td><td className="p-4 space-x-2"><button className="btn btn-primary" onClick={() => review(u.id, "approve")}>Approve</button><button className="btn btn-secondary" onClick={() => review(u.id, "reject")}>Reject</button></td></tr>)}{!users.length && <tr><td className="p-6 text-slate-500" colSpan={5}>No pending account requests.</td></tr>}</tbody></table></div>
  </div>;
}
