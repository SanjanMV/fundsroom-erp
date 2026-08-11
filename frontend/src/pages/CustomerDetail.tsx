import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, unwrap } from "../services/api";
import Badge from "../components/Badge";
import { useAuth } from "../context/AuthContext";
export default function CustomerDetail() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "SALES";
  const { id } = useParams();
  const [c, setC] = useState<any>(null);
  const [followUpDate, setFollowUpDate] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const load = () => api.get(`/customers/${id}`).then((r) => setC(unwrap(r)));
  useEffect(() => {
    load();
  }, [id]);
  const addFollowup = async () => {
    try {
      await api.post(`/customers/${id}/followups`, {
        followUpDate: new Date(followUpDate).toISOString(),
        note,
      });
      setFollowUpDate("");
      setNote("");
      setMessage("Follow-up added.");
      load();
    } catch (err: any) {
      setMessage(err.response?.data?.error?.message || "Could not add follow-up");
    }
  };
  if (!c) return <div>Loading…</div>;
  return (
    <div>
      <h1 className="text-2xl font-bold">{c.name}</h1>
      <p className="text-slate-500 mb-5">Customer profile</p>
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card p-5 space-y-2">
          <h2 className="font-semibold mb-3">Customer Information</h2>
          <p>
            <b>Business:</b> {c.businessName || "—"}
          </p>
          <p>
            <b>Mobile:</b> {c.mobile}
          </p>
          <p>
            <b>Email:</b> {c.email || "—"}
          </p>
          <p>
            <b>GST:</b> {c.gstNumber || "—"}
          </p>
          <p>
            <b>Type:</b> {c.customerType}
          </p>
          <p>
            <b>Status:</b> <Badge>{c.status}</Badge>
          </p>
          <p>
            <b>Address:</b> {c.address || "—"}
          </p>
        </div>
        <div className="card">
          <div className="p-5 border-b font-semibold">Follow-up History</div>
          {c.followups?.map((f: any) => (
            <div className="p-4 border-b" key={f.id}>
              <div className="text-sm text-slate-500">
                {new Date(f.followUpDate).toLocaleString()}
              </div>
              <div>{f.note}</div>
            </div>
          ))}
          {canManage && <div className="p-5 border-t space-y-3">
            <div className="font-semibold">Add follow-up</div>
            {message && <div className="text-sm text-slate-600">{message}</div>}
            <input type="datetime-local" className="input" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
            <textarea className="input min-h-24" placeholder="Follow-up note" value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="btn btn-primary" disabled={!followUpDate || !note.trim()} onClick={addFollowup}>Save follow-up</button>
          </div>}
        </div>
      </div>
    </div>
  );
}
