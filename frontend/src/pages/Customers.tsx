import { useEffect, useState } from "react";
import { api, unwrap } from "../services/api";
import type { Customer } from "../types";
import Modal from "../components/Modal";
import Badge from "../components/Badge";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Customers() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "SALES";
  const [rows, setRows] = useState<Customer[]>([]),
    [search, setSearch] = useState(""),
    [open, setOpen] = useState(false),
    [editing, setEditing] = useState<string | null>(null),
    [form, setForm] = useState<any>({
      customerType: "WHOLESALE",
      status: "LEAD",
    });
  const load = () =>
    api
      .get("/customers", { params: { search, limit: 50 } })
      .then((r) => setRows(unwrap<any>(r)));
  useEffect(() => {
    load();
  }, [search]);
  const save = async () => {
    if (editing) await api.patch(`/customers/${editing}`, form);
    else await api.post("/customers", form);
    setOpen(false);
    setEditing(null);
    setForm({ customerType: "WHOLESALE", status: "LEAD" });
    load();
  };
  return (
    <div>
      <div className="workspace-heading flex justify-between items-center mb-5">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-slate-500">CRM customer management</p>
        </div>
        {canManage && <button className="btn btn-primary" onClick={() => setOpen(true)}>+ Add customer</button>}
      </div>
      <div className="workspace-toolbar"><span className="section-kicker">CUSTOMER DIRECTORY</span><input
        className="input mb-4 max-w-md"
        placeholder="Search customers…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      /></div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left p-4">Customer</th>
              <th className="text-left p-4">Business</th>
              <th className="text-left p-4">Type</th>
              <th className="text-left p-4">Status</th>
              <th className="text-left p-4">Mobile</th>{canManage && <th className="text-left p-4">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="p-4">
                  <Link
                    className="font-semibold hover:underline"
                    to={`/customers/${c.id}`}
                  >
                    {c.name}
                  </Link>
                </td>
                <td className="p-4">{c.businessName || "—"}</td>
                <td className="p-4">{c.customerType}</td>
                <td className="p-4">
                  <Badge>{c.status}</Badge>
                </td>
                <td className="p-4">{c.mobile}</td>
                {canManage && <td className="p-4"><button className="btn btn-secondary" onClick={() => { setEditing(c.id); setForm(c); setOpen(true); }}>Edit</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <Modal title={editing ? "Edit customer" : "Add customer"} onClose={() => { setOpen(false); setEditing(null); }}>
          <div className="grid md:grid-cols-2 gap-4">
            {[
              ["name", "Name"],
              ["mobile", "Mobile"],
              ["email", "Email"],
              ["businessName", "Business"],
              ["gstNumber", "GST"],
              ["address", "Address"],
              ["notes", "Notes"],
            ].map(([k, l]) => (
              <label key={k} className="text-sm font-medium">
                {l}
                <input
                  className="input mt-1"
                  value={form[k] || ""}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </label>
            ))}
            <label className="text-sm font-medium">
              Type
              <select
                className="input mt-1"
                value={form.customerType}
                onChange={(e) =>
                  setForm({ ...form, customerType: e.target.value })
                }
              >
                <option>RETAIL</option>
                <option>WHOLESALE</option>
                <option>DISTRIBUTOR</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Status
              <select
                className="input mt-1"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option>LEAD</option>
                <option>ACTIVE</option>
                <option>INACTIVE</option>
              </select>
            </label>
          </div>
          <button className="btn btn-primary mt-5" onClick={save}>
            {editing ? "Update customer" : "Save customer"}
          </button>
        </Modal>
      )}
    </div>
  );
}
