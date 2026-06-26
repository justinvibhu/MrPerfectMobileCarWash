import { useState, useEffect } from "react";
import {
  LayoutDashboard, Calendar, Wrench, Car, Clock, Users,
  CreditCard, Bell, BarChart3, Settings, UserCheck,
  ChevronLeft, ChevronRight, Search, LogOut, TrendingUp,
  TrendingDown, CheckCircle2, MessageSquare, Download,
  Filter, Plus, Eye, EyeOff, Edit3, MoreHorizontal,
  Mail, Lock, ArrowRight, Star, Phone, Menu, X,
  Sparkles, Shield, AlertTriangle,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { useApiCollection, useDashboardStats } from "../hooks/useApiData";
import { 
  login as apiLogin, logout, 
  createService, updateService, deleteService,
  createBooking, updateBooking, cancelBooking,
  createEmployee, updateEmployee, deleteEmployee,
  createCustomer, updateCustomer, deleteCustomer,
  createVehicleCategory, updateVehicleCategory, deleteVehicleCategory,
  patchItem
} from "../services/api";

// ─── Configuration Data ────────────────────────────────────────────────────

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "bookings", label: "Bookings", icon: Calendar },
  { id: "services", label: "Services", icon: Wrench },
  { id: "vehicles", label: "Vehicle Categories", icon: Car },
  { id: "slots", label: "Slots", icon: Clock },
  { id: "employees", label: "Employees", icon: UserCheck },
  { id: "customers", label: "Customers", icon: Users },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "whatsapp", label: "WhatsApp Flow", icon: MessageSquare },
  { id: "users", label: "Users", icon: Shield },
];

const pageLabels: Record<string, string> = {
  dashboard: "Dashboard", bookings: "Booking Management",
  services: "Service Management", vehicles: "Vehicle Categories",
  slots: "Slot Management", employees: "Employee Management",
  customers: "Customer Management", payments: "Payment Management",
  notifications: "Notifications Center", reports: "Reports & Analytics",
  settings: "Settings", whatsapp: "WhatsApp Customer Journey", users: "User Management",
};

const notifIcons: Record<string, string> = {
  booking: "📅", payment: "💳", whatsapp: "💬", alert: "⚠️", employee: "👤",
};

const statusStyles: Record<string, string> = {
  "Confirmed": "bg-blue-500/15 text-blue-300",
  "In Progress": "bg-yellow-500/15 text-yellow-300",
  "Pending": "bg-amber-500/15 text-amber-300",
  "Assigned": "bg-purple-500/15 text-purple-300",
  "Completed": "bg-emerald-500/15 text-emerald-300",
  "Cancelled": "bg-red-500/15 text-red-300",
  "Pending Verification": "bg-amber-500/15 text-amber-300",
  "Paid": "bg-emerald-500/15 text-emerald-300",
  "Failed": "bg-red-500/15 text-red-300",
  "Available": "bg-emerald-500/15 text-emerald-300",
  "Busy": "bg-yellow-500/15 text-yellow-300",
  "Inactive": "bg-slate-500/15 text-slate-400",
  "Active": "bg-emerald-500/15 text-emerald-300",
};

const apiEnabled = () => Boolean(localStorage.getItem("auth_token"));
const titleCase = (value: string) => value.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
const apiStatus = (value?: string) => value ? titleCase(value) : "Pending";
const apiDate = (booking: any) => booking?.slot ? `${booking.slot.date}, ${booking.slot.start_time}` : "Scheduled";
const apiBookings = (rows: any[] = []) => rows.map((b) => ({
  id: b.booking_number ?? b.id,
  customer: b.customer?.name ?? "Customer",
  service: b.service?.name ?? "Service",
  vehicle: b.vehicle_category?.name ?? "Vehicle",
  date: apiDate(b),
  status: apiStatus(b.status),
  amount: b.amount ?? b.service?.price ?? "0.000",
}));
const apiServices = (rows: any[] = []) => rows.map((s) => ({
  id: s.id,
  name: s.name,
  desc: s.description ?? "",
  duration: s.duration ?? `${s.duration_minutes} min`,
  price: s.price,
  category: "Service",
  active: s.is_active,
  bookings: s.bookings_count ?? 0,
}));
const apiEmployees = (rows: any[] = []) => rows.map((e) => ({
  id: e.id,
  name: e.name,
  role: "Technician",
  phone: e.mobile ?? "-",
  jobs: e.active_jobs_count ?? 0,
  status: e.status === "active" ? "Available" : "Inactive",
  rating: 5,
  photo: "1507003211169-0a1dd7228f2d",
}));
const apiCustomers = (rows: any[] = []) => rows.map((c) => ({
  id: c.id,
  name: c.name,
  phone: c.mobile,
  city: c.address ?? "-",
  bookings: c.bookings_count ?? 0,
  spending: "0.000",
  fav: "-",
  since: "2026",
  photo: "1507003211169-0a1dd7228f2d",
}));

// ─── Reusable Components ───────────────────────────────────────────────────

function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusStyles[status] ?? "bg-slate-500/15 text-slate-400"}`}>
      {status}
    </span>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-[#1E293B] border border-[rgba(212,175,55,0.12)] rounded-2xl ${className}`}>
      {children}
    </div>
  );
}

function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0F172A] border border-[rgba(212,175,55,0.2)] rounded-xl p-3 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} style={{ color: entry.color ?? "#D4AF37" }} className="font-semibold">
          {entry.name}: {typeof entry.value === "number" && entry.name?.includes("Revenue") ? `${entry.value.toLocaleString()} OMR` : entry.value}
        </p>
      ))}
    </div>
  );
}

// ─── Splash Screen ─────────────────────────────────────────────────────────

function SplashScreen() {
  return (
    <div className="h-screen bg-[#0F172A] flex flex-col items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.08)_0%,transparent_65%)]" />
      <div className="absolute w-[500px] h-[500px] rounded-full border border-[rgba(212,175,55,0.05)] animate-ping" style={{ animationDuration: "3s" }} />
      <div className="absolute w-80 h-80 rounded-full border border-[rgba(212,175,55,0.07)] animate-ping" style={{ animationDuration: "2.5s", animationDelay: "0.4s" }} />

      <div className="relative flex flex-col items-center gap-4 z-10">
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#D4AF37] to-[#9A7C1F] flex items-center justify-center shadow-[0_0_80px_rgba(212,175,55,0.45)]">
          <Sparkles className="w-12 h-12 text-[#0F172A]" />
        </div>
        <div className="text-center mt-1">
          <p className="text-[#D4AF37] text-xs font-semibold tracking-[0.35em] uppercase mb-2">Mr. Perfect</p>
          <h1 className="text-white text-3xl font-bold leading-tight">Mobile Car Wash<br />&amp; Cleaning Services</h1>
          <p className="text-slate-400 text-sm mt-3 italic font-light">"Your Car. Our Care. Delivered to Your Doorstep."</p>
        </div>
        <div className="mt-5 flex items-center gap-2 bg-[#25D366]/10 border border-[#25D366]/25 px-5 py-2 rounded-full">
          <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
          <span className="text-[#25D366] text-xs font-medium">Powered by WhatsApp Booking</span>
        </div>
      </div>

      <div className="absolute bottom-12 w-52 h-[3px] bg-[#1E293B] rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F5D78E] rounded-full" style={{ animation: "loadbar 2.6s ease-in-out forwards" }} />
      </div>
      <style>{`@keyframes loadbar { from { width: 0 } to { width: 100% } }`}</style>
    </div>
  );
}

