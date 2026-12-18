// src/pages/PaymentHistory.js
import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, CreditCard, Filter, Phone, Plus, ReceiptText, WalletCards } from 'lucide-react';
import Navbar from '../components/Navbar';
import { paymentAPI } from '../services/paymentService';
import { useAuth } from '../contexts/AuthContext';

const PaymentHistory = () => {
  const { refreshUser } = useAuth();
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [instructions, setInstructions] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mpesaStatus, setMpesaStatus] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [paymentsRes, statsRes, mpesaRes] = await Promise.all([
        paymentAPI.getAll(),
        paymentAPI.getStats(),
        paymentAPI.getMpesaStatus(),
      ]);
      setPayments(paymentsRes.data.payments || []);
      setStats(statsRes.data.stats || null);
      setMpesaStatus(mpesaRes.data.mpesa || null);
    } catch (error) {
      console.error('Error fetching payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPayments = payments.filter((payment) => filter === 'all' || payment.status === filter);

  const pollPayment = async (paymentId) => {
    if (!paymentId) return;

    for (let attempt = 0; attempt < 12; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5000));

      try {
        const res = await paymentAPI.queryMpesa(paymentId);

        if (res.data.success) {
          await fetchData();
          await refreshUser();
          return;
        }

        if (res.data.payment_status === 'failed') {
          await fetchData();
          return;
        }
      } catch (error) {
        console.error('Payment poll error:', error);
      }
    }
  };

  const handleCreatePayment = async (event) => {
    event.preventDefault();
    setFormError('');
    setInstructions(null);

    if (!amount || parseFloat(amount) <= 0) {
      setFormError('Enter a valid amount');
      return;
    }

    if (paymentMethod === 'mpesa') {
      const phoneDigits = phoneNumber.replace(/\D/g, '');
      const validPhone = (
        (phoneDigits.startsWith('254') && phoneDigits.length === 12)
        || (phoneDigits.startsWith('0') && phoneDigits.length === 10)
        || ((phoneDigits.startsWith('7') || phoneDigits.startsWith('1')) && phoneDigits.length === 9)
      );

      if (!validPhone) {
        setFormError('Enter a valid Kenyan M-Pesa phone number, for example 254712345678');
        return;
      }
    }

    if (paymentMethod === 'mpesa' && mpesaStatus?.configured === false) {
      setFormError(`M-Pesa sandbox is missing: ${mpesaStatus.missing.join(', ')}`);
      return;
    }

    try {
      setSubmitting(true);
      const response = await paymentAPI.create({
        amount: parseFloat(amount),
        currency: 'KES',
        payment_method: paymentMethod,
        phone_number: paymentMethod === 'mpesa' ? phoneNumber : undefined,
        description: 'Advertiser wallet top up',
      });

      setInstructions(response.data.payment_instructions);
      setAmount('');
      setPhoneNumber('');
      await fetchData();
      pollPayment(response.data.payment?.id);
    } catch (error) {
      setFormError(error.response?.data?.error || 'Failed to initiate payment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell aa-wallet">
      <Navbar />

      <main className="aa-wide aa-wallet__main">
        <section className="aa-wallet__top">
          <div className="aa-wallet__story">
            <p className="aa-wallet__eyebrow"><span /> YOUR WALLET</p>
            <h1>Put your next<br />campaign <em>in motion.</em></h1>
            <p className="aa-wallet__story-copy">
              Start with the M-Pesa sandbox, verify STK push behavior, then switch to live credentials when the account is approved.
            </p>

            <div className="aa-wallet__metrics">
              <Metric label="Payments" value={stats?.total_payments || 0} icon={ReceiptText} />
              <Metric label="Completed" value={`KES ${parseFloat(stats?.total_completed || 0).toFixed(2)}`} icon={CheckCircle2} />
              <Metric label="Pending" value={`KES ${parseFloat(stats?.total_pending || 0).toFixed(2)}`} icon={WalletCards} />
            </div>
          </div>

          <div className="aa-wallet__topup">
            <div className="aa-wallet__topup-heading">
              <div>
                <p className="aa-wallet__eyebrow"><span /> ADD FUNDS</p>
                <h2>Make a deposit.</h2>
              </div>
              <MpesaBadge status={mpesaStatus} />
            </div>

            {formError && (
              <div className="aa-wallet__notice aa-wallet__notice--error" role="alert">
                {formError}
              </div>
            )}

            {instructions && (
              <div className="aa-wallet__notice aa-wallet__notice--success" role="status">
                <p><CheckCircle2 className="h-4 w-4" /> M-Pesa STK push sent</p>
                <div>
                  <span>Phone <strong>{instructions.phone_number}</strong></span>
                  <span>Amount <strong>KES {parseFloat(instructions.amount || 0).toFixed(2)}</strong></span>
                  <span>Reference <strong>{instructions.account_reference}</strong></span>
                  <span>Checkout <strong>{instructions.checkout_request_id}</strong></span>
                </div>
                <small>{instructions.customer_message}</small>
              </div>
            )}

            <form onSubmit={handleCreatePayment} className="aa-wallet__form">
              <div className="aa-wallet__form-row">
                <Field label="Amount">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="5000"
                    aria-label="Amount in Kenyan shillings"
                    className="form-input"
                  />
                </Field>
                <Field label="Method">
                  <select
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    className="form-input"
                    aria-label="Payment method"
                  >
                    <option value="mpesa">M-Pesa</option>
                    <option value="card">Card</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </Field>
              </div>
              {paymentMethod === 'mpesa' && (
                <Field label="M-Pesa Phone Number">
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a8175]" />
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      placeholder="254712345678"
                      aria-label="M-Pesa phone number"
                      className="form-input pl-11"
                    />
                  </div>
                </Field>
              )}
              <button
                type="submit"
                disabled={submitting || (paymentMethod === 'mpesa' && mpesaStatus?.configured === false)}
                className="aa-wallet__submit"
              >
                <Plus className="h-4 w-4" />
                {submitting ? 'Initiating payment…' : 'Add funds'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </section>

        <section className="aa-wallet__ledger">
          <div className="aa-wallet__ledger-heading">
            <div>
              <p className="aa-wallet__eyebrow"><span /> YOUR LEDGER</p>
              <h2>Payment history<span>.</span></h2>
            </div>
            <div className="aa-wallet__filters" role="group" aria-label="Filter payments by status">
              <Filter className="h-4 w-4 shrink-0" aria-hidden="true" />
              {['all', 'completed', 'pending', 'failed'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={filter === status ? 'is-selected' : ''}
                  aria-pressed={filter === status}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="aa-wallet__table-area">
            {loading ? (
              <div className="aa-wallet__loading" role="status">Loading your payment history...</div>
            ) : (
              <div className="aa-wallet__table-wrap">
                <table className="aa-wallet__table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Transaction</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="aa-wallet__empty-cell">
                          <span><CreditCard className="h-6 w-6" /></span>
                          <strong>{filter === 'all' ? 'No payments yet' : `No ${filter} payments`}</strong>
                          <small>{filter === 'all' ? 'Your deposits and payment activity will appear here.' : 'Try another status filter to see more activity.'}</small>
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((payment) => (
                        <tr key={payment.id}>
                          <td>{new Date(payment.created_at).toLocaleDateString()}</td>
                          <td className="aa-wallet__transaction">{payment.transaction_id || '-'}</td>
                          <td className="aa-wallet__amount">KES {parseFloat(payment.amount || 0).toFixed(2)}</td>
                          <td>{payment.payment_method}</td>
                          <td><StatusPill status={payment.status} /></td>
                          <td>{payment.description || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

const Field = ({ label, children }) => (
  <label className="block">
    <span className="form-label">{label}</span>
    <span className="mt-2 block">{children}</span>
  </label>
);

const Metric = ({ label, value, icon: Icon }) => (
  <div className="aa-wallet__metric">
    <p><Icon className="h-4 w-4" /> {label}</p>
    <strong>{value}</strong>
  </div>
);

const MpesaBadge = ({ status }) => {
  if (!status) {
    return (
      <span className="aa-wallet__mpesa-badge">
        Checking M-Pesa
      </span>
    );
  }

  return (
    <span className={`aa-wallet__mpesa-badge ${status.configured ? 'is-ready' : ''}`}>
      {status.configured ? `${status.environment} ready` : 'M-Pesa setup needed'}
    </span>
  );
};

const StatusPill = ({ status }) => (
  <span className={`aa-wallet__status ${status === 'completed' ? 'is-completed' : ''} ${status === 'failed' ? 'is-failed' : ''}`}>
    <i />
    {status}
  </span>
);

export default PaymentHistory;
