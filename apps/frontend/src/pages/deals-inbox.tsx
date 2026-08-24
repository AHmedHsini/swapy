import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Handshake, Package, MapPin, RefreshCw } from "lucide-react";

type Session = {
  accessToken: string;
  user: { id: string; firstName: string; lastName: string; role: string };
};

export type Deal = {
  id: string;
  status: string;
  transactionType: string;
  agreedPrice: number | string | null;
  scheduledLocation: string | null;
  createdAt: string;
  completedAt: string | null;
  listing: { id: string; title: string; price: number | string | null; location?: string };
  requester: { id: string; firstName: string; lastName: string };
  owner: { id: string; firstName: string; lastName: string };
};

const API = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:4000/api";

async function api<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers as object),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? "Request failed");
  return data as T;
}

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-[#1E293B] border border-white/[0.07] rounded-[18px] ${className}`}>{children}</div>
);

const statusColor: Record<string, string> = {
  REQUESTED: "text-amber-300 bg-amber-400/10",
  ACCEPTED: "text-sky-300 bg-sky-400/10",
  COMPLETED: "text-emerald-300 bg-emerald-400/10",
  REJECTED: "text-rose-300 bg-rose-400/10",
  CANCELLED: "text-slate-400 bg-white/[0.05]",
};

export function DealsInboxContent({ session }: { session: Session }) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "incoming" | "outgoing">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api<Deal[]>("/marketplace/transactions", session.accessToken);
      setDeals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load deals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.accessToken]);

  const updateStatus = async (id: string, status: "ACCEPTED" | "REJECTED" | "COMPLETED" | "CANCELLED") => {
    setBusyId(id);
    try {
      await api(`/marketplace/transactions/${id}/status`, session.accessToken, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = deals.filter((d) => {
    if (filter === "incoming") return d.owner.id === session.user.id;
    if (filter === "outgoing") return d.requester.id === session.user.id;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-white">My Deals</h2>
          <p className="text-slate-400 text-xs mt-0.5">
            Request → Accept → Meet on campus → Complete. Completed deals unlock feedback and impact points.
          </p>
        </div>
        <button onClick={() => void load()} className="flex items-center gap-1.5 text-xs text-slate-300 border border-white/[0.08] rounded-xl px-3 py-1.5 hover:bg-white/[0.04]">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {([
          ["all", "All"],
          ["incoming", "Incoming (as seller)"],
          ["outgoing", "Outgoing (as buyer)"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold ${filter === key ? "bg-[#2EC4C3] text-[#0F172A]" : "bg-white/[0.04] text-slate-400 border border-white/[0.08]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <Card className="p-4 text-sm text-red-200">{error}</Card>}
      {loading && <Card className="p-8 text-center text-slate-400 text-sm">Loading deals…</Card>}

      {!loading && filtered.length === 0 && (
        <Card className="p-8 text-center">
          <Handshake className="mx-auto text-[#2EC4C3] mb-2" size={28} />
          <p className="text-white text-sm font-semibold">No deals yet</p>
          <p className="text-slate-400 text-xs mt-1">Browse the marketplace and request a buy, exchange, or donation.</p>
        </Card>
      )}

      <div className="space-y-3">
        {filtered.map((d) => {
          const amOwner = d.owner.id === session.user.id;
          const other = amOwner ? d.requester : d.owner;
          const price =
            d.agreedPrice != null && d.agreedPrice !== ""
              ? `€${Number(d.agreedPrice).toFixed(2)}`
              : d.transactionType === "DONATION"
                ? "Free"
                : "—";

          return (
            <Card key={d.id} className="p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Package size={14} className="text-[#2EC4C3]" />
                    <p className="text-white text-sm font-semibold truncate">{d.listing.title}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusColor[d.status] ?? statusColor.CANCELLED}`}>
                      {d.status}
                    </span>
                    <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded-full bg-white/[0.04]">{d.transactionType}</span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    {amOwner ? "Request from" : "Seller"} {other.firstName} {other.lastName} · {price}
                  </p>
                  {(d.scheduledLocation || d.listing.location) && (
                    <p className="text-slate-500 text-[11px] mt-1 flex items-center gap-1">
                      <MapPin size={10} /> {d.scheduledLocation || d.listing.location}
                    </p>
                  )}
                </div>

                <div className="flex gap-2 flex-wrap">
                  {amOwner && d.status === "REQUESTED" && (
                    <>
                      <button
                        disabled={busyId === d.id}
                        onClick={() => updateStatus(d.id, "ACCEPTED")}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold disabled:opacity-50"
                      >
                        <CheckCircle size={12} /> Accept
                      </button>
                      <button
                        disabled={busyId === d.id}
                        onClick={() => updateStatus(d.id, "REJECTED")}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-bold disabled:opacity-50"
                      >
                        <XCircle size={12} /> Reject
                      </button>
                    </>
                  )}
                  {d.status === "ACCEPTED" && (
                    <button
                      disabled={busyId === d.id}
                      onClick={() => updateStatus(d.id, "COMPLETED")}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#2EC4C3] text-[#0F172A] text-xs font-bold disabled:opacity-50"
                    >
                      <CheckCircle size={12} /> Mark completed
                    </button>
                  )}
                  {(d.status === "REQUESTED" || d.status === "ACCEPTED") && (
                    <button
                      disabled={busyId === d.id}
                      onClick={() => updateStatus(d.id, "CANCELLED")}
                      className="px-3 py-1.5 rounded-xl border border-white/[0.08] text-slate-400 text-xs font-semibold disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
