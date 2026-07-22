"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search, Copy, Archive, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { formatAud } from "@/lib/calculations";
import { formatDateAU } from "@/lib/format";
import { COST_CATEGORIES, UNITS, type PriceListItem, type CostCategory, type UnitType, type GstTreatment } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const emptyForm = {
  name: "",
  category: "Plumbing" as CostCategory,
  description: "",
  defaultUnit: "Each" as UnitType,
  defaultCost: 0,
  defaultClientPrice: "" as string | number,
  supplier: "",
  gstTreatment: "exclusive" as GstTreatment,
};

function PriceListContent() {
  const searchParams = useSearchParams();
  const priceList = useAppStore((s) => s.priceList);
  const addPriceItem = useAppStore((s) => s.addPriceItem);
  const updatePriceItem = useAppStore((s) => s.updatePriceItem);
  const archivePriceItem = useAppStore((s) => s.archivePriceItem);
  const duplicatePriceItem = useAppStore((s) => s.duplicatePriceItem);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [showArchived, setShowArchived] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PriceListItem | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditing(null);
      setForm(emptyForm);
      setOpen(true);
    }
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return priceList
      .filter((p) => (showArchived ? true : p.active))
      .filter((p) => (category === "All" ? true : p.category === category))
      .filter((p) => {
        if (!q) return true;
        return `${p.name} ${p.description} ${p.supplier}`.toLowerCase().includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [priceList, query, category, showArchived]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(item: PriceListItem) {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      description: item.description,
      defaultUnit: item.defaultUnit,
      defaultCost: item.defaultCost,
      defaultClientPrice:
        item.defaultClientPrice == null ? "" : item.defaultClientPrice,
      supplier: item.supplier,
      gstTreatment: item.gstTreatment,
    });
    setOpen(true);
  }

  function save() {
    if (!form.name.trim()) {
      toast.error("Please enter an item name.");
      return;
    }
    if (form.defaultCost < 0) {
      toast.error("Cost cannot be negative.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      defaultUnit: form.defaultUnit,
      defaultCost: Number(form.defaultCost) || 0,
      defaultClientPrice:
        form.defaultClientPrice === "" || form.defaultClientPrice == null
          ? null
          : Number(form.defaultClientPrice),
      supplier: form.supplier.trim(),
      gstTreatment: form.gstTreatment,
    };
    if (editing) {
      updatePriceItem(editing.id, payload);
      toast.success("Price list item updated. Existing quotes keep their original prices.");
    } else {
      addPriceItem(payload);
      toast.success("Price list item added.");
    }
    setOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl">
            Price List
          </h1>
          <p className="mt-1 text-[var(--rq-muted)]">
            Saved trade costs and materials for fast quoting
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="h-11 bg-[var(--rq-navy)] hover:bg-[var(--rq-charcoal)]"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </Button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rq-muted)]" />
          <input
            className="rq-input pl-9"
            placeholder="Search price list…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="rq-select lg:w-52"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="All">All categories</option>
          {COST_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-[var(--rq-muted)]">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          Show archived
        </label>
      </div>

      <div className="rq-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-[var(--rq-border)] bg-[var(--rq-warm)]/60">
              <tr>
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Unit</th>
                <th className="px-4 py-3 font-medium">Cost</th>
                <th className="px-4 py-3 font-medium">Supplier</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rq-border)]">
              {filtered.map((item) => (
                <tr key={item.id} className={!item.active ? "opacity-60" : ""}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{item.name}</p>
                    <p className="line-clamp-1 text-xs text-[var(--rq-muted)]">
                      {item.description}
                    </p>
                  </td>
                  <td className="px-4 py-3">{item.category}</td>
                  <td className="px-4 py-3">{item.defaultUnit}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatAud(item.defaultCost)}
                  </td>
                  <td className="px-4 py-3">{item.supplier || "—"}</td>
                  <td className="px-4 py-3">{formatDateAU(item.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          duplicatePriceItem(item.id);
                          toast.success("Item duplicated.");
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      {item.active ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (confirm(`Archive “${item.name}”? Historical quotes keep their prices.`)) {
                              archivePriceItem(item.id);
                              toast.success("Item archived.");
                            }
                          }}
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[var(--rq-muted)]">
                    No price list items match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit price list item" : "Add price list item"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="rq-label">Item name</label>
              <input
                className="rq-input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="rq-label">Category</label>
              <select
                className="rq-select"
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    category: e.target.value as CostCategory,
                  }))
                }
              >
                {COST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="rq-label">Default unit</label>
              <select
                className="rq-select"
                value={form.defaultUnit}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    defaultUnit: e.target.value as UnitType,
                  }))
                }
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="rq-label">Description</label>
              <textarea
                className="rq-textarea"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="rq-label">Default cost (ex GST)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                className="rq-input"
                value={form.defaultCost}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    defaultCost: Number(e.target.value),
                  }))
                }
              />
            </div>
            <div>
              <label className="rq-label">Default client price (optional)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                className="rq-input"
                value={form.defaultClientPrice}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    defaultClientPrice: e.target.value,
                  }))
                }
                placeholder="Leave blank to use margin"
              />
            </div>
            <div>
              <label className="rq-label">Supplier</label>
              <input
                className="rq-input"
                value={form.supplier}
                onChange={(e) =>
                  setForm((f) => ({ ...f, supplier: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="rq-label">GST treatment</label>
              <select
                className="rq-select"
                value={form.gstTreatment}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    gstTreatment: e.target.value as GstTreatment,
                  }))
                }
              >
                <option value="exclusive">GST exclusive</option>
                <option value="inclusive">GST inclusive</option>
                <option value="free">GST-free</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-[var(--rq-navy)]" onClick={save}>
              Save item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PriceListPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--rq-muted)]">Loading…</p>}>
      <PriceListContent />
    </Suspense>
  );
}
