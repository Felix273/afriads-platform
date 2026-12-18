import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  MousePointerClick,
  RadioTower,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  BklitAreaChart,
  BklitBarChart,
  BklitRingChart,
  BklitSparkline,
} from '../components/bklit/AdminCharts';
import { activityAPI, paymentAPI, payoutAPI } from '../services/paymentService';
import { adminAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { getAdminPath } from '../utils/domain';
import '../styles/adminBklit.css';

const sections = [
  { id: 'ad-ops', label: 'Ad Ops', href: getAdminPath('ad-ops'), icon: BarChart3 },
  { id: 'approvals', label: 'Approvals', href: getAdminPath('approvals'), icon: FileCheck2 },
  { id: 'payments', label: 'Payments', href: getAdminPath('payments'), icon: CircleDollarSign },
  { id: 'users', label: 'Users', href: getAdminPath('users'), icon: Users },
  { id: 'fraud', label: 'Fraud', href: getAdminPath('fraud'), icon: ShieldAlert },
];

const AdminDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const activeSection = getActiveSection(location.pathname);

  const [overview, setOverview] = useState(null);
  const [websites, setWebsites] = useState([]);
  const [creatives, setCreatives] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [activity, setActivity] = useState([]);

  const [globalQuery, setGlobalQuery] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [ipForm, setIpForm] = useState({ ip_address: '', reason: '', block_type: 'permanent', expires_at: '' });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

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
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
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
    } else {
      setUserSearch(globalQuery.trim());
      navigate(getAdminPath('users'));
    }
  };

  const normalizedQuery = globalQuery.trim().toLowerCase();
  const pendingTotal = websites.length + creatives.length + payouts.length;

  return (
    <div className="app-shell">
      <Navbar />

      <main className="aa-wide py-7">
        {/* Bklit Top Command & Breadcrumb Header */}
        <section className="border-b border-[#e4e6de] pb-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-mono uppercase tracking-wider text-[#777d70]">Admin</span>
              <span className="text-[#a0a597]">/</span>
              <span className="font-mono font-semibold uppercase tracking-wider text-[#171b16]">
                {sectionCopy[activeSection].crumb}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bdd5c0] bg-[#edf4ed] px-2.5 py-0.5 text-[11px] font-semibold text-[#2f6f4e]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2f6f4e] animate-pulse" />
                Live telemetry
              </span>
              <span className="font-mono text-[11px] text-[#777d70]">{user?.email}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <form onSubmit={handleCommandSearch} className="relative flex-1 sm:w-72 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777d70]" />
                <input
                  ref={searchInputRef}
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Filter or jump..."
                  className="w-full rounded-xl border border-[#d9ded5] bg-white py-2 pl-9 pr-14 text-xs text-[#171b16] outline-none transition placeholder:text-[#92988b] focus:border-[#2f6f4e]"
                />
                {globalQuery ? (
                  <button
                    type="button"
                    onClick={() => setGlobalQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777d70] hover:text-[#171b16]"
                    aria-label="Clear search"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="bklit-kbd pointer-events-none absolute right-2 top-1/2 -translate-y-1/2">
                    ⌘K
                  </span>
                )}
              </form>

              <button
                type="button"
                onClick={() => loadAdminData(true)}
                className="btn-secondary px-3.5 py-2 text-xs"
                aria-label="Refresh admin data"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="aa-heading max-w-3xl">{sectionCopy[activeSection].title}</h1>
              <p className="aa-body mt-2 max-w-2xl">{sectionCopy[activeSection].description}</p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#e4e6de] bg-white p-1 sm:grid-cols-5">
              {sections.map(({ id, label, href, icon: Icon }) => (
                <Link
                  key={id}
                  to={href}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    activeSection === id
                      ? 'bg-[#151713] text-white'
                      : 'text-[#5d6457] hover:bg-[#f8f8f5] hover:text-[#171b16]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {id === 'approvals' && pendingTotal > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                        activeSection === id ? 'bg-[#2f6f4e] text-white' : 'bg-[#edf4ed] text-[#2f6f4e]'
                      }`}
                    >
                      {pendingTotal}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {(message || error) && (
          <div className="mt-5 grid gap-2.5">
            {message && <Notice tone="success">{message}</Notice>}
            {error && <Notice tone="error">{error}</Notice>}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[45vh] items-center justify-center text-sm text-[#62685e]">
            Loading admin telemetry...
          </div>
        ) : (
          <>
            {activeSection === 'ad-ops' && (
              <AdOpsView
                overview={overview}
                websites={websites}
                creatives={creatives}
                payouts={payouts}
                payments={payments}
                blockedIPs={blockedIPs}
                activity={activity}
                onNavigate={(sec) => navigate(getAdminPath(sec))}
              />
            )}

            {activeSection === 'approvals' && (
              <ApprovalsView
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
              <PaymentsView
                payments={payments}
                statusFilter={paymentStatusFilter}
                setStatusFilter={setPaymentStatusFilter}
                query={normalizedQuery}
              />
            )}

            {activeSection === 'users' && (
              <UsersView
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
              <FraudView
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
  );
};

/* =========================
   1. AD OPS (BKLIT ANALYTICS)
   ========================= */
const AdOpsView = ({ overview, websites, creatives, payouts, payments, blockedIPs, activity, onNavigate }) => {
  const advertisers = countRows(overview?.users, 'advertiser');
  const publishers = countRows(overview?.users, 'publisher');
  const activeCampaigns = countRows(overview?.campaigns, 'active');
  const approvedWebsites = countRows(overview?.websites, 'approved');
  const pendingTotal = websites.length + creatives.length + payouts.length;

  const impressions = Number(overview?.delivery?.impressions || 0);
  const clicks = Number(overview?.delivery?.clicks || 0);
  const spend = Number(overview?.delivery?.spend || 0);
  const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) : '0.00';

  const paymentTrend = useMemo(() => buildDailyPaymentSeries(payments), [payments]);

  const compositionItems = useMemo(
    () => [
      { label: 'Advertisers', value: advertisers, max: Math.max(advertisers + publishers, 1), color: 'var(--chart-1)' },
      { label: 'Publishers', value: publishers, max: Math.max(advertisers + publishers, 1), color: 'var(--chart-3)' },
      { label: 'Active campaigns', value: activeCampaigns, max: Math.max(sumRows(overview?.campaigns), 1), color: 'var(--chart-2)' },
      { label: 'Approved sites', value: approvedWebsites, max: Math.max(sumRows(overview?.websites), 1), color: 'var(--chart-4)' },
    ],
    [advertisers, publishers, activeCampaigns, approvedWebsites, overview]
  );

  const campaignMixData = useMemo(
    () =>
      (overview?.campaigns || []).map((row) => ({
        label: String(row.status || 'unknown').toUpperCase(),
        count: parseInt(row.count || 0, 10),
      })),
    [overview]
  );

  const kpiCards = [
    {
      label: 'Advertisers',
      value: numberValue(advertisers),
      delta: `${activeCampaigns} active campaigns`,
      icon: RadioTower,
      color: 'var(--chart-3)',
      spark: buildSparkData(advertisers, [0.45, 0.55, 0.62, 0.78, 0.86, 1]),
    },
    {
      label: 'Publishers',
      value: numberValue(publishers),
      delta: `${approvedWebsites} approved sites`,
      icon: Globe2,
      color: 'var(--chart-1)',
      spark: buildSparkData(publishers, [0.4, 0.58, 0.65, 0.74, 0.9, 1]),
    },
    {
      label: 'Pending moderation',
      value: numberValue(pendingTotal),
      delta: `${websites.length} sites · ${creatives.length} ads · ${payouts.length} payouts`,
      icon: FileCheck2,
      color: 'var(--chart-4)',
      spark: buildSparkData(Math.max(pendingTotal, 1), [0.8, 0.7, 0.9, 0.6, 0.75, 1]),
      onClick: () => onNavigate('approvals'),
    },
    {
      label: 'Network spend',
      value: `KES ${moneyValue(spend)}`,
      delta: `${ctr}% avg CTR · ${blockedIPs.length} blocked IPs`,
      icon: CircleDollarSign,
      color: 'var(--chart-1)',
      spark: paymentTrend.length ? paymentTrend.map((d) => ({ value: d.completed })) : buildSparkData(Math.max(spend, 100), [0.3, 0.45, 0.55, 0.7, 0.85, 1]),
      onClick: () => onNavigate('payments'),
    },
  ];

  return (
    <div className="mt-6 grid gap-6">
      {/* Bklit Sparkline KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map(({ label, value, delta, icon: Icon, color, spark, onClick }) => (
          <div
            key={label}
            onClick={onClick}
            className={`bklit-card flex flex-col justify-between p-5 transition ${
              onClick ? 'cursor-pointer hover:border-[#c5cec2]' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-medium text-[#5d6457]">
                <Icon className="h-4 w-4" style={{ color }} />
                {label}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#777d70]">LIVE</span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <p className="bklit-kpi-value text-2xl font-bold text-[#171b16]">{value}</p>
                <p className="mt-1 text-[11px] text-[#777d70]">{delta}</p>
              </div>
              <div className="w-20 shrink-0">
                <BklitSparkline data={spark} color={color} height={38} />
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Bklit Area Chart + Multi-Ring Composition */}
      <section className="grid gap-6 xl:grid-cols-[1.35fr_0.95fr]">
        <div className="bklit-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#eceee8] pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#777d70]">Payment Cashflow</p>
              <h2 className="mt-1 text-lg font-semibold text-[#171b16]">Completed vs. pending top-ups (7d)</h2>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-[#5d6457]">
                <span className="h-2 w-2 rounded-full bg-[#2f6f4e]" /> Completed
              </span>
              <span className="flex items-center gap-1.5 text-[#5d6457]">
                <span className="h-2 w-2 rounded-full bg-[#315f8c]" /> Pending
              </span>
            </div>
          </div>

          <BklitAreaChart
            data={paymentTrend}
            xKey="label"
            valuePrefix="KES "
            series={[
              { key: 'completed', label: 'Completed', color: 'var(--chart-1)' },
              { key: 'pending', label: 'Pending', color: 'var(--chart-3)' },
            ]}
            height={235}
          />
        </div>

        <div className="bklit-card flex flex-col justify-between p-6">
          <div className="mb-4 border-b border-[#eceee8] pb-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#777d70]">Network Rings</p>
            <h2 className="mt-1 text-lg font-semibold text-[#171b16]">Supply &amp; demand mix</h2>
          </div>

          <BklitRingChart
            items={compositionItems}
            centerLabel="Accounts"
            centerValue={advertisers + publishers}
          />
        </div>
      </section>

      {/* Campaign Bar Breakdown + Indexed Operator Log */}
      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="bklit-card p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#eceee8] pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#777d70]">Delivery &amp; Campaigns</p>
              <h2 className="mt-1 text-lg font-semibold text-[#171b16]">Campaign status distribution</h2>
            </div>
            <div className="flex items-center gap-4 font-mono text-xs text-[#5d6457]">
              <span>{numberValue(impressions)} imps</span>
              <span>{numberValue(clicks)} clicks</span>
            </div>
          </div>

          <BklitBarChart
            data={campaignMixData}
            xKey="label"
            bars={[{ key: 'count', label: 'Campaigns', color: 'var(--chart-1)' }]}
            height={210}
            emptyText="No campaigns recorded yet."
          />
        </div>

        <div className="bklit-card p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#eceee8] pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#777d70]">Operator Log</p>
              <h2 className="mt-1 text-lg font-semibold text-[#171b16]">Recent admin activity</h2>
            </div>
            <Activity className="h-4 w-4 text-[#2f6f4e]" />
          </div>

          <div className="space-y-2.5">
            {activity.length === 0 ? (
              <p className="py-6 text-sm text-[#62685e]">No recent admin activity yet.</p>
            ) : (
              activity.slice(0, 5).map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#eceee8] bg-[#f8f8f5] px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#2f6f4e]">
                        /0.{idx + 1}
                      </span>
                      <p className="truncate text-sm font-semibold capitalize text-[#171b16]">
                        {humanize(item.action)}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#5d6457]">
                      {item.description || 'Activity recorded'}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#777d70]">
                    {shortTime(item.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

/* =========================
   2. APPROVALS VIEW
   ========================= */
const ApprovalsView = ({
  websites,
  creatives,
  payouts,
  query,
  onModerateWebsite,
  onModerateCreative,
  onApprovePayout,
  onRejectPayout,
}) => {
  const matches = (fields) =>
    !query || fields.filter(Boolean).some((v) => String(v).toLowerCase().includes(query));

  const filteredWebsites = websites.filter((w) => matches([w.name, w.url, w.email, w.category]));
  const filteredCreatives = creatives.filter((c) => matches([c.name, c.title, c.campaign_name, c.advertiser_email]));
  const filteredPayouts = payouts.filter((p) => matches([p.email, p.company_name, p.payout_method]));

  return (
    <div className="mt-6 grid gap-6">
      <section className="grid gap-4 md:grid-cols-4">
        <QueueCard icon={Globe2} label="Websites waiting" value={filteredWebsites.length} />
        <QueueCard icon={Sparkles} label="Creatives waiting" value={filteredCreatives.length} />
        <QueueCard icon={CircleDollarSign} label="Payouts waiting" value={filteredPayouts.length} />
        <QueueCard
          icon={Clock3}
          label="Total queue"
          value={filteredWebsites.length + filteredCreatives.length + filteredPayouts.length}
        />
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ReviewPanel title="Publisher Website Approvals" emptyText="No websites waiting for review.">
          {filteredWebsites.map((website) => (
            <div key={website.id} className="rounded-xl border border-[#eceee8] bg-[#f8f8f5] p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-semibold text-[#171b16]">{website.name}</h3>
                  <p className="mt-1 truncate text-sm text-[#5d6457]">{website.url}</p>
                  <p className="mt-1 font-mono text-xs text-[#777d70]">
                    {website.email} / {website.category || 'Uncategorized'}
                  </p>
                </div>
                <ModerationActions
                  onApprove={() => onModerateWebsite(website.id, 'approved')}
                  onReject={() => onModerateWebsite(website.id, 'rejected')}
                />
              </div>
            </div>
          ))}
        </ReviewPanel>

        <ReviewPanel title="Creative Approvals" emptyText="No creatives waiting for review.">
          {filteredCreatives.map((creative) => (
            <div key={creative.id} className="rounded-xl border border-[#eceee8] bg-[#f8f8f5] p-4">
              <div className="flex flex-col gap-4 sm:flex-row">
                {creative.image_url && (
                  <img
                    src={creative.image_url}
                    alt={creative.title || creative.name}
                    className="h-28 w-full rounded-lg bg-[#eceee8] object-cover sm:w-40"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-[#171b16]">{creative.title || creative.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#5d6457]">{creative.description}</p>
                  <p className="mt-1 font-mono text-xs text-[#777d70]">
                    {creative.campaign_name} / {creative.advertiser_email}
                  </p>
                  <ModerationActions
                    className="mt-4"
                    onApprove={() => onModerateCreative(creative.id, 'approved')}
                    onReject={() => onModerateCreative(creative.id, 'rejected')}
                  />
                </div>
              </div>
            </div>
          ))}
        </ReviewPanel>
      </section>

      <ReviewPanel title="Publisher Payout Requests" emptyText="No payouts waiting for review.">
        {filteredPayouts.map((payout) => (
          <div key={payout.id} className="rounded-xl border border-[#eceee8] bg-[#f8f8f5] p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="bklit-kpi-value text-lg font-semibold text-[#171b16]">KES {moneyValue(payout.amount)}</h3>
                <p className="mt-1 text-sm text-[#5d6457]">
                  {payout.email}
                  {payout.company_name ? ' / ' + payout.company_name : ''}
                </p>
                <p className="mt-1 font-mono text-xs text-[#777d70]">
                  {payout.payout_method || 'mpesa'} / {payoutDestination(payout)} / {formatDate(payout.requested_at)}
                </p>
              </div>
              <ModerationActions
                onApprove={() => onApprovePayout(payout)}
                onReject={() => onRejectPayout(payout)}
              />
            </div>
          </div>
        ))}
      </ReviewPanel>
    </div>
  );
};

/* =========================
   3. PAYMENTS VIEW
   ========================= */
const PaymentsView = ({ payments, statusFilter, setStatusFilter, query }) => {
  const filtered = payments.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (!query) return true;
    return [item.email, item.company_name, item.transaction_id, item.payment_method]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(query));
  });

  const completed = payments.filter((p) => p.status === 'completed');
  const pending = payments.filter((p) => p.status === 'pending');
  const failed = payments.filter((p) => p.status === 'failed');
  const completedVolume = completed.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const statusBars = [
    { label: 'COMPLETED', count: completed.length },
    { label: 'PENDING', count: pending.length },
    { label: 'FAILED', count: failed.length },
  ];

  return (
    <div className="mt-6 grid gap-6">
      <section className="grid gap-4 md:grid-cols-4">
        <QueueCard icon={CircleDollarSign} label="Total payments" value={payments.length} />
        <QueueCard icon={CheckCircle2} label="Completed" value={completed.length} />
        <QueueCard icon={Clock3} label="Pending" value={pending.length} />
        <QueueCard icon={CircleDollarSign} label="Completed volume" value={`KES ${moneyValue(completedVolume)}`} />
      </section>

      <section className="bklit-card p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#eceee8] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#777d70]">Settlement Overview</p>
            <h2 className="mt-1 text-lg font-semibold text-[#171b16]">Payment outcomes</h2>
          </div>
        </div>
        <BklitBarChart
          data={statusBars}
          xKey="label"
          bars={[{ key: 'count', label: 'Payments', color: 'var(--chart-1)' }]}
          height={180}
        />
      </section>

      <section className="bklit-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#e4e6de] px-6 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-kicker">Ledger</p>
            <h2 className="mt-2 text-2xl font-normal text-[#171b16]">Advertiser payments</h2>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-input sm:w-48"
            aria-label="Filter payments by status"
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-[#62685e]">No payments match this filter.</p>
        ) : (
          <div className="overflow-x-auto p-6">
            <table className="aa-table">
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
                      <p className="font-semibold text-[#171b16]">{payment.email}</p>
                      <p className="text-xs text-[#777d70]">{payment.company_name || payment.user_type}</p>
                    </td>
                    <td className="bklit-kpi-value font-semibold text-[#171b16]">
                      {payment.currency || 'KES'} {moneyValue(payment.amount)}
                    </td>
                    <td className="font-mono uppercase text-[#5d6457]">{payment.payment_method || '-'}</td>
                    <td className="font-mono text-xs text-[#5d6457]">{payment.transaction_id || '-'}</td>
                    <td>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          payment.status === 'completed'
                            ? 'bg-[#edf4ed] text-[#2f6f4e]'
                            : payment.status === 'failed'
                              ? 'bg-red-50 text-[#8f3024]'
                              : 'bg-[#f8f8f5] text-[#7f5b17]'
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="text-[#5d6457]">{formatDate(payment.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

/* =========================
   4. USERS VIEW
   ========================= */
const UsersView = ({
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
    <div className="mt-6 grid gap-6">
      <section className="grid gap-4 md:grid-cols-4">
        <QueueCard icon={Users} label="Total accounts" value={users.length} />
        <QueueCard icon={RadioTower} label="Advertisers" value={advertisers} />
        <QueueCard icon={Globe2} label="Publishers" value={publishers} />
        <QueueCard icon={Ban} label="Suspended" value={suspended} />
      </section>

      <section className="bklit-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#e4e6de] px-6 py-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="section-kicker">Directory</p>
            <h2 className="mt-2 text-2xl font-normal text-[#171b16]">Platform accounts</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search email or company"
              className="form-input"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="form-input"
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
              className="form-input"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-[#62685e]">No users match these filters.</p>
        ) : (
          <div className="overflow-x-auto p-6">
            <table className="aa-table">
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
                        <p className="font-semibold text-[#171b16]">{item.company_name || fullName || item.email}</p>
                        <p className="text-xs text-[#777d70]">{item.email}</p>
                      </td>
                      <td className="capitalize text-[#5d6457]">{item.user_type}</td>
                      <td className="text-[#5d6457]">{item.phone || item.country || '-'}</td>
                      <td className="bklit-kpi-value font-semibold text-[#171b16]">KES {moneyValue(item.balance)}</td>
                      <td>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            item.status === 'active'
                              ? 'bg-[#edf4ed] text-[#2f6f4e]'
                              : 'bg-red-50 text-[#8f3024]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="text-[#5d6457]">{formatDate(item.created_at)}</td>
                      <td>
                        {isProtectedAdmin ? (
                          <span className="font-mono text-xs text-[#777d70]">Protected</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleStatus(item)}
                            className={`text-sm font-semibold ${
                              item.status === 'active' ? 'text-[#8f3024]' : 'text-[#2f6f4e]'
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
      </section>
    </div>
  );
};

/* =========================
   5. FRAUD VIEW
   ========================= */
const FraudView = ({ overview, blockedIPs, ipForm, setIpForm, onBlockIP, onUnblockIP, query }) => {
  const filtered = blockedIPs.filter(
    (item) =>
      !query ||
      [item.ip_address, item.reason, item.blocked_by_email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query))
  );

  return (
    <div className="mt-6 grid gap-6">
      <section className="grid gap-4 md:grid-cols-3">
        <QueueCard icon={Ban} label="Blocked IPs" value={blockedIPs.length} />
        <QueueCard
          icon={ShieldAlert}
          label="Pending reviews"
          value={countRows(overview?.creatives, 'pending') + countRows(overview?.websites, 'pending')}
        />
        <QueueCard icon={MousePointerClick} label="Clicks recorded" value={numberValue(overview?.delivery?.clicks)} />
      </section>

      <section className="bklit-card overflow-hidden">
        <PanelHeader kicker="Fraud Controls" title="Block suspicious traffic" />
        <div className="p-6">
          <form onSubmit={onBlockIP} className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr_170px_180px_auto]">
            <input
              value={ipForm.ip_address}
              onChange={(e) => setIpForm({ ...ipForm, ip_address: e.target.value })}
              placeholder="IPv4 or IPv6 address"
              required
              className="form-input"
            />
            <input
              value={ipForm.reason}
              onChange={(e) => setIpForm({ ...ipForm, reason: e.target.value })}
              placeholder="Reason"
              className="form-input"
            />
            <select
              value={ipForm.block_type}
              onChange={(e) => setIpForm({ ...ipForm, block_type: e.target.value })}
              className="form-input"
            >
              <option value="permanent">Permanent</option>
              <option value="temporary">Temporary</option>
            </select>
            <input
              type="datetime-local"
              value={ipForm.expires_at}
              onChange={(e) => setIpForm({ ...ipForm, expires_at: e.target.value })}
              disabled={ipForm.block_type !== 'temporary'}
              className="form-input"
            />
            <button type="submit" className="btn-primary justify-center">
              <Ban className="h-4 w-4" />
              Block
            </button>
          </form>
        </div>
      </section>

      <section className="bklit-card overflow-hidden">
        <PanelHeader kicker="Blocklist" title="Blocked IP list" />
        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-[#62685e]">No blocked IPs.</p>
        ) : (
          <div className="overflow-x-auto p-6">
            <table className="aa-table">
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
                    <td className="font-mono font-semibold text-[#171b16]">{item.ip_address}</td>
                    <td className="text-[#5d6457]">{item.reason || '-'}</td>
                    <td className="capitalize text-[#5d6457]">{item.block_type}</td>
                    <td className="text-[#5d6457]">{item.expires_at ? formatDate(item.expires_at) : '-'}</td>
                    <td className="text-[#5d6457]">{item.blocked_by_email || '-'}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onUnblockIP(item.id)}
                        className="text-sm font-semibold text-[#8f3024]"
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
      </section>
    </div>
  );
};

/* =========================
   SHARED COMPONENTS & HELPERS
   ========================= */
const PanelHeader = ({ kicker, title }) => (
  <div className="border-b border-[#e4e6de] px-6 py-5">
    <p className="section-kicker">{kicker}</p>
    <h2 className="mt-2 text-2xl font-normal text-[#171b16]">{title}</h2>
  </div>
);

const ReviewPanel = ({ title, emptyText, children }) => (
  <section className="bklit-card overflow-hidden">
    <PanelHeader kicker="Review Queue" title={title} />
    <div className="space-y-4 p-6">
      {React.Children.count(children) === 0 ? (
        <p className="text-sm text-[#62685e]">{emptyText}</p>
      ) : (
        children
      )}
    </div>
  </section>
);

const ModerationActions = ({ onApprove, onReject, className = '' }) => (
  <div className={`flex shrink-0 gap-2 ${className}`}>
    <button type="button" onClick={onApprove} className="btn-secondary px-3 py-2">
      <CheckCircle2 className="h-4 w-4 text-[#2f6f4e]" />
      Approve
    </button>
    <button
      type="button"
      onClick={onReject}
      className="inline-flex items-center gap-2 rounded-full border border-[#8f3024]/30 bg-white px-3 py-2 text-sm font-semibold text-[#8f3024] transition hover:bg-red-50"
    >
      <XCircle className="h-4 w-4" />
      Reject
    </button>
  </div>
);

const QueueCard = ({ icon: Icon, label, value }) => (
  <div className="bklit-card p-5">
    <p className="flex items-center gap-2 text-xs font-medium text-[#5d6457]">
      <Icon className="h-4 w-4 text-[#2f6f4e]" />
      {label}
    </p>
    <strong className="bklit-kpi-value mt-2.5 block text-2xl font-bold text-[#171b16]">{value}</strong>
  </div>
);

const Notice = ({ tone, children }) => (
  <div
    className={`rounded-xl border px-4 py-3 text-sm font-medium ${
      tone === 'error'
        ? 'border-red-200 bg-red-50 text-[#8f3024]'
        : 'border-[#bdd5c0] bg-[#edf4ed] text-[#214a36]'
    }`}
  >
    {children}
  </div>
);

const sectionCopy = {
  'ad-ops': {
    crumb: 'Ad Ops',
    title: 'Run the network from one operating view.',
    description: 'Track demand, supply, delivery, cashflow telemetry, and recent operator actions.',
  },
  approvals: {
    crumb: 'Approvals',
    title: 'Review supply, creatives, and payouts before settlement.',
    description: 'Approve publisher websites, advertiser creatives, and M-Pesa payout requests.',
  },
  payments: {
    crumb: 'Payments',
    title: 'Monitor advertiser funding and payment settlement.',
    description: 'Review wallet top-ups, M-Pesa references, and pending or failed payment attempts.',
  },
  users: {
    crumb: 'Users',
    title: 'Manage advertisers, publishers, and account standing.',
    description: 'Inspect balances, filter by role, and suspend or reactivate accounts when needed.',
  },
  fraud: {
    crumb: 'Fraud',
    title: 'Protect inventory quality and stop suspicious traffic.',
    description: 'Block abusive IPs, review the blocklist, and keep traffic controls visible to operators.',
  },
};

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

const buildSparkData = (target, weights) =>
  weights.map((w, idx) => ({ idx, value: Math.round(Number(target || 0) * w) }));

const buildDailyPaymentSeries = (payments = []) => {
  const buckets = [];
  const map = {};
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
    const entry = { key, label, completed: 0, pending: 0 };
    buckets.push(entry);
    map[key] = entry;
  }

  payments.forEach((p) => {
    if (!p.created_at) return;
    const key = new Date(p.created_at).toISOString().slice(0, 10);
    const bucket = map[key];
    if (!bucket) return;
    const amt = Number(p.amount || 0);
    if (p.status === 'completed') bucket.completed += amt;
    else if (p.status === 'pending') bucket.pending += amt;
  });

  return buckets;
};

const numberValue = (value) => Number(value || 0).toLocaleString();
const moneyValue = (value) =>
  Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString();
};

const shortTime = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const humanize = (value = '') => value.replace(/_/g, ' ');

const payoutDestination = (payout) => {
  const details = payout.account_details || {};
  return details.mpesa_number || details.phone || 'no number given';
};

export default AdminDashboard;
