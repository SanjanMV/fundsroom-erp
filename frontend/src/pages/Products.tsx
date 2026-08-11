import { useEffect, useState } from "react";
import { api, unwrap } from "../services/api";
import type { Product } from "../types";
import Modal from "../components/Modal";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Products() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "WAREHOUSE";
  const [rows, setRows] = useState<Product[]>([]),
    [search, setSearch] = useState(""),
    [open, setOpen] = useState(false),
    [editing, setEditing] = useState<string | null>(null),
    [form, setForm] = useState<any>({ currentStock: 0, minimumStock: 0 });
  const load = () =>
    api
      .get("/products", { params: { search, limit: 100 } })
      .then((r) => setRows(unwrap<any>(r)));
  useEffect(() => {
    load();
  }, [search]);
  const save = async () => {
    if (editing) await api.patch(`/products/${editing}`, form);
    else await api.post("/products", form);
    setOpen(false);
    setEditing(null);
    setForm({ currentStock: 0, minimumStock: 0 });
    load();
  };
  return (
    <div>
      <div className="workspace-heading flex justify-between items-center mb-5">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-slate-500">Product master and stock levels</p>
        </div>
        {canManage && <button className="btn btn-primary" onClick={() => setOpen(true)}>+ Add product</button>}
      </div>
      <div className="workspace-toolbar"><span className="section-kicker">PRODUCT CATALOG</span><input
        className="input mb-4 max-w-md"
        placeholder="Search name, SKU or category…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      /></div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              {[
                "Product",
                "SKU",
                "Category",
                "Price",
                "Stock",
                "Min",
                "Location",
              ].map((x) => (
                <th className="text-left p-4" key={x}>
                  {x}
                </th>
              ))}
              {canManage && <th className="text-left p-4">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <Link
                    className="font-semibold hover:underline"
                    to={`/products/${p.id}`}
                  >
                    {p.name}
                  </Link>
                </td>
                <td className="p-4">{p.sku}</td>
                <td className="p-4">{p.category}</td>
                <td className="p-4">
                  ₹{Number(p.unitPrice).toLocaleString("en-IN")}
                </td>
                <td
                  className={`p-4 font-semibold ${p.currentStock <= p.minimumStock ? "text-red-600" : ""}`}
                >
                  {p.currentStock}
                </td>
                <td className="p-4">{p.minimumStock}</td>
                <td className="p-4">{p.location}</td>
                {canManage && <td className="p-4"><button className="btn btn-secondary" onClick={() => { setEditing(p.id); setForm(p); setOpen(true); }}>Edit</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <Modal title={editing ? "Edit product" : "Add product"} onClose={() => { setOpen(false); setEditing(null); }}>
          <div className="grid md:grid-cols-2 gap-4">
            {[
              ["name", "Name"],
              ["sku", "SKU"],
              ["category", "Category"],
              ["unitPrice", "Unit price"],
              ["currentStock", "Opening stock"],
              ["minimumStock", "Minimum stock"],
              ["location", "Location"],
            ].map(([k, l]) => (
              <label className="text-sm font-medium" key={k}>
                {l}
                <input
                  className="input mt-1"
                  type={
                    ["unitPrice", "currentStock", "minimumStock"].includes(k)
                      ? "number"
                      : "text"
                  }
                  value={form[k] ?? ""}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <button className="btn btn-primary mt-5" onClick={save}>
            {editing ? "Update product" : "Save product"}
          </button>
        </Modal>
      )}
    </div>
  );
}
