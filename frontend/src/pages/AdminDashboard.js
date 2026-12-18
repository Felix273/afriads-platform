import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  ShieldAlert,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { activityAPI, paymentAPI, payoutAPI } from '../services/paymentService';
import { adminAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { getAdminPath } from '../utils/domain';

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
  const activeSection = getActiveSection(location.pathname);
  const [overview, setOverview] = useState(null);
  const [websites, setWebsites] = useState([]);
  const [creatives, setCreatives] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [activity, setActivity] = useState([]);
  const [ipForm, setIpForm] = useState({ ip_address: '', reason: '', block_type: 'permanent', expires_at: '' });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const [overviewRes, websitesRes, creativesRes, blockedRes, activityRes, payoutsRes, paymentsRes, usersRes] = await Promise.all([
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
    }
  };

  useEffect(() => {
    loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  };

  const moderateWebsite = async (id, status) => {
    try {
      await adminAPI.moderateWebsite(id, { status });
      showMessage(`Website ${status}`);
      loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update website');
    }
  };

  const moderateCreative = async (id, status) => {
    try {
      await adminAPI.moderateCreative(id, { status });
      showMessage(`Creative ${status}`);
      loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update creative');
    }
  };

  const approvePayout = async (payout) => {
    const reference = window.prompt(
      'Mark KES ' + moneyValue(payout.amount) + ' as paid to ' + payoutDestination(payout) + '. Send the money first, then enter the M-Pesa reference you used (optional):'
    );
    if (reference === null) return;

    try {
      await payoutAPI.approve(payout.id, {
        transaction_id: reference.trim() || undefined,
        auto_disburse: false,
      });
      showMessage('Payout approved');
      loadAdminData();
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
      loadAdminData();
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
      loadAdminData();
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
      loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to block IP');
    }
  };

  const unblockIP = async (id) => {
    try {
      await adminAPI.unblockIP(id);
      showMessage('IP unblocked');
      loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to unblock IP');
    }
  };

  const metrics = useMemo(() => buildMetrics(overview, websites.length, creatives.length, blockedIPs.length), [
    overview,
    websites.length,
    creatives.length,
    blockedIPs.length,
  ]);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="aa-wide py-8">
        <section className="border-b border-black/10 pb-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="section-kicker">Admin Console</p>
              <h1 className="aa-heading mt-3 max-w-3xl">{sectionCopy[activeSection].title}</h1>
              <p className="aa-body mt-4 max-w-2xl">{sectionCopy[activeSection].description}</p>
              <p className="mt-4 text-sm text-[#777c72]">{user?.email}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-black/10 bg-white p-1 sm:grid-cols-5">
              {sections.map(({ id, label, href, icon: Icon }) => (
                <Link
                  key={id}
                  to={href}
                  className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition ${
                    activeSection === id
                      ? 'bg-[#151713] text-white'
                      : 'text-[#5d6258] hover:bg-[#f7f5ef] hover:text-[#151713]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {(message || error) && (
          <div className="mt-6 grid gap-3">
            {message && <Notice tone="success">{message}</Notice>}
            {error && <Notice tone="error">{error}</Notice>}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[45vh] items-center justify-center text-sm text-[#666d62]">
            Loading admin console...
          </div>
        ) : (
          <>
            {activeSection === 'ad-ops' && (
              <AdOpsView metrics={metrics} overview={overview} activity={activity} />
            )}
            {activeSection === 'approvals' && (
              <ApprovalsView
                websites={websites}
                creatives={creatives}
                onModerateWebsite={moderateWebsite}
                onModerateCreative={moderateCreative}
                payouts={payouts}
                onApprovePayout={approvePayout}
                onRejectPayout={rejectPayout}
              />
            )}
            {activeSection === 'payments' && (
              <PaymentsView
                payments={payments}
                statusFilter={paymentStatusFilter}
                setStatusFilter={setPaymentStatusFilter}
              />
            )}
            {activeSection === 'users' && (
              <UsersView
                users={usersList}
                currentUserId={user?.id}
                search={userSearch}
                setSearch={setUserSearch}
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
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

const AdOpsView = ({ metrics, overview, activity }) => (
  <div className="mt-6 grid gap-6">
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, color, detail }) => (
        <div key={label} className="metric-card">
          <p className="flex items-center gap-2 text-sm text-[#666d62]">
            <Icon className="h-4 w-4" style={{ color }} />
            {label}
          </p>
          <strong>{value}</strong>
          <p className="mt-2 text-xs text-[#777c72]">{detail}</p>
        </div>
      ))}
    </section>

    <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="data-card overflow-hidden">
        <PanelHeader kicker="Network Health" title="Delivery overview" />
        <div className="grid gap-4 p-6 md:grid-cols-3">
          <DeliveryStat icon={RadioTower} label="Impressions" value={numberValue(overview?.delivery?.impressions)} />
          <DeliveryStat icon={MousePointerClick} label="Clicks" value={numberValue(overview?.delivery?.clicks)} />
          <DeliveryStat icon={CircleDollarSign} label="Spend" value={`KES ${moneyValue(overview?.delivery?.spend)}`} />
        </div>
        <div className="border-t border-black/10 p-6">
          <h3 className="text-sm font-semibold uppercase text-[#777c72]">Campaign status mix</h3>
          <StatusGrid rows={overview?.campaigns} emptyText="No campaigns found." />
        </div>
      </div>

      <div className="data-card overflow-hidden">
        <PanelHeader kicker="Operator Log" title="Recent activity" />
        <div className="space-y-3 p-6">
          {activity.length === 0 ? (
            <p className="text-sm text-[#666d62]">No recent admin activity yet.</p>
          ) : (
            activity.map((item) => (
              <div key={item.id} className="rounded-lg bg-[#f7f5ef] p-4">
                <p className="text-sm font-semibold text-[#151713]">{humanize(item.action)}</p>
                <p className="mt-1 text-sm text-[#5f665b]">{item.description || 'Activity recorded'}</p>
                <p className="mt-2 text-xs text-[#777c72]">{formatDate(item.created_at)}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  </div>
);

const ApprovalsView = ({ websites, creatives, payouts, onModerateWebsite, onModerateCreative, onApprovePayout, onRejectPayout }) => (
  <div className="mt-6 grid gap-6">
    <section className="grid gap-3 md:grid-cols-4">
      <QueueCard icon={Globe2} label="Websites waiting" value={websites.length} />
      <QueueCard icon={CircleDollarSign} label="Payouts waiting" value={payouts.length} />
      <QueueCard icon={Sparkles} label="Creatives waiting" value={creatives.length} />
      <QueueCard icon={Clock3} label="Total queue" value={websites.length + creatives.length + payouts.length} />
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <ReviewPanel title="Publisher Website Approvals" emptyText="No websites waiting for review.">
        {websites.map((website) => (
          <div key={website.id} className="rounded-lg bg-[#f7f5ef] p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="font-semibold text-[#151713]">{website.name}</h3>
                <p className="mt-1 text-sm text-[#5f665b]">{website.url}</p>
                <p className="mt-1 text-xs text-[#7a8175]">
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
        {creatives.map((creative) => (
          <div key={creative.id} className="rounded-lg bg-[#f7f5ef] p-4">
            <div className="flex flex-col gap-4 sm:flex-row">
              {creative.image_url && (
                <img
                  src={creative.image_url}
                  alt={creative.title || creative.name}
                  className="h-28 w-full rounded-md bg-[#ece8df] object-cover sm:w-40"
                />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-[#151713]">{creative.title || creative.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#5f665b]">{creative.description}</p>
                <p className="mt-1 text-xs text-[#7a8175]">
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
      {payouts.map((payout) => (
        <div key={payout.id} className="rounded-lg bg-[#f7f5ef] p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="font-semibold text-[#151713]">KES {moneyValue(payout.amount)}</h3>
              <p className="mt-1 text-sm text-[#5f665b]">
                {payout.email}{payout.company_name ? ' / ' + payout.company_name : ''}
              </p>
              <p className="mt-1 text-xs text-[#7a8175]">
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

const PaymentsView = ({ payments, statusFilter, setStatusFilter }) => {
  const filtered = payments.filter((item) => statusFilter === 'all' || item.status === statusFilter);
  const completedPayments = payments.filter((item) => item.status === 'completed');
  const pendingPayments = payments.filter((item) => item.status === 'pending');
  const completedVolume = completedPayments.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  return (
    <div className="mt-6 grid gap-6">
      <section className="grid gap-3 md:grid-cols-4">
        <QueueCard icon={CircleDollarSign} label="Total payments" value={payments.length} />
        <QueueCard icon={CheckCircle2} label="Completed" value={completedPayments.length} />
        <QueueCard icon={Clock3} label="Pending" value={pendingPayments.length} />
        <QueueCard icon={CircleDollarSign} label="Completed volume" value={`KES ${moneyValue(completedVolume)}`} />
      </section>

      <section className="data-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#e0ddd3] px-6 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-kicker">Ledger</p>
            <h2 className="mt-2 text-[28px] font-normal leading-[1.14] text-[#151713]">Advertiser payments</h2>
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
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
          <p className="p-6 text-sm text-[#666d62]">No payments match this filter.</p>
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
                      <p className="font-semibold text-[#151713]">{payment.email}</p>
                      <p className="text-xs text-[#777c72]">{payment.company_name || payment.user_type}</p>
                    </td>
                    <td className="font-semibold text-[#151713]">
                      {payment.currency || 'KES'} {moneyValue(payment.amount)}
                    </td>
                    <td className="uppercase text-[#5f665b]">{payment.payment_method || '-'}</td>
                    <td className="text-[#5f665b]">{payment.transaction_id || '-'}</td>
                    <td>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          payment.status === 'completed'
                            ? 'bg-[#e7f3ec] text-[#2f6f4e]'
                            : payment.status === 'failed'
                              ? 'bg-red-50 text-[#8f3024]'
                              : 'bg-[#f7f5ef] text-[#7f5b17]'
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="text-[#5f665b]">{formatDate(payment.created_at)}</td>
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

  const advertiserCount = users.filter((u) => u.user_type === 'advertiser').length;
  const publisherCount = users.filter((u) => u.user_type === 'publisher').length;
  const suspendedCount = users.filter((u) => u.status === 'suspended').length;

  return (
    <div className="mt-6 grid gap-6">
      <section className="grid gap-3 md:grid-cols-4">
        <QueueCard icon={Users} label="Total accounts" value={users.length} />
        <QueueCard icon={RadioTower} label="Advertisers" value={advertiserCount} />
        <QueueCard icon={Globe2} label="Publishers" value={publisherCount} />
        <QueueCard icon={Ban} label="Suspended" value={suspendedCount} />
      </section>

      <section className="data-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#e0ddd3] px-6 py-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="section-kicker">Directory</p>
            <h2 className="mt-2 text-[28px] font-normal leading-[1.14] text-[#151713]">Platform accounts</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search email or company"
              className="form-input"
            />
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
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
              onChange={(event) => setStatusFilter(event.target.value)}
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
          <p className="p-6 text-sm text-[#666d62]">No users match these filters.</p>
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
                        <p className="font-semibold text-[#151713]">{item.company_name || fullName || item.email}</p>
                        <p className="text-xs text-[#777c72]">{item.email}</p>
                      </td>
                      <td className="capitalize text-[#5f665b]">{item.user_type}</td>
                      <td className="text-[#5f665b]">{item.phone || item.country || '-'}</td>
                      <td className="font-semibold text-[#151713]">KES {moneyValue(item.balance)}</td>
                      <td>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            item.status === 'active'
                              ? 'bg-[#e7f3ec] text-[#2f6f4e]'
                              : 'bg-red-50 text-[#8f3024]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="text-[#5f665b]">{formatDate(item.created_at)}</td>
                      <td>
                        {isProtectedAdmin ? (
                          <span className="text-xs text-[#777c72]">Protected</span>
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

const FraudView = ({ overview, blockedIPs, ipForm, setIpForm, onBlockIP, onUnblockIP }) => (
  <div className="mt-6 grid gap-6">
    <section className="grid gap-3 md:grid-cols-3">
      <QueueCard icon={Ban} label="Blocked IPs" value={blockedIPs.length} />
      <QueueCard icon={ShieldAlert} label="Pending reviews" value={countRows(overview?.creatives, 'pending') + countRows(overview?.websites, 'pending')} />
      <QueueCard icon={Activity} label="Clicks recorded" value={numberValue(overview?.delivery?.clicks)} />
    </section>

    <section className="data-card overflow-hidden">
      <PanelHeader kicker="Fraud Controls" title="Block suspicious traffic" />
      <div className="p-6">
        <form onSubmit={onBlockIP} className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr_170px_180px_auto]">
          <input
            value={ipForm.ip_address}
            onChange={(event) => setIpForm({ ...ipForm, ip_address: event.target.value })}
            placeholder="IP address"
            required
            className="form-input"
          />
          <input
            value={ipForm.reason}
            onChange={(event) => setIpForm({ ...ipForm, reason: event.target.value })}
            placeholder="Reason"
            className="form-input"
          />
          <select
            value={ipForm.block_type}
            onChange={(event) => setIpForm({ ...ipForm, block_type: event.target.value })}
            className="form-input"
          >
            <option value="permanent">Permanent</option>
            <option value="temporary">Temporary</option>
          </select>
          <input
            type="datetime-local"
            value={ipForm.expires_at}
            onChange={(event) => setIpForm({ ...ipForm, expires_at: event.target.value })}
            disabled={ipForm.block_type !== 'temporary'}
            className="form-input"
          />
          <button className="btn-primary justify-center">
            <Ban className="h-4 w-4" />
            Block
          </button>
        </form>
      </div>
    </section>

    <section className="data-card overflow-hidden">
      <PanelHeader kicker="Blocklist" title="Blocked IP list" />
      {blockedIPs.length === 0 ? (
        <p className="p-6 text-sm text-[#666d62]">No blocked IPs.</p>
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
              {blockedIPs.map((item) => (
                <tr key={item.id}>
                  <td className="font-semibold text-[#151713]">{item.ip_address}</td>
                  <td className="text-[#5f665b]">{item.reason || '-'}</td>
                  <td className="capitalize text-[#5f665b]">{item.block_type}</td>
                  <td className="text-[#5f665b]">{item.expires_at ? formatDate(item.expires_at) : '-'}</td>
                  <td className="text-[#5f665b]">{item.blocked_by_email || '-'}</td>
                  <td>
                    <button onClick={() => onUnblockIP(item.id)} className="text-sm font-semibold text-[#8f3024]">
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

const PanelHeader = ({ kicker, title }) => (
  <div className="border-b border-[#e0ddd3] px-6 py-5">
    <p className="section-kicker">{kicker}</p>
    <h2 className="mt-2 text-[28px] font-normal leading-[1.14] text-[#151713]">{title}</h2>
  </div>
);

const ReviewPanel = ({ title, emptyText, children }) => (
  <section className="data-card overflow-hidden">
    <PanelHeader kicker="Review Queue" title={title} />
    <div className="space-y-4 p-6">
      {React.Children.count(children) === 0 ? (
        <p className="text-sm text-[#666d62]">{emptyText}</p>
      ) : (
        children
      )}
    </div>
  </section>
);

const ModerationActions = ({ onApprove, onReject, className = '' }) => (
  <div className={`flex shrink-0 gap-2 ${className}`}>
    <button onClick={onApprove} className="btn-secondary px-3 py-2">
      <CheckCircle2 className="h-4 w-4" />
      Approve
    </button>
    <button
      onClick={onReject}
      className="inline-flex items-center gap-2 rounded-md border border-[#8f3024]/30 bg-white px-3 py-2 text-sm font-semibold text-[#8f3024] transition hover:bg-red-50"
    >
      <XCircle className="h-4 w-4" />
      Reject
    </button>
  </div>
);

const DeliveryStat = ({ icon: Icon, label, value }) => (
  <div className="rounded-lg bg-[#f7f5ef] p-4">
    <p className="flex items-center gap-2 text-sm text-[#666d62]">
      <Icon className="h-4 w-4 text-[#2f6f4e]" />
      {label}
    </p>
    <strong className="mt-3 block text-2xl font-semibold text-[#151713]">{value}</strong>
  </div>
);

const QueueCard = ({ icon: Icon, label, value }) => (
  <div className="metric-card">
    <p className="flex items-center gap-2 text-sm text-[#666d62]">
      <Icon className="h-4 w-4 text-[#2f6f4e]" />
      {label}
    </p>
    <strong>{value}</strong>
  </div>
);

const StatusGrid = ({ rows = [], emptyText }) => {
  if (!rows.length) return <p className="mt-4 text-sm text-[#666d62]">{emptyText}</p>;

  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {rows.map((row) => (
        <div key={row.status} className="rounded-lg border border-black/10 bg-white p-4">
          <p className="text-sm capitalize text-[#666d62]">{row.status}</p>
          <strong className="mt-2 block text-2xl text-[#151713]">{numberValue(row.count)}</strong>
        </div>
      ))}
    </div>
  );
};

const Notice = ({ tone, children }) => (
  <div className={`rounded-lg px-4 py-3 text-sm font-medium ${
    tone === 'error' ? 'bg-red-50 text-red-700' : 'bg-[#f7f5ef] text-black/80'
  }`}>
    {children}
  </div>
);

const buildMetrics = (overview, pendingWebsites, pendingCreatives, blockedCount) => [
  {
    label: 'Advertisers',
    value: countRows(overview?.users, 'advertiser'),
    icon: Users,
    color: '#315f8c',
    detail: 'Demand-side accounts',
  },
  {
    label: 'Publishers',
    value: countRows(overview?.users, 'publisher'),
    icon: Globe2,
    color: '#2f6f4e',
    detail: 'Supply-side accounts',
  },
  {
    label: 'Pending review',
    value: pendingWebsites + pendingCreatives,
    icon: FileCheck2,
    color: '#7f5b17',
    detail: 'Websites and creatives',
  },
  {
    label: 'Blocked traffic',
    value: blockedCount,
    icon: ShieldAlert,
    color: '#8f3024',
    detail: 'Active IP rules',
  },
];

const sectionCopy = {
  'ad-ops': {
    title: 'Run the network from one operating view.',
    description: 'Track demand, supply, delivery, spend, queue pressure, and recent operator actions.',
  },
  approvals: {
    title: 'Review supply and creatives before they go live.',
    description: 'Approve publisher websites and advertiser creatives with a clean queue built for fast moderation.',
  },
  payments: {
    title: 'Monitor advertiser funding and payment settlement.',
    description: 'Review wallet top-ups, M-Pesa references, and pending or failed payment attempts.',
  },
  users: {
    title: 'Manage advertisers, publishers, and account standing.',
    description: 'Inspect balances, filter by role, and suspend or reactivate accounts when needed.',
  },
  fraud: {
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

const numberValue = (value) => Number(value || 0).toLocaleString();
const moneyValue = (value) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
