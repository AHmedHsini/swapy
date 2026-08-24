import { useState, useEffect, type ReactNode } from "react";
import {
  Star, MessageCircle, Flag, ChevronRight, Plus, ArrowLeft,
  CheckCircle, AlertTriangle, ShieldCheck, Send, RefreshCw,
} from "lucide-react";

// ─── TYPES ───────────────────────────────────────────────────────────────────

export type Page =
  | "landing" | "login" | "dashboard" | "marketplace" | "product"
  | "repair" | "sustainability" | "profile"
  | "my-feedback" | "create-feedback" | "feedback-detail"
  | "my-complaints" | "create-complaint" | "complaint-detail"
  | "admin-complaints";

export interface AuthUser {
  id: string; firstName: string; lastName: string; email: string; role: string;
}
export interface AuthSession {
  accessToken: string; tokenType: "Bearer"; user: AuthUser;
}
export interface UserProfile {
  id: string; firstName: string; lastName: string; email: string; imageUrl?: string | null;
}
export interface MyTransaction {
  id: string;
  transactionType: string;
  status: string;
  completedAt: string | null;
  listing: { id: string; title: string } | null;
  otherParty: UserProfile;
  feedbackAlreadySubmitted: boolean;
}
export interface UserFeedback {
  id: string; transactionId: string; senderId: string; receiverId: string;
  rating: number; comment?: string | null; createdAt: string;
  sender: UserProfile; receiver: UserProfile;
  transaction: { id: string; transactionType: string; status: string; completedAt?: string | null };
  complaint?: Complaint | null;
}
export interface Complaint {
  id: string; feedbackId: string; userId: string; subject: string;
  description: string; status: "PENDING" | "SEEN" | "ANSWERED";
  adminReply?: string | null; createdAt: string; updatedAt: string;
  feedback?: UserFeedback; user?: UserProfile;
}

// ─── API ─────────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:4000/api";

const get = async <T,>(path: string, token: string): Promise<T> => {
  const r = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.error?.message ?? "Request failed");
  return d as T;
};

const post = async <T,>(path: string, body: unknown, token: string): Promise<T> => {
  const r = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.error?.message ?? "Request failed");
  return d as T;
};

const patch = async <T,>(path: string, body: unknown, token: string): Promise<T> => {
  const r = await fetch(`${API_BASE}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.error?.message ?? "Request failed");
  return d as T;
};

// ─── SHARED UI ────────────────────────────────────────────────────────────────

const Card = ({ children, className = "", onClick }: {
  children: ReactNode; className?: string; onClick?: () => void;
}) => (
  <div
    className={`bg-[#1E293B] border border-white/[0.07] rounded-[18px] ${className}`}
    onClick={onClick}
  >
    {children}
  </div>
);

const Stars = ({ rating, size = 12, interactive = false, onRate }: {
  rating: number; size?: number; interactive?: boolean; onRate?: (r: number) => void;
}) => {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={!interactive}
          onMouseEnter={() => interactive && setHovered(i)}
          onMouseLeave={() => interactive && setHovered(0)}
          onClick={() => interactive && onRate?.(i)}
          className={interactive ? "cursor-pointer" : "cursor-default"}
        >
          <Star
            size={size}
            className={i <= (hovered || rating) ? "text-[#F59E0B] fill-[#F59E0B]" : "text-slate-600"}
          />
        </button>
      ))}
    </div>
  );
};

