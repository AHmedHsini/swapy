import { useState, useEffect, type FormEvent, type ReactNode } from "react";
import {
  MyFeedbackPage, CreateFeedbackPage, FeedbackDetailPage,
  MyComplaintsPage, CreateComplaintPage, ComplaintDetailPage,
  AdminComplaintsPage,
  type UserFeedback, type Complaint,
} from "./pages/feedback-complaints";
import { CommunitySkillsContent } from "./pages/community-skills";
import { DealsInboxContent } from "./pages/deals-inbox";
import { GoogleSignInButton } from "./components/GoogleSignInButton";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import {
  Home, ShoppingBag, Cpu, Wrench, Leaf, Users, Bell, MessageSquare,
  Search, Star, MapPin, Package, Heart, RefreshCw, Send, Upload, Mic,
  Award, Zap, Globe, BookOpen, Laptop, Shirt, Filter, Menu, Settings,
  CheckCircle, AlertTriangle, Bookmark, Trophy, Flame, Recycle, Wind,
  DollarSign, Camera, Sparkles, Battery, Plus, Lock, Mail, Eye, EyeOff,
  BarChart2, ShieldCheck, LogOut, MessageCircle, Flag, ChevronRight,
} from "lucide-react";

type Page = "landing" | "login" | "dashboard" | "marketplace" | "tech-hub" | "product" | "repair" | "sustainability" | "profile" | "community" | "deals" | "my-feedback" | "create-feedback" | "feedback-detail" | "my-complaints" | "create-complaint" | "complaint-detail" | "admin-complaints";
type UserRole = "ADMIN" | "STUDENT";
type AuthUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
};
type AuthSession = {
  accessToken: string;
  tokenType: "Bearer";
  user: AuthUser;
};
type ApiListing = {
  id: string;
  title: string;
  description: string;
  condition: string;
  listingType: string;
  price: number | string | null;
  location: string;
  imageUrl?: string | null;
  status: string;
  category: { id: string; name: string; slug: string };
  owner: { id: string; firstName: string; lastName: string; reputationScore?: number | string };
};
type ApiCategory = { id: string; name: string; slug: string };
type LeaderRow = {
  id: string;
  firstName: string;
  lastName: string;
  reputationScore: number;
  totalPoints: number;
  riskLevel: string;
  completedTransactions: number;
};

