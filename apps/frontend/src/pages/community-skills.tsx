import { useEffect, useState, type FormEvent } from "react";
import {
  Users, Wrench, MapPin, Plus, Send, Star, CheckCircle, XCircle, Sparkles,
} from "lucide-react";

export interface AuthSession {
  accessToken: string;
  tokenType: "Bearer";
  user: { id: string; firstName: string; lastName: string; email: string; role: string };
}

type Skill = { id: string; name: string; slug: string; category: string };
type UserSkill = {
  id: string;
  level: string;
  bio?: string | null;
  isAvailable: boolean;
  skill: Skill;
  user?: { id: string; firstName: string; lastName: string; campus?: string; reputationScore?: string | number };
};
type HelpOffer = {
  id: string;
  message: string;
  status: string;
  helper: { id: string; firstName: string; lastName: string };
};
type HelpRequest = {
  id: string;
  title: string;
  description: string;
  location?: string | null;
  status: string;
  skill?: Skill | null;
  requester: { id: string; firstName: string; lastName: string };
  offers: HelpOffer[];
};

const API = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:4000/api";

async function api<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(`${API}${path}`, { ...init, headers });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? "Request failed");
  return data as T;
}

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-[#1E293B] border border-white/[0.07] rounded-[18px] ${className}`}>{children}</div>
);

