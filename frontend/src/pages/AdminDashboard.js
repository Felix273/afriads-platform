import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ban,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  FileCheck2,
  Globe2,
  Home,
  LogOut,
  Moon,
  MousePointerClick,
  Plus,
  RadioTower,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Sun,
  Users,
  XCircle,
} from 'lucide-react';
import Notifications from '../components/Notifications';
import { activityAPI, paymentAPI, payoutAPI } from '../services/paymentService';
import { adminAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { getAdminPath, isAdminDomain } from '../utils/domain';
import '../styles/adminSpatial.css';

const sections = [
  { id: 'ad-ops', label: 'Ad Ops', href: getAdminPath('ad-ops'), icon: Home },
  { id: 'approvals', label: 'Approvals', href: getAdminPath('approvals'), icon: FileCheck2 },
  { id: 'payments', label: 'Payments', href: getAdminPath('payments'), icon: CircleDollarSign },
  { id: 'users', label: 'Users', href: getAdminPath('users'), icon: Users },
  { id: 'fraud', label: 'Fraud', href: getAdminPath('fraud'), icon: ShieldAlert },
];

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeSection = getActiveSection(location.pathname);

  const [isDark, setIsDark] = useState(() => localStorage.getItem('afriads_admin_theme') === 'dark');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  const [overview, setOverview] = useState(null);
  const [websites, setWebsites] = useState([]);
  const [creatives, setCreatives] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [activity, setActivity] = useState([]);

  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [ipForm, setIpForm] = useState({ ip_address: '', reason: '', block_type: 'permanent', expires_at: '' });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const setTheme = (darkValue) => {
    setIsDark(darkValue);
    localStorage.setItem('afriads_admin_theme', darkValue ? 'dark' : 'light');
  };

  const loadAdminData = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const [overviewRes, websitesRes, creativesRes, blockedRes, activityRes, payoutsRes, paymentsRes, usersRes] =
        await Promise.all([
          adminAPI.getOverview(),
          adminAPI.getPendingWebsites(),
          adminAPI.getPendingCreatives(),
          adminAPI.getBlockedIPs(),
          activityAPI.getRecent({ limit: 8 }),
          payoutAPI.getPending(),
          paymentAPI.getAllPayments({ limit: 100 }),
          adminAPI.getUsers(),
        ]);

      setOverview(overviewRes.data.data);
      setWebsites(rows(websitesRes.data.data));
      setCreatives(rows(creativesRes.data.data));
      setBlockedIPs(rows(blockedRes.data.data));
      setActivity(rows(activityRes.data.activities));
      setPayouts(rows(payoutsRes.data.payouts));
      setPayments(rows(paymentsRes.data.payments));
      setUsersList(rows(usersRes.data.data));
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to load admin data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData(false);
  }, [loadAdminData]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => loadAdminData(true), 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadAdminData]);

  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleLogout = () => {
    logout();
    navigate(isAdminDomain() ? '/login' : '/');
  };

  const moderateWebsite = async (id, status) => {
    try {
      await adminAPI.moderateWebsite(id, { status });
      showMessage(`Website ${status}`);
      loadAdminData(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update website');
    }
  };

  const moderateCreative = async (id, status) => {
    try {
      await adminAPI.moderateCreative(id, { status });
      showMessage(`Creative ${status}`);
      loadAdminData(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update creative');
    }
  };

  const approvePayout = async (payout) => {
    const reference = window.prompt(
      'Mark KES ' +
        moneyValue(payout.amount) +
        ' as paid to ' +
        payoutDestination(payout) +
        '. Send the money first, then enter the M-Pesa reference you used (optional):'
    );
    if (reference === null) return;

    try {
      await payoutAPI.approve(payout.id, {
        transaction_id: reference.trim() || undefined,
        auto_disburse: false,
      });
      showMessage('Payout approved');
      loadAdminData(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve payout');
    }
  };

  const rejectPayout = async (payout) => {
    const reason = window.prompt('Reason for rejecting this payout (shown to the publisher):');
    if (reason === null) return;

    try {
      await payoutAPI.reject(payout.id, { reason: reason.trim() });
      showMessage('Payout rejected');
      loadAdminData(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject payout');
    }
  };

  const toggleUserStatus = async (targetUser) => {
    const nextStatus = targetUser.status === 'active' ? 'suspended' : 'active';
    let reason = '';
    if (nextStatus === 'suspended') {
      const promptValue = window.prompt(`Reason for suspending ${targetUser.email} (optional):`);
      if (promptValue === null) return;
      reason = promptValue.trim();
    }

    try {
      await adminAPI.updateUserStatus(targetUser.id, { status: nextStatus, reason: reason || undefined });
      showMessage(`User ${nextStatus}`);
      loadAdminData(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleBlockIP = async (event) => {
    event.preventDefault();
    try {
      await adminAPI.blockIP({
        ip_address: ipForm.ip_address,
        reason: ipForm.reason,
        block_type: ipForm.block_type,
        expires_at: ipForm.block_type === 'temporary' ? ipForm.expires_at || null : null,
      });
      setIpForm({ ip_address: '', reason: '', block_type: 'permanent', expires_at: '' });
      showMessage('IP blocked');
      loadAdminData(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to block IP');
    }
  };

  const unblockIP = async (id) => {
    try {
      await adminAPI.unblockIP(id);
      showMessage('IP unblocked');
      loadAdminData(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to unblock IP');
    }
  };

  const handleCommandSearch = (event) => {
    event.preventDefault();
    const q = globalQuery.trim().toLowerCase();
    if (!q) return;

    if (q.includes('pay') || q.includes('mpesa')) {
      navigate(getAdminPath('payments'));
    } else if (q.includes('approv') || q.includes('site') || q.includes('creative') || q.includes('payout')) {
      navigate(getAdminPath('approvals'));
    } else if (q.includes('fraud') || q.includes('ip') || /^\d+\.\d+/.test(q)) {
      navigate(getAdminPath('fraud'));
    } else if (q.includes('@') || q.includes('user') || q.includes('pub') || q.includes('adv')) {
      setUserSearch(globalQuery.trim());
      navigate(getAdminPath('users'));
    }
  };

  const displayName = user?.first_name || user?.email?.split('@')[0] || 'Admin';
  const initials = `${user?.first_name?.[0] || user?.email?.[0] || 'A'}${user?.last_name?.[0] || ''}`.toUpperCase();
  const pendingTotal = websites.length + creatives.length + payouts.length;

  const normalizedQuery = globalQuery.trim().toLowerCase();

  return (
    <div className={`aa-spatial ${isDark ? 'is-dark' : ''}`}>
      <div className="aa-spatial__backdrop-glow" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1380px] flex-col justify-between px-4 py-5 sm:px-6 lg:px-8">
        {/* Top Floating Glass Pill Bar */}
        <header className="mx-auto flex w-full max-w-[1060px] flex-wrap items-center justify-between gap-3 rounded-full px-3 py-2 aa-spatial__pill">
          <div className="flex items-center gap-3 pl-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2f6f4e] text-xs font-bold text-white shadow-sm">
              {initials}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Welcome, {displayName}</p>
              <p className="hidden text-[11px] opacity-65 sm:block">AfriAds Admin Console</p>
            </div>
          </div>

          <form onSubmit={handleCommandSearch} className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1 sm:max-w-md">
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-[#2f6f4e] via-[#4ea878] to-[#9fe2bf] text-white shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <input
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Jump or filter: users, payments, approvals, IP..."
                className="w-full rounded-full border border-white/30 bg-white/25 py-1.5 pl-10 pr-8 text-xs font-medium outline-none backdrop-blur-md transition placeholder:opacity-65 focus:bg-white/45 dark:bg-white/10"
              />
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalQuery('')}
                  className="absolute right-2.5 opacity-60 hover:opacity-100"
                  aria-label="Clear search"
                >
                  <XCircle className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>

          <div className="order-2 flex items-center gap-2 sm:order-3">
            <div className="flex items-center rounded-full border border-white/35 bg-white/20 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTheme(false)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  !isDark ? 'bg-white text-[#151713] shadow-sm' : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme(true)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  isDark ? 'bg-white text-[#151713] shadow-sm' : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>
            <Notifications glass dark={isDark} />
          </div>
        </header>

        {/* Center Spatial Row: Floating Left Rail + Main Frosted Window */}
        <div className="my-5 flex flex-1 items-start justify-center gap-4 lg:gap-6">
          {/* Left Floating Vertical Glass Rail */}
          <aside className="sticky top-6 hidden flex-col items-center gap-2 rounded-full p-2 aa-spatial__pill md:flex">
            {sections.map(({ id, label, href, icon: Icon }) => {
              const active = activeSection === id;
              return (
                <Link
                  key={id}
                  to={href}
                  title={label}
                  aria-label={label}
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full transition ${
                    active
                      ? 'bg-white text-[#151713] shadow-md'
                      : 'opacity-80 hover:bg-white/25 hover:opacity-100'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  {id === 'approvals' && pendingTotal > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#22c55e] px-1 text-[10px] font-bold text-white">
                      {pendingTotal > 9 ? '9+' : pendingTotal}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="my-1 h-px w-6 bg-white/30" />

            <button
              type="button"
              onClick={() => loadAdminData(true)}
              title="Refresh data"
              aria-label="Refresh data"
              className="flex h-10 w-10 items-center justify-center rounded-full opacity-80 transition hover:bg-white/25 hover:opacity-100"
            >
              <RefreshCw className={`h-[17px] w-[17px] ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-10 w-10 items-center justify-center rounded-full opacity-80 transition hover:bg-red-500/20 hover:text-red-500 hover:opacity-100"
            >
              <LogOut className="h-[17px] w-[17px]" />
            </button>
          </aside>

          {/* Main Frosted Glass Canvas */}
          <main className="w-full max-w-[1140px] p-5 sm:p-7 aa-spatial__window">
            {(message || error) && (
              <div className="mb-5 grid gap-2">
                {message && <Notice tone="success">{message}</Notice>}
                {error && <Notice tone="error">{error}</Notice>}
              </div>
            )}

            {loading ? (
              <div className="flex min-h-[420px] items-center justify-center text-sm opacity-75">
                Loading admin console...
              </div>
            ) : (
              <>
                {activeSection === 'ad-ops' && (
                  <AdOpsSpatialView
                    overview={overview}
                    websites={websites}
                    creatives={creatives}
                    payouts={payouts}
                    payments={payments}
                    blockedIPs={blockedIPs}
                    activity={activity}
                    autoRefresh={autoRefresh}
                    setAutoRefresh={setAutoRefresh}
                    refreshing={refreshing}
                    onRefresh={() => loadAdminData(true)}
                    onNavigate={(section) => navigate(getAdminPath(section))}
                    globalQuery={globalQuery}
                    setGlobalQuery={setGlobalQuery}
                  />
                )}

                {activeSection === 'approvals' && (
                  <ApprovalsSpatialView
                    websites={websites}
                    creatives={creatives}
                    payouts={payouts}
                    query={normalizedQuery}
                    onModerateWebsite={moderateWebsite}
                    onModerateCreative={moderateCreative}
                    onApprovePayout={approvePayout}
                    onRejectPayout={rejectPayout}
                  />
                )}

                {activeSection === 'payments' && (
                  <PaymentsSpatialView
                    payments={payments}
                    statusFilter={paymentStatusFilter}
                    setStatusFilter={setPaymentStatusFilter}
                    query={normalizedQuery}
                  />
                )}

                {activeSection === 'users' && (
                  <UsersSpatialView
                    users={usersList}
                    currentUserId={user?.id}
                    search={userSearch || globalQuery}
                    setSearch={(val) => {
                      setUserSearch(val);
                      if (!val) setGlobalQuery('');
                    }}
                    roleFilter={userRoleFilter}
                    setRoleFilter={setUserRoleFilter}
                    statusFilter={userStatusFilter}
                    setStatusFilter={setUserStatusFilter}
                    onToggleStatus={toggleUserStatus}
                  />
                )}

                {activeSection === 'fraud' && (
                  <FraudSpatialView
                    overview={overview}
                    blockedIPs={blockedIPs}
                    ipForm={ipForm}
                    setIpForm={setIpForm}
                    onBlockIP={handleBlockIP}
                    onUnblockIP={unblockIP}
                    query={normalizedQuery}
                  />
                )}
              </>
            )}
          </main>
        </div>

        {/* Bottom Floating Dock Pill */}
        <footer className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full p-1.5 aa-spatial__pill">
          {sections.map(({ id, label, href }) => {
            const active = activeSection === id;
            return (
              <Link
                key={id}
                to={href}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-white text-[#151713] shadow-sm'
                    : 'opacity-80 hover:bg-white/20 hover:opacity-100'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => navigate(getAdminPath('fraud'))}
            title="Quick block IP"
            aria-label="Quick block IP"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/25 transition hover:bg-white hover:text-[#151713]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 transition hover:bg-red-500/25 hover:text-red-500 md:hidden"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </footer>
      </div>
    </div>
  );
};

/* =========================
   1. AD OPS BENTO VIEW
   ========================= */
const AdOpsSpatialView = ({
  overview,
  websites,
  creatives,
  payouts,
  payments,
  blockedIPs,
  activity,
  autoRefresh,
  setAutoRefresh,
  refreshing,
  onRefresh,
  onNavigate,
  globalQuery,
  setGlobalQuery,
}) => {
  const advertisers = countRows(overview?.users, 'advertiser');
  const publishers = countRows(overview?.users, 'publisher');
  const totalUsers = advertisers + publishers || 1;
  const activeCampaigns = countRows(overview?.campaigns, 'active');
  const totalCampaigns = sumRows(overview?.campaigns) || 1;
  const approvedWebsites = countRows(overview?.websites, 'approved');
  const totalWebsites = sumRows(overview?.websites) || 1;
  const activeCreatives = countRows(overview?.creatives, 'approved') + countRows(overview?.creatives, 'active');
  const totalCreatives = sumRows(overview?.creatives) || 1;

  const impressions = Number(overview?.delivery?.impressions || 0);
  const clicks = Number(overview?.delivery?.clicks || 0);
  const spend = Number(overview?.delivery?.spend || 0);
  const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) : '0.00';

  const pendingTotal = websites.length + creatives.length + payouts.length;
  const completedPayments = payments.filter((p) => p.status === 'completed').length;

  return (
    <div className="grid gap-4">
      {/* Top 3 Bento Tiles */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Tile 1: Quick Filter + 3 Moderation Shortcuts */}
        <div className="p-4 aa-spatial__tile">
          <div className="flex items-center gap-2 rounded-full bg-white/30 px-3 py-2 text-xs dark:bg-white/10">
            <Search className="h-3.5 w-3.5 opacity-70" />
            <input
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Filter queues or users..."
              className="w-full bg-transparent text-xs outline-none placeholder:opacity-65"
            />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {[
              { label: 'Websites', count: websites.length, icon: Globe2, target: 'approvals' },
              { label: 'Creatives', count: creatives.length, icon: Sparkles, target: 'approvals' },
              { label: 'Payouts', count: payouts.length, icon: CircleDollarSign, target: 'approvals' },
            ].map(({ label, count, icon: Icon, target }) => (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate(target)}
                className="flex flex-col items-center justify-center gap-1.5 py-3 text-center transition hover:scale-[1.02] aa-spatial__subtile"
              >
                <Icon className="h-4 w-4 opacity-80" />
                <span className="text-[11px] font-medium opacity-75">{label}</span>
                <span className="text-sm font-bold">{count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tile 2: Network Guard & Status Pills */}
        <div className="flex flex-col justify-between p-4 aa-spatial__tile">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Network Operations</p>
              <p className="text-xs opacity-65">Live delivery & gateways</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22c55e]/20 px-2.5 py-1 text-[11px] font-semibold text-[#16a34a] dark:text-[#4ade80]">
              <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
              Online
            </span>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { label: 'Ad Ops', icon: BarChart3, bg: 'bg-[#151713] text-white', target: 'ad-ops' },
              { label: 'Pay', icon: CircleDollarSign, bg: 'bg-[#2f6f4e] text-white', target: 'payments' },
              { label: 'Users', icon: Users, bg: 'bg-[#315f8c] text-white', target: 'users' },
              { label: 'Rules', icon: Ban, bg: 'bg-[#8f3024] text-white', target: 'fraud' },
            ].map(({ label, icon: Icon, bg, target }) => (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate(target)}
                className="flex flex-col items-center gap-1 rounded-2xl p-2 transition hover:bg-white/25"
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-sm ${bg}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-[10px] font-medium opacity-75">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tile 3: Delivery Pulse Card */}
        <div className="flex flex-col justify-between p-4 aa-spatial__tile">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2f6f4e]/20 text-[#2f6f4e] dark:text-[#6ee7b7]">
                <RadioTower className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Ad Delivery Pulse</p>
                <p className="text-xs opacity-65">
                  {numberValue(impressions)} imps · {numberValue(clicks)} clicks
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/30 transition hover:bg-white/50 dark:bg-white/10"
              aria-label="Refresh telemetry"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs opacity-75">
              <span>CTR {ctr}%</span>
              <span>{completedPayments} settled payments</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
              <div
                className="h-full rounded-full bg-[#22c55e] transition-all"
                style={{ width: `${Math.min(100, Math.max(12, Number(ctr) * 18))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Bento Grid */}
      <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr_1.05fr]">
        {/* Left Column: 2x2 Stack */}
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Queue Summary Card */}
            <button
              type="button"
              onClick={() => onNavigate('approvals')}
              className="flex flex-col justify-between p-4 text-left aa-spatial__tile aa-spatial__tile--interactive"
            >
              <div>
                <p className="text-sm font-semibold">Moderation</p>
                <p className="mt-1 text-xs opacity-70">
                  {websites.length} sites · {creatives.length} ads
                </p>
                <p className="text-xs opacity-70">{payouts.length} payout requests</p>
              </div>
              <p className="mt-4 text-4xl font-semibold tracking-tight">{pendingTotal}</p>
            </button>

            {/* 4 Circular Progress Rings */}
            <div className="grid grid-cols-2 gap-2.5 p-3.5 aa-spatial__tile">
              <CircularStatRing value={advertisers} max={totalUsers} label="Adv" />
              <CircularStatRing value={publishers} max={totalUsers} label="Pub" />
              <CircularStatRing value={activeCampaigns} max={totalCampaigns} label="Cmp" />
              <CircularStatRing
                value={approvedWebsites + activeCreatives}
                max={totalWebsites + totalCreatives}
                label="Live"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Auto-refresh Switch */}
            <div className="flex flex-col justify-between p-4 aa-spatial__tile">
              <div>
                <p className="text-sm font-semibold">Auto Sync</p>
                <p className="text-xs opacity-65">Every 30s</p>
              </div>
              <div className="mt-5 flex items-center justify-between">
                <span className="text-xs font-medium opacity-75">{autoRefresh ? 'On' : 'Off'}</span>
                <button
                  type="button"
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  aria-label="Toggle auto refresh"
                  className={`aa-spatial__switch ${autoRefresh ? 'is-on' : ''}`}
                >
                  <span className="aa-spatial__switch-thumb" />
                </button>
              </div>
            </div>

            {/* Fraud Shield Card */}
            <button
              type="button"
              onClick={() => onNavigate('fraud')}
              className="flex flex-col justify-between p-4 text-left aa-spatial__tile aa-spatial__tile--interactive"
            >
              <div>
                <p className="text-sm font-semibold">Blocked IPs</p>
                <p className="text-xs opacity-65">Traffic rules</p>
              </div>
              <div className="mt-5 flex items-center justify-between">
                <span className="text-2xl font-semibold">{blockedIPs.length}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8f3024]/15 text-[#8f3024] dark:text-red-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Middle Column: Shortcuts + Activity List */}
        <div className="flex flex-col justify-between p-4 aa-spatial__tile">
          <div className="grid grid-cols-4 gap-2 pb-3 border-b border-white/25">
            {[
              { label: 'Approve', icon: FileCheck2, color: 'bg-sky-500/20 text-sky-600 dark:text-sky-300', to: 'approvals' },
              { label: 'Payments', icon: CircleDollarSign, color: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300', to: 'payments' },
              { label: 'Users', icon: Users, color: 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300', to: 'users' },
              { label: 'Block IP', icon: Ban, color: 'bg-amber-500/20 text-amber-600 dark:text-amber-300', to: 'fraud' },
            ].map(({ label, icon: Icon, color, to }) => (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate(to)}
                className="flex flex-col items-center gap-1.5 rounded-xl py-2 transition hover:bg-white/20"
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-full ${color}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-medium opacity-80">{label}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2">
            {activity.length === 0 ? (
              <p className="py-6 text-center text-xs opacity-65">No recent operator actions yet.</p>
            ) : (
              activity.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs aa-spatial__subtile"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold capitalize">{humanize(item.action)}</p>
                    <p className="truncate opacity-65">{item.description || 'Recorded'}</p>
                  </div>
                  <Activity className="h-3.5 w-3.5 shrink-0 opacity-55" />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Hero Spend & Delivery Panel */}
        <div className="flex flex-col justify-between p-5 aa-spatial__tile">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Network Spend</p>
              <p className="text-xs opacity-65">Historical + today</p>
            </div>
            <span className="rounded-full bg-[#22c55e]/20 px-2.5 py-1 text-[11px] font-semibold text-[#16a34a] dark:text-[#4ade80]">
              KES
            </span>
          </div>

          <div className="my-5">
            <p className="text-4xl font-semibold tracking-tight">
              {moneyValue(spend)}
            </p>
            <p className="mt-1 text-xs opacity-65">
              {advertisers} advertisers · {publishers} publishers
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between px-3.5 py-2.5 aa-spatial__subtile">
              <span className="opacity-70">Impressions</span>
              <span className="font-semibold">{numberValue(impressions)}</span>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5 aa-spatial__subtile">
              <span className="opacity-70">Clicks</span>
              <span className="font-semibold">{numberValue(clicks)}</span>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5 aa-spatial__subtile">
              <span className="opacity-70">Signal health</span>
              <div className="flex items-end gap-1" aria-label="Network health bars">
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
                <span className="h-2.5 w-1.5 rounded-full bg-current opacity-70" />
                <span className="h-3.5 w-1.5 rounded-full bg-current opacity-90" />
                <span className="h-4 w-1.5 rounded-full bg-[#22c55e]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================
   2. APPROVALS BENTO VIEW
   ========================= */
const ApprovalsSpatialView = ({
  websites,
  creatives,
  payouts,
  query,
  onModerateWebsite,
  onModerateCreative,
  onApprovePayout,
  onRejectPayout,
}) => {
  const filterItem = (fields) =>
    !query || fields.filter(Boolean).some((v) => String(v).toLowerCase().includes(query));

  const filteredWebsites = websites.filter((w) => filterItem([w.name, w.url, w.email, w.category]));
  const filteredCreatives = creatives.filter((c) => filterItem([c.name, c.title, c.campaign_name, c.advertiser_email]));
  const filteredPayouts = payouts.filter((p) => filterItem([p.email, p.company_name, p.payout_method]));

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassMetricCard icon={Globe2} label="Websites waiting" value={filteredWebsites.length} />
        <GlassMetricCard icon={Sparkles} label="Creatives waiting" value={filteredCreatives.length} />
        <GlassMetricCard icon={CircleDollarSign} label="Payouts waiting" value={filteredPayouts.length} />
        <GlassMetricCard
          icon={Clock3}
          label="Total queue"
          value={filteredWebsites.length + filteredCreatives.length + filteredPayouts.length}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <GlassPanel title="Publisher Website Approvals" subtitle="Verify domain quality before zones go live">
          {filteredWebsites.length === 0 ? (
            <p className="text-sm opacity-65">No websites waiting for review.</p>
          ) : (
            <div className="space-y-3">
              {filteredWebsites.map((website) => (
                <div key={website.id} className="p-4 aa-spatial__subtile">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{website.name}</h3>
                      <p className="mt-0.5 truncate text-xs opacity-75">{website.url}</p>
                      <p className="mt-1 text-xs opacity-60">
                        {website.email} · {website.category || 'Uncategorized'}
                      </p>
                    </div>
                    <ModerationActions
                      onApprove={() => onModerateWebsite(website.id, 'approved')}
                      onReject={() => onModerateWebsite(website.id, 'rejected')}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassPanel>

        <GlassPanel title="Creative Approvals" subtitle="Moderate uploaded campaign banners">
          {filteredCreatives.length === 0 ? (
            <p className="text-sm opacity-65">No creatives waiting for review.</p>
          ) : (
            <div className="space-y-3">
              {filteredCreatives.map((creative) => (
                <div key={creative.id} className="p-4 aa-spatial__subtile">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {creative.image_url && (
                      <img
                        src={creative.image_url}
                        alt={creative.title || creative.name}
                        className="h-24 w-full rounded-xl object-cover sm:w-36"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{creative.title || creative.name}</h3>
                      <p className="mt-1 line-clamp-2 text-xs opacity-75">{creative.description}</p>
                      <p className="mt-1 text-xs opacity-60">
                        {creative.campaign_name} · {creative.advertiser_email}
                      </p>
                      <ModerationActions
                        className="mt-3"
                        onApprove={() => onModerateCreative(creative.id, 'approved')}
                        onReject={() => onModerateCreative(creative.id, 'rejected')}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassPanel>
      </div>

      <GlassPanel title="Publisher Payout Requests" subtitle="Verify M-Pesa transfer and record reference">
        {filteredPayouts.length === 0 ? (
          <p className="text-sm opacity-65">No payouts waiting for review.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredPayouts.map((payout) => (
              <div key={payout.id} className="p-4 aa-spatial__subtile">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-base font-semibold">KES {moneyValue(payout.amount)}</h3>
                    <p className="mt-0.5 text-xs opacity-75">
                      {payout.email}
                      {payout.company_name ? ` · ${payout.company_name}` : ''}
                    </p>
                    <p className="mt-1 text-xs opacity-60">
                      {payout.payout_method || 'mpesa'} · {payoutDestination(payout)} · {formatDate(payout.requested_at)}
                    </p>
                  </div>
                  <ModerationActions
                    onApprove={() => onApprovePayout(payout)}
                    onReject={() => onRejectPayout(payout)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
};

/* =========================
   3. PAYMENTS BENTO VIEW
   ========================= */
const PaymentsSpatialView = ({ payments, statusFilter, setStatusFilter, query }) => {
  const filtered = payments.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (!query) return true;
    return [item.email, item.company_name, item.transaction_id, item.payment_method]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(query));
  });

  const completed = payments.filter((p) => p.status === 'completed');
  const pending = payments.filter((p) => p.status === 'pending');
  const completedVolume = completed.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassMetricCard icon={CircleDollarSign} label="Total payments" value={payments.length} />
        <GlassMetricCard icon={CheckCircle2} label="Completed" value={completed.length} />
        <GlassMetricCard icon={Clock3} label="Pending" value={pending.length} />
        <GlassMetricCard icon={CircleDollarSign} label="Completed volume" value={`KES ${moneyValue(completedVolume)}`} />
      </div>

      <GlassPanel
        title="Advertiser Payments"
        subtitle="Wallet top-ups, M-Pesa STK confirmations, and references"
        rightSlot={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="aa-spatial__input sm:w-44"
            aria-label="Filter payments by status"
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        }
      >
        {filtered.length === 0 ? (
          <p className="text-sm opacity-65">No payments match this filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="aa-spatial__table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <p className="font-semibold">{payment.email}</p>
                      <p className="text-xs opacity-60">{payment.company_name || payment.user_type}</p>
                    </td>
                    <td className="font-semibold">
                      {payment.currency || 'KES'} {moneyValue(payment.amount)}
                    </td>
                    <td className="uppercase opacity-75">{payment.payment_method || '-'}</td>
                    <td className="opacity-75">{payment.transaction_id || '-'}</td>
                    <td>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          payment.status === 'completed'
                            ? 'bg-[#22c55e]/20 text-[#16a34a] dark:text-[#4ade80]'
                            : payment.status === 'failed'
                              ? 'bg-red-500/20 text-red-600 dark:text-red-300'
                              : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="opacity-70">{formatDate(payment.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </div>
  );
};

/* =========================
   4. USERS BENTO VIEW
   ========================= */
const UsersSpatialView = ({
  users,
  currentUserId,
  search,
  setSearch,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  onToggleStatus,
}) => {
  const q = search.trim().toLowerCase();
  const filtered = users.filter((item) => {
    if (roleFilter !== 'all' && item.user_type !== roleFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (!q) return true;
    return [item.email, item.first_name, item.last_name, item.company_name]
      .filter(Boolean)
      .some((field) => field.toLowerCase().includes(q));
  });

  const advertisers = users.filter((u) => u.user_type === 'advertiser').length;
  const publishers = users.filter((u) => u.user_type === 'publisher').length;
  const suspended = users.filter((u) => u.status === 'suspended').length;

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassMetricCard icon={Users} label="Total accounts" value={users.length} />
        <GlassMetricCard icon={RadioTower} label="Advertisers" value={advertisers} />
        <GlassMetricCard icon={Globe2} label="Publishers" value={publishers} />
        <GlassMetricCard icon={Ban} label="Suspended" value={suspended} />
      </div>

      <GlassPanel
        title="Platform Accounts"
        subtitle="Inspect balances and suspend or reactivate accounts"
        rightSlot={
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search email or company"
              className="aa-spatial__input"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="aa-spatial__input"
              aria-label="Filter by role"
            >
              <option value="all">All roles</option>
              <option value="advertiser">Advertisers</option>
              <option value="publisher">Publishers</option>
              <option value="admin">Admins</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="aa-spatial__input"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        }
      >
        {filtered.length === 0 ? (
          <p className="text-sm opacity-65">No users match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="aa-spatial__table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Contact</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const fullName = [item.first_name, item.last_name].filter(Boolean).join(' ');
                  const isProtectedAdmin = item.user_type === 'admin' || item.id === currentUserId;
                  return (
                    <tr key={item.id}>
                      <td>
                        <p className="font-semibold">{item.company_name || fullName || item.email}</p>
                        <p className="text-xs opacity-60">{item.email}</p>
                      </td>
                      <td className="capitalize opacity-75">{item.user_type}</td>
                      <td className="opacity-75">{item.phone || item.country || '-'}</td>
                      <td className="font-semibold">KES {moneyValue(item.balance)}</td>
                      <td>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            item.status === 'active'
                              ? 'bg-[#22c55e]/20 text-[#16a34a] dark:text-[#4ade80]'
                              : 'bg-red-500/20 text-red-600 dark:text-red-300'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="opacity-70">{formatDate(item.created_at)}</td>
                      <td>
                        {isProtectedAdmin ? (
                          <span className="text-xs opacity-55">Protected</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleStatus(item)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                              item.status === 'active'
                                ? 'bg-red-500/15 text-red-600 hover:bg-red-500/25 dark:text-red-300'
                                : 'bg-[#22c55e]/20 text-[#16a34a] hover:bg-[#22c55e]/30 dark:text-[#4ade80]'
                            }`}
                          >
                            {item.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </div>
  );
};

/* =========================
   5. FRAUD BENTO VIEW
   ========================= */
const FraudSpatialView = ({ overview, blockedIPs, ipForm, setIpForm, onBlockIP, onUnblockIP, query }) => {
  const filtered = blockedIPs.filter(
    (item) =>
      !query ||
      [item.ip_address, item.reason, item.blocked_by_email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query))
  );

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        <GlassMetricCard icon={Ban} label="Blocked IPs" value={blockedIPs.length} />
        <GlassMetricCard
          icon={ShieldAlert}
          label="Pending reviews"
          value={countRows(overview?.creatives, 'pending') + countRows(overview?.websites, 'pending')}
        />
        <GlassMetricCard icon={MousePointerClick} label="Clicks recorded" value={numberValue(overview?.delivery?.clicks)} />
      </div>

      <GlassPanel title="Block Suspicious Traffic" subtitle="Enter a valid IPv4 or IPv6 address to block">
        <form onSubmit={onBlockIP} className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1.4fr_160px_190px_auto]">
          <input
            value={ipForm.ip_address}
            onChange={(e) => setIpForm({ ...ipForm, ip_address: e.target.value })}
            placeholder="IPv4 or IPv6 address"
            required
            className="aa-spatial__input"
          />
          <input
            value={ipForm.reason}
            onChange={(e) => setIpForm({ ...ipForm, reason: e.target.value })}
            placeholder="Reason"
            className="aa-spatial__input"
          />
          <select
            value={ipForm.block_type}
            onChange={(e) => setIpForm({ ...ipForm, block_type: e.target.value })}
            className="aa-spatial__input"
          >
            <option value="permanent">Permanent</option>
            <option value="temporary">Temporary</option>
          </select>
          <input
            type="datetime-local"
            value={ipForm.expires_at}
            onChange={(e) => setIpForm({ ...ipForm, expires_at: e.target.value })}
            disabled={ipForm.block_type !== 'temporary'}
            className="aa-spatial__input"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#151713] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-white dark:text-[#151713]"
          >
            <Ban className="h-3.5 w-3.5" />
            Block IP
          </button>
        </form>
      </GlassPanel>

      <GlassPanel title="Blocked IP List" subtitle="Active traffic defense rules">
        {filtered.length === 0 ? (
          <p className="text-sm opacity-65">No blocked IPs.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="aa-spatial__table">
              <thead>
                <tr>
                  <th>IP</th>
                  <th>Reason</th>
                  <th>Type</th>
                  <th>Expires</th>
                  <th>Blocked By</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold">{item.ip_address}</td>
                    <td className="opacity-75">{item.reason || '-'}</td>
                    <td className="capitalize opacity-75">{item.block_type}</td>
                    <td className="opacity-75">{item.expires_at ? formatDate(item.expires_at) : '-'}</td>
                    <td className="opacity-75">{item.blocked_by_email || '-'}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onUnblockIP(item.id)}
                        className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-500/25 dark:text-red-300"
                      >
                        Unblock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </div>
  );
};

/* =========================
   SHARED SPATIAL PRIMITIVES
   ========================= */
const CircularStatRing = ({ value, max, label }) => {
  const ratio = Math.min(1, Math.max(0, max > 0 ? value / max : 0));
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r={radius} fill="none" stroke="var(--sp-track)" strokeWidth="4" />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="#22c55e"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute text-[11px] font-bold">{value}</span>
      </div>
      <span className="text-[10px] font-medium opacity-70">{label}</span>
    </div>
  );
};

const GlassMetricCard = ({ icon: Icon, label, value }) => (
  <div className="p-4 aa-spatial__tile">
    <p className="flex items-center gap-2 text-xs font-medium opacity-70">
      <Icon className="h-4 w-4 text-[#22c55e]" />
      {label}
    </p>
    <p className="mt-2.5 text-2xl font-semibold tracking-tight">{value}</p>
  </div>
);

const GlassPanel = ({ title, subtitle, rightSlot, children }) => (
  <section className="p-5 aa-spatial__tile">
    <div className="mb-4 flex flex-col gap-3 border-b border-white/25 pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs opacity-65">{subtitle}</p>}
      </div>
      {rightSlot}
    </div>
    {children}
  </section>
);

const ModerationActions = ({ onApprove, onReject, className = '' }) => (
  <div className={`flex shrink-0 gap-2 ${className}`}>
    <button
      type="button"
      onClick={onApprove}
      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#151713] shadow-sm transition hover:opacity-90"
    >
      <CheckCircle2 className="h-3.5 w-3.5 text-[#22c55e]" />
      Approve
    </button>
    <button
      type="button"
      onClick={onReject}
      className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/25 dark:text-red-300"
    >
      <XCircle className="h-3.5 w-3.5" />
      Reject
    </button>
  </div>
);

const Notice = ({ tone, children }) => (
  <div
    className={`rounded-2xl px-4 py-3 text-xs font-semibold backdrop-blur-md ${
      tone === 'error'
        ? 'bg-red-500/20 text-red-700 dark:text-red-200'
        : 'bg-[#22c55e]/20 text-[#155e31] dark:text-[#86efac]'
    }`}
  >
    {children}
  </div>
);

const getActiveSection = (pathname) => {
  if (pathname.includes('/approvals')) return 'approvals';
  if (pathname.includes('/payments')) return 'payments';
  if (pathname.includes('/users')) return 'users';
  if (pathname.includes('/fraud')) return 'fraud';
  return 'ad-ops';
};

const rows = (value) => value || [];

const countRows = (items = [], key) => {
  const row = items.find((item) => item.status === key || item.user_type === key);
  return parseInt(row?.count || 0, 10);
};

const sumRows = (items = []) => items.reduce((sum, item) => sum + parseInt(item?.count || 0, 10), 0);

const numberValue = (value) => Number(value || 0).toLocaleString();
const moneyValue = (value) =>
  Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString();
};

const humanize = (value = '') => value.replace(/_/g, ' ');

const payoutDestination = (payout) => {
  const details = payout.account_details || {};
  return details.mpesa_number || details.phone || 'no number given';
};

export default AdminDashboard;