// ─── Login Screen ──────────────────────────────────────────────────────────

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState("admin@mrperfect.test");
  const [password, setPassword] = useState("password");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      await apiLogin(email, password);
      onLogin();
    } catch {
      setError("Unable to sign in. Check backend server and credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen bg-[#0F172A] flex overflow-hidden">
      <div className="w-full lg:w-[480px] flex flex-col items-center justify-center p-8 lg:p-16 relative flex-shrink-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(212,175,55,0.06)_0%,transparent_60%)]" />
        <div className="w-full max-w-sm relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#9A7C1F] flex items-center justify-center shadow-[0_0_24px_rgba(212,175,55,0.35)]">
              <Sparkles className="w-5 h-5 text-[#0F172A]" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm leading-none">Mr. Perfect</p>
              <p className="text-slate-500 text-xs">Admin Portal</p>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Welcome back</h1>
            <p className="text-slate-400 text-sm">Sign in to your dashboard</p>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full bg-[#0B1220] border border-[rgba(212,175,55,0.15)] rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-[rgba(212,175,55,0.5)] focus:ring-1 focus:ring-[rgba(212,175,55,0.2)] transition"
              />
            </div>
          </div>

          <div className="mb-5">
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full bg-[#0B1220] border border-[rgba(212,175,55,0.15)] rounded-xl pl-10 pr-10 py-3 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-[rgba(212,175,55,0.5)] focus:ring-1 focus:ring-[rgba(212,175,55,0.2)] transition"
              />
              <button onClick={() => setShowPass(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between mb-6">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-slate-600 accent-[#D4AF37]" />
              <span className="text-sm text-slate-400">Remember me</span>
            </label>
            <button className="text-sm text-[#D4AF37] hover:text-[#F5D78E] transition">Forgot password?</button>
          </div>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-gradient-to-r from-[#D4AF37] to-[#C49B2A] hover:from-[#E5C04A] hover:to-[#D4AF37] text-[#0F172A] font-bold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-[0_4px_32px_rgba(212,175,55,0.35)] text-sm"
          >
            {loading ? "Signing in..." : "Sign In to Dashboard"}
            <ArrowRight className="w-4 h-4" />
          </button>
          {error && <p className="text-center text-xs text-red-400 mt-3">{error}</p>}

          <p className="text-center text-xs text-slate-700 mt-6">Protected by 256-bit SSL encryption · Muscat, Oman</p>
        </div>
      </div>

      <div className="hidden lg:block flex-1 relative">
        <img
          src="https://images.unsplash.com/photo-1563720223185-11003d516935?w=960&h=1024&fit=crop&auto=format"
          alt="Luxury car detailing"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[rgba(15,23,42,0.5)] to-transparent" />
        <div className="absolute inset-0 bg-[rgba(15,23,42,0.25)]" />
        <div className="absolute bottom-16 left-12 right-12">
          <p className="text-[#D4AF37] text-xs font-semibold tracking-widest uppercase mb-3">Premium Mobile Service</p>
          <h2 className="text-white text-3xl font-bold leading-snug mb-3">Your Car. Our Care.<br />Delivered to Your Doorstep.</h2>
          <p className="text-slate-300 text-sm leading-relaxed">Manage bookings, employees, and payments<br />from one elegant enterprise dashboard.</p>
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ───────────────────────────────────────────────────────────────

function Sidebar({ activePage, setActivePage, collapsed, setCollapsed, mobileOpen, setMobileOpen, onLogout }: {
  activePage: string; setActivePage: (p: string) => void;
  collapsed: boolean; setCollapsed: (v: boolean) => void;
  mobileOpen: boolean; setMobileOpen: (v: boolean) => void;
  onLogout: () => void;
}) {
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <div className={`fixed lg:relative inset-y-0 left-0 z-50 lg:z-auto flex flex-col bg-[#0B1220] border-r border-[rgba(212,175,55,0.08)] transition-all duration-300 ease-in-out flex-shrink-0 ${collapsed ? "w-[72px]" : "w-60"} ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>

        <div className="flex items-center gap-3 px-4 h-14 border-b border-[rgba(212,175,55,0.08)] flex-shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#9A7C1F] flex items-center justify-center flex-shrink-0 shadow-[0_0_16px_rgba(212,175,55,0.35)]">
            <Sparkles style={{ width: 16, height: 16 }} className="text-[#0F172A]" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-white font-bold text-sm leading-none truncate">Mr. Perfect</p>
              <p className="text-slate-600 text-[10px] mt-0.5 truncate">Admin Dashboard</p>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActivePage(item.id); setMobileOpen(false); }}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 ${active ? "bg-[rgba(212,175,55,0.12)] text-[#D4AF37]" : "text-slate-500 hover:text-slate-200 hover:bg-white/[0.04]"}`}
              >
                <Icon className={`w-[18px] h-[18px] flex-shrink-0 ${active ? "text-[#D4AF37]" : ""}`} />
                {!collapsed && <span className="text-xs font-medium truncate">{item.label}</span>}
                {!collapsed && item.id === "notifications" && (
                  <span className="ml-auto bg-[#D4AF37] text-[#0F172A] text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none">3</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[rgba(212,175,55,0.08)] p-3 flex-shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-2.5 px-2 py-2 mb-2">
              <img
                src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=48&h=48&fit=crop&auto=format"
                alt="Admin"
                className="w-8 h-8 rounded-full ring-1 ring-[rgba(212,175,55,0.3)] flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-white text-xs font-semibold truncate">Tariq Al-Busaidi</p>
                <p className="text-slate-600 text-[10px] truncate">Super Admin</p>
              </div>
              <button onClick={onLogout} className="p-0.5 text-slate-600 hover:text-red-400 cursor-pointer transition flex-shrink-0"><LogOut className="w-3.5 h-3.5" /></button>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-slate-600 hover:text-slate-300 hover:bg-white/[0.04] transition text-xs"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <><ChevronLeft className="w-4 h-4" /><span>Collapse</span></>}
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Top Bar ───────────────────────────────────────────────────────────────

function TopBar({ activePage, onMenuClick }: { activePage: string; onMenuClick: () => void }) {
  return (
    <header className="h-14 border-b border-[rgba(212,175,55,0.08)] bg-[#0B1220]/90 backdrop-blur-sm flex items-center gap-4 px-5 flex-shrink-0">
      <button onClick={onMenuClick} className="lg:hidden text-slate-500 hover:text-white transition">
        <Menu className="w-5 h-5" />
      </button>
      <div className="flex-1">
        <h2 className="text-white font-semibold text-sm leading-none">{pageLabels[activePage] ?? activePage}</h2>
        <p className="text-slate-600 text-[10px] mt-0.5">Tuesday, 24 June 2026</p>
      </div>
      <div className="hidden md:flex items-center gap-2 bg-[#1E293B] border border-[rgba(212,175,55,0.1)] rounded-xl px-3 py-1.5 w-48">
        <Search className="w-3.5 h-3.5 text-slate-600" />
        <input placeholder="Quick search..." className="bg-transparent text-white text-xs placeholder-slate-600 outline-none w-full" />
      </div>
      <button className="relative p-2 rounded-xl text-slate-500 hover:text-white hover:bg-white/[0.04] transition">
        <Bell className="w-5 h-5" />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#D4AF37] rounded-full" />
      </button>
      <img
        src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=48&h=48&fit=crop&auto=format"
        alt="Admin"
        className="w-8 h-8 rounded-full ring-2 ring-[rgba(212,175,55,0.3)]"
      />
    </header>
  );
}

// ─── KPI Card ──────────────────────────────────────────────────────────────

function KPICard({ title, value, unit, change, positive, icon: Icon, color }: {
  title: string; value: string; unit?: string; change: string;
  positive: boolean; icon: any; color: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className={`text-xs font-semibold flex items-center gap-0.5 ${positive ? "text-emerald-400" : "text-red-400"}`}>
          {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {change}
        </span>
      </div>
      <p className="text-slate-400 text-xs font-medium mb-1">{title}</p>
      <p className="text-2xl font-bold text-white">
        {value}
        {unit && <span className="text-sm font-normal text-slate-500 ml-1">{unit}</span>}
      </p>
    </Card>
  );
}

// ─── Dashboard Page ────────────────────────────────────────────────────────

function DashboardPage({ setActivePage }: { setActivePage: (p: string) => void }) {
  const enabled = apiEnabled();
  const { data: stats } = useDashboardStats(enabled);
  const { data: bookingResponse } = useApiCollection("/bookings", enabled, { per_page: 6 });
  const { data: serviceResponse } = useApiCollection("/services", enabled, { per_page: 5 });
  const dashboardBookings = bookingResponse?.data?.length ? apiBookings(bookingResponse.data) : [];
  const dashboardServices = serviceResponse?.data?.length ? apiServices(serviceResponse.data) : [];
  const statusChart = stats?.booking_status_chart?.length
    ? stats.booking_status_chart.map((item: any, index: number) => ({ ...item, color: ["#F59E0B", "#3B82F6", "#A855F7", "#D4AF37", "#22C55E", "#EF4444"][index] }))
    : [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Bookings" value={stats?.total_bookings ?? 488} change="+12.5%" positive icon={Calendar} color="bg-blue-500/15 text-blue-400" />
        <KPICard title="Today's Bookings" value={stats?.todays_bookings ?? 0} change="+8.3%" positive icon={CreditCard} color="bg-[#D4AF37]/15 text-[#D4AF37]" />
        <KPICard title="Pending Services" value={stats?.pending_services ?? 23} change="-3.2%" positive={false} icon={AlertTriangle} color="bg-amber-500/15 text-amber-400" />
        <KPICard title="Completed Services" value={stats?.completed_services ?? 342} change="+18.7%" positive icon={CheckCircle2} color="bg-emerald-500/15 text-emerald-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-white font-semibold text-sm">Revenue Trend</h3>
              <p className="text-slate-500 text-xs mt-0.5">Monthly revenue in OMR — 2026</p>
            </div>
            <select className="bg-[#0F172A] border border-[rgba(212,175,55,0.15)] text-slate-400 text-xs rounded-lg px-3 py-1.5 outline-none">
              <option>This Year</option><option>Last Year</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="revenue" stroke="#D4AF37" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#D4AF37" }} name="Revenue (OMR)" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-white font-semibold text-sm">Booking Status</h3>
            <p className="text-slate-500 text-xs mt-0.5">All-time distribution</p>
          </div>
          <ResponsiveContainer width="100%" height={150}>
            <PieChart>
              <Pie data={statusChart} cx="50%" cy="50%" innerRadius={46} outerRadius={65} paddingAngle={3} dataKey="value">
                {statusChart.map((entry: any, i: number) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-1.5">
            {statusChart.map((item: any) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.color }} />
                  <span className="text-slate-400">{item.name}</span>
                </div>
                <span className="text-white font-semibold">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5">
          <h3 className="text-white font-semibold text-sm mb-1">Weekly Bookings</h3>
          <p className="text-slate-500 text-xs mb-5">Current week overview</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={[]} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(212,175,55,0.04)" }} />
              <Bar dataKey="bookings" fill="#D4AF37" radius={[6, 6, 0, 0]} name="Bookings" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold text-sm">Top Services</h3>
            <button onClick={() => setActivePage("services")} className="text-[#D4AF37] text-xs hover:underline">View all</button>
          </div>
          <div className="space-y-3.5">
            {[...dashboardServices].sort((a, b) => b.bookings - a.bookings).map((s, i) => (
              <div key={s.id} className="flex items-center gap-2.5">
                <span className="text-slate-600 text-xs w-4 flex-shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-300 text-xs font-medium truncate mb-1">{s.name}</p>
                  <div className="h-1 bg-[#0F172A] rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[#D4AF37] to-[#22C55E] rounded-full" style={{ width: `${(s.bookings / 142) * 100}%` }} />
                  </div>
                </div>
                <span className="text-slate-500 text-xs flex-shrink-0">{s.bookings}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.04)]">
          <div>
            <h3 className="text-white font-semibold text-sm">Recent Bookings</h3>
            <p className="text-slate-500 text-xs mt-0.5">Latest activity</p>
          </div>
          <button onClick={() => setActivePage("bookings")} className="text-[#D4AF37] text-xs hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[rgba(255,255,255,0.04)]">
                {["Booking ID", "Customer", "Service", "Vehicle", "Date & Time", "Status", "Amount"].map(h => (
                  <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dashboardBookings.slice(0, 6).map(b => (
                <tr key={b.id} className="border-b border-[rgba(255,255,255,0.03)] hover:bg-white/[0.02] transition">
                  <td className="px-5 py-3.5 text-[#D4AF37] text-xs font-mono font-semibold">{b.id}</td>
                  <td className="px-5 py-3.5 text-white text-xs">{b.customer}</td>
                  <td className="px-5 py-3.5 text-slate-300 text-xs">{b.service}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{b.vehicle}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{b.date}</td>
                  <td className="px-5 py-3.5"><Badge status={b.status} /></td>
                  <td className="px-5 py-3.5 text-white text-xs font-semibold">{b.amount} OMR</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Bookings Page ─────────────────────────────────────────────────────────

function BookingsPage() {
  const [filter, setFilter] = useState("All");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ customer_id: "", service_id: "", scheduled_date: "", scheduled_time: "" });
  const [cancelConfirm, setCancelConfirm] = useState<number | null>(null);
  
  const { data: bookingResponse, refetch } = useApiCollection("/bookings", apiEnabled(), { per_page: 25 });
  const bookings = bookingResponse?.data?.length ? apiBookings(bookingResponse.data) : [];
  const statuses = ["All", "Pending", "Confirmed", "Assigned", "In Progress", "Completed", "Cancelled"];
  const filtered = filter === "All" ? bookings : bookings.filter(b => b.status === filter);

  const handleAddClick = () => {
    setEditingId(null);
    setFormData({ customer_id: "", service_id: "", scheduled_date: "", scheduled_time: "" });
    setShowModal(true);
  };

  const handleEditClick = (booking: any) => {
    setEditingId(booking.id);
    setFormData({
      customer_id: booking.customer_id || "",
      service_id: booking.service_id || "",
      scheduled_date: booking.date || "",
      scheduled_time: booking.time || "",
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        customer_id: formData.customer_id,
        service_id: formData.service_id,
        scheduled_date: formData.scheduled_date,
        scheduled_time: formData.scheduled_time,
      };

      if (editingId) {
        await updateBooking(editingId, payload);
      } else {
        await createBooking(payload);
      }

      setShowModal(false);
      refetch();
    } catch (error) {
      console.error("Error saving booking:", error);
      alert("Error saving booking. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (id: number) => {
    setLoading(true);
    try {
      await cancelBooking(id);
      setCancelConfirm(null);
      refetch();
    } catch (error) {
      console.error("Error cancelling booking:", error);
      alert("Error cancelling booking. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Booking Management"
        subtitle={`${bookings.length} total bookings`}
        action={
          <button onClick={handleAddClick} className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-[0_4px_16px_rgba(212,175,55,0.25)]">
            <Plus className="w-4 h-4" /> New Booking
          </button>
        }
      />
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-2 bg-[#1E293B] border border-[rgba(212,175,55,0.1)] rounded-xl px-3 py-2 w-56">
          <Search className="w-3.5 h-3.5 text-slate-600" />
          <input placeholder="Search bookings..." className="bg-transparent text-white text-xs placeholder-slate-600 outline-none flex-1" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {statuses.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${filter === s ? "bg-[#D4AF37] text-[#0F172A]" : "bg-[#1E293B] text-slate-400 hover:text-white border border-[rgba(212,175,55,0.1)]"}`}
            >{s}</button>
          ))}
        </div>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[rgba(255,255,255,0.04)]">
                {["Booking ID", "Customer", "Service", "Vehicle", "Date & Time", "Amount", "Status", "Actions"].map(h => (
                  <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-3.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b.id} className="border-b border-[rgba(255,255,255,0.03)] hover:bg-white/[0.02] transition">
                  <td className="px-5 py-3.5 text-[#D4AF37] text-xs font-mono font-semibold">{b.id}</td>
                  <td className="px-5 py-3.5 text-white text-xs font-medium">{b.customer}</td>
                  <td className="px-5 py-3.5 text-slate-300 text-xs">{b.service}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{b.vehicle}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{b.date}</td>
                  <td className="px-5 py-3.5 text-white text-xs font-semibold">{b.amount} OMR</td>
                  <td className="px-5 py-3.5"><Badge status={b.status} /></td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => handleEditClick(b)} className="p-1.5 rounded-lg text-slate-500 hover:text-blue-400 hover:bg-blue-400/10 transition"><Edit3 className="w-3.5 h-3.5" /></button>
                      {b.status !== "Cancelled" && b.status !== "Completed" && (
                        <button onClick={() => setCancelConfirm(b.id)} className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition"><MoreHorizontal className="w-3.5 h-3.5" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-slate-600 text-sm">No bookings found for "{filter}"</p>
            </div>
          )}
        </div>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6">
            <h2 className="text-white font-bold text-lg mb-4">{editingId ? "Edit Booking" : "Create New Booking"}</h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Customer ID</label>
                <input type="number" value={formData.customer_id} onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="1" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Service ID</label>
                <input type="number" value={formData.service_id} onChange={(e) => setFormData({ ...formData, service_id: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="1" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Date</label>
                <input type="date" value={formData.scheduled_date} onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Time</label>
                <input type="time" value={formData.scheduled_time} onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Cancel</button>
              <button onClick={handleSave} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0F172A] text-sm font-bold hover:bg-[#C49B2A] transition disabled:opacity-50">{loading ? "Saving..." : "Save"}</button>
            </div>
          </Card>
        </div>
      )}

      {cancelConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm p-6">
            <h2 className="text-white font-bold text-lg mb-2">Cancel Booking?</h2>
            <p className="text-slate-400 text-sm mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setCancelConfirm(null)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Keep</button>
              <button onClick={() => handleCancelBooking(cancelConfirm)} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition disabled:opacity-50">{loading ? "Cancelling..." : "Cancel Booking"}</button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── Services Page ─────────────────────────────────────────────────────────

function ServicesPage() {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "", price: "", duration: "" });
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  
  const { data: serviceResponse, refetch } = useApiCollection("/services", apiEnabled(), { per_page: 50 });
  const services = serviceResponse?.data?.length ? apiServices(serviceResponse.data) : [];
  
  const categoryColors: Record<string, string> = {
    Basic: "bg-slate-500/15 text-slate-400",
    Standard: "bg-blue-500/15 text-blue-400",
    Premium: "bg-[#D4AF37]/15 text-[#D4AF37]",
    Specialty: "bg-purple-500/15 text-purple-400",
    Service: "bg-[#D4AF37]/15 text-[#D4AF37]",
  };

  const handleAddClick = () => {
    setEditingId(null);
    setFormData({ name: "", description: "", price: "", duration: "" });
    setShowModal(true);
  };

  const handleEditClick = (service: any) => {
    setEditingId(service.id);
    setFormData({
      name: service.name,
      description: service.desc,
      price: service.price,
      duration: service.duration,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        price: formData.price,
        duration_minutes: parseInt(formData.duration) || 0,
        is_active: true,
      };

      if (editingId) {
        await updateService(editingId, payload);
      } else {
        await createService(payload);
      }

      setShowModal(false);
      refetch();
    } catch (error) {
      console.error("Error saving service:", error);
      alert("Error saving service. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    setLoading(true);
    try {
      await deleteService(id);
      setDeleteConfirm(null);
      refetch();
    } catch (error) {
      console.error("Error deleting service:", error);
      alert("Error deleting service. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Service Management" subtitle="Manage offerings and pricing"
        action={
          <button onClick={handleAddClick} className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-[0_4px_16px_rgba(212,175,55,0.25)]">
            <Plus className="w-4 h-4" /> Add Service
          </button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {services.map(s => (
          <Card key={s.id} className="p-5 hover:border-[rgba(212,175,55,0.3)] transition-colors">
            <div className="flex items-start justify-between mb-3">
              <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${categoryColors[s.category]}`}>{s.category}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => handleEditClick(s)} className="p-1.5 rounded-lg text-slate-500 hover:text-[#D4AF37] transition"><Edit3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => setDeleteConfirm(s.id)} className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 transition"><MoreHorizontal className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            <h3 className="text-white font-semibold text-base mb-1">{s.name}</h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-4">{s.desc}</p>
            <div className="flex items-end justify-between border-t border-[rgba(255,255,255,0.04)] pt-4">
              <div>
                <p className="text-[#D4AF37] text-xl font-bold leading-none">{s.price}<span className="text-xs font-normal text-slate-500 ml-1">OMR</span></p>
                <p className="text-slate-500 text-xs mt-1">{s.duration}</p>
              </div>
              <div className="text-right">
                <p className="text-white text-sm font-bold">{s.bookings}</p>
                <p className="text-slate-600 text-xs">bookings</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6">
            <h2 className="text-white font-bold text-lg mb-4">{editingId ? "Edit Service" : "Add New Service"}</h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Service Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="e.g., Premium Wash" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Description</label>
                <input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="Service description" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2">Price (OMR)</label>
                  <input type="number" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="15.000" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2">Duration (min)</label>
                  <input type="number" value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="90" />
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Cancel</button>
              <button onClick={handleSave} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0F172A] text-sm font-bold hover:bg-[#C49B2A] transition disabled:opacity-50">{loading ? "Saving..." : "Save"}</button>
            </div>
          </Card>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm p-6">
            <h2 className="text-white font-bold text-lg mb-2">Delete Service?</h2>
            <p className="text-slate-400 text-sm mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition disabled:opacity-50">{loading ? "Deleting..." : "Delete"}</button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── Employees Page ────────────────────────────────────────────────────────

function EmployeesPage() {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", role: "" });
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data: employeeResponse, refetch } = useApiCollection("/employees", apiEnabled(), { per_page: 50 });
  const employees = employeeResponse?.data?.length ? apiEmployees(employeeResponse.data) : [];

  const handleAddClick = () => {
    setEditingId(null);
    setFormData({ name: "", email: "", phone: "", role: "" });
    setShowModal(true);
  };

  const handleEditClick = (emp: any) => {
    setEditingId(emp.id);
    setFormData({
      name: emp.name,
      email: emp.email || "",
      phone: emp.phone || "",
      role: emp.role || "",
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: formData.role,
      };

      if (editingId) {
        await updateEmployee(editingId, payload);
      } else {
        await createEmployee(payload);
      }

      setShowModal(false);
      refetch();
    } catch (error) {
      console.error("Error saving employee:", error);
      alert("Error saving employee. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    setLoading(true);
    try {
      await deleteEmployee(id);
      setDeleteConfirm(null);
      refetch();
    } catch (error) {
      console.error("Error deleting employee:", error);
      alert("Error deleting employee. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Employee Management" subtitle={`${employees.length} team members`}
        action={
          <button onClick={handleAddClick} className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-[0_4px_16px_rgba(212,175,55,0.25)]">
            <Plus className="w-4 h-4" /> Add Employee
          </button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {employees.map(emp => (
          <Card key={emp.id} className="p-5 hover:border-[rgba(212,175,55,0.25)] transition-colors">
            <div className="flex items-start gap-3 mb-4">
              <img
                src={`https://images.unsplash.com/photo-${emp.photo}?w=80&h=80&fit=crop&auto=format`}
                alt={emp.name}
                className="w-12 h-12 rounded-xl object-cover ring-2 ring-[rgba(212,175,55,0.2)] flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <p className="text-white font-semibold text-sm truncate">{emp.name}</p>
                  <Badge status={emp.status} />
                </div>
                <p className="text-slate-400 text-xs">{emp.role}</p>
                <div className="flex items-center gap-1 mt-1">
                  <Star className="w-3 h-3 text-[#D4AF37] fill-[#D4AF37]" />
                  <span className="text-xs text-slate-300 font-semibold">{emp.rating}</span>
                </div>
              </div>
            </div>
            <div className="space-y-2 border-t border-[rgba(255,255,255,0.04)] pt-3">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Phone className="w-3 h-3 text-slate-600 flex-shrink-0" />
                {emp.phone}
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Today's Jobs</span>
                <span className={`font-semibold ${emp.jobs > 0 ? "text-[#D4AF37]" : "text-slate-600"}`}>{emp.jobs} assigned</span>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => handleEditClick(emp)} className="flex-1 text-xs py-2 rounded-xl border border-[rgba(212,175,55,0.2)] text-[#D4AF37] hover:bg-[#D4AF37]/10 transition font-semibold">Edit</button>
              <button onClick={() => setDeleteConfirm(emp.id)} className="flex-1 text-xs py-2 rounded-xl bg-[#0F172A] border border-[rgba(255,255,255,0.05)] text-slate-400 hover:text-red-400 transition">Delete</button>
            </div>
          </Card>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6">
            <h2 className="text-white font-bold text-lg mb-4">{editingId ? "Edit Employee" : "Add New Employee"}</h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Full Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Email</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="john@example.com" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Phone</label>
                <input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="+968 9123 4567" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Role</label>
                <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]">
                  <option value="">Select role</option>
                  <option value="Manager">Manager</option>
                  <option value="Technician">Technician</option>
                  <option value="Supervisor">Supervisor</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Cancel</button>
              <button onClick={handleSave} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0F172A] text-sm font-bold hover:bg-[#C49B2A] transition disabled:opacity-50">{loading ? "Saving..." : "Save"}</button>
            </div>
          </Card>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm p-6">
            <h2 className="text-white font-bold text-lg mb-2">Delete Employee?</h2>
            <p className="text-slate-400 text-sm mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition disabled:opacity-50">{loading ? "Deleting..." : "Delete"}</button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── Payments Page ─────────────────────────────────────────────────────────

function PaymentsPage() {
  const [loading, setLoading] = useState(false);
  const { data: paymentResponse, refetch } = useApiCollection("/payments", apiEnabled(), { per_page: 50 });
  const payments = paymentResponse?.data?.length ? paymentResponse.data : [];

  const handleVerifyPayment = async (paymentId: number) => {
    setLoading(true);
    try {
      await patchItem("/payments", `${paymentId}/verify`, {});
      refetch();
    } catch (error) {
      console.error("Error verifying payment:", error);
      alert("Error verifying payment. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRejectPayment = async (paymentId: number) => {
    setLoading(true);
    try {
      await patchItem("/payments", `${paymentId}/reject`, {});
      refetch();
    } catch (error) {
      console.error("Error rejecting payment:", error);
      alert("Error rejecting payment. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Payment Management" subtitle="Verify and manage customer payments" />
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[
          { label: "Total Revenue", value: "— OMR", cls: "text-[#D4AF37]" },
          { label: "Pending Verification", value: "— OMR", cls: "text-amber-400" },
          { label: "Failed Payments", value: "— OMR", cls: "text-red-400" },
        ].map(item => (
          <Card key={item.label} className="p-4">
            <p className="text-slate-500 text-xs mb-1">{item.label}</p>
            <p className={`text-lg font-bold ${item.cls}`}>{item.value}</p>
          </Card>
        ))}
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[rgba(255,255,255,0.04)]">
                {["Payment ID", "Booking", "Customer", "Amount (OMR)", "Method", "Date", "Status", "Actions"].map(h => (
                  <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-3.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.map((p: any) => (
                <tr key={p.id} className="border-b border-[rgba(255,255,255,0.03)] hover:bg-white/[0.02] transition">
                  <td className="px-5 py-3.5 text-[#D4AF37] text-xs font-mono font-semibold">{p.id}</td>
                  <td className="px-5 py-3.5 text-slate-300 text-xs font-mono">{p.booking_id}</td>
                  <td className="px-5 py-3.5 text-white text-xs font-medium">{p.customer_name ?? "—"}</td>
                  <td className="px-5 py-3.5 text-white text-xs font-bold">{p.amount}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{p.method ?? "—"}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{p.created_at ?? "—"}</td>
                  <td className="px-5 py-3.5"><Badge status={p.status} /></td>
                  <td className="px-5 py-3.5">
                    {p.status === "Pending Verification" ? (
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleVerifyPayment(p.id)} disabled={loading} className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 transition font-semibold disabled:opacity-50">Verify</button>
                        <button onClick={() => handleRejectPayment(p.id)} disabled={loading} className="text-xs px-2.5 py-1 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 transition font-semibold disabled:opacity-50">Reject</button>
                      </div>
                    ) : (
                      <button className="p-1.5 rounded-lg text-slate-500 hover:text-[#D4AF37] hover:bg-[#D4AF37]/10 transition"><Eye className="w-3.5 h-3.5" /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Customers Page ────────────────────────────────────────────────────────

function CustomersPage() {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", city: "" });
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data: customerResponse, refetch } = useApiCollection("/customers", apiEnabled(), { per_page: 50 });
  const customers = customerResponse?.data?.length ? apiCustomers(customerResponse.data) : [];

  const handleAddClick = () => {
    setEditingId(null);
    setFormData({ name: "", email: "", phone: "", city: "" });
    setShowModal(true);
  };

  const handleEditClick = (customer: any) => {
    setEditingId(customer.id);
    setFormData({
      name: customer.name,
      email: customer.email || "",
      phone: customer.phone || "",
      city: customer.city || "",
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        city: formData.city,
      };

      if (editingId) {
        await updateCustomer(editingId, payload);
      } else {
        await createCustomer(payload);
      }

      setShowModal(false);
      refetch();
    } catch (error) {
      console.error("Error saving customer:", error);
      alert("Error saving customer. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    setLoading(true);
    try {
      await deleteCustomer(id);
      setDeleteConfirm(null);
      refetch();
    } catch (error) {
      console.error("Error deleting customer:", error);
      alert("Error deleting customer. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Customer Management" subtitle={`${customers.length} registered customers`}
        action={
          <button onClick={handleAddClick} className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-[0_4px_16px_rgba(212,175,55,0.25)]">
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        }
      />
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center gap-2 bg-[#1E293B] border border-[rgba(212,175,55,0.1)] rounded-xl px-3 py-2 w-56">
          <Search className="w-3.5 h-3.5 text-slate-600" />
          <input placeholder="Search customers..." className="bg-transparent text-white text-xs placeholder-slate-600 outline-none flex-1" />
        </div>
        <button className="flex items-center gap-2 bg-[#1E293B] border border-[rgba(212,175,55,0.1)] text-slate-400 text-xs px-4 py-2 rounded-xl hover:text-white transition">
          <Filter className="w-3.5 h-3.5" /> Filter
        </button>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[rgba(255,255,255,0.04)]">
                {["Customer", "Phone", "City", "Bookings", "Total Spending", "Favourite Service", "Since", "Actions"].map(h => (
                  <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-3.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.id} className="border-b border-[rgba(255,255,255,0.03)] hover:bg-white/[0.02] transition">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <img src={`https://images.unsplash.com/photo-${c.photo}?w=48&h=48&fit=crop&auto=format`} alt={c.name} className="w-8 h-8 rounded-full object-cover" />
                      <span className="text-white text-xs font-medium">{c.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{c.phone}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{c.city}</td>
                  <td className="px-5 py-3.5 text-white text-xs font-bold">{c.bookings}</td>
                  <td className="px-5 py-3.5 text-[#D4AF37] text-xs font-semibold">{c.spending} OMR</td>
                  <td className="px-5 py-3.5 text-slate-300 text-xs">{c.fav}</td>
                  <td className="px-5 py-3.5 text-slate-600 text-xs">{c.since}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleEditClick(c)} className="p-1.5 rounded-lg text-slate-500 hover:text-[#D4AF37] hover:bg-[#D4AF37]/10 transition"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteConfirm(c.id)} className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition"><MoreHorizontal className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6">
            <h2 className="text-white font-bold text-lg mb-4">{editingId ? "Edit Customer" : "Add New Customer"}</h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Full Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Email</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="john@example.com" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Phone</label>
                <input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="+968 9123 4567" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">City</label>
                <input type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className="w-full bg-[#0F172A] border border-[rgba(212,175,55,0.15)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#D4AF37]" placeholder="Muscat" />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Cancel</button>
              <button onClick={handleSave} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0F172A] text-sm font-bold hover:bg-[#C49B2A] transition disabled:opacity-50">{loading ? "Saving..." : "Save"}</button>
            </div>
          </Card>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm p-6">
            <h2 className="text-white font-bold text-lg mb-2">Delete Customer?</h2>
            <p className="text-slate-400 text-sm mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2 rounded-lg border border-slate-600 text-slate-300 text-sm font-medium hover:bg-white/5 transition">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} disabled={loading} className="flex-1 px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition disabled:opacity-50">{loading ? "Deleting..." : "Delete"}</button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── Reports Page ──────────────────────────────────────────────────────────

function ReportsPage() {
  const [activeTab, setActiveTab] = useState("revenue");
  const { data: serviceResponse } = useApiCollection("/services", apiEnabled(), { per_page: 50 });
  const services = serviceResponse?.data?.length ? apiServices(serviceResponse.data) : [];
  const tabs = [
    { id: "revenue", label: "Revenue" }, { id: "bookings", label: "Bookings" },
    { id: "services", label: "Service Performance" }, { id: "employees", label: "Employee Productivity" },
  ];
  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle="Insights and performance metrics"
        action={
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 bg-[#1E293B] border border-[rgba(212,175,55,0.1)] text-slate-400 text-xs px-4 py-2 rounded-xl hover:text-white transition">
              <Download className="w-3.5 h-3.5" /> Excel
            </button>
            <button className="flex items-center gap-2 bg-[#1E293B] border border-[rgba(212,175,55,0.1)] text-slate-400 text-xs px-4 py-2 rounded-xl hover:text-white transition">
              <Download className="w-3.5 h-3.5" /> PDF
            </button>
          </div>
        }
      />
      <div className="flex gap-1 mb-6 bg-[#1E293B] p-1 rounded-xl w-fit border border-[rgba(212,175,55,0.1)]">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`text-xs px-4 py-2 rounded-lg font-medium transition ${activeTab === t.id ? "bg-[#D4AF37] text-[#0F172A]" : "text-slate-400 hover:text-white"}`}
          >{t.label}</button>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="text-white font-semibold text-sm mb-1">Monthly Revenue</h3>
          <p className="text-slate-500 text-xs mb-4">2026 — Total: 99,500 OMR</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={[]} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(212,175,55,0.04)" }} />
              <Bar dataKey="revenue" fill="#D4AF37" radius={[4, 4, 0, 0]} name="Revenue (OMR)" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-5">
          <h3 className="text-white font-semibold text-sm mb-1">Booking Trend</h3>
          <p className="text-slate-500 text-xs mb-4">2026 — Total: 488 bookings</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="bookings" stroke="#22C55E" strokeWidth={2.5} dot={false} name="Bookings" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h3 className="text-white font-semibold text-sm mb-4">Service Performance</h3>
          <table className="w-full">
            <thead>
              <tr className="border-b border-[rgba(255,255,255,0.04)]">
                {["Service", "Bookings", "Revenue (OMR)", "Avg Rating", "Completion Rate"].map(h => (
                  <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider pb-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {services.map((s: any, i: number) => (
                <tr key={s.id} className="border-b border-[rgba(255,255,255,0.03)]">
                  <td className="py-3 text-white text-xs font-medium">{s.name}</td>
                  <td className="py-3 text-slate-300 text-xs">{s.bookings}</td>
                  <td className="py-3 text-[#D4AF37] text-xs font-semibold">{(s.bookings * parseFloat(s.price)).toFixed(3)}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-[#D4AF37] fill-[#D4AF37]" />
                      <span className="text-slate-300 text-xs">4.{7 + (i % 3)}</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-1.5 bg-[#0F172A] rounded-full overflow-hidden">
                        <div className="h-full bg-[#D4AF37] rounded-full" style={{ width: `${85 + i * 2}%` }} />
                      </div>
                      <span className="text-slate-400 text-xs w-8">{85 + i * 2}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

// ─── Notifications Page ────────────────────────────────────────────────────

function NotificationsPage() {
  const { data: notificationResponse } = useApiCollection("/notifications", apiEnabled(), { per_page: 50 });
  const notifications = notificationResponse?.data?.length ? notificationResponse.data : [];
  const typeColors: Record<string, string> = {
    booking: "border-blue-500/20", payment: "border-[#D4AF37]/20",
    whatsapp: "border-[#25D366]/20", alert: "border-amber-500/20", employee: "border-purple-500/20",
  };
  return (
    <div>
      <PageHeader title="Notifications Center" subtitle="Stay updated on all activity"
        action={<button className="text-sm text-[#D4AF37] hover:underline">Mark all read</button>}
      />
      <div className="space-y-3 max-w-2xl">
        {notifications.map((n: any) => (
          <div key={n.id} className={`flex items-start gap-4 p-4 rounded-2xl border bg-[#1E293B] transition hover:border-[rgba(212,175,55,0.25)] ${typeColors[n.type]} ${n.unread ? "ring-1 ring-[rgba(212,175,55,0.12)]" : ""}`}>
            <span className="text-2xl flex-shrink-0 mt-0.5">{notifIcons[n.type]}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className={`text-sm font-semibold ${n.unread ? "text-white" : "text-slate-300"}`}>{n.title}</p>
                {n.unread && <span className="w-2 h-2 rounded-full bg-[#D4AF37] flex-shrink-0 mt-1.5" />}
              </div>
              <p className="text-slate-400 text-xs mt-1 leading-relaxed">{n.desc}</p>
              <p className="text-slate-600 text-xs mt-2">{n.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Settings Page ─────────────────────────────────────────────────────────

function SettingsPage() {
  const [tab, setTab] = useState("profile");
  const tabs = [
    { id: "profile", label: "Business Profile" }, { id: "hours", label: "Working Hours" },
    { id: "whatsapp", label: "WhatsApp Templates" }, { id: "roles", label: "Roles & Permissions" },
    { id: "system", label: "System" },
  ];
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return (
    <div>
      <PageHeader title="Settings" subtitle="Platform configuration and preferences" />
      <div className="flex gap-1 mb-6 bg-[#1E293B] p-1 rounded-xl w-fit border border-[rgba(212,175,55,0.1)] flex-wrap">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`text-xs px-4 py-2 rounded-lg font-medium transition ${tab === t.id ? "bg-[#D4AF37] text-[#0F172A]" : "text-slate-400 hover:text-white"}`}
          >{t.label}</button>
        ))}
      </div>

      {tab === "profile" && (
        <Card className="p-6 max-w-xl">
          <h3 className="text-white font-semibold text-sm mb-5">Business Information</h3>
          <div className="space-y-4">
            {[
              { label: "Business Name", value: "Mr. Perfect Mobile Car Wash & Cleaning Services" },
              { label: "WhatsApp Number", value: "+968 9000 0000" },
              { label: "Email Address", value: "info@mrperfect.om" },
              { label: "Location", value: "Muscat, Sultanate of Oman" },
            ].map(f => (
              <div key={f.label}>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">{f.label}</label>
                <input defaultValue={f.value} className="w-full bg-[#0B1220] border border-[rgba(212,175,55,0.15)] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[rgba(212,175,55,0.4)] transition" />
              </div>
            ))}
            <button className="bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] font-bold text-sm px-6 py-2.5 rounded-xl transition mt-2">Save Changes</button>
          </div>
        </Card>
      )}

      {tab === "hours" && (
        <Card className="p-6 max-w-lg">
          <h3 className="text-white font-semibold text-sm mb-5">Working Hours Configuration</h3>
          <div className="space-y-3">
            {days.map((day, i) => (
              <div key={day} className="flex items-center gap-4">
                <span className="w-24 text-xs text-slate-400">{day}</span>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input type="checkbox" defaultChecked={i !== 5} className="sr-only peer" />
                  <div className="w-9 h-5 bg-slate-700 peer-checked:bg-[#22C55E] rounded-full transition-colors" />
                  <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full peer-checked:translate-x-4 transition-transform" />
                </label>
                <div className="flex items-center gap-2">
                  <select defaultValue="08:00" className="bg-[#0B1220] border border-[rgba(212,175,55,0.15)] text-slate-300 text-xs rounded-lg px-2 py-1.5 outline-none">
                    {["07:00", "08:00", "09:00", "10:00"].map(h => <option key={h}>{h}</option>)}
                  </select>
                  <span className="text-slate-700 text-xs">to</span>
                  <select defaultValue="18:00" className="bg-[#0B1220] border border-[rgba(212,175,55,0.15)] text-slate-300 text-xs rounded-lg px-2 py-1.5 outline-none">
                    {["17:00", "18:00", "19:00", "20:00"].map(h => <option key={h}>{h}</option>)}
                  </select>
                </div>
              </div>
            ))}
            <button className="bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] font-bold text-sm px-6 py-2.5 rounded-xl transition mt-2">Save Hours</button>
          </div>
        </Card>
      )}

      {tab === "roles" && (
        <Card className="p-6 max-w-2xl">
          <h3 className="text-white font-semibold text-sm mb-5">Roles & Permissions</h3>
          <div className="space-y-3">
            {[
              { role: "Super Admin", desc: "Full platform access — all modules", badge: "text-[#D4AF37] bg-[#D4AF37]/10" },
              { role: "Operations Manager", desc: "Bookings, employees, slots, reports", badge: "text-blue-400 bg-blue-400/10" },
              { role: "Customer Support", desc: "Bookings, customers, notifications", badge: "text-purple-400 bg-purple-400/10" },
              { role: "Field Technician", desc: "View assigned jobs only", badge: "text-slate-400 bg-slate-400/10" },
            ].map(r => (
              <div key={r.role} className="flex items-center justify-between p-4 rounded-xl bg-[#0B1220] border border-[rgba(255,255,255,0.04)]">
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${r.badge}`}>{r.role}</span>
                  <p className="text-slate-500 text-xs">{r.desc}</p>
                </div>
                <button className="text-xs px-3 py-1.5 rounded-lg border border-[rgba(212,175,55,0.2)] text-[#D4AF37] hover:bg-[#D4AF37]/10 transition font-medium">Edit</button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {(tab === "whatsapp" || tab === "system") && (
        <Card className="p-8 max-w-md flex flex-col items-center justify-center">
          <Sparkles className="w-8 h-8 text-slate-700 mb-3" />
          <p className="text-slate-500 text-sm text-center">{tab === "whatsapp" ? "WhatsApp template editor" : "System preferences panel"} — coming soon.</p>
        </Card>
      )}
    </div>
  );
}

// ─── Vehicles Page ─────────────────────────────────────────────────────────

function VehiclesPage() {
  const vehicles = [
    { name: "Sedan", desc: "Standard 4-door vehicles", icon: "🚗", count: 187 },
    { name: "SUV", desc: "Sport Utility Vehicles", icon: "🚙", count: 143 },
    { name: "Pickup", desc: "Pickup trucks & commercial", icon: "🛻", count: 68 },
    { name: "Luxury", desc: "Premium & exotic cars", icon: "🏎️", count: 90 },
  ];
  return (
    <div>
      <PageHeader title="Vehicle Categories" subtitle="Manage vehicle types and pricing modifiers"
        action={
          <button className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] text-xs font-bold px-4 py-2.5 rounded-xl transition">
            <Plus className="w-4 h-4" /> Add Category
          </button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {vehicles.map(v => (
          <Card key={v.name} className="p-6 hover:border-[rgba(212,175,55,0.3)] transition-colors text-center">
            <div className="text-5xl mb-3">{v.icon}</div>
            <h3 className="text-white font-bold text-base">{v.name}</h3>
            <p className="text-slate-400 text-xs mt-1 mb-4">{v.desc}</p>
            <p className="text-[#D4AF37] text-3xl font-bold">{v.count}</p>
            <p className="text-slate-600 text-xs">total bookings</p>
            <div className="flex gap-2 mt-5">
              <button className="flex-1 text-xs py-2 rounded-xl border border-[rgba(212,175,55,0.2)] text-[#D4AF37] hover:bg-[#D4AF37]/10 transition font-medium">Edit</button>
              <button className="flex-1 text-xs py-2 rounded-xl bg-[#0F172A] border border-[rgba(255,255,255,0.04)] text-slate-400 hover:text-white transition">Stats</button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── Slots Page ────────────────────────────────────────────────────────────

function SlotsPage() {
  const capacity = 3;
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const slotRows = [
    { time: "09:00 AM", values: [2, 3, 1, 3, 3, 3, 2] },
    { time: "10:00 AM", values: [1, 2, 3, 1, 2, 3, 1] },
    { time: "11:00 AM", values: [3, 1, 2, 2, 3, 3, 2] },
    { time: "12:00 PM", values: [-1, -1, -1, -1, -1, -1, -1] },
    { time: "02:00 PM", values: [2, 3, 1, 2, 3, 3, 1] },
    { time: "03:00 PM", values: [1, 2, 2, 3, 2, 2, 1] },
    { time: "04:00 PM", values: [3, 1, 3, 1, 3, 1, 2] },
  ];
  const cellStyle = (v: number) => {
    if (v === -1) return "text-slate-700 italic text-[10px]";
    if (v >= capacity) return "bg-red-500/20 text-red-400";
    if (v === 2) return "bg-amber-500/15 text-amber-400";
    return "bg-emerald-500/15 text-emerald-400";
  };
  return (
    <div>
      <PageHeader title="Slot Management" subtitle="Weekly schedule and capacity control" />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-max">
          <thead>
            <tr className="border-b border-[rgba(255,255,255,0.04)]">
              <th className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-3.5">Time Slot</th>
              {days.map(d => <th key={d} className="text-center text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-3.5">{d}</th>)}
            </tr>
          </thead>
          <tbody>
            {slotRows.map(row => (
              <tr key={row.time} className="border-b border-[rgba(255,255,255,0.03)]">
                <td className="px-5 py-3 text-slate-300 text-xs font-semibold">{row.time}</td>
                {row.values.map((v, i) => (
                  <td key={i} className="px-5 py-3 text-center">
                    {v === -1 ? (
                      <span className="text-slate-700 text-[10px] italic">Break</span>
                    ) : (
                      <span className={`inline-flex items-center justify-center w-14 py-1 rounded-lg text-xs font-semibold ${cellStyle(v)}`}>
                        {v}/{capacity}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div className="flex items-center gap-6 mt-3 px-1">
        {[
          { label: "Available", color: "bg-emerald-400" },
          { label: "Almost Full", color: "bg-amber-400" },
          { label: "Full", color: "bg-red-400" },
          { label: "Break / Closed", color: "bg-slate-600" },
        ].map(l => (
          <div key={l.label} className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${l.color}`} />
            <span className="text-xs text-slate-500">{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Users Page ────────────────────────────────────────────────────────────

function UsersPage() {
  const users = [
    { name: "Tariq Al-Busaidi", email: "tariq@mrperfect.om", role: "Super Admin", status: "Active", lastLogin: "Today, 08:45 AM" },
    { name: "Mariam Al-Khatri", email: "mariam@mrperfect.om", role: "Operations Manager", status: "Active", lastLogin: "Today, 09:12 AM" },
    { name: "Khalil Al-Rawahi", email: "khalil@mrperfect.om", role: "Customer Support", status: "Active", lastLogin: "Yesterday" },
    { name: "Sana Al-Hajri", email: "sana@mrperfect.om", role: "Customer Support", status: "Inactive", lastLogin: "Jun 18" },
  ];
  const roleBadge: Record<string, string> = {
    "Super Admin": "bg-[#D4AF37]/15 text-[#D4AF37]",
    "Operations Manager": "bg-blue-500/15 text-blue-400",
    "Customer Support": "bg-purple-500/15 text-purple-400",
  };
  return (
    <div>
      <PageHeader title="User Management" subtitle="Platform access control"
        action={
          <button className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C49B2A] text-[#0F172A] text-xs font-bold px-4 py-2.5 rounded-xl transition">
            <Plus className="w-4 h-4" /> Invite User
          </button>
        }
      />
      <Card>
        <table className="w-full">
          <thead>
            <tr className="border-b border-[rgba(255,255,255,0.04)]">
              {["Name", "Email", "Role", "Status", "Last Login", "Actions"].map(h => (
                <th key={h} className="text-left text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-3.5">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.email} className="border-b border-[rgba(255,255,255,0.03)] hover:bg-white/[0.02] transition">
                <td className="px-5 py-3.5 text-white text-xs font-semibold">{u.name}</td>
                <td className="px-5 py-3.5 text-slate-400 text-xs">{u.email}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${roleBadge[u.role] ?? "bg-slate-500/15 text-slate-400"}`}>{u.role}</span>
                </td>
                <td className="px-5 py-3.5"><Badge status={u.status} /></td>
                <td className="px-5 py-3.5 text-slate-500 text-xs">{u.lastLogin}</td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <button className="p-1.5 rounded-lg text-slate-500 hover:text-[#D4AF37] hover:bg-[#D4AF37]/10 transition"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition"><X className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ─── WhatsApp Flow ─────────────────────────────────────────────────────────

function WhatsAppPage() {
  const [step, setStep] = useState(0);
  const steps = ["Welcome", "Select Service", "Vehicle Type", "Date & Slot", "Payment", "Confirmed"];

  const ChatBubble = ({ msg, isBot }: { msg: string; isBot: boolean }) => (
    <div className={`max-w-[85%] px-3 py-2 rounded-xl text-[11px] leading-relaxed ${isBot ? "bg-[#005C4B] text-white rounded-tl-none self-start" : "bg-[#D9FDD3] text-[#111B21] rounded-tr-none self-end"}`}>
      {msg}
    </div>
  );

  const WaButton = ({ label, onClick }: { label: string; onClick?: () => void }) => (
    <button onClick={onClick} className="max-w-[85%] self-start bg-[#202C33] border border-[#3A454C] text-[#00A884] text-[11px] px-4 py-2 rounded-full hover:bg-[#2A3942] transition text-left">
      {label}
    </button>
  );

  const stepContent: React.ReactNode[] = [
    <div key={0} className="flex flex-col gap-2">
      <ChatBubble isBot msg={"Welcome to Mr. Perfect Mobile Car Wash 🚗✨\n\nHow can we assist you today?"} />
      <WaButton label="📅 Book Service" onClick={() => setStep(1)} />
      <WaButton label="📋 My Bookings" />
      <WaButton label="💬 Contact Support" />
    </div>,
    <div key={1} className="flex flex-col gap-2">
      <ChatBubble isBot={false} msg="📅 Book Service" />
      <ChatBubble isBot msg="Please select a service:" />
      <WaButton label="🚿 Exterior Wash — 5.000 OMR" />
      <WaButton label="🧹 Interior Cleaning — 8.000 OMR" />
      <WaButton label="✨ Full Detailing — 25.000 OMR" />
      <WaButton label="💎 Premium Wash — 15.000 OMR" onClick={() => setStep(2)} />
      <WaButton label="⚙️ Engine Cleaning — 12.000 OMR" />
    </div>,
    <div key={2} className="flex flex-col gap-2">
      <ChatBubble isBot={false} msg="💎 Premium Wash — 15.000 OMR" />
      <ChatBubble isBot msg="Select your vehicle type:" />
      <WaButton label="🚗 Sedan" />
      <WaButton label="🚙 SUV" onClick={() => setStep(3)} />
      <WaButton label="🛻 Pickup" />
      <WaButton label="🏎️ Luxury" />
    </div>,
    <div key={3} className="flex flex-col gap-2">
      <ChatBubble isBot={false} msg="🚙 SUV" />
      <ChatBubble isBot msg="Available slots for Tuesday, 24 June:" />
      <WaButton label="🕘 09:00 AM" onClick={() => setStep(4)} />
      <button disabled className="max-w-[85%] self-start bg-[#202C33]/40 border border-[#3A454C]/30 text-[#3A454C] text-[11px] px-4 py-2 rounded-full cursor-not-allowed line-through text-left">🕙 10:00 AM — Fully Booked</button>
      <WaButton label="🕚 11:00 AM" onClick={() => setStep(4)} />
      <WaButton label="🕑 02:00 PM" onClick={() => setStep(4)} />
      <button disabled className="max-w-[85%] self-start bg-[#202C33]/40 border border-[#3A454C]/30 text-[#3A454C] text-[11px] px-4 py-2 rounded-full cursor-not-allowed line-through text-left">🕒 03:00 PM — Fully Booked</button>
    </div>,
    <div key={4} className="flex flex-col gap-2">
      <ChatBubble isBot={false} msg="🕘 09:00 AM" />
      <div className="bg-[#005C4B] px-3 py-2.5 rounded-xl rounded-tl-none self-start max-w-[90%]">
        <p className="text-white text-[11px] font-semibold mb-2">📋 Booking Summary</p>
        <div className="space-y-0.5 text-[11px] text-white/80">
          <p>Service: Premium Wash</p>
          <p>Vehicle: SUV</p>
          <p>Date: Tue 24 Jun, 09:00 AM</p>
          <p className="text-[#D4AF37] font-bold mt-1">Total: 15.000 OMR</p>
        </div>
        <p className="text-white/60 text-[10px] mt-2">Transfer to Bank Muscat A/C: 0123456789 and reply with your payment screenshot.</p>
        <div className="mt-2 w-14 h-14 bg-white rounded-lg mx-auto grid grid-cols-4 gap-px p-1">
          {[1,0,1,1, 0,1,0,0, 1,0,1,0, 1,1,0,1].map((v, i) => (
            <div key={i} className={`rounded-sm ${v ? "bg-black" : "bg-white"}`} />
          ))}
        </div>
      </div>
      <WaButton label="📎 Send Payment Screenshot" onClick={() => setStep(5)} />
    </div>,
    <div key={5} className="flex flex-col gap-2">
      <ChatBubble isBot={false} msg="📎 [Payment screenshot sent]" />
      <div className="bg-[#005C4B] px-3 py-2.5 rounded-xl rounded-tl-none self-start max-w-[90%]">
        <p className="text-white text-[11px] font-semibold">✅ Booking Confirmed!</p>
        <div className="mt-1.5 space-y-0.5 text-[11px] text-white/80">
          <p>Booking ID: BK-2401</p>
          <p>Service: Premium Wash</p>
          <p>Vehicle: SUV</p>
          <p>Date: Tue 24 Jun, 09:00 AM</p>
          <p className="text-[#22C55E] font-bold mt-1">Status: Confirmed ✓</p>
        </div>
        <p className="text-white/50 text-[10px] mt-2">Thank you for choosing Mr. Perfect! 🌟 Our technician will arrive on time.</p>
      </div>
    </div>,
  ];

  return (
    <div>
      <PageHeader title="WhatsApp Customer Journey" subtitle="Interactive booking flow simulation" />
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <Card className="p-4 lg:w-48 flex-shrink-0">
          <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider mb-3">Booking Steps</p>
          <div className="space-y-1">
            {steps.map((s, i) => (
              <button key={i} onClick={() => setStep(i)}
                className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition ${i === step ? "bg-[#D4AF37]/15 text-[#D4AF37]" : i < step ? "text-emerald-400 hover:bg-emerald-400/5" : "text-slate-500 hover:text-white"}`}
              >
                <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-[9px] font-bold flex-shrink-0 ${i === step ? "border-[#D4AF37]" : i < step ? "border-emerald-400 bg-emerald-400/15" : "border-slate-700"}`}>
                  {i < step ? "✓" : i + 1}
                </span>
                {s}
              </button>
            ))}
          </div>
        </Card>

        <div className="flex justify-center flex-shrink-0">
          <div className="bg-[#111B21] rounded-[2.5rem] border-[5px] border-[#1E293B] shadow-2xl overflow-hidden" style={{ width: 280, height: 580 }}>
            <div className="bg-[#202C33] px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#9A7C1F] flex items-center justify-center flex-shrink-0">
                <Sparkles style={{ width: 14, height: 14 }} className="text-[#0F172A]" />
              </div>
              <div>
                <p className="text-white text-[11px] font-bold leading-none">Mr. Perfect 🚗✨</p>
                <p className="text-[#8696A0] text-[9px] mt-0.5">Online · WhatsApp Business</p>
              </div>
            </div>
            <div className="overflow-y-auto p-3 flex flex-col gap-2 bg-[#0B141A]" style={{ height: "calc(100% - 56px)" }}>
              {stepContent[step]}
            </div>
          </div>
        </div>

        <Card className="flex-1 p-5 lg:max-w-xs">
          <p className="text-[#D4AF37] text-[10px] font-semibold uppercase tracking-wider mb-1">Step {step + 1} of {steps.length}</p>
          <h3 className="text-white font-bold text-base mb-2">{steps[step]}</h3>
          <p className="text-slate-400 text-xs leading-relaxed mb-6">
            {[
              "Customer sends a message to the business WhatsApp. The bot presents the main menu with quick reply options.",
              "Customer selects from available services. Prices are shown inline to help decision-making.",
              "Customer chooses their vehicle category. This determines service scope and confirms pricing.",
              "Available time slots are shown. Fully booked slots appear disabled to prevent double-booking.",
              "A booking summary is shown with a QR code. Customer transfers payment and sends a screenshot.",
              "Admin verifies the screenshot. Customer receives instant confirmation with booking reference.",
            ][step]}
          </p>
          <div className="flex gap-2">
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)} className="flex-1 text-xs py-2.5 rounded-xl border border-[rgba(212,175,55,0.2)] text-slate-400 hover:text-white transition">← Back</button>
            )}
            {step < steps.length - 1 ? (
              <button onClick={() => setStep(s => s + 1)} className="flex-1 text-xs py-2.5 rounded-xl bg-[#D4AF37] text-[#0F172A] font-bold hover:bg-[#C49B2A] transition">Next →</button>
            ) : (
              <button onClick={() => setStep(0)} className="flex-1 text-xs py-2.5 rounded-xl bg-[#D4AF37] text-[#0F172A] font-bold hover:bg-[#C49B2A] transition">↺ Restart</button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── App Root ──────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState<"splash" | "login" | "dashboard">("splash");
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (screen !== "splash") return;
    const t = setTimeout(() => setScreen(apiEnabled() ? "dashboard" : "login"), 2800);
    return () => clearTimeout(t);
  }, [screen]);

  if (screen === "splash") return <SplashScreen />;
  if (screen === "login") return <LoginScreen onLogin={() => setScreen("dashboard")} />;

  return (
    <div className="flex h-screen bg-[#0F172A] overflow-hidden">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
        onLogout={async () => {
          await logout();
          setScreen("login");
        }}
      />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar activePage={activePage} onMenuClick={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-5">
          {activePage === "dashboard" && <DashboardPage setActivePage={setActivePage} />}
          {activePage === "bookings" && <BookingsPage />}
          {activePage === "services" && <ServicesPage />}
          {activePage === "vehicles" && <VehiclesPage />}
          {activePage === "slots" && <SlotsPage />}
          {activePage === "employees" && <EmployeesPage />}
          {activePage === "customers" && <CustomersPage />}
          {activePage === "payments" && <PaymentsPage />}
          {activePage === "notifications" && <NotificationsPage />}
          {activePage === "reports" && <ReportsPage />}
          {activePage === "settings" && <SettingsPage />}
          {activePage === "whatsapp" && <WhatsAppPage />}
          {activePage === "users" && <UsersPage />}
        </main>
      </div>
    </div>
  );
}