export function CommunitySkillsContent({ session }: { session: AuthSession }) {
  const [tab, setTab] = useState<"requests" | "helpers" | "myskills">("requests");
  const [skills, setSkills] = useState<Skill[]>([]);
  const [helpers, setHelpers] = useState<UserSkill[]>([]);
  const [mySkills, setMySkills] = useState<UserSkill[]>([]);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [reqForm, setReqForm] = useState({ title: "", description: "", skillId: "", location: "" });
  const [skillForm, setSkillForm] = useState({ skillId: "", level: "INTERMEDIATE", bio: "" });
  const [offerMsg, setOfferMsg] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const [sk, hp, mine, reqs] = await Promise.all([
        api<Skill[]>("/community/skills"),
        api<UserSkill[]>("/community/helpers"),
        api<UserSkill[]>("/community/me/skills", session.accessToken),
        api<HelpRequest[]>("/community/help-requests", session.accessToken),
      ]);
      setSkills(sk);
      setHelpers(hp);
      setMySkills(mine);
      setRequests(reqs);
      if (sk[0]) {
        setSkillForm((f) => (f.skillId ? f : { ...f, skillId: sk[0].id }));
        setReqForm((f) => (f.skillId ? f : { ...f, skillId: sk[0].id }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const postRequest = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api("/community/help-requests", session.accessToken, {
        method: "POST",
        body: JSON.stringify({
          title: reqForm.title,
          description: reqForm.description,
          skillId: reqForm.skillId || undefined,
          location: reqForm.location || undefined,
        }),
      });
      setReqForm({ title: "", description: "", skillId: skills[0]?.id ?? "", location: "" });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  const saveSkill = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api("/community/me/skills", session.accessToken, {
        method: "POST",
        body: JSON.stringify(skillForm),
      });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  const offerHelp = async (requestId: string) => {
    const message = offerMsg[requestId]?.trim();
    if (!message) return alert("Write a short offer message first.");
    try {
      await api(`/community/help-requests/${requestId}/offers`, session.accessToken, {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setOfferMsg((m) => ({ ...m, [requestId]: "" }));
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  const setOfferStatus = async (offerId: string, status: "ACCEPTED" | "REJECTED") => {
    try {
      await api(`/community/offers/${offerId}/status`, session.accessToken, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-white">Skill Exchange & Help</h2>
          <p className="text-slate-400 text-xs mt-0.5">Request help or offer soldering, coding, 3D printing, and more</p>
        </div>
        <div className="flex gap-2">
          {(["requests", "helpers", "myskills"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${tab === t ? "bg-[#2EC4C3] text-[#0F172A]" : "bg-white/[0.04] text-slate-400 border border-white/[0.08]"}`}
            >
              {t === "requests" ? "Help Requests" : t === "helpers" ? "Helpers" : "My Skills"}
            </button>
          ))}
        </div>
      </div>

      {loading && <Card className="p-8 text-center text-slate-400 text-sm">Loading community…</Card>}

      {tab === "requests" && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-4 lg:col-span-1 h-fit">
            <p className="text-white text-sm font-semibold mb-3 flex items-center gap-2"><Plus size={14} /> Ask for help</p>
            <form onSubmit={postRequest} className="space-y-2">
              <input className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white" placeholder="Title" value={reqForm.title} onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })} required />
              <textarea className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white min-h-[80px]" placeholder="Describe what you need" value={reqForm.description} onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })} required />
              <select className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white" value={reqForm.skillId} onChange={(e) => setReqForm({ ...reqForm, skillId: e.target.value })}>
                {skills.map((s) => <option key={s.id} value={s.id}>{s.category}: {s.name}</option>)}
              </select>
              <input className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white" placeholder="Campus location" value={reqForm.location} onChange={(e) => setReqForm({ ...reqForm, location: e.target.value })} />
              <button className="w-full bg-[#2EC4C3] text-[#0F172A] font-bold text-xs py-2 rounded-xl">Post request</button>
            </form>
          </Card>

          <div className="lg:col-span-2 space-y-3">
            {requests.length === 0 && <Card className="p-6 text-slate-400 text-sm">No open help requests yet.</Card>}
            {requests.map((r) => (
              <Card key={r.id} className="p-4">
                <p className="text-white text-sm font-semibold">{r.title}</p>
                <p className="text-slate-400 text-xs mt-1">{r.description}</p>
                <div className="flex flex-wrap gap-2 mt-2 text-[10px] text-slate-400">
                  <span className="px-2 py-0.5 rounded-full bg-white/[0.05]">{r.skill?.name ?? "General"}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#2EC4C3]/10 text-[#2EC4C3]">{r.status}</span>
                  {r.location && <span className="flex items-center gap-1"><MapPin size={10} />{r.location}</span>}
                  <span>by {r.requester.firstName} {r.requester.lastName}</span>
                </div>

                {r.offers?.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {r.offers.map((o) => (
                      <div key={o.id} className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-white font-medium">{o.helper.firstName} {o.helper.lastName} · {o.status}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{o.message}</p>
                        </div>
                        {r.requester.id === session.user.id && o.status === "PENDING" && (
                          <div className="flex gap-1">
                            <button onClick={() => setOfferStatus(o.id, "ACCEPTED")} className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400"><CheckCircle size={14} /></button>
                            <button onClick={() => setOfferStatus(o.id, "REJECTED")} className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400"><XCircle size={14} /></button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                  {r.requester.id === session.user.id && r.status === "IN_PROGRESS" && (
                    <button
                      onClick={async () => {
                        try {
                          await api(`/community/help-requests/${r.id}/status`, session.accessToken, {
                            method: "PATCH",
                            body: JSON.stringify({ status: "COMPLETED" }),
                          });
                          await load();
                        } catch (err) {
                          alert(err instanceof Error ? err.message : "Failed");
                        }
                      }}
                      className="mt-3 px-3 py-1.5 rounded-xl bg-[#2EC4C3] text-[#0F172A] text-xs font-bold"
                    >
                      Mark help completed
                    </button>
                  )}

                  {r.requester.id !== session.user.id && (r.status === "OPEN" || r.status === "MATCHED") && (
                  <div className="mt-3 flex gap-2">
                    <input
                      className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white"
                      placeholder="Offer your help…"
                      value={offerMsg[r.id] ?? ""}
                      onChange={(e) => setOfferMsg({ ...offerMsg, [r.id]: e.target.value })}
                    />
                    <button onClick={() => offerHelp(r.id)} className="px-3 rounded-xl bg-[#3B82F6] text-white text-xs font-bold flex items-center gap-1">
                      <Send size={12} /> Offer
                    </button>
                  </div>
                  )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "helpers" && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {helpers.map((h) => (
            <Card key={h.id} className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center text-xs font-bold text-white">
                  {(h.user?.firstName?.[0] ?? "?")}{(h.user?.lastName?.[0] ?? "")}
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">{h.user?.firstName} {h.user?.lastName}</p>
                  <p className="text-[10px] text-slate-400">{h.user?.campus} · {h.level}</p>
                </div>
              </div>
              <p className="text-[#2EC4C3] text-xs font-semibold flex items-center gap-1"><Wrench size={12} /> {h.skill.name}</p>
              <p className="text-[11px] text-slate-400 mt-1">{h.bio || "Available to help on campus."}</p>
              <div className="mt-2 flex items-center gap-1 text-[10px] text-amber-400">
                <Star size={10} className="fill-amber-400" /> rep {h.user?.reputationScore ?? "—"}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "myskills" && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-4">
            <p className="text-white text-sm font-semibold mb-3 flex items-center gap-2"><Sparkles size={14} /> Register a skill</p>
            <form onSubmit={saveSkill} className="space-y-2">
              <select className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white" value={skillForm.skillId} onChange={(e) => setSkillForm({ ...skillForm, skillId: e.target.value })}>
                {skills.map((s) => <option key={s.id} value={s.id}>{s.category}: {s.name}</option>)}
              </select>
              <select className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white" value={skillForm.level} onChange={(e) => setSkillForm({ ...skillForm, level: e.target.value })}>
                {["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"].map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <textarea className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white min-h-[70px]" placeholder="Short bio" value={skillForm.bio} onChange={(e) => setSkillForm({ ...skillForm, bio: e.target.value })} />
              <button className="w-full bg-[#2EC4C3] text-[#0F172A] font-bold text-xs py-2 rounded-xl">Save skill</button>
            </form>
          </Card>
          <div className="space-y-2">
            {mySkills.length === 0 && <Card className="p-6 text-slate-400 text-sm">You have not registered skills yet.</Card>}
            {mySkills.map((s) => (
              <Card key={s.id} className="p-4 flex items-center gap-3">
                <Users size={16} className="text-[#2EC4C3]" />
                <div>
                  <p className="text-white text-sm font-semibold">{s.skill.name}</p>
                  <p className="text-[11px] text-slate-400">{s.level} · {s.bio || "No bio"}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
