import { useEffect, useState } from "react";
import { api, unwrap } from "../services/api";
import type { Challan, Customer, Product } from "../types";
import Modal from "../components/Modal";
import Badge from "../components/Badge";
import { Download, X } from "lucide-react";
import { jsPDF } from "jspdf";
import { useAuth } from "../context/AuthContext";
export default function Challans() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "SALES";
  const [rows, setRows] = useState<Challan[]>([]),
    [customers, setCustomers] = useState<Customer[]>([]),
    [products, setProducts] = useState<Product[]>([]),
    [open, setOpen] = useState(false),
    [form, setForm] = useState<any>({ items: [] }),
    [invoice, setInvoice] = useState<Challan | null>(null),
    [msg, setMsg] = useState("");
  const load = async () => {
    const [a, b, c] = await Promise.all([
      api.get("/challans", { params: { limit: 100 } }),
      api.get("/customers", { params: { limit: 100 } }),
      api.get("/products", { params: { limit: 100 } }),
    ]);
    setRows(unwrap<any>(a));
    setCustomers(unwrap<any>(b));
    setProducts(unwrap<any>(c));
  };
  useEffect(() => {
    load();
  }, []);
  const addLine = () =>
    setForm({
      ...form,
      items: [...form.items, { productId: products[0]?.id || "", quantity: 1 }],
    });
  const save = async () => {
    try {
      await api.post("/challans", form);
      setOpen(false);
      setForm({ items: [] });
      setMsg("Draft challan created. Stock was not changed.");
      load();
    } catch (e: any) {
      setMsg(e.response?.data?.error?.message || "Could not create challan");
    }
  };
  const confirm = async (id: string) => {
    try {
      await api.post(`/challans/${id}/confirm`);
      setMsg("Challan confirmed and stock reduced atomically.");
      load();
    } catch (e: any) {
      const er = e.response?.data?.error;
      setMsg(
        er?.details
          ? `${er.message}: available ${er.details.available}, requested ${er.details.requested}`
          : er?.message || "Confirmation failed",
      );
    }
  };
  const cancel = async (id: string) => {
    await api.post(`/challans/${id}/cancel`);
    load();
  };
  const exportPdf = (challan: Challan) => {
    const document = new jsPDF();
    const margin = 18;
    let y = 22;
    const line = (offset = 0) => document.setDrawColor(226, 232, 240).line(margin, y + offset, 192, y + offset);
    document.setFillColor(244, 185, 66);
    document.roundedRect(margin, y - 8, 12, 12, 2, 2, "F");
    document.setTextColor(23, 32, 51);
    document.setFontSize(18);
    document.setFont("helvetica", "bold");
    document.text("F", margin + 4.1, y + .5);
    document.text("FUNDSROOM ERP", margin + 17, y);
    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.setTextColor(100, 116, 139);
    document.text("Operations and inventory portal", margin + 17, y + 6);
    document.setFont("helvetica", "bold");
    document.setFontSize(16);
    document.setTextColor(23, 32, 51);
    document.text("INVOICE", 192, y, {align: "right"});
    document.setFontSize(10);
    document.text(challan.challanNumber, 192, y + 7, {align: "right"});
    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.setTextColor(100, 116, 139);
    document.text(new Date(challan.createdAt).toLocaleDateString(), 192, y + 13, {align: "right"});
    y += 35;
    line();
    y += 10;
    document.setFontSize(8);
    document.setFont("helvetica", "bold");
    document.text("BILLED TO", margin, y);
    document.text("STATUS", 130, y);
    y += 6;
    document.setFontSize(11);
    document.text(challan.customer.name, margin, y);
    document.text(challan.status, 130, y);
    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.setTextColor(100, 116, 139);
    document.text(challan.customer.businessName || "Customer account", margin, y + 6);
    document.text(`${challan.totalQuantity} total units`, 130, y + 6);
    y += 20;
    line();
    y += 10;
    document.setFillColor(248, 250, 252);
    document.rect(margin, y - 6, 174, 10, "F");
    document.setTextColor(100, 116, 139);
    document.setFont("helvetica", "bold");
    document.setFontSize(8);
    document.text("ITEM", margin + 3, y);
    document.text("SKU", 90, y);
    document.text("QTY", 135, y, {align: "right"});
    document.text("TOTAL", 189, y, {align: "right"});
    y += 11;
    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.setTextColor(23, 32, 51);
    challan.items?.forEach((item) => {
      const total = Number(item.unitPriceSnapshot) * item.quantity;
      document.text(item.productNameSnapshot.slice(0, 34), margin + 3, y);
      document.text(item.skuSnapshot, 90, y);
      document.text(String(item.quantity), 135, y, {align: "right"});
      document.text(`INR ${total.toLocaleString()}`, 189, y, {align: "right"});
      y += 9;
      line();
    });
    y += 10;
    document.setFont("helvetica", "bold");
    document.text(`Total quantity: ${challan.totalQuantity}`, margin, y);
    document.text("Thank you for your business.", 192, y, {align: "right"});
    document.setFont("helvetica", "normal");
    document.setTextColor(148, 163, 184);
    document.setFontSize(8);
    document.text("Generated by Fundsroom ERP - This document is system generated.", 105, 282, {align: "center"});
    document.save(`invoice-${challan.challanNumber}.pdf`);
  };
  return (
    <div>
      <div className="workspace-heading flex justify-between items-center mb-5">
        <div>
          <h1 className="text-2xl font-bold">Sales Challans</h1>
          <span className="section-kicker">SALES / DOCUMENT CONTROL</span><p className="text-slate-500">Draft → Confirmed inventory workflow</p>
        </div>
        {canManage && <button
          className="btn btn-primary"
          onClick={() => {
            setOpen(true);
            setMsg("");
          }}
        >
          + Create challan
        </button>}
      </div>
      {msg && (
        <div className="mb-4 bg-slate-900 text-white p-3 rounded-lg text-sm">
          {msg}
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              {["Challan", "Customer", "Qty", "Status", "Date", "Actions"].map(
                (x) => (
                  <th className="text-left p-4" key={x}>
                    {x}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-semibold">{c.challanNumber}</td>
                <td className="p-4">{c.customer.name}</td>
                <td className="p-4">{c.totalQuantity}</td>
                <td className="p-4">
                  <Badge>{c.status}</Badge>
                </td>
                <td className="p-4">
                  {new Date(c.createdAt).toLocaleDateString()}
                </td>
                <td className="p-4 space-x-2">
                  <button className="btn btn-secondary inline-flex items-center gap-1" onClick={() => exportPdf(c)} title="Download invoice as PDF">
                    <Download size={15}/> PDF
                  </button>
                  {canManage && c.status === "DRAFT" && (
                    <>
                      <button
                        className="btn btn-secondary"
                        onClick={() => confirm(c.id)}
                      >
                        Confirm
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => cancel(c.id)}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <Modal title="Create sales challan" onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <label className="block text-sm font-medium">
              Customer
              <select
                className="input mt-1"
                value={form.customerId || ""}
                onChange={(e) =>
                  setForm({ ...form, customerId: e.target.value })
                }
              >
                <option value="">Select customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.businessName}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-between items-center">
              <span className="font-semibold">Items</span>
              <button className="btn btn-secondary" onClick={addLine}>
                + Add product
              </button>
            </div>
            {form.items.map((it: any, i: number) => (
              <div className="grid grid-cols-[1fr_100px_auto] gap-2" key={i}>
                <select
                  className="input"
                  value={it.productId}
                  onChange={(e) => {
                    const x = [...form.items];
                    x[i] = { ...x[i], productId: e.target.value };
                    setForm({ ...form, items: x });
                  }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.currentStock} in stock)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={it.quantity}
                  onChange={(e) => {
                    const x = [...form.items];
                    x[i] = { ...x[i], quantity: Number(e.target.value) };
                    setForm({ ...form, items: x });
                  }}
                />
                <button
                  className="text-red-600"
                  onClick={() =>
                    setForm({
                      ...form,
                      items: form.items.filter((_: any, j: number) => j !== i),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <div className="bg-amber-50 text-amber-800 p-3 rounded-lg text-sm">
              Saving creates a DRAFT. Stock is unchanged until confirmation.
            </div>
            <button
              disabled={!form.customerId || !form.items.length}
              className="btn btn-primary"
              onClick={save}
            >
              Save draft
            </button>
          </div>
        </Modal>
      )}
      {invoice && (
        <div className="invoice-overlay" role="dialog" aria-modal="true" aria-label="Invoice preview">
          <div className="invoice-toolbar no-print"><button className="btn btn-secondary" onClick={() => setInvoice(null)}><X size={16}/> Close</button><button className="btn btn-primary inline-flex items-center gap-2" onClick={() => exportPdf(invoice)}><Download size={16}/> Download PDF</button></div>
          <article className="invoice-sheet" id="invoice-sheet">
            <div className="invoice-header"><div><div className="invoice-brand"><span className="brand-mark">F</span> FUNDSROOM ERP</div><p>Operations and inventory portal</p></div><div className="invoice-title"><span>INVOICE</span><strong>{invoice.challanNumber}</strong><small>{new Date(invoice.createdAt).toLocaleDateString()}</small></div></div>
            <div className="invoice-meta"><div><small>BILLED TO</small><strong>{invoice.customer.name}</strong><span>{invoice.customer.businessName || "Customer account"}</span></div><div><small>STATUS</small><strong>{invoice.status}</strong><span>{invoice.totalQuantity} total units</span></div></div>
            <table className="invoice-table"><thead><tr><th>Item</th><th>SKU</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>{invoice.items?.map((item) => { const unit = Number(item.unitPriceSnapshot); return <tr key={item.id || item.productId}><td>{item.productNameSnapshot}</td><td>{item.skuSnapshot}</td><td>{item.quantity}</td><td>₹{unit.toLocaleString()}</td><td>₹{(unit * item.quantity).toLocaleString()}</td></tr>; })}</tbody></table>
            <div className="invoice-total"><span>Total quantity: {invoice.totalQuantity}</span><strong>Thank you for your business.</strong></div>
            <footer>Generated by Fundsroom ERP · This document is system generated.</footer>
          </article>
        </div>
      )}
    </div>
  );
}