interface RepairTicket {
  id: string;
  userId: string;
  deviceName: string;
  problemDescription: string;
  aiRecommendation: string;
  repairDifficulty: string;
  estimatedRepairCost: number;
  estimatedResaleValue: number;
  estimatedReplacementCost: number;
  status: string;
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:4000/api";
const AUTH_STORAGE_KEY = "swapy-campus-session";

const getInitials = (user?: AuthUser | null) => {
  if (!user) return "AK";
  return `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase() || "U";
};

const getDisplayName = (user?: AuthUser | null) => {
  if (!user) return "Ahmed Kassem";
  return `${user.firstName} ${user.lastName}`.trim();
};

const readStoredSession = (): AuthSession | null => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) as AuthSession : null;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
};

const clearStoredSession = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  window.location.reload();
};

const formatApiError = (data: { error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } } } | null) => {
  const fieldErrors = data?.error?.details?.fieldErrors;
  if (fieldErrors) {
    const messages = Object.entries(fieldErrors).flatMap(([field, errors]) =>
      (errors ?? []).map((message) => `${field}: ${message}`),
    );
    if (messages.length > 0) return messages.join(" · ");
  }
  return data?.error?.message ?? "Request failed";
};

const apiRequest = async <T,>(path: string, body: unknown): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(formatApiError(data));
  }
  return data as T;
};

const apiFetch = async <T,>(
  path: string,
  options?: { method?: string; body?: unknown; token?: string },
): Promise<T> => {
  const headers: Record<string, string> = {};
  if (options?.body !== undefined) headers["Content-Type"] = "application/json";
  if (options?.token) headers.Authorization = `Bearer ${options.token}`;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options?.method ?? (options?.body !== undefined ? "POST" : "GET"),
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(formatApiError(data));
  }
  return data as T;
};

// ─── DATA ──────────────────────────────────────────────────────────────────

const co2Data = [
  { month: "Sep", value: 12 }, { month: "Oct", value: 28 },
  { month: "Nov", value: 45 }, { month: "Dec", value: 38 },
  { month: "Jan", value: 62 }, { month: "Feb", value: 78 },
  { month: "Mar", value: 95 }, { month: "Apr", value: 112 },
];

const moneyData = [
  { month: "Sep", value: 240 }, { month: "Oct", value: 580 },
  { month: "Nov", value: 920 }, { month: "Dec", value: 780 },
  { month: "Jan", value: 1240 }, { month: "Feb", value: 1680 },
  { month: "Mar", value: 2100 }, { month: "Apr", value: 2450 },
];

const pieData = [
  { name: "Electronics", value: 35, fill: "#2EC4C3" },
  { name: "Books", value: 28, fill: "#3B82F6" },
  { name: "Clothes", value: 20, fill: "#F59E0B" },
  { name: "Other", value: 17, fill: "#8B5CF6" },
];

const chatHistory = [
  { role: "ai", text: "Hello! I am the Swapy AI Repair Assistant. Describe your device issue and I'll diagnose it, estimate repair vs buy-new cost, and suggest campus helpers if needed." },
];

const navItems = [
  { icon: Home, label: "Dashboard", page: "dashboard" as Page },
  { icon: ShoppingBag, label: "Marketplace", page: "marketplace" as Page },
  { icon: Package, label: "My Deals", page: "deals" as Page },
  { icon: Cpu, label: "Tech Hub", page: "tech-hub" as Page },
  { icon: Wrench, label: "AI Repair", page: "repair" as Page },
  { icon: Leaf, label: "Sustainability", page: "sustainability" as Page },
  { icon: Users, label: "Community", page: "community" as Page },
  { icon: MessageCircle, label: "My Feedback", page: "my-feedback" as Page },
  { icon: Flag, label: "My Complaints", page: "my-complaints" as Page },
];

type PillColor = "teal" | "blue" | "amber" | "purple" | "green" | "pink";

const CATEGORY_FALLBACK_IMGS: Record<string, string> = {
  electronics: "1553406830-ef2513450d76",
  books: "1481627834876-b7833e8f5570",
  clothes: "1532094348840-53f7a8fd914a",
  laptop: "1496181133206-80ce9b88a853",
  "tools-lab": "1518770660439-4636190af475",
};

const listingTypePill = (listingType: string): { key: string; color: PillColor; label: string } => {
  const t = listingType.toUpperCase();
  if (t === "EXCHANGE") return { key: "exchange", color: "blue", label: "Exchange" };
  if (t === "DONATION") return { key: "donate", color: "green", label: "Free" };
  if (t === "REPAIR_SERVICE") return { key: "repair", color: "amber", label: "Repair" };
  return { key: "sell", color: "teal", label: "Sale" };
};

const listingImageSrc = (listing: ApiListing, w = 400, h = 200) => {
  if (listing.imageUrl) return listing.imageUrl;
  const slug = listing.category?.slug?.toLowerCase() ?? "";
  const name = listing.category?.name?.toLowerCase() ?? "";
  const key = Object.keys(CATEGORY_FALLBACK_IMGS).find((k) => slug.includes(k) || name.includes(k));
  const img = key ? CATEGORY_FALLBACK_IMGS[key] : "1496181133206-80ce9b88a853";
  return `https://images.unsplash.com/photo-${img}?w=${w}&h=${h}&fit=crop&auto=format`;
};

const formatListingPrice = (price: number | string | null | undefined) => {
  const n = price == null || price === "" ? 0 : Number(price);
  if (!Number.isFinite(n) || n === 0) return "Free";
  return `€${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
};

const formatMetric = (value: number | string | null | undefined, suffix = "", prefix = "") => {
  const n = Number(value ?? 0);
  const formatted = Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 1 }) : "0";
  return `${prefix}${formatted}${suffix}`;
};

const badgeFromPoints = (pts: number) => {
  if (pts >= 2000) return "Circular Ambassador";
  if (pts >= 1000) return "Repair Expert";
  if (pts >= 500) return "Tech Saver";
  return "Eco Contributor";
};

const LEADER_COLORS = ["#F59E0B", "#2EC4C3", "#3B82F6", "#8B5CF6", "#10B981"];

const isTechHubListing = (listing: ApiListing) => {
  const slug = listing.category?.slug?.toLowerCase() ?? "";
  const hay = `${listing.title} ${listing.description}`.toLowerCase();
  return slug === "tools-lab" || slug === "electronics"
    || /arduino|raspberry|sensor|\bpi\b/.test(hay);
};

const transactionTypeFromListing = (listingType: string): "SALE" | "EXCHANGE" | "DONATION" => {
  const t = listingType.toUpperCase();
  if (t === "EXCHANGE") return "EXCHANGE";
  if (t === "DONATION") return "DONATION";
  return "SALE";
};

const listingCtaLabel = (listingType: string) => {
  const t = transactionTypeFromListing(listingType);
  if (t === "EXCHANGE") return "Request exchange";
  if (t === "DONATION") return "Claim donation";
  return "Buy";
};

const requestListingTransaction = async (
  listing: ApiListing,
  session: AuthSession,
  transactionType?: "SALE" | "EXCHANGE" | "DONATION",
) => {
  if (listing.owner?.id === session.user.id) {
    alert("You cannot request a transaction on your own listing.");
    return;
  }
  const type = transactionType ?? transactionTypeFromListing(listing.listingType);
  try {
    await apiFetch("/marketplace/transactions", {
      method: "POST",
      token: session.accessToken,
      body: {
        listingId: listing.id,
        transactionType: type,
      },
    });
    alert("Request sent. Track it in My Deals.");
  } catch (err) {
    alert(err instanceof Error ? err.message : "Failed to create transaction");
  }
};

const deleteListing = async (listingId: string, session: AuthSession, onDone?: () => void) => {
  if (!confirm("Delete this listing?")) return;
  try {
    await apiFetch(`/marketplace/listings/${listingId}`, {
      method: "DELETE",
      token: session.accessToken,
    });
    onDone?.();
  } catch (err) {
    alert(err instanceof Error ? err.message : "Failed to delete listing");
  }
};

// ─── SHARED COMPONENTS ─────────────────────────────────────────────────────

const pillCls: Record<PillColor, string> = {
  teal: "bg-[#2EC4C3]/15 text-[#2EC4C3]",
  blue: "bg-[#3B82F6]/15 text-[#3B82F6]",
  amber: "bg-[#F59E0B]/15 text-[#F59E0B]",
  purple: "bg-[#8B5CF6]/15 text-[#8B5CF6]",
  green: "bg-[#10B981]/15 text-[#10B981]",
  pink: "bg-[#EC4899]/15 text-[#EC4899]",
};

const Pill = ({ children, color = "teal" }: { children: ReactNode; color?: PillColor }) => (
  <span className={`${pillCls[color]} text-[10px] font-semibold px-2 py-0.5 rounded-full`}>{children}</span>
);

const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`bg-[#1E293B] border border-white/[0.07] rounded-[18px] ${className}`}>{children}</div>
);

const TooltipStyle = { backgroundColor: "#1E293B", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, fontSize: 11, color: "#fff" };

// ─── APP SHELL ─────────────────────────────────────────────────────────────

const Sidebar = ({ active, nav, collapsed, toggle, user, onLogout }: {
  active: Page; nav: (p: Page) => void; collapsed: boolean; toggle: () => void; user: AuthUser | null; onLogout: () => void;
}) => (
  <aside className={`${collapsed ? "w-[60px]" : "w-[220px]"} flex-shrink-0 h-screen bg-[#080F1C] border-r border-white/[0.06] flex flex-col transition-all duration-300`}>
    <div className="h-[60px] flex items-center px-4 gap-3 border-b border-white/[0.06]">
      <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#2EC4C3] to-[#1a9fa0] flex items-center justify-center flex-shrink-0 shadow-[0_0_12px_rgba(46,196,195,0.4)]">
        <Recycle size={13} className="text-white" />
      </div>
      {!collapsed && <span className="text-sm font-bold text-white whitespace-nowrap"><span className="text-[#2EC4C3]">Swapy</span> Campus</span>}
      <button onClick={toggle} className="ml-auto text-white/20 hover:text-white/60 transition-colors">
        <Menu size={14} />
      </button>
    </div>
    <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
      {navItems.map(({ icon: Icon, label, page }) => (
        <button key={label} onClick={() => nav(page)}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${active === page ? "bg-[#2EC4C3]/10 text-[#2EC4C3]" : "text-slate-400 hover:text-white hover:bg-white/[0.04]"}`}>
          <Icon size={15} className="flex-shrink-0" />
          {!collapsed && label}
        </button>
      ))}
    </nav>
    <div className="p-2 border-t border-white/[0.06] space-y-0.5">
      {!collapsed && (
        <button className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/[0.04] transition-all">
          <Settings size={14} /> Settings
        </button>
      )}
      <button onClick={() => nav("profile")} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/[0.04] transition-all">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0">{getInitials(user)}</div>
        {!collapsed && (
          <div className="text-left min-w-0">
            <p className="text-xs font-medium text-white truncate">{getDisplayName(user)}</p>
            <p className="text-[10px] text-slate-500">{user?.role === "ADMIN" ? "Admin" : "Student"} account</p>
          </div>
        )}
      </button>
      <button onClick={onLogout} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/[0.04] transition-all">
        <LogOut size={14} />
        {!collapsed && "Logout"}
      </button>
    </div>
  </aside>
);

const Topbar = ({ title, nav, user }: { title: string; nav: (p: Page) => void; user: AuthUser | null }) => (
  <header className="h-[60px] border-b border-white/[0.06] flex items-center px-5 gap-3 bg-[#0F172A]/95 backdrop-blur-sm sticky top-0 z-10 flex-shrink-0">
    <span className="text-sm font-semibold text-white">{title}</span>
    <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-1.5 ml-2 w-48">
      <Search size={12} className="text-slate-400 flex-shrink-0" />
      <input placeholder="Search..." className="bg-transparent text-xs text-white placeholder:text-slate-500 outline-none flex-1 w-0" />
    </div>
    <div className="ml-auto flex items-center gap-1.5">
      <button className="relative p-2 text-slate-400 hover:text-white transition-colors rounded-xl hover:bg-white/[0.04]">
        <Bell size={16} />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#F59E0B] rounded-full" />
      </button>
      <button className="p-2 text-slate-400 hover:text-white transition-colors rounded-xl hover:bg-white/[0.04]">
        <MessageSquare size={16} />
      </button>
      <button onClick={() => nav("profile")} className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center text-[10px] font-bold text-white ml-1">
        {getInitials(user)}
      </button>
    </div>
  </header>
);

const AppLayout = ({ children, active, nav, title, user = readStoredSession()?.user ?? null, onLogout = clearStoredSession }: {
  children: ReactNode; active: Page; nav: (p: Page) => void; title: string; user?: AuthUser | null; onLogout?: () => void;
}) => {
  const [col, setCol] = useState(false);
  return (
    <div className="flex h-screen bg-[#0F172A] overflow-hidden">
      <Sidebar active={active} nav={nav} collapsed={col} toggle={() => setCol(!col)} user={user} onLogout={onLogout} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar title={title} nav={nav} user={user} />
        <main className="flex-1 overflow-y-auto p-5">{children}</main>
      </div>
    </div>
  );
};

// ─── 1. LANDING PAGE ──────────────────────────────────────────────────────

const LandingPage = ({ nav }: { nav: (p: Page) => void }) => {
  const features = [
    { icon: ShoppingBag, title: "Smart Marketplace", desc: "Buy, sell, donate, and exchange items with AI-powered pricing suggestions.", color: "#2EC4C3" },
    { icon: Wrench, title: "AI Repair Assistant", desc: "Diagnose hardware issues instantly and get step-by-step repair guidance.", color: "#3B82F6" },
    { icon: Recycle, title: "Circular Exchange", desc: "Swap items across campus buildings and reduce unnecessary waste.", color: "#10B981" },
    { icon: BarChart2, title: "Sustainability Tracking", desc: "Monitor your CO₂ impact, waste reduction, and personal sustainability score.", color: "#F59E0B" },
    { icon: Cpu, title: "Tech Hub", desc: "Find Arduino kits, Raspberry Pi boards, sensors, and electronic components.", color: "#8B5CF6" },
    { icon: Trophy, title: "Gamification", desc: "Earn badges, level up, and compete on the campus sustainability leaderboard.", color: "#EC4899" },
  ];

  const heroItems = [
    { icon: Laptop, label: "MacBook Air M2", sub: "€450 · Block A", color: "#2EC4C3", cls: "top-6 left-4" },
    { icon: BookOpen, label: "Physics Textbooks", sub: "Free · Library", color: "#3B82F6", cls: "top-6 right-4" },
    { icon: Cpu, label: "Arduino Mega", sub: "€25 · Lab 3", color: "#8B5CF6", cls: "bottom-6 right-4" },
    { icon: Shirt, label: "Lab Safety Coat", sub: "€12 · Block C", color: "#F59E0B", cls: "bottom-6 left-4" },
  ];

  return (
    <div className="min-h-screen bg-[#0A0F1E] text-white overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center px-8 h-16 border-b border-white/[0.06] bg-[#0A0F1E]/80 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2EC4C3] to-[#1a9fa0] flex items-center justify-center shadow-[0_0_14px_rgba(46,196,195,0.45)]">
            <Recycle size={15} className="text-white" />
          </div>
          <span className="font-bold text-sm"><span className="text-[#2EC4C3]">Swapy</span> Campus</span>
        </div>
        <div className="ml-10 hidden md:flex items-center gap-7 text-sm text-slate-400">
          {["Marketplace", "Features", "Community", "About"].map(l => (
            <button key={l} onClick={() => nav("marketplace")} className="hover:text-white transition-colors">{l}</button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <button onClick={() => nav("login")} className="text-sm text-slate-400 hover:text-white transition-colors">Sign in</button>
          <button onClick={() => nav("login")} className="bg-[#2EC4C3] text-[#0A0F1E] font-bold text-sm px-4 py-2 rounded-full hover:bg-[#2EC4C3]/90 transition-all hover:shadow-[0_0_20px_rgba(46,196,195,0.45)]">
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-16 min-h-screen flex items-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A0F1E] via-[#0A0F1E] to-[#051828]" />
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] rounded-full bg-[#2EC4C3]/[0.06] blur-[120px] pointer-events-none" />
        <div className="absolute top-1/2 right-1/4 w-80 h-80 rounded-full bg-[#3B82F6]/[0.06] blur-[100px] pointer-events-none" />
        {/* Dot grid */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }} />

        <div className="relative z-10 max-w-6xl mx-auto px-8 w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center py-24">
          {/* Left */}
          <div>
            <div className="inline-flex items-center gap-2 bg-[#2EC4C3]/10 border border-[#2EC4C3]/20 rounded-full px-4 py-1.5 mb-7">
              <Sparkles size={11} className="text-[#2EC4C3]" />
              <span className="text-[#2EC4C3] text-xs font-semibold">AI-Powered Circular Economy Platform</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-extrabold leading-[1.06] tracking-tight mb-6">
              <span className="bg-gradient-to-r from-[#2EC4C3] to-[#3B82F6] bg-clip-text text-transparent">Reuse.</span>{" "}
              <span className="text-white">Repair.</span>
              <br />
              <span className="text-white">Exchange.</span>{" "}
              <span className="bg-gradient-to-r from-[#F59E0B] to-[#EC4899] bg-clip-text text-transparent">Sustain.</span>
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed mb-9 max-w-lg">
              The university platform for students to buy, sell, donate, and repair electronics, books, clothes, and project materials — together, sustainably.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <button onClick={() => nav("dashboard")}
                className="bg-[#2EC4C3] text-[#0A0F1E] font-bold px-7 py-3.5 rounded-full hover:bg-[#2EC4C3]/90 transition-all shadow-[0_0_30px_rgba(46,196,195,0.4)] text-sm">
                Start Swapping
              </button>
              <button onClick={() => nav("marketplace")}
                className="border border-white/15 text-white font-semibold px-7 py-3.5 rounded-full hover:bg-white/[0.06] transition-all text-sm">
                Explore Marketplace →
              </button>
            </div>
          </div>

          {/* Right — Illustration */}
          <div className="relative h-[380px] hidden lg:block">
            {/* Glows */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-72 h-72 rounded-full bg-[#2EC4C3]/10 blur-3xl absolute" />
              <div className="w-52 h-52 rounded-full bg-[#3B82F6]/10 blur-2xl absolute translate-x-10 -translate-y-8" />
            </div>
            {/* Center hub */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-28 h-28 rounded-3xl bg-gradient-to-br from-[#2EC4C3] to-[#1a9fa0] flex flex-col items-center justify-center shadow-[0_0_60px_rgba(46,196,195,0.5)] z-10">
                <Recycle size={44} className="text-white" />
                <span className="text-white text-[10px] font-bold tracking-widest mt-1">CAMPUS</span>
              </div>
              <div className="absolute w-56 h-56 rounded-full border border-dashed border-[#2EC4C3]/15 pointer-events-none" />
              <div className="absolute w-80 h-80 rounded-full border border-[#3B82F6]/8 pointer-events-none" />
            </div>
            {/* Floating item cards */}
            {heroItems.map(({ icon: Icon, label, sub, color, cls }) => (
              <div key={label} className={`absolute ${cls} bg-[#1E293B]/90 backdrop-blur-sm border border-white/[0.09] rounded-2xl p-3 flex items-center gap-2.5 shadow-2xl z-20`}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}20` }}>
                  <Icon size={14} style={{ color }} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white leading-none mb-0.5">{label}</p>
                  <p className="text-[10px] text-slate-400">{sub}</p>
                </div>
              </div>
            ))}
            {/* Battery sensor card — right middle */}
            <div className="absolute top-1/2 -translate-y-1/2 right-0 bg-[#1E293B]/90 backdrop-blur-sm border border-white/[0.09] rounded-2xl p-3 flex items-center gap-2.5 shadow-2xl z-20">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#10B981]/20">
                <Battery size={14} className="text-[#10B981]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white leading-none mb-0.5">Sensor Pack</p>
                <p className="text-[10px] text-slate-400">Exchange · Lab 1</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-14 border-y border-white/[0.06] bg-[#080E1B]">
        <div className="max-w-5xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { label: "Items Reused", value: "12,480+", color: "#2EC4C3" },
            { label: "Money Saved", value: "€124K+", color: "#3B82F6" },
            { label: "CO₂ Avoided", value: "3.2 tons", color: "#10B981" },
            { label: "Active Students", value: "4,200+", color: "#F59E0B" },
          ].map(({ label, value, color }) => (
            <div key={label}>
              <p className="text-3xl font-extrabold mb-1.5" style={{ color }}>{value}</p>
              <p className="text-slate-400 text-sm">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-24 max-w-6xl mx-auto px-8">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-white mb-3">Everything your campus needs</h2>
          <p className="text-slate-400 max-w-lg mx-auto text-sm leading-relaxed">
            One platform for circular economy, AI-powered repair, sustainability tracking, and campus community.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {features.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="bg-[#1E293B]/40 border border-white/[0.07] rounded-[18px] p-5 hover:border-white/[0.14] transition-all hover:bg-[#1E293B]/70 group cursor-default">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110" style={{ backgroundColor: `${color}15` }}>
                <Icon size={18} style={{ color }} />
              </div>
              <h3 className="text-white font-semibold mb-2 text-sm">{title}</h3>
              <p className="text-slate-400 text-xs leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA banner */}
      <section className="max-w-6xl mx-auto px-8 pb-20">
        <div className="bg-gradient-to-r from-[#2EC4C3]/15 to-[#3B82F6]/15 border border-[#2EC4C3]/20 rounded-[24px] p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#2EC4C3]/5 to-transparent" />
          <h2 className="relative text-2xl font-bold text-white mb-3">Ready to join the circular economy?</h2>
          <p className="relative text-slate-300 text-sm mb-6">Join 4,200+ students already saving money and the planet.</p>
          <button onClick={() => nav("login")}
            className="relative bg-[#2EC4C3] text-[#0A0F1E] font-bold px-8 py-3.5 rounded-full hover:bg-[#2EC4C3]/90 transition-all shadow-[0_0_30px_rgba(46,196,195,0.4)] text-sm">
            Create Free Account
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-8 bg-[#080E1B]">
        <div className="max-w-6xl mx-auto px-8 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center">
              <Recycle size={11} className="text-white" />
            </div>
            <span className="text-white font-bold text-sm"><span className="text-[#2EC4C3]">Swapy</span> Campus</span>
          </div>
          <p className="text-slate-500 text-xs">© 2025 Swapy Campus · Building a circular university economy.</p>
          <div className="flex gap-5 text-xs text-slate-500">
            {["Privacy", "Terms", "Contact"].map(l => <button key={l} className="hover:text-white transition-colors">{l}</button>)}
          </div>
        </div>
      </footer>
    </div>
  );
};

// ─── 2. LOGIN PAGE ────────────────────────────────────────────────────────

const LoginPage = ({ nav, onAuthSuccess }: { nav: (p: Page) => void; onAuthSuccess: (session: AuthSession) => void }) => {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [showPw, setShowPw] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoogleCredential = async (credential: string) => {
    setError("");
    setIsSubmitting(true);
    try {
      const session = await apiFetch<AuthSession>("/auth/google", {
        method: "POST",
        body: { credential },
      });
      onAuthSuccess(session);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Google sign-in failed");
      throw authError;
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      if (tab === "register") {
        const [firstName, ...rest] = fullName.trim().split(/\s+/);
        await apiRequest<AuthUser>("/users", {
          firstName: firstName || "New",
          lastName: rest.join(" ") || "User",
          email,
          password,
        });
      }

      const session = await apiRequest<AuthSession>("/auth/login", { email, password });
      onAuthSuccess(session);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Authentication failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0F1E] flex text-white">
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0d2035] to-[#0a1428]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#2EC4C3]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 rounded-full bg-[#3B82F6]/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2EC4C3] to-[#1a9fa0] flex items-center justify-center shadow-[0_0_14px_rgba(46,196,195,0.4)]">
            <Recycle size={15} className="text-white" />
          </div>
          <span className="font-bold"><span className="text-[#2EC4C3]">Swapy</span> Campus</span>
        </div>

        <div className="relative z-10">
          <h2 className="text-3xl font-extrabold text-white mb-4 leading-tight">
            Join students building a sustainable campus
          </h2>
          <p className="text-slate-300 text-sm mb-8 leading-relaxed">
            Buy, sell, donate, and repair with your university community. Sign in securely with Google or email.
          </p>
          <div className="space-y-3">
            {[
              { icon: Recycle, text: "Verified Google signup for trusted campus accounts" },
              { icon: Leaf, text: "Circular marketplace with measurable impact" },
              { icon: Trophy, text: "Skills exchange, repair AI, and eco rewards" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#2EC4C3]/15 flex items-center justify-center flex-shrink-0">
                  <Icon size={14} className="text-[#2EC4C3]" />
                </div>
                <span className="text-slate-200 text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 bg-white/[0.05] border border-white/[0.08] rounded-2xl p-4">
          <p className="text-slate-300 text-xs leading-relaxed">
            Google Sign-In verifies your identity with Google, then Swapy issues a secure session token. We never receive your Google password.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-[#0A0F1E]">
        <div className="w-full max-w-[340px]">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#2EC4C3] to-[#1a9fa0] flex items-center justify-center">
              <Recycle size={13} className="text-white" />
            </div>
            <span className="font-bold text-sm"><span className="text-[#2EC4C3]">Swapy</span> Campus</span>
          </div>

          <div className="flex bg-white/[0.05] rounded-xl p-1 mb-6">
            {(["login", "register"] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(""); }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? "bg-[#1E293B] text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>
                {t === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>

          <h2 className="text-xl font-bold text-white mb-1">{tab === "login" ? "Welcome back" : "Create account"}</h2>
          <p className="text-slate-400 text-sm mb-6">{tab === "login" ? "Sign in to your Swapy Campus account" : "Join the campus circular economy today"}</p>

          <GoogleSignInButton
            disabled={isSubmitting}
            onCredential={handleGoogleCredential}
            onError={(message) => setError(message)}
          />

          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-white/[0.08]" />
            <span className="text-slate-500 text-xs">or continue with email</span>
            <div className="flex-1 h-px bg-white/[0.08]" />
          </div>

          <form onSubmit={submitAuth} className="space-y-3">
            {tab === "register" && (
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Full Name</label>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Ahmed Kassem" required className="w-full bg-[#1E293B] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#2EC4C3]/50 transition-colors" />
              </div>
            )}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Email</label>
              <div className="relative">
                <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu" required className="w-full bg-[#1E293B] border border-white/[0.08] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#2EC4C3]/50 transition-colors" />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Password</label>
              <div className="relative">
                <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={tab === "register" ? "At least 8 characters" : "Password"} minLength={tab === "register" ? 8 : 1} required className="w-full bg-[#1E293B] border border-white/[0.08] rounded-xl pl-9 pr-9 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#2EC4C3]/50 transition-colors" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors">
                  {showPw ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
              {tab === "register" && <p className="mt-1 text-[11px] text-slate-500">Password must be at least 8 characters. Public signup is student-only.</p>}
            </div>
            {error && <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs text-red-200">{error}</p>}
            <button disabled={isSubmitting} type="submit" className="w-full bg-[#2EC4C3] text-[#0A0F1E] font-bold py-3 rounded-xl text-sm hover:bg-[#2EC4C3]/90 transition-all shadow-[0_0_20px_rgba(46,196,195,0.35)] mt-1 disabled:cursor-not-allowed disabled:opacity-60">
              {isSubmitting ? "Please wait..." : tab === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          {tab === "login" && import.meta.env.DEV && (
            <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[11px] text-slate-400 space-y-1">
              <p className="text-slate-300 font-medium">Local demo accounts</p>
              <p>sarah.chen@campus.edu / password123</p>
              <p>admin@campus.edu / password123</p>
            </div>
          )}

          <p className="text-center text-xs text-slate-500 mt-5">
            {tab === "login" ? "New to Swapy? " : "Already have an account? "}
            <button onClick={() => { setTab(tab === "login" ? "register" : "login"); setError(""); }} className="text-[#2EC4C3] hover:underline">
              {tab === "login" ? "Create account" : "Sign in"}
            </button>
          </p>
          <button onClick={() => nav("landing")} className="mt-5 text-slate-500 text-xs flex items-center gap-1 hover:text-white transition-colors mx-auto w-fit">
            ← Back to home
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── 3. DASHBOARD ─────────────────────────────────────────────────────────

const DashboardPage = ({ nav, session }: { nav: (p: Page) => void; session?: AuthSession }) => {
  const [listingCount, setListingCount] = useState<number | null>(null);
  const [pendingDeals, setPendingDeals] = useState<number | null>(null);
  const [repairCount, setRepairCount] = useState<number | null>(null);
  const [moneySaved, setMoneySaved] = useState<number | null>(null);
  const [co2Saved, setCo2Saved] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    setLoading(true);
    Promise.allSettled([
      apiFetch<ApiListing[]>("/marketplace/listings?mine=true", { token: session.accessToken }),
      apiFetch<{ id: string; status: string }[]>("/marketplace/transactions", { token: session.accessToken }),
      apiFetch<{
        co2KgAvoided: number | string;
        moneySaved: number | string;
      }>(`/sustainability/dashboard?userId=${session.user.id}`),
      apiFetch<RepairTicket[]>("/repair/tickets", { token: session.accessToken }),
    ]).then(([listingsRes, txsRes, dashRes, ticketsRes]) => {
      if (cancelled) return;
      if (listingsRes.status === "fulfilled") setListingCount(listingsRes.value.length);
      if (txsRes.status === "fulfilled") {
        setPendingDeals(txsRes.value.filter((t) => t.status === "REQUESTED" || t.status === "ACCEPTED").length);
      }
      if (dashRes.status === "fulfilled") {
        setMoneySaved(Number(dashRes.value.moneySaved ?? 0));
        setCo2Saved(Number(dashRes.value.co2KgAvoided ?? 0));
      }
      if (ticketsRes.status === "fulfilled") setRepairCount(ticketsRes.value.length);
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [session]);

  const kpis = [
    { title: "Active Listings", value: loading ? "…" : String(listingCount ?? 0), change: listingCount === 0 ? "List something on Marketplace" : "Your items", icon: Package, color: "#2EC4C3" },
    { title: "Pending Deals", value: loading ? "…" : String(pendingDeals ?? 0), change: pendingDeals === 0 ? "No open requests" : "Check My Deals", icon: RefreshCw, color: "#3B82F6" },
    { title: "Money Saved", value: loading ? "…" : formatMetric(moneySaved, "", "€"), change: (moneySaved ?? 0) === 0 ? "Complete swaps to track savings" : "From campus reuse", icon: DollarSign, color: "#F59E0B" },
    { title: "Repair Tickets", value: loading ? "…" : String(repairCount ?? 0), change: repairCount === 0 ? "Diagnose a device anytime" : "Open in AI Repair", icon: Wrench, color: "#8B5CF6" },
  ];
  const greetName = session?.user.firstName ?? "there";
  const pendingLabel = pendingDeals == null
    ? "Loading your campus activity…"
    : pendingDeals === 0
      ? "No pending deals — you're all caught up"
      : `You have ${pendingDeals} pending deal${pendingDeals === 1 ? "" : "s"}`;

  return (
    <AppLayout active="dashboard" nav={nav} title="Dashboard">
      <div className="mb-5">
        <h1 className="text-xl font-bold text-white">Good morning, {greetName} 👋</h1>
        <p className="text-slate-400 text-xs mt-0.5">{pendingLabel}{(co2Saved ?? 0) > 0 ? ` · ${formatMetric(co2Saved, " kg")} CO₂ avoided` : ""}</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {kpis.map(({ title, value, change, icon: Icon, color }) => (
          <Card key={title} className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-400 text-xs">{title}</span>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
                <Icon size={14} style={{ color }} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-white">{value}</p>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">{change}</p>
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card className="col-span-2 p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white text-sm font-semibold">CO₂ Saved Over Time</p>
              <p className="text-slate-400 text-xs">Cumulative kg avoided this academic year</p>
            </div>
            <Pill color="green">{formatMetric(co2Saved, " kg")} total</Pill>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={co2Data}>
              <defs>
                <linearGradient id="co2g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2EC4C3" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#2EC4C3" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TooltipStyle} />
              <Area type="monotone" dataKey="value" stroke="#2EC4C3" fill="url(#co2g)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <p className="text-white text-sm font-semibold mb-3">Quick Links</p>
          <div className="space-y-3">
            {[
              { icon: Package, text: "Track requests in My Deals", color: "#2EC4C3", page: "deals" as Page },
              { icon: ShoppingBag, text: "Browse campus marketplace", color: "#3B82F6", page: "marketplace" as Page },
              { icon: Wrench, text: "Diagnose a device with AI Repair", color: "#F59E0B", page: "repair" as Page },
              { icon: Leaf, text: "See your sustainability impact", color: "#10B981", page: "sustainability" as Page },
            ].map(({ icon: Icon, text, color, page: target }) => (
              <button key={text} type="button" onClick={() => nav(target)} className="flex gap-2.5 items-start w-full text-left hover:opacity-90">
                <div className="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${color}15` }}>
                  <Icon size={12} style={{ color }} />
                </div>
                <div className="min-w-0">
                  <p className="text-slate-200 text-[11px] leading-snug">{text}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Money + AI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="col-span-2 p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white text-sm font-semibold">Money Saved</p>
              <p className="text-slate-400 text-xs">Cumulative € saved through swaps and donations</p>
            </div>
            <Pill color="amber">{formatMetric(moneySaved, "", "€")} total</Pill>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={moneyData}>
              <defs>
                <linearGradient id="mnyg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TooltipStyle} formatter={(value) => [`€${value ?? 0}`, "Saved"]} />
              <Area type="monotone" dataKey="value" stroke="#F59E0B" fill="url(#mnyg)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4 border-[#2EC4C3]/15">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={14} className="text-[#2EC4C3]" />
            <p className="text-white text-sm font-semibold">AI Suggestions</p>
          </div>
          <div className="space-y-2">
            {[
              { text: "List unused lab gear — students nearby are often looking.", action: "List Now", page: "marketplace" as Page },
              { text: "Open My Deals to accept or complete pending requests.", action: "My Deals", page: "deals" as Page },
              { text: "Use AI Repair before buying a replacement device.", action: "Repair", page: "repair" as Page },
            ].map(({ text, action, page: target }) => (
              <div key={action} className="bg-white/[0.03] rounded-xl p-3 border border-white/[0.06] hover:border-[#2EC4C3]/20 transition-colors">
                <p className="text-slate-300 text-[11px] leading-snug mb-1.5">{text}</p>
                <button type="button" onClick={() => nav(target)} className="text-[#2EC4C3] text-[10px] font-bold hover:underline">{action} →</button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
};

// ─── 4. MARKETPLACE ───────────────────────────────────────────────────────

const MarketplacePage = ({
  nav,
  session,
  techHubOnly = false,
  onOpenListing,
}: {
  nav: (p: Page) => void;
  session: AuthSession;
  techHubOnly?: boolean;
  onOpenListing: (listing: ApiListing) => void;
}) => {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [listings, setListings] = useState<ApiListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    condition: "GOOD",
    listingType: "SALE",
    price: "",
    location: "",
    imageUrl: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const typeFilters = [
    { label: "Sell", listingType: "SALE" },
    { label: "Exchange", listingType: "EXCHANGE" },
    { label: "Donate", listingType: "DONATION" },
  ];
  const filters = ["All", ...typeFilters.map((t) => t.label), ...categories.map((c) => c.name)];

  const loadData = async () => {
    setLoading(true);
    try {
      const cats = categories.length
        ? categories
        : await apiFetch<ApiCategory[]>("/marketplace/categories");
      if (!categories.length) setCategories(cats);

      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const typeMatch = typeFilters.find((t) => t.label === activeFilter);
      if (typeMatch) params.set("listingType", typeMatch.listingType);
      const catMatch = cats.find((c) => c.name === activeFilter);
      if (catMatch) params.set("categoryId", catMatch.id);

      const list = await apiFetch<ApiListing[]>(
        `/marketplace/listings${params.toString() ? `?${params}` : ""}`,
      );
      setListings(techHubOnly ? list.filter(isTechHubListing) : list);
    } catch (err) {
      console.error(err);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter, search, techHubOnly]);

  const handleCreateListing = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.categoryId || !form.location) {
      alert("Please fill in all required fields.");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch("/marketplace/listings", {
        method: "POST",
        token: session.accessToken,
        body: {
          categoryId: form.categoryId,
          title: form.title,
          description: form.description,
          condition: form.condition,
          listingType: form.listingType,
          price: form.price !== "" ? Number(form.price) : undefined,
          location: form.location,
          ...(form.imageUrl.trim() ? { imageUrl: form.imageUrl.trim() } : {}),
        },
      });
      setShowForm(false);
      setForm({ title: "", description: "", categoryId: "", condition: "GOOD", listingType: "SALE", price: "", location: "", imageUrl: "" });
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to create listing");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout active={techHubOnly ? "tech-hub" : "marketplace"} nav={nav} title={techHubOnly ? "Tech Hub" : "Marketplace"}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-white">{techHubOnly ? "Tech Hub" : "Campus Marketplace"}</h2>
          <p className="text-slate-400 text-xs mt-0.5">
            {loading ? "Loading…" : `${listings.length} items available on campus right now`}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-[#2EC4C3] text-[#0F172A] font-bold px-4 py-2 rounded-xl text-xs hover:bg-[#2EC4C3]/90 transition-all shadow-[0_0_14px_rgba(46,196,195,0.3)]"
        >
          <Plus size={13} /> List Item
        </button>
      </div>

      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-1.5 w-full sm:w-64">
          <Search size={12} className="text-slate-400 flex-shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search listings…"
            className="bg-transparent text-xs text-white placeholder:text-slate-500 outline-none flex-1 w-0"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 mb-5 flex-wrap">
        {filters.map((f) => (
          <button key={f} onClick={() => setActiveFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${activeFilter === f ? "bg-[#2EC4C3] text-[#0F172A]" : "bg-white/[0.04] text-slate-400 hover:text-white border border-white/[0.08]"}`}>
            {f}
          </button>
        ))}
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-400 border border-white/[0.08] hover:text-white ml-auto transition-colors">
          <Filter size={11} /> Filters
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-md bg-[#1E293B] border border-white/[0.07] rounded-[18px] p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-white font-bold text-sm mb-3">List a new item</h3>
            <form onSubmit={handleCreateListing} className="space-y-2.5">
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2EC4C3]/40" />
              <textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={3} className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2EC4C3]/40 resize-none" />
              <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full bg-[#1E293B] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none">
                <option value="">Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="bg-[#1E293B] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none">
                  {["NEW", "LIKE_NEW", "GOOD", "FAIR", "NEEDS_REPAIR"].map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
                </select>
                <select value={form.listingType} onChange={(e) => setForm({ ...form, listingType: e.target.value })} className="bg-[#1E293B] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none">
                  {["SALE", "EXCHANGE", "DONATION", "REPAIR_SERVICE"].map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={0} step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Price (€)" className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none" />
                <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Location" className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none" />
              </div>
              <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="Image URL (optional)" className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2EC4C3]/40" />
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 border border-white/[0.12] text-slate-300 py-2 rounded-xl text-xs">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 bg-[#2EC4C3] text-[#0F172A] font-bold py-2 rounded-xl text-xs disabled:opacity-60">{submitting ? "Saving…" : "Publish"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-slate-400 text-sm text-center py-16">Loading listings…</p>
      ) : listings.length === 0 ? (
        <p className="text-slate-400 text-sm text-center py-16">No listings found. Try another filter or list an item.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {listings.map((p) => {
            const pill = listingTypePill(p.listingType);
            const rep = p.owner?.reputationScore != null ? Number(p.owner.reputationScore) : null;
            return (
              <div key={p.id} onClick={() => onOpenListing(p)}
                className="bg-[#1E293B] border border-white/[0.07] rounded-[18px] overflow-hidden cursor-pointer group hover:border-white/[0.14] transition-all hover:shadow-[0_8px_40px_rgba(0,0,0,0.4)] hover:-translate-y-0.5">
                <div className="relative h-36 bg-[#111827] overflow-hidden">
                  <img src={listingImageSrc(p)} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-2 right-2">
                    <Pill color={pill.color}>{pill.label}</Pill>
                  </div>
                  <button onClick={(e) => e.stopPropagation()} className="absolute top-2 left-2 w-7 h-7 rounded-xl bg-[#0F172A]/70 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#0F172A]/90">
                    <Bookmark size={12} className="text-white" />
                  </button>
                </div>
                <div className="p-3">
                  <p className="text-white text-xs font-semibold mb-0.5 truncate">{p.title}</p>
                  <p className="text-slate-400 text-[10px] mb-2">{p.category?.name} · {p.condition.replace(/_/g, " ")}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[#2EC4C3] font-bold text-sm">{formatListingPrice(p.price)}</span>
                    {rep != null && Number.isFinite(rep) && (
                      <div className="flex items-center gap-1">
                        <Star size={10} className="text-[#F59E0B] fill-[#F59E0B]" />
                        <span className="text-slate-300 text-[10px]">{rep.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 mt-1.5">
                    <MapPin size={9} className="text-slate-500" />
                    <span className="text-slate-500 text-[10px]">{p.location}</span>
                    <span className="ml-auto text-[10px] text-slate-400 truncate max-w-[40%]">
                      {p.owner ? `${p.owner.firstName} ${p.owner.lastName[0]}.` : ""}
                    </span>
                  </div>
                </div>
                <div className="flex border-t border-white/[0.06]">
                  {p.owner?.id === session.user.id ? (
                    <>
                      <span className="flex-1 py-2 text-[10px] font-bold text-slate-400 text-center">Your listing</span>
                      <div className="w-px bg-white/[0.06]" />
                      <button
                        onClick={(e) => { e.stopPropagation(); void deleteListing(p.id, session, () => void loadData()); }}
                        className="flex-1 py-2 text-[10px] font-bold text-red-400 hover:bg-red-400/10 transition-colors"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void requestListingTransaction(p, session, transactionTypeFromListing(p.listingType));
                      }}
                      className="flex-1 py-2 text-[10px] font-bold text-[#2EC4C3] hover:bg-[#2EC4C3]/10 transition-colors"
                    >
                      {listingCtaLabel(p.listingType)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
};

// ─── 5. PRODUCT DETAILS ───────────────────────────────────────────────────

const ProductPage = ({ nav, session, listingId }: { nav: (p: Page) => void; session: AuthSession; listingId: string | null }) => {
  const [listing, setListing] = useState<ApiListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!listingId) {
      setLoading(false);
      setError("No listing selected.");
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiFetch<ApiListing>(`/marketplace/listings/${listingId}`)
      .then((data) => { if (!cancelled) setListing(data); })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load listing"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [listingId]);

  const pill = listing ? listingTypePill(listing.listingType) : null;
  const ownerName = listing?.owner ? `${listing.owner.firstName} ${listing.owner.lastName}` : "—";
  const ownerInitials = listing?.owner
    ? `${listing.owner.firstName[0] ?? ""}${listing.owner.lastName[0] ?? ""}`.toUpperCase()
    : "?";
  const rep = listing?.owner?.reputationScore != null ? Number(listing.owner.reputationScore) : null;

  return (
    <AppLayout active="marketplace" nav={nav} title="Product Details">
      <button onClick={() => nav("marketplace")} className="flex items-center gap-2 text-slate-400 hover:text-white text-xs mb-5 transition-colors">
        ← Back to Marketplace
      </button>

      {loading ? (
        <p className="text-slate-400 text-sm text-center py-16">Loading listing…</p>
      ) : error || !listing ? (
        <p className="text-slate-400 text-sm text-center py-16">{error ?? "Listing not found."}</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-2 space-y-3">
            <Card className="overflow-hidden h-60">
              <img src={listingImageSrc(listing, 600, 400)} alt={listing.title} className="w-full h-full object-cover" />
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs mb-0.5">Location</p>
                  <p className="text-white text-sm font-semibold flex items-center gap-1.5">
                    <MapPin size={12} className="text-[#2EC4C3]" /> {listing.location}
                  </p>
                </div>
                <Pill color={pill!.color}>{pill!.label}</Pill>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <Card className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Pill color={pill!.color}>{pill!.label}</Pill>
                    <Pill color="blue">{listing.category?.name ?? "Item"}</Pill>
                    <Pill color="green">{listing.condition.replace(/_/g, " ")}</Pill>
                  </div>
                  <h2 className="text-xl font-bold text-white mb-1">{listing.title}</h2>
                  <p className="text-slate-400 text-sm whitespace-pre-wrap">{listing.description}</p>
                </div>
                <button className="p-2 text-slate-400 hover:text-[#2EC4C3] transition-colors">
                  <Bookmark size={16} />
                </button>
              </div>
              <div className="flex items-end gap-3 mt-4">
                <span className="text-3xl font-extrabold text-white">{formatListingPrice(listing.price)}</span>
              </div>
            </Card>

            <Card className="p-4">
              <p className="text-slate-400 text-xs mb-3 font-medium">Seller</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center text-sm font-bold text-white">{ownerInitials}</div>
                <div>
                  <p className="text-white text-sm font-semibold">{ownerName}</p>
                  <p className="text-slate-400 text-xs">
                    {listing.location}
                    {rep != null && Number.isFinite(rep) ? ` · ⭐ ${rep.toFixed(1)} reputation` : ""}
                  </p>
                </div>
              </div>
            </Card>

            <div className="flex gap-2.5">
              {listing.owner?.id === session.user.id ? (
                <>
                  <div className="flex-1 border border-white/[0.12] text-slate-300 font-bold py-3 rounded-xl text-sm text-center">
                    Your listing
                  </div>
                  <button
                    onClick={() => void deleteListing(listing.id, session, () => nav("marketplace"))}
                    className="flex-1 border border-red-400/40 text-red-400 font-bold py-3 rounded-xl text-sm hover:bg-red-400/10 transition-all"
                  >
                    Delete
                  </button>
                </>
              ) : (
                <button
                  onClick={() => void requestListingTransaction(listing, session, transactionTypeFromListing(listing.listingType))}
                  className="flex-1 bg-[#2EC4C3] text-[#0F172A] font-bold py-3 rounded-xl text-sm hover:bg-[#2EC4C3]/90 transition-all shadow-[0_0_20px_rgba(46,196,195,0.35)]"
                >
                  {listingCtaLabel(listing.listingType)}
                  {transactionTypeFromListing(listing.listingType) === "SALE" ? ` · ${formatListingPrice(listing.price)}` : ""}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

// ─── 6. AI REPAIR ASSISTANT ───────────────────────────────────────────────

const RepairPage = ({ nav, session }: { nav: (p: Page) => void; session: AuthSession }) => {
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState(chatHistory);
  const [repairTickets, setRepairTickets] = useState<RepairTicket[]>([]);
  const [newTicket, setNewTicket] = useState({ deviceName: "", problemDescription: "" });

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const params = new URLSearchParams();
        if (session.user.role === "STUDENT") {
          params.set("userId", session.user.id);
        }
        const url = `${API_BASE_URL}/repair/tickets${params.toString() ? `?${params}` : ""}`;
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        if (response.ok) {
          const data = await response.json();
          setRepairTickets(data);
        }
      } catch {
        // Backend offline — tickets will be created locally
      }
    };
    fetchTickets();
  }, [session]);

  const handleAddTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicket.deviceName || !newTicket.problemDescription) return;
    try {
      const response = await fetch(`${API_BASE_URL}/repair/tickets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          deviceName: newTicket.deviceName,
          problemDescription: newTicket.problemDescription,
        }),
      });
      if (response.ok) {
        const savedTicket = await response.json();
        setRepairTickets([savedTicket, ...repairTickets]);
      } else {
        triggerMockAiService();
      }
    } catch {
      triggerMockAiService();
    }

    function triggerMockAiService() {
      const device = newTicket.deviceName.toLowerCase();
      let recommendation = "Check cables, ports, power source, and visible physical damage. Safety: Disconnect power source before opening.";
      let difficulty = "medium";
      let cost = 12.00;
      let resale = 45.00;
      let replacement = 120.00;

      if (device.includes("arduino") || device.includes("board")) {
        recommendation = "Try another USB data cable and port. Check if it appears in the device manager. Safety: Avoid short circuits.";
        difficulty = "low";
        cost = 5.00; resale = 15.00; replacement = 30.00;
      } else if (device.includes("iphone") || device.includes("phone") || device.includes("screen")) {
        recommendation = "Verify if touch digitizer functions. Remove screen cautiously using suction cup. Safety: Beware of swollen battery or glass fragments.";
        difficulty = "high";
        cost = 55.00; resale = 220.00; replacement = 699.00;
      } else if (device.includes("laptop") || device.includes("macbook")) {
        recommendation = "Clean dust from vents while powered off. Verify thermal paste application. Safety: Disconnect the battery terminal immediately after opening.";
        difficulty = "high";
        cost = 45.00; resale = 420.00; replacement = 999.00;
      }

      const ticket: RepairTicket = {
        id: "t_" + Date.now(),
        userId: "u1",
        deviceName: newTicket.deviceName,
        problemDescription: newTicket.problemDescription,
        aiRecommendation: recommendation,
        repairDifficulty: difficulty,
        estimatedRepairCost: cost,
        estimatedResaleValue: resale,
        estimatedReplacementCost: replacement,
        status: "AI_RECOMMENDED",
        createdAt: new Date().toISOString(),
      };
      setRepairTickets([ticket, ...repairTickets]);
    }
    setNewTicket({ deviceName: "", problemDescription: "" });
  };

  const handleCancelTicket = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/repair/tickets/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      if (response.ok) {
        setRepairTickets(prev => prev.map(t => t.id === id ? { ...t, status: "CANCELLED" } : t));
      }
    } catch {
      setRepairTickets(prev => prev.map(t => t.id === id ? { ...t, status: "CANCELLED" } : t));
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/repair/tickets/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (response.ok) {
        setRepairTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));
      }
    } catch {
      setRepairTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    }
  };

  const [chatBusy, setChatBusy] = useState(false);

  const send = async () => {
    if (!input.trim() || chatBusy) return;
    const userText = input.trim();
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: userText }]);
    setChatBusy(true);
    try {
      const history = msgs
        .filter((m) => m.role === "user" || m.role === "ai")
        .map((m) => ({
          role: (m.role === "ai" ? "assistant" : "user") as "assistant" | "user",
          content: m.text,
        }));
      const data = await apiFetch<{
        reply: string;
        provider?: string;
        estimatedRepairCost?: string;
        estimatedReplacementCost?: string;
        suggestedAction?: string;
      }>("/repair/chat", {
        method: "POST",
        token: session.accessToken,
        body: { message: userText, history },
      });
      const meta = [
        data.provider === "llm" ? "LLM" : "Swapy AI",
        data.estimatedRepairCost ? `repair €${data.estimatedRepairCost}` : null,
        data.estimatedReplacementCost ? `new €${data.estimatedReplacementCost}` : null,
        data.suggestedAction ? `suggest: ${data.suggestedAction}` : null,
      ].filter(Boolean).join(" · ");
      let tip = "";
      const action = (data.suggestedAction ?? "").toLowerCase();
      if (action.includes("ask_helper") || action.includes("helper")) {
        tip = "\n\nTip: open Community to find a helper";
      } else if (action.includes("repair")) {
        tip = "\n\nTip: use the ticket form below to start a repair diagnosis";
      }
      setMsgs((m) => [...m, { role: "ai", text: `${data.reply}${meta ? `\n\n_${meta}_` : ""}${tip}` }]);
    } catch (err) {
      setMsgs((m) => [...m, { role: "ai", text: err instanceof Error ? err.message : "Chat unavailable right now." }]);
    } finally {
      setChatBusy(false);
    }
  };

  const prompts = [
    "My laptop won't turn on",
    "Arduino not detected by USB",
    "Raspberry Pi SD won't boot",
    "Soldering iron tip worn out",
    "Battery draining in 2 hours",
  ];

  return (
    <AppLayout active="repair" nav={nav} title="AI Repair Assistant">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4" style={{ height: "calc(100vh - 145px)" }}>
        {/* Left panel */}
        <div className="space-y-3 lg:col-span-1 overflow-y-auto">
          <Card className="p-3">
            <p className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider">Quick Prompts</p>
            <div className="space-y-1.5">
              {prompts.map(s => (
                <button key={s} onClick={() => setInput(s)}
                  className="w-full text-left text-[11px] text-slate-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] rounded-xl px-3 py-2 transition-all border border-transparent hover:border-white/[0.08]">
                  {s}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-3">
            <p className="text-xs text-slate-400 mb-2 font-semibold">Upload for Diagnosis</p>
            <button className="w-full border border-dashed border-white/[0.12] rounded-xl py-5 flex flex-col items-center gap-2 hover:border-[#2EC4C3]/40 hover:bg-[#2EC4C3]/5 transition-all">
              <Camera size={20} className="text-slate-400" />
              <span className="text-[10px] text-slate-400">Photo or PDF</span>
            </button>
          </Card>

          <Card className="p-3 border-[#F59E0B]/20">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={12} className="text-[#F59E0B]" />
              <p className="text-xs font-semibold text-[#F59E0B]">Safety Warning</p>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">Always disconnect power before opening devices. High-voltage components require professional handling.</p>
          </Card>
        </div>

        {/* Chat window */}
        <Card className="lg:col-span-3 flex flex-col overflow-hidden">
          <div className="flex items-center gap-3 p-4 border-b border-white/[0.06] flex-shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center shadow-[0_0_14px_rgba(46,196,195,0.4)]">
              <Sparkles size={16} className="text-white" />
            </div>
            <div>
              <p className="text-white text-sm font-semibold">Swapy AI Repair</p>
              <p className="text-slate-400 text-xs flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                {chatBusy ? "Thinking…" : "Online · Repair chatbot"}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
                {m.role === "ai" && (
                  <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Sparkles size={11} className="text-white" />
                  </div>
                )}
                <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 ${m.role === "user" ? "bg-[#2EC4C3] text-[#0F172A] font-semibold rounded-br-sm" : "bg-white/[0.06] text-slate-200 rounded-bl-sm"}`}>
                  <p className="text-xs leading-relaxed whitespace-pre-line">{m.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-white/[0.06] flex-shrink-0">
            <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 focus-within:border-[#2EC4C3]/40 transition-colors">
              <button className="p-1 text-slate-400 hover:text-white transition-colors flex-shrink-0"><Upload size={14} /></button>
              <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()}
                placeholder="Describe the issue or upload a photo..." className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 outline-none" />
              <button className="p-1 text-slate-400 hover:text-white transition-colors flex-shrink-0"><Mic size={14} /></button>
              <button onClick={send} className="w-7 h-7 bg-[#2EC4C3] rounded-lg flex items-center justify-center hover:bg-[#2EC4C3]/80 transition-colors flex-shrink-0">
                <Send size={12} className="text-[#0F172A]" />
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Repair Tickets Section */}
      <div className="mt-6">
        <h3 className="text-lg font-bold text-white mb-4">Repair Tickets</h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Submit Ticket Form */}
          <Card className="p-4">
            <p className="text-white text-sm font-semibold mb-3">Diagnose Device</p>
            <form onSubmit={handleAddTicket} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Device Name</label>
                <input
                  type="text"
                  placeholder="e.g. Arduino Board / iPhone 12"
                  value={newTicket.deviceName}
                  onChange={e => setNewTicket({ ...newTicket, deviceName: e.target.value })}
                  required
                  className="w-full bg-[#1E293B] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#2EC4C3]/50 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Describe the Issue</label>
                <textarea
                  rows={4}
                  placeholder="Explain exactly what is wrong..."
                  value={newTicket.problemDescription}
                  onChange={e => setNewTicket({ ...newTicket, problemDescription: e.target.value })}
                  required
                  className="w-full bg-[#1E293B] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#2EC4C3]/50 transition-colors resize-none"
                />
              </div>
              <button type="submit" className="w-full bg-[#2EC4C3] text-[#0A0F1E] font-bold py-3 rounded-xl text-sm hover:bg-[#2EC4C3]/90 transition-all shadow-[0_0_20px_rgba(46,196,195,0.35)]">
                Run AI Diagnostic
              </button>
            </form>
          </Card>

          {/* Tickets List */}
          <div className="lg:col-span-2 space-y-4">
            {repairTickets.length === 0 ? (
              <Card className="p-8 text-center">
                <Wrench size={24} className="text-slate-500 mx-auto mb-2" />
                <p className="text-slate-400 text-xs">No diagnostic tickets yet. Submit a device above to get started.</p>
              </Card>
            ) : (
              repairTickets.map(ticket => (
                <Card key={ticket.id} className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="text-white text-sm font-semibold">{ticket.deviceName}</h4>
                      <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1 ${
                        ticket.status === "AI_RECOMMENDED" ? "bg-[#8B5CF6]/15 text-[#8B5CF6]" :
                        ticket.status === "OPEN" ? "bg-[#3B82F6]/15 text-[#3B82F6]" :
                        ticket.status === "IN_PROGRESS" ? "bg-[#F59E0B]/15 text-[#F59E0B]" :
                        ticket.status === "RESOLVED" ? "bg-[#10B981]/15 text-[#10B981]" :
                        "bg-red-500/15 text-red-400"
                      }`}>
                        {ticket.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  {session.user.role === "ADMIN" && ticket.user && (
                    <p className="text-slate-400 text-[11px] mb-2 flex items-center gap-1">
                      <Users size={11} className="text-slate-500" />
                      Submitted by {ticket.user.firstName} {ticket.user.lastName} ({ticket.user.email})
                    </p>
                  )}
                  <p className="text-slate-300 text-xs mb-2"><strong>Issue:</strong> {ticket.problemDescription}</p>
                  {ticket.aiRecommendation && (
                    <div className="bg-[#8B5CF6]/5 border-l-3 border-[#8B5CF6] rounded-xl p-3 mb-3">
                      <p className="text-[#8B5CF6] text-xs font-semibold mb-1">AI Recommended Procedure</p>
                      <p className="text-slate-300 text-[11px] leading-relaxed">{ticket.aiRecommendation}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="bg-white/[0.03] rounded-xl p-2 text-center border border-white/[0.06]">
                      <p className="text-[9px] text-slate-400 mb-0.5">Difficulty</p>
                      <p className={`text-[11px] font-bold ${
                        ticket.repairDifficulty === "low" ? "text-[#10B981]" :
                        ticket.repairDifficulty === "high" ? "text-red-400" : "text-[#F59E0B]"
                      }`}>{ticket.repairDifficulty || "Medium"}</p>
                    </div>
                    <div className="bg-white/[0.03] rounded-xl p-2 text-center border border-white/[0.06]">
                      <p className="text-[9px] text-slate-400 mb-0.5">Repair Cost</p>
                      <p className="text-[#2EC4C3] text-[11px] font-bold">€{ticket.estimatedRepairCost}</p>
                    </div>
                    <div className="bg-white/[0.03] rounded-xl p-2 text-center border border-white/[0.06]">
                      <p className="text-[9px] text-slate-400 mb-0.5">Replacement</p>
                      <p className="text-white text-[11px] font-bold">€{ticket.estimatedReplacementCost}</p>
                    </div>
                  </div>
                  {ticket.status !== "CANCELLED" && ticket.status !== "RESOLVED" && (
                    <div className="flex items-center gap-2">
                      <select
                        value={ticket.status}
                        onChange={e => handleUpdateStatus(ticket.id, e.target.value)}
                        className="bg-[#0F172A] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                      >
                        <option value="OPEN">Open</option>
                        <option value="AI_RECOMMENDED">AI Recommended</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLVED">Resolved</option>
                      </select>
                      <button
                        onClick={() => handleCancelTicket(ticket.id)}
                        className="text-xs text-red-400 border border-red-400/20 px-3 py-1.5 rounded-xl hover:bg-red-400/10 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  {ticket.createdAt && (
                    <p className="text-slate-500 text-[10px] mt-2">Created: {new Date(ticket.createdAt).toLocaleDateString()}</p>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

// ─── 7. SUSTAINABILITY DASHBOARD ──────────────────────────────────────────

const SustainabilityPage = ({ nav, session }: { nav: (p: Page) => void; session: AuthSession }) => {
  const [dash, setDash] = useState<{
    co2KgAvoided: number | string;
    ewasteKgReduced: number | string;
    moneySaved: number | string;
    impactEvents: number;
    waterLitersSaved: number | string;
  } | null>(null);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const q = session.user?.id ? `?userId=${session.user.id}` : "";
    Promise.all([
      apiFetch<{
        co2KgAvoided: number | string;
        ewasteKgReduced: number | string;
        moneySaved: number | string;
        impactEvents: number;
        waterLitersSaved: number | string;
      }>(`/sustainability/dashboard${q}`),
      apiFetch<LeaderRow[]>("/users/leaderboard"),
    ])
      .then(([d, l]) => {
        if (cancelled) return;
        setDash(d);
        setLeaders(l);
      })
      .catch((err) => console.error(err))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [session.user?.id]);

  const metrics = [
    { label: "CO₂ Avoided", value: formatMetric(dash?.co2KgAvoided, " kg"), icon: Wind, color: "#2EC4C3" },
    { label: "E-waste Reduced", value: formatMetric(dash?.ewasteKgReduced, " kg"), icon: Recycle, color: "#3B82F6" },
    { label: "Money Saved", value: formatMetric(dash?.moneySaved, "", "€"), icon: DollarSign, color: "#F59E0B" },
    { label: "Impact Events", value: formatMetric(dash?.impactEvents, ""), icon: Wrench, color: "#10B981" },
    { label: "Water Saved", value: formatMetric(dash?.waterLitersSaved, " L"), icon: Heart, color: "#EC4899" },
    { label: "Waste Reduced", value: formatMetric(dash?.ewasteKgReduced, " kg"), icon: Leaf, color: "#8B5CF6" },
  ];

  return (
    <AppLayout active="sustainability" nav={nav} title="Sustainability Dashboard">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-white">Campus Impact Overview</h2>
        <p className="text-slate-400 text-xs mt-0.5">
          {loading ? "Loading live metrics…" : "Live sustainability metrics from campus activity"}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
        {metrics.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
                <Icon size={15} style={{ color }} />
              </div>
            </div>
            <p className="text-xl font-extrabold text-white">{loading ? "—" : value}</p>
            <p className="text-slate-400 text-[11px] mt-0.5">{label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card className="col-span-2 p-4">
          <p className="text-white text-sm font-semibold mb-0.5">CO₂ Savings Trend</p>
          <p className="text-slate-400 text-xs mb-4">Monthly kg avoided across campus</p>
          <ResponsiveContainer width="100%" height={175}>
            <AreaChart data={co2Data}>
              <defs>
                <linearGradient id="sg1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2EC4C3" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#2EC4C3" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TooltipStyle} />
              <Area type="monotone" dataKey="value" stroke="#2EC4C3" fill="url(#sg1)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <p className="text-white text-sm font-semibold mb-0.5">Category Breakdown</p>
          <p className="text-slate-400 text-xs mb-2">Items reused by type</p>
          <ResponsiveContainer width="100%" height={145}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={38} outerRadius={58} dataKey="value" strokeWidth={0}>
                {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Pie>
              <Tooltip contentStyle={TooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-1">
            {pieData.map(({ name, value, fill }) => (
              <div key={name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: fill }} />
                  <span className="text-[10px] text-slate-300">{name}</span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium">{value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-white text-sm font-semibold">Sustainability Leaderboard</p>
            <p className="text-slate-400 text-xs">Top eco-contributors this month</p>
          </div>
          <Trophy size={16} className="text-[#F59E0B]" />
        </div>
        <div className="space-y-2">
          {leaders.length === 0 && !loading && (
            <p className="text-slate-400 text-xs text-center py-4">No leaderboard data yet.</p>
          )}
          {leaders.map((row, i) => {
            const rank = i + 1;
            const name = `${row.firstName} ${row.lastName}`;
            const pts = row.totalPoints ?? 0;
            const badge = badgeFromPoints(pts);
            const av = `${row.firstName[0] ?? ""}${row.lastName[0] ?? ""}`.toUpperCase();
            const color = LEADER_COLORS[i % LEADER_COLORS.length];
            return (
              <div key={row.id} className={`flex items-center gap-3 p-2.5 rounded-xl transition-colors ${rank === 1 ? "bg-[#F59E0B]/8 border border-[#F59E0B]/20" : "bg-white/[0.02] hover:bg-white/[0.04]"}`}>
                <span className="text-sm w-6 text-center flex-shrink-0">
                  {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : <span className="text-slate-500 text-xs font-bold">{rank}</span>}
                </span>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: `linear-gradient(135deg, ${color}, ${color}88)` }}>
                  {av}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-semibold">{name}</p>
                  <p className="text-slate-400 text-[10px]">{badge}</p>
                </div>
                <span className="text-[#2EC4C3] text-xs font-bold">{pts.toLocaleString()} XP</span>
              </div>
            );
          })}
        </div>
      </Card>
    </AppLayout>
  );
};

// ─── 8. USER PROFILE ──────────────────────────────────────────────────────

const ProfilePage = ({ nav, session }: { nav: (p: Page) => void; session: AuthSession }) => {
  const [mineListings, setMineListings] = useState<ApiListing[]>([]);
  const [profile, setProfile] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    totalPoints?: number;
    reputationScore?: number | string;
  } | null>(null);
  const [loadingListings, setLoadingListings] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoadingListings(true);
    Promise.allSettled([
      apiFetch<ApiListing[]>("/marketplace/listings?mine=true", { token: session.accessToken }),
      apiFetch<{
        firstName: string;
        lastName: string;
        email: string;
        totalPoints: number;
        reputationScore: number | string;
      }>(`/users/${session.user.id}`),
    ]).then(([listingsRes, userRes]) => {
      if (cancelled) return;
      if (listingsRes.status === "fulfilled") setMineListings(listingsRes.value);
      if (userRes.status === "fulfilled") setProfile(userRes.value);
    }).finally(() => { if (!cancelled) setLoadingListings(false); });
    return () => { cancelled = true; };
  }, [session]);

  const displayName = profile
    ? `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim() || getDisplayName(session.user)
    : getDisplayName(session.user);
  const email = profile?.email ?? session.user.email;
  const points = profile?.totalPoints ?? 0;
  const rep = profile?.reputationScore != null ? Number(profile.reputationScore) : null;
  const badges = [
    { icon: Award, label: "Eco Contributor", sub: "Level 3", color: "#2EC4C3" },
    { icon: Wrench, label: "Repair Expert", sub: "Level 2", color: "#3B82F6" },
    { icon: Zap, label: "Tech Saver", sub: "Level 4", color: "#F59E0B" },
    { icon: Globe, label: "Circular Ambassador", sub: "Level 1", color: "#8B5CF6" },
  ];

  return (
    <AppLayout active="dashboard" nav={nav} title="My Profile">
      {/* Header card */}
      <Card className="p-5 mb-4">
        <div className="flex items-start gap-5">
          <div className="relative flex-shrink-0">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#2EC4C3] to-[#3B82F6] flex items-center justify-center text-2xl font-extrabold text-white shadow-[0_0_20px_rgba(46,196,195,0.4)]">{getInitials(session.user)}</div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full border-2 border-[#1E293B]" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-white">{displayName}</h2>
            <p className="text-slate-400 text-sm mt-0.5">{email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Pill color="teal">{session.user.role === "ADMIN" ? "Admin" : "Student"}</Pill>
              <Pill color="amber">{points.toLocaleString()} XP</Pill>
              {rep != null && Number.isFinite(rep) && (
                <div className="flex items-center gap-1">
                  <Star size={11} className="text-[#F59E0B] fill-[#F59E0B]" />
                  <span className="text-white text-xs font-semibold">{rep.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>
          <button className="border border-white/[0.12] text-slate-300 px-4 py-2 rounded-xl text-xs hover:bg-white/[0.04] transition-colors flex-shrink-0">
            Edit Profile
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-white/[0.06]">
          {[
            { label: "My Listings", value: String(mineListings.length) },
            { label: "Points", value: points.toLocaleString() },
            { label: "Reputation", value: rep != null && Number.isFinite(rep) ? rep.toFixed(1) : "—" },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <p className="text-lg font-extrabold text-white">{value}</p>
              <p className="text-slate-400 text-[10px] mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left col */}
        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-white text-sm font-semibold mb-3">Badges & Achievements</p>
            <div className="grid grid-cols-2 gap-2">
              {badges.map(({ icon: Icon, label, sub, color }) => (
                <div key={label} className="bg-white/[0.03] rounded-xl p-3 text-center border border-white/[0.06] hover:border-white/[0.12] transition-all cursor-default">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ backgroundColor: `${color}20` }}>
                    <Icon size={18} style={{ color }} />
                  </div>
                  <p className="text-white text-[10px] font-semibold leading-tight">{label}</p>
                  <p className="text-slate-500 text-[9px] mt-0.5">{sub}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4 border-[#F59E0B]/15">
            <div className="flex items-center gap-2 mb-3">
              <Flame size={14} className="text-[#F59E0B]" />
              <p className="text-white text-sm font-semibold">Campus tip</p>
            </div>
            <p className="text-slate-400 text-[10px] leading-relaxed">Complete deals and repairs to earn XP. Check My Deals for pending requests.</p>
          </Card>
        </div>

        {/* Right col */}
        <div className="lg:col-span-2 space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-white text-sm font-semibold">My Listings</p>
              <button type="button" onClick={() => nav("marketplace")} className="text-[#2EC4C3] text-xs hover:underline font-medium">
                {mineListings.length > 0 ? `View marketplace →` : "List an item →"}
              </button>
            </div>
            <div className="space-y-2">
              {loadingListings ? (
                <p className="text-slate-400 text-xs text-center py-6">Loading your listings…</p>
              ) : mineListings.length === 0 ? (
                <p className="text-slate-400 text-xs text-center py-6">No listings yet. Publish something on Marketplace.</p>
              ) : (
                mineListings.slice(0, 6).map((p) => {
                  const pill = listingTypePill(p.listingType);
                  return (
                    <div key={p.id} onClick={() => { /* open via marketplace id path */ nav("marketplace"); }}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors cursor-pointer">
                      <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#111827] flex-shrink-0">
                        <img src={listingImageSrc(p, 80, 80)} alt={p.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-xs font-semibold truncate">{p.title}</p>
                        <p className="text-slate-400 text-[10px]">{p.category?.name} · {p.condition.replace(/_/g, " ")}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-[#2EC4C3] text-sm font-bold">{formatListingPrice(p.price)}</p>
                        <Pill color={pill.color}>{pill.label}</Pill>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────

const AdminDashboardPage = ({ nav }: { nav: (p: Page) => void; session?: AuthSession }) => (
  <AppLayout active="dashboard" nav={nav} title="Admin Dashboard">
    <div className="mb-5">
      <div className="flex items-center gap-2 mb-2">
        <ShieldCheck size={18} className="text-[#2EC4C3]" />
        <h1 className="text-xl font-bold text-white">Admin Control Center</h1>
      </div>
      <p className="text-slate-400 text-xs">Monitor users, marketplace activity, repair tickets, and sustainability impact.</p>
    </div>

    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      {[
        { title: "Total Users", value: "4,203", change: "+38 this week", icon: Users, color: "#2EC4C3" },
        { title: "Published Listings", value: "1,248", change: "+74 this week", icon: Package, color: "#3B82F6" },
        { title: "Open Repairs", value: "32", change: "8 urgent", icon: Wrench, color: "#F59E0B" },
        { title: "Complaints", value: "—", change: "View all", icon: Flag, color: "#EC4899" },
      ].map(({ title, value, change, icon: Icon, color }) => (
        <Card key={title} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400 text-xs">{title}</span>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
              <Icon size={14} style={{ color }} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white">{value}</p>
          <p className="text-[11px] text-slate-400 mt-1 font-medium">{change}</p>
        </Card>
      ))}
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-4">
        <p className="text-white text-sm font-semibold mb-3">Recent Admin Actions</p>
        <div className="space-y-3">
          {["Approved 14 new marketplace listings", "Resolved 3 user reports", "Assigned 5 repair tickets to campus mentors", "Updated sustainability leaderboard rules"].map((text) => (
            <div key={text} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
              <CheckCircle size={13} className="text-[#10B981]" />
              <span className="text-xs text-slate-200">{text}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <p className="text-white text-sm font-semibold mb-3">Quick Access</p>
        <div className="space-y-3">
          <button onClick={() => nav("admin-complaints")} className="w-full flex items-center gap-3 rounded-xl border border-[#EC4899]/20 bg-[#EC4899]/10 p-3 hover:bg-[#EC4899]/20 transition-all">
            <Flag size={14} className="text-[#EC4899]" />
            <div className="text-left">
              <p className="text-xs font-semibold text-[#EC4899]">Complaint Dashboard</p>
              <p className="text-[11px] text-slate-300 mt-0.5">View, filter and reply to all student complaints</p>
            </div>
            <ChevronRight size={14} className="text-slate-400 ml-auto" />
          </button>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
            <p className="text-xs font-semibold text-white">Role Access</p>
            <p className="text-[11px] text-slate-400 mt-1">Admin: review users, moderate listings, reply to complaints.</p>
          </div>
        </div>
      </Card>
    </div>
  </AppLayout>
);

export default function App() {
  const [page, setPage] = useState<Page>("landing");
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession());
  const [feedbackCtx, setFeedbackCtx] = useState<UserFeedback | null>(null);
  const [complaintCtx, setComplaintCtx] = useState<Complaint | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const nav = (p: Page) => setPage(p);
  const isProtectedPage = page !== "landing" && page !== "login";

  const handleAuthSuccess = (nextSession: AuthSession) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setPage("dashboard");
  };

  const openListing = (listing: ApiListing) => {
    setSelectedListingId(listing.id);
    nav("product");
  };

  if (page === "landing") return <LandingPage nav={nav} />;
  if (page === "login") return <LoginPage nav={nav} onAuthSuccess={handleAuthSuccess} />;
  if (isProtectedPage && !session) return <LoginPage nav={nav} onAuthSuccess={handleAuthSuccess} />;
  if (page === "dashboard" && session?.user.role === "ADMIN") return <AdminDashboardPage nav={nav} session={session} />;
  if (page === "dashboard") return <DashboardPage nav={nav} session={session!} />;
  if (page === "marketplace") return <MarketplacePage nav={nav} session={session!} onOpenListing={openListing} />;
  if (page === "tech-hub") return <MarketplacePage nav={nav} session={session!} techHubOnly onOpenListing={openListing} />;
  if (page === "product") return <ProductPage nav={nav} session={session!} listingId={selectedListingId} />;
  if (page === "repair") {
    if (!session) return <LoginPage nav={nav} onAuthSuccess={handleAuthSuccess} />;
    return <RepairPage nav={nav} session={session} />;
  }
  if (page === "sustainability") return <SustainabilityPage nav={nav} session={session!} />;
  if (page === "deals") return (
    <AppLayout active="deals" nav={nav} title="My Deals">
      <DealsInboxContent session={session!} />
    </AppLayout>
  );
  if (page === "community") return (
    <AppLayout active="community" nav={nav} title="Community Skills">
      <CommunitySkillsContent session={session!} />
    </AppLayout>
  );
  if (page === "my-feedback") return <MyFeedbackPage nav={nav} session={session!} onViewDetail={(fb) => { setFeedbackCtx(fb); nav("feedback-detail"); }} />;
  if (page === "create-feedback") return <CreateFeedbackPage nav={nav} session={session!} />;
  if (page === "feedback-detail") return <FeedbackDetailPage nav={nav} session={session!} feedback={feedbackCtx} onCreateComplaint={(fb) => { setFeedbackCtx(fb); nav("create-complaint"); }} />;
  if (page === "my-complaints") return <MyComplaintsPage nav={nav} session={session!} onViewDetail={(c) => { setComplaintCtx(c); nav("complaint-detail"); }} />;
  if (page === "create-complaint") return <CreateComplaintPage nav={nav} session={session!} feedback={feedbackCtx} />;
  if (page === "complaint-detail") return <ComplaintDetailPage nav={nav} session={session!} complaint={complaintCtx} />;
  if (page === "admin-complaints") return <AdminComplaintsPage nav={nav} session={session!} onViewDetail={(c) => { setComplaintCtx(c); nav("complaint-detail"); }} />;
  return <ProfilePage nav={nav} session={session!} />;
}