const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    PENDING: "bg-[#F59E0B]/15 text-[#F59E0B]",
    SEEN: "bg-[#3B82F6]/15 text-[#3B82F6]",
    ANSWERED: "bg-[#10B981]/15 text-[#10B981]",
  };
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${map[status] ?? "bg-white/10 text-white"}`}>
      {status}
    </span>
  );
};

const Avatar = ({ user }: { user: UserProfile }) => (
  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0">
    {user.firstName[0]}{user.lastName[0]}
  </div>
);

const Textarea = ({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <div>
    <label className="text-xs text-slate-400 mb-1 block">{label}</label>
    <textarea
      {...props}
      className="w-full bg-[#0F172A] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#2EC4C3]/50 transition-colors resize-none"
    />
  </div>
);

const InputField = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="text-xs text-slate-400 mb-1 block">{label}</label>
    <input
      {...props}
      className="w-full bg-[#0F172A] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#2EC4C3]/50 transition-colors"
    />
  </div>
);

const Btn = ({ children, onClick, disabled, variant = "primary", className = "" }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean;
  variant?: "primary" | "secondary" | "danger"; className?: string;
}) => {
  const cls = {
    primary: "bg-[#2EC4C3] text-[#0F172A] hover:bg-[#2EC4C3]/90 shadow-[0_0_16px_rgba(46,196,195,0.3)]",
    secondary: "border border-white/[0.12] text-slate-300 hover:bg-white/[0.04]",
    danger: "border border-red-400/30 text-red-400 hover:bg-red-400/10",
  }[variant];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${cls} ${className}`}
    >
      {children}
    </button>
  );
};

/** Consistent back button used on every page */
const Back = ({ nav, to, label = "Back" }: { nav: (p: Page) => void; to: Page; label?: string }) => (
  <button
    onClick={() => nav(to)}
    className="flex items-center gap-1.5 text-slate-400 hover:text-white text-xs mb-5 transition-colors"
  >
    <ArrowLeft size={13} /> {label}
  </button>
);

const EmptyState = ({ icon: Icon, title, hint, action }: {
  icon: React.ElementType; title: string; hint?: string; action?: ReactNode;
}) => (
  <Card className="p-10 text-center">
    <Icon size={28} className="text-slate-600 mx-auto mb-3" />
    <p className="text-slate-400 text-sm mb-1">{title}</p>
    {hint && <p className="text-slate-500 text-xs mb-4">{hint}</p>}
    {action}
  </Card>
);

// ─── 1. MY FEEDBACK PAGE ─────────────────────────────────────────────────────

