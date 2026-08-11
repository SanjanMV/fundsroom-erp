import { useEffect, useState } from "react";
import { api, unwrap } from "../services/api";
import type { Product } from "../types";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";
export default function Inventory() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "WAREHOUSE";
  const [rows, setRows] = useState<Product[]>([]),
    [selected, setSelected] = useState<Product | null>(null),
    [form, setForm] = useState<any>({ type: "IN", quantity: 1 });
  const load = () =>
    api
      .get("/products", { params: { limit: 100 } })
      .then((r) => setRows(unwrap<any>(r)));
  useEffect(() => {
    load();
  }, []);
  const move = async () => {
    if (!selected) return;
    await api.post(`/products/${selected.id}/stock-movements`, form);
    setSelected(null);
    load();
  };
  return (
    <div>
      <div className="workspace-heading mb-5"><div><span className="section-kicker">WAREHOUSE / LIVE STOCK</span><h1 className="text-2xl font-bold">Inventory</h1><p className="text-slate-500">Manage stock and movements</p></div></div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left p-4">Product</th>
              <th className="text-left p-4">SKU</th>
              <th className="text-left p-4">Current</th>
              <th className="text-left p-4">Alert</th>
              {canManage && <th className="text-left p-4">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-semibold">{p.name}</td>
                <td className="p-4">{p.sku}</td>
                <td className="p-4">{p.currentStock}</td>
                <td className="p-4">
                  {p.currentStock <= p.minimumStock ? "LOW" : "OK"}
                </td>
                {canManage && <td className="p-4">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setSelected(p)}
                  >
                    Stock movement
                  </button>
                </td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <Modal
          title={`Stock movement — ${selected.name}`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-4">
            <label className="block text-sm font-medium">
              Type
              <select
                className="input mt-1"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option>IN</option>
                <option>OUT</option>
              </select>
            </label>
            <label className="block text-sm font-medium">
              Quantity
              <input
                type="number"
                min="1"
                className="input mt-1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </label>
            <label className="block text-sm font-medium">
              Reason
              <input
                className="input mt-1"
                value={form.reason || ""}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
              />
            </label>
            <button className="btn btn-primary" onClick={move}>
              Apply movement
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
