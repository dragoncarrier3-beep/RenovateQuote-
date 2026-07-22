"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search, Pencil, Archive, FilePlus2 } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { clientFullName, formatAddress, formatDateAU } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { Client } from "@/lib/types";

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  projectAddress: "",
  suburb: "",
  state: "NSW",
  postcode: "",
  notes: "",
};

function ClientsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clients = useAppStore((s) => s.clients);
  const quotes = useAppStore((s) => s.quotes);
  const addClient = useAppStore((s) => s.addClient);
  const updateClient = useAppStore((s) => s.updateClient);
  const archiveClient = useAppStore((s) => s.archiveClient);
  const createQuote = useAppStore((s) => s.createQuote);

  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [historyClientId, setHistoryClientId] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditing(null);
      setForm(emptyForm);
      setOpen(true);
    }
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients
      .filter((c) => (showArchived ? true : !c.archived))
      .filter((c) => {
        if (!q) return true;
        const hay = `${c.firstName} ${c.lastName} ${c.email} ${c.phone} ${c.suburb}`.toLowerCase();
        return hay.includes(q);
      })
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [clients, query, showArchived]);

  const historyQuotes = useMemo(() => {
    if (!historyClientId) return [];
    return quotes
      .filter((q) => q.clientId === historyClientId)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [quotes, historyClientId]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(client: Client) {
    setEditing(client);
    setForm({
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phone: client.phone,
      projectAddress: client.projectAddress,
      suburb: client.suburb,
      state: client.state,
      postcode: client.postcode,
      notes: client.notes,
    });
    setOpen(true);
  }

  function saveClient() {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error("Please enter the client’s first and last name.");
      return;
    }
    if (editing) {
      updateClient(editing.id, form);
      toast.success("Client updated.");
    } else {
      addClient(form);
      toast.success("Client added.");
    }
    setOpen(false);
  }

  function startQuote(client: Client) {
    const id = createQuote({
      clientId: client.id,
      projectAddress: client.projectAddress,
      suburb: client.suburb,
      state: client.state,
      postcode: client.postcode,
      projectTitle: `${client.suburb} Renovation`,
    });
    router.push(`/quotes/${id}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl">
            Clients
          </h1>
          <p className="mt-1 text-[var(--rq-muted)]">
            Manage homeowners and project contacts
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="h-11 bg-[var(--rq-navy)] hover:bg-[var(--rq-charcoal)]"
        >
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rq-muted)]" />
          <input
            className="rq-input pl-9"
            placeholder="Search clients…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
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
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[var(--rq-border)] bg-[var(--rq-warm)]/60">
              <tr>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Project address</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rq-border)]">
              {filtered.map((c) => (
                <tr key={c.id} className={c.archived ? "opacity-60" : ""}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{clientFullName(c)}</p>
                    {c.archived ? (
                      <p className="text-xs text-[var(--rq-muted)]">Archived</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <p>{c.email || "—"}</p>
                    <p className="text-[var(--rq-muted)]">{c.phone || "—"}</p>
                  </td>
                  <td className="px-4 py-3">{formatAddress(c) || "—"}</td>
                  <td className="px-4 py-3">{formatDateAU(c.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEdit(c)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setHistoryClientId(c.id)}
                      >
                        History
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startQuote(c)}
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        Quote
                      </Button>
                      {!c.archived ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (
                              confirm(
                                `Archive ${clientFullName(c)}? You can still find them under Show archived.`
                              )
                            ) {
                              archiveClient(c.id);
                              toast.success("Client archived.");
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
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-[var(--rq-muted)]"
                  >
                    No clients found. Add a client to start quoting.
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
              {editing ? "Edit client" : "Add client"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["firstName", "First name"],
                ["lastName", "Last name"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["projectAddress", "Project address"],
                ["suburb", "Suburb"],
                ["state", "State"],
                ["postcode", "Postcode"],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className={
                  key === "projectAddress" ? "sm:col-span-2" : undefined
                }
              >
                <label className="rq-label">{label}</label>
                <input
                  className="rq-input"
                  value={form[key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: e.target.value }))
                  }
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="rq-label">Notes</label>
              <textarea
                className="rq-textarea"
                value={form.notes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, notes: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[var(--rq-navy)]"
              onClick={saveClient}
            >
              Save client
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!historyClientId}
        onOpenChange={(v) => !v && setHistoryClientId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quote history</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {historyQuotes.length === 0 ? (
              <p className="text-sm text-[var(--rq-muted)]">
                No quotes for this client yet.
              </p>
            ) : (
              historyQuotes.map((q) => (
                <Link
                  key={q.id}
                  href={`/quotes/${q.id}`}
                  className="block rounded-lg border border-[var(--rq-border)] px-3 py-2 hover:bg-[var(--rq-warm)]"
                >
                  <p className="font-medium">
                    {q.quoteNumber} · {q.projectTitle}
                  </p>
                  <p className="text-sm text-[var(--rq-muted)]">
                    {q.status} · {formatDateAU(q.updatedAt)}
                  </p>
                </Link>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--rq-muted)]">Loading…</p>}>
      <ClientsContent />
    </Suspense>
  );
}