export function MyFeedbackPage({ nav, session, onViewDetail }: {
  nav: (p: Page) => void;
  session: AuthSession;
  onViewDetail: (fb: UserFeedback) => void;
}) {
  const [tab, setTab] = useState<"sent" | "received">("sent");
  const [items, setItems] = useState<UserFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    get<UserFeedback[]>(`/feedback/${tab}`, session.accessToken)
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [tab, session.accessToken]);

  return (
    <div className="min-h-screen bg-[#0F172A] text-white">
      <div className="max-w-3xl mx-auto px-5 py-8">
        <Back nav={nav} to="dashboard" label="Dashboard" />

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">My Feedback</h1>
            <p className="text-slate-400 text-xs mt-0.5">Feedback you've sent or received</p>
          </div>
          <Btn onClick={() => nav("create-feedback")} variant="primary">
            <Plus size={12} className="inline mr-1" /> New Feedback
          </Btn>
        </div>

        <div className="flex bg-white/[0.05] rounded-xl p-1 mb-5 w-fit">
          {(["sent", "received"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-lg text-xs font-semibold transition-all ${tab === t ? "bg-[#1E293B] text-white" : "text-slate-400 hover:text-white"}`}
            >
              {t === "sent" ? "Sent" : "Received"}
            </button>
          ))}
        </div>

        {loading && <p className="text-slate-400 text-xs text-center py-12">Loading…</p>}
        {error && <p className="text-red-400 text-xs text-center py-8 bg-red-500/10 rounded-xl px-4">{error}</p>}
        {!loading && !error && items.length === 0 && (
          <EmptyState
            icon={MessageCircle}
            title="No feedback yet."
            hint={tab === "sent" ? "Complete a transaction to leave feedback." : undefined}
            action={tab === "sent" ? <Btn onClick={() => nav("create-feedback")} variant="primary">Give Feedback</Btn> : undefined}
          />
        )}

        <div className="space-y-3">
          {items.map((fb) => (
            <Card
              key={fb.id}
              className="p-4 hover:border-white/[0.14] transition-all cursor-pointer"
              onClick={() => onViewDetail(fb)}
            >
              <div className="flex items-start gap-3">
                <Avatar user={tab === "sent" ? fb.receiver : fb.sender} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-white text-xs font-semibold truncate">
                      {tab === "sent"
                        ? `To: ${fb.receiver.firstName} ${fb.receiver.lastName}`
                        : `From: ${fb.sender.firstName} ${fb.sender.lastName}`}
                    </p>
                    <Stars rating={fb.rating} />
                  </div>
                  {fb.comment && (
                    <p className="text-slate-400 text-[11px] leading-relaxed mb-2 truncate">{fb.comment}</p>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 text-[10px]">{new Date(fb.createdAt).toLocaleDateString()}</span>
                    <span className="text-slate-600 text-[10px]">·</span>
                    <span className="text-slate-500 text-[10px]">{fb.transaction.transactionType}</span>
                    {fb.complaint && <StatusBadge status={fb.complaint.status} />}
                  </div>
                </div>
                <ChevronRight size={16} className="text-[#2EC4C3] flex-shrink-0 mt-1" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 2. CREATE FEEDBACK PAGE (transaction dropdown — no manual ID) ───────────

export function CreateFeedbackPage({ nav, session }: {
  nav: (p: Page) => void;
  session: AuthSession;
}) {
  const [transactions, setTransactions] = useState<MyTransaction[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [txError, setTxError] = useState("");

  const [selectedTx, setSelectedTx] = useState<MyTransaction | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    get<MyTransaction[]>("/feedback/my-transactions", session.accessToken)
      .then(setTransactions)
      .catch((e) => setTxError(e.message))
      .finally(() => setLoadingTx(false));
  }, [session.accessToken]);

  const eligibleTransactions = transactions.filter((tx) => !tx.feedbackAlreadySubmitted);

  const submit = async () => {
    if (!selectedTx) { setError("Please select a transaction."); return; }
    if (rating === 0) { setError("Please select a rating."); return; }
    setSubmitting(true);
    setError("");
    try {
      await post(
        "/feedback",
        {
          transactionId: selectedTx.id,
          receiverId: selectedTx.otherParty.id,
          rating,
          comment: comment.trim() || undefined,
        },
        session.accessToken
      );
      nav("my-feedback");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-white">
      <div className="max-w-lg mx-auto px-5 py-8">
        <Back nav={nav} to="my-feedback" label="My Feedback" />
        <h1 className="text-xl font-bold text-white mb-1">Give Feedback</h1>
        <p className="text-slate-400 text-xs mb-6">Rate a participant from a completed transaction</p>

        <Card className="p-5 space-y-5">
          {/* Transaction selector */}
          <div>
            <label className="text-xs text-slate-400 mb-2 block">Select Transaction *</label>
            {loadingTx && <p className="text-slate-500 text-xs py-2">Loading your transactions…</p>}
            {txError && <p className="text-red-400 text-xs py-2">{txError}</p>}
            {!loadingTx && !txError && eligibleTransactions.length === 0 && (
              <div className="bg-[#0F172A] border border-white/[0.08] rounded-xl p-4 text-center">
                <RefreshCw size={18} className="text-slate-600 mx-auto mb-2" />
                <p className="text-slate-400 text-xs">No completed transactions available for feedback.</p>
                <p className="text-slate-500 text-[10px] mt-1">All transactions already have feedback, or none are completed yet.</p>
              </div>
            )}
            {!loadingTx && eligibleTransactions.length > 0 && (
              <div className="space-y-2">
                {eligibleTransactions.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className={`w-full text-left rounded-xl border p-3 transition-all ${
                      selectedTx?.id === tx.id
                        ? "border-[#2EC4C3]/50 bg-[#2EC4C3]/10"
                        : "border-white/[0.08] bg-[#0F172A] hover:border-white/[0.16]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar user={tx.otherParty} />
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-xs font-semibold truncate">
                          {tx.otherParty.firstName} {tx.otherParty.lastName}
                        </p>
                        <p className="text-slate-400 text-[10px]">
                          {tx.listing?.title ?? "Transaction"} · {tx.transactionType}
                        </p>
                        {tx.completedAt && (
                          <p className="text-slate-500 text-[10px]">
                            Completed: {new Date(tx.completedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      {selectedTx?.id === tx.id && (
                        <CheckCircle size={14} className="text-[#2EC4C3] flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {/* Show already-submitted ones as disabled */}
            {!loadingTx && transactions.filter((tx) => tx.feedbackAlreadySubmitted).length > 0 && (
              <div className="mt-3">
                <p className="text-slate-500 text-[10px] mb-1">Already reviewed:</p>
                {transactions.filter((tx) => tx.feedbackAlreadySubmitted).map((tx) => (
                  <div key={tx.id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.02] border border-white/[0.04] mb-1 opacity-50">
                    <Avatar user={tx.otherParty} />
                    <p className="text-slate-400 text-[10px] truncate">
                      {tx.otherParty.firstName} {tx.otherParty.lastName} — {tx.listing?.title ?? tx.transactionType}
                    </p>
                    <CheckCircle size={11} className="text-[#10B981] ml-auto flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rating */}
          <div>
            <label className="text-xs text-slate-400 mb-2 block">Rating *</label>
            <Stars rating={rating} size={28} interactive onRate={setRating} />
            {rating > 0 && (
              <p className="text-[#F59E0B] text-[10px] mt-1">
                {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][rating]}
              </p>
            )}
          </div>

          {/* Comment */}
          <Textarea
            label="Comment (optional)"
            placeholder="Share your experience with this transaction…"
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          {error && (
            <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>
          )}

          <Btn
            onClick={submit}
            disabled={submitting || !selectedTx || rating === 0}
            variant="primary"
            className="w-full justify-center"
          >
            {submitting ? "Submitting…" : "Submit Feedback"}
          </Btn>
        </Card>
      </div>
    </div>
  );
}

// ─── 3. FEEDBACK DETAIL PAGE ──────────────────────────────────────────────────

export function FeedbackDetailPage({ nav, session, feedback, onCreateComplaint }: {
  nav: (p: Page) => void;
  session: AuthSession;
  feedback: UserFeedback | null;
  onCreateComplaint: (fb: UserFeedback) => void;
}) {
  const [detail, setDetail] = useState<UserFeedback | null>(feedback);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!feedback) { setLoading(false); return; }
    setLoading(true);
    get<UserFeedback>(`/feedback/${feedback.id}`, session.accessToken)
      .then(setDetail)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [feedback?.id, session.accessToken]);

  if (loading) return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
      <p className="text-slate-400 text-sm">Loading…</p>
    </div>
  );
  if (!detail) return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
      <div className="text-center">
        <p className="text-slate-400 text-sm mb-4">Feedback not found.</p>
        <Btn onClick={() => nav("my-feedback")} variant="secondary">Go to My Feedback</Btn>
      </div>
    </div>
  );

  const isSender = detail.senderId === session.user.id;

  return (
    <div className="min-h-screen bg-[#0F172A] text-white">
      <div className="max-w-lg mx-auto px-5 py-8">
        <Back nav={nav} to="my-feedback" label="My Feedback" />
        <h1 className="text-xl font-bold text-white mb-6">Feedback Detail</h1>

        <Card className="p-5 space-y-4 mb-4">
          <div className="flex items-center gap-3">
            <Avatar user={isSender ? detail.receiver : detail.sender} />
            <div>
              <p className="text-white text-sm font-semibold">
                {isSender
                  ? `Feedback to ${detail.receiver.firstName} ${detail.receiver.lastName}`
                  : `Feedback from ${detail.sender.firstName} ${detail.sender.lastName}`}
              </p>
              <p className="text-slate-400 text-[10px]">{new Date(detail.createdAt).toLocaleString()}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Stars rating={detail.rating} size={18} />
            <span className="text-slate-400 text-xs font-medium">{detail.rating} / 5</span>
          </div>

          {detail.comment && (
            <div className="bg-white/[0.03] rounded-xl p-3 border border-white/[0.06]">
              <p className="text-slate-200 text-xs leading-relaxed">{detail.comment}</p>
            </div>
          )}

          <div className="pt-2 border-t border-white/[0.06] space-y-1 text-[10px] text-slate-500">
            <p>Type: <span className="text-slate-300">{detail.transaction.transactionType}</span></p>
            {detail.transaction.completedAt && (
              <p>Completed: <span className="text-slate-300">{new Date(detail.transaction.completedAt).toLocaleDateString()}</span></p>
            )}
          </div>
        </Card>

        {/* Complaint section */}
        {detail.complaint ? (
          <Card className="p-4 border-[#F59E0B]/20">
            <div className="flex items-center gap-2 mb-3">
              <Flag size={13} className="text-[#F59E0B]" />
              <p className="text-[#F59E0B] text-xs font-semibold">Complaint Filed</p>
              <StatusBadge status={detail.complaint.status} />
            </div>
            <p className="text-white text-xs font-semibold mb-1">{detail.complaint.subject}</p>
            <p className="text-slate-400 text-[11px] leading-relaxed">{detail.complaint.description}</p>
            {detail.complaint.adminReply && (
              <div className="mt-3 bg-[#10B981]/10 border border-[#10B981]/20 rounded-xl p-3">
                <p className="text-[#10B981] text-[10px] font-semibold mb-1">Admin Reply</p>
                <p className="text-slate-200 text-xs leading-relaxed">{detail.complaint.adminReply}</p>
              </div>
            )}
            <button
              onClick={() => nav("my-complaints")}
              className="mt-3 text-[#2EC4C3] text-xs hover:underline"
            >
              View in My Complaints →
            </button>
          </Card>
        ) : isSender ? (
          <Btn
            onClick={() => onCreateComplaint(detail)}
            variant="danger"
            className="w-full justify-center"
          >
            <Flag size={12} className="inline mr-1.5" /> Create Complaint
          </Btn>
        ) : null}
      </div>
    </div>
  );
}

// ─── 4. MY COMPLAINTS PAGE ────────────────────────────────────────────────────

export function MyComplaintsPage({ nav, session, onViewDetail }: {
  nav: (p: Page) => void;
  session: AuthSession;
  onViewDetail: (c: Complaint) => void;
}) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    get<Complaint[]>("/complaints/my", session.accessToken)
      .then(setComplaints)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [session.accessToken]);

  return (
    <div className="min-h-screen bg-[#0F172A] text-white">
      <div className="max-w-3xl mx-auto px-5 py-8">
        <Back nav={nav} to="dashboard" label="Dashboard" />

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">My Complaints</h1>
            <p className="text-slate-400 text-xs mt-0.5">Complaints you've filed</p>
          </div>
          <Btn onClick={() => nav("my-feedback")} variant="secondary">
            View Feedback
          </Btn>
        </div>

        {loading && <p className="text-slate-400 text-xs text-center py-12">Loading…</p>}
        {error && <p className="text-red-400 text-xs text-center py-8 bg-red-500/10 rounded-xl px-4">{error}</p>}
        {!loading && !error && complaints.length === 0 && (
          <EmptyState
            icon={Flag}
            title="No complaints yet."
            hint="Open a feedback item and click 'Create Complaint' to file one."
            action={<Btn onClick={() => nav("my-feedback")} variant="secondary">Go to My Feedback</Btn>}
          />
        )}

        <div className="space-y-3">
          {complaints.map((c) => (
            <Card
              key={c.id}
              className="p-4 hover:border-white/[0.14] transition-all cursor-pointer"
              onClick={() => onViewDetail(c)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <StatusBadge status={c.status} />
                    <span className="text-slate-500 text-[10px]">{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-white text-xs font-semibold truncate mb-1">{c.subject}</p>
                  {c.feedback && (
                    <p className="text-slate-400 text-[10px]">
                      Feedback: {c.feedback.rating}★ · {c.feedback.receiver?.firstName} {c.feedback.receiver?.lastName}
                    </p>
                  )}
                  {c.adminReply && (
                    <p className="text-[#10B981] text-[10px] mt-1 font-medium">Admin replied ✓</p>
                  )}
                </div>
                <ChevronRight size={14} className="text-slate-500 flex-shrink-0 mt-1" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 5. CREATE COMPLAINT PAGE (auto-linked to feedback — no manual ID) ────────

export function CreateComplaintPage({ nav, session, feedback }: {
  nav: (p: Page) => void;
  session: AuthSession;
  feedback: UserFeedback | null;
}) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!feedback) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle size={28} className="text-[#F59E0B] mx-auto mb-3" />
          <p className="text-slate-400 text-sm mb-4">No feedback selected.</p>
          <p className="text-slate-500 text-xs mb-5">Please open a feedback item and click "Create Complaint".</p>
          <Btn onClick={() => nav("my-feedback")} variant="secondary">Go to My Feedback</Btn>
        </div>
      </div>
    );
  }

  const submit = async () => {
    if (!subject.trim()) { setError("Subject is required."); return; }
    if (!description.trim()) { setError("Description is required."); return; }
    setSubmitting(true);
    setError("");
    try {
      await post(
        "/complaints",
        { feedbackId: feedback.id, subject: subject.trim(), description: description.trim() },
        session.accessToken
      );
      nav("my-complaints");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-white">
      <div className="max-w-lg mx-auto px-5 py-8">
        <Back nav={nav} to="feedback-detail" label="Back to Feedback" />
        <h1 className="text-xl font-bold text-white mb-1">Create Complaint</h1>
        <p className="text-slate-400 text-xs mb-6">Your complaint will be automatically linked to this feedback</p>

        {/* Linked feedback preview — read only, no manual input */}
        <Card className="p-4 mb-4 border-[#2EC4C3]/20">
          <p className="text-[#2EC4C3] text-[10px] font-semibold uppercase tracking-wider mb-2">Linked Feedback</p>
          <div className="flex items-center gap-3">
            <Avatar user={feedback.receiver} />
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-semibold">
                {feedback.receiver.firstName} {feedback.receiver.lastName}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <Stars rating={feedback.rating} size={10} />
                <span className="text-slate-400 text-[10px]">{feedback.transaction.transactionType}</span>
              </div>
            </div>
          </div>
          {feedback.comment && (
            <p className="text-slate-400 text-[10px] mt-2 line-clamp-2">{feedback.comment}</p>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <InputField
            label="Subject *"
            placeholder="Brief description of the issue"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={255}
          />
          <Textarea
            label="Description *"
            placeholder="Explain in detail what happened and why you are filing this complaint…"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {error && (
            <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>
          )}
          <Btn
            onClick={submit}
            disabled={submitting || !subject.trim() || !description.trim()}
            variant="primary"
            className="w-full justify-center"
          >
            {submitting ? "Submitting…" : "Submit Complaint"}
          </Btn>
        </Card>
      </div>
    </div>
  );
}

// ─── 6. COMPLAINT DETAIL PAGE ─────────────────────────────────────────────────

export function ComplaintDetailPage({ nav, session, complaint }: {
  nav: (p: Page) => void;
  session: AuthSession;
  complaint: Complaint | null;
}) {
  const [detail, setDetail] = useState<Complaint | null>(complaint);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!complaint) { setLoading(false); return; }
    setLoading(true);
    get<Complaint>(`/complaints/${complaint.id}`, session.accessToken)
      .then(setDetail)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [complaint?.id, session.accessToken]);

  if (loading) return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
      <p className="text-slate-400 text-sm">Loading…</p>
    </div>
  );
  if (!detail) return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
      <div className="text-center">
        <p className="text-slate-400 text-sm mb-4">Complaint not found.</p>
        <Btn onClick={() => nav("my-complaints")} variant="secondary">My Complaints</Btn>
      </div>
    </div>
  );

  const isAdmin = session.user.role === "ADMIN";
  const backTo: Page = isAdmin ? "admin-complaints" : "my-complaints";
  const backLabel = isAdmin ? "All Complaints" : "My Complaints";

  return (
    <div className="min-h-screen bg-[#0F172A] text-white">
      <div className="max-w-lg mx-auto px-5 py-8">
        <Back nav={nav} to={backTo} label={backLabel} />

        <div className="flex items-center gap-3 mb-6">
          <h1 className="text-xl font-bold text-white flex-1">Complaint Detail</h1>
          <StatusBadge status={detail.status} />
        </div>

        {/* Main complaint info */}
        <Card className="p-5 space-y-4 mb-4">
          <div>
            <p className="text-slate-400 text-[10px] uppercase tracking-wider mb-1">Subject</p>
            <p className="text-white text-sm font-semibold">{detail.subject}</p>
          </div>
          <div>
            <p className="text-slate-400 text-[10px] uppercase tracking-wider mb-1">Description</p>
            <p className="text-slate-200 text-xs leading-relaxed">{detail.description}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-[10px] text-slate-500 pt-2 border-t border-white/[0.06]">
            <span>Filed: {new Date(detail.createdAt).toLocaleString()}</span>
            <span>Updated: {new Date(detail.updatedAt).toLocaleString()}</span>
          </div>
          {isAdmin && detail.user && (
            <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
              <Avatar user={detail.user} />
              <div>
                <p className="text-white text-xs font-semibold">{detail.user.firstName} {detail.user.lastName}</p>
                <p className="text-slate-400 text-[10px]">{detail.user.email}</p>
              </div>
            </div>
          )}
        </Card>

        {/* Related feedback */}
        {detail.feedback && (
          <Card className="p-4 mb-4 border-[#2EC4C3]/15">
            <p className="text-[#2EC4C3] text-[10px] font-semibold uppercase tracking-wider mb-2">Related Feedback</p>
            <div className="flex items-center gap-2 mb-1">
              <Stars rating={detail.feedback.rating} size={12} />
              <span className="text-slate-400 text-[10px]">
                {detail.feedback.sender?.firstName} → {detail.feedback.receiver?.firstName} {detail.feedback.receiver?.lastName}
              </span>
            </div>
            {detail.feedback.comment && (
              <p className="text-slate-400 text-[10px] leading-relaxed">{detail.feedback.comment}</p>
            )}
            <p className="text-slate-500 text-[10px] mt-1">{detail.feedback.transaction?.transactionType}</p>
          </Card>
        )}

        {/* Admin reply */}
        {detail.adminReply ? (
          <Card className="p-4 border-[#10B981]/20">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck size={13} className="text-[#10B981]" />
              <p className="text-[#10B981] text-xs font-semibold">Admin Response</p>
            </div>
            <p className="text-slate-200 text-xs leading-relaxed">{detail.adminReply}</p>
          </Card>
        ) : (
          <Card className="p-4 border-white/[0.05]">
            <div className="flex items-center gap-2">
              <AlertTriangle size={13} className="text-[#F59E0B]" />
              <p className="text-slate-400 text-xs">No admin reply yet. You'll be notified when the admin responds.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// ─── 7. ADMIN COMPLAINTS DASHBOARD ───────────────────────────────────────────

export function AdminComplaintsPage({ nav, session, onViewDetail }: {
  nav: (p: Page) => void;
  session: AuthSession;
  onViewDetail: (c: Complaint) => void;
}) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStatus) params.set("status", filterStatus);
    if (search.trim()) params.set("search", search.trim());
    get<Complaint[]>(`/complaints?${params}`, session.accessToken)
      .then(setComplaints)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filterStatus, session.accessToken]);

  const markSeen = async (id: string) => {
    try {
      await patch(`/complaints/${id}/seen`, {}, session.accessToken);
      load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    }
  };

  const submitReply = async () => {
    if (!replyId || !replyText.trim()) return;
    setSubmitting(true);
    try {
      await patch(`/complaints/${replyId}/reply`, { reply: replyText.trim() }, session.accessToken);
      setReplyId(null);
      setReplyText("");
      load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-white">
      <div className="max-w-4xl mx-auto px-5 py-8">
        <Back nav={nav} to="dashboard" label="Admin Dashboard" />

        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck size={18} className="text-[#EC4899]" />
              <h1 className="text-xl font-bold text-white">Complaint Dashboard</h1>
            </div>
            <p className="text-slate-400 text-xs">Review and respond to all student complaints</p>
          </div>
          <span className="text-slate-400 text-xs bg-white/[0.04] border border-white/[0.08] px-3 py-1.5 rounded-xl">
            {complaints.length} complaint{complaints.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 flex-1 min-w-[180px]">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              placeholder="Search subject, name… (Enter)"
              className="bg-transparent text-xs text-white placeholder:text-slate-500 outline-none flex-1"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {["", "PENDING", "SEEN", "ANSWERED"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-semibold transition-all ${
                  filterStatus === s
                    ? "bg-[#2EC4C3] text-[#0F172A]"
                    : "bg-white/[0.04] text-slate-400 hover:text-white border border-white/[0.08]"
                }`}
              >
                {s || "All"}
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-slate-400 text-xs text-center py-12">Loading…</p>}
        {error && <p className="text-red-400 text-xs text-center py-8 bg-red-500/10 rounded-xl px-4">{error}</p>}
        {!loading && complaints.length === 0 && (
          <EmptyState icon={CheckCircle} title="No complaints found." />
        )}

        <div className="space-y-3">
          {complaints.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex items-start gap-3">
                {c.user && <Avatar user={c.user} />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="text-white text-xs font-semibold truncate">{c.subject}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  {c.user && (
                    <p className="text-slate-400 text-[10px] mb-1">
                      {c.user.firstName} {c.user.lastName} · {c.user.email}
                    </p>
                  )}
                  <p className="text-slate-400 text-[10px] leading-relaxed line-clamp-2 mb-1">{c.description}</p>
                  {c.feedback && (
                    <p className="text-slate-500 text-[10px]">
                      Feedback: {c.feedback.rating}★
                      {c.feedback.sender ? ` · ${c.feedback.sender.firstName} → ${c.feedback.receiver?.firstName}` : ""}
                    </p>
                  )}
                  <p className="text-slate-600 text-[10px] mt-1">{new Date(c.createdAt).toLocaleString()}</p>
                  {c.adminReply && (
                    <p className="text-[#10B981] text-[10px] mt-1 font-medium">
                      Replied: {c.adminReply.slice(0, 60)}{c.adminReply.length > 60 ? "…" : ""}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => onViewDetail(c)}
                    className="text-[10px] text-[#2EC4C3] border border-[#2EC4C3]/30 px-2 py-1 rounded-lg hover:bg-[#2EC4C3]/10 transition-colors"
                  >
                    View
                  </button>
                  {c.status === "PENDING" && (
                    <button
                      onClick={() => markSeen(c.id)}
                      className="text-[10px] text-[#3B82F6] border border-[#3B82F6]/30 px-2 py-1 rounded-lg hover:bg-[#3B82F6]/10 transition-colors"
                    >
                      Mark Seen
                    </button>
                  )}
                  {c.status !== "ANSWERED" && (
                    <button
                      onClick={() => { setReplyId(c.id); setReplyText(""); }}
                      className="text-[10px] text-[#10B981] border border-[#10B981]/30 px-2 py-1 rounded-lg hover:bg-[#10B981]/10 transition-colors"
                    >
                      Reply
                    </button>
                  )}
                </div>
              </div>

              {/* Inline reply box */}
              {replyId === c.id && (
                <div className="mt-3 pt-3 border-t border-white/[0.06]">
                  <Textarea
                    label="Your Reply *"
                    placeholder="Type your response to the student…"
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <div className="flex gap-2 mt-2">
                    <Btn
                      onClick={submitReply}
                      disabled={submitting || !replyText.trim()}
                      variant="primary"
                    >
                      <Send size={11} className="inline mr-1" />
                      {submitting ? "Sending…" : "Send Reply"}
                    </Btn>
                    <Btn onClick={() => setReplyId(null)} variant="secondary">Cancel</Btn>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
