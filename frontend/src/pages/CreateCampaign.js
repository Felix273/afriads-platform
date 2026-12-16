// src/pages/CreateCampaign.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Check, CreditCard, Layers3, Megaphone, Plus, ShieldCheck, Target, WalletCards } from 'lucide-react';
import Navbar from '../components/Navbar';
import { campaignAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const CreateCampaign = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    total_budget: '',
    daily_budget: '',
    bid_type: 'cpm',
    bid_amount: '',
    start_date: '',
    end_date: '',
  });
  const [campaignPlan, setCampaignPlan] = useState({
    objective: 'awareness',
    market: 'Kenya',
    channels: ['display'],
    brandSafety: true,
    reportingCadence: 'daily',
  });

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (parseFloat(formData.total_budget) <= 0) {
        setError('Total budget must be greater than 0');
        setLoading(false);
        return;
      }
      if (parseFloat(formData.bid_amount) <= 0) {
        setError('Bid amount must be greater than 0');
        setLoading(false);
        return;
      }
      if (formData.daily_budget && parseFloat(formData.daily_budget) > parseFloat(formData.total_budget)) {
        setError('Daily budget cannot exceed total budget');
        setLoading(false);
        return;
      }

      const response = await campaignAPI.create({
        ...formData,
        campaign_plan: campaignPlan,
      });
      if (response.data.success) {
        setSuccess('Campaign created successfully.');
        setTimeout(() => navigate('/dashboard'), 1200);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create campaign');
      setLoading(false);
    }
  };

  const totalBudget = parseFloat(formData.total_budget || 0);
  const dailyBudget = parseFloat(formData.daily_budget || 0);
  const balance = parseFloat(user?.balance || 0);
  const pacing = totalBudget && dailyBudget ? Math.ceil(totalBudget / dailyBudget) : null;
  const selectedFormats = campaignPlan.channels.map((channel) => channelLabels[channel]).join(', ');

  const toggleChannel = (channel) => {
    setCampaignPlan((current) => {
      const exists = current.channels.includes(channel);
      const channels = exists
        ? current.channels.filter((item) => item !== channel)
        : [...current.channels, channel];
      return { ...current, channels: channels.length ? channels : ['display'] };
    });
  };

  return (
    <div className="app-shell aa-campaign-create">
      <Navbar />

      <main className="aa-wide aa-campaign-create__main">
        <button onClick={() => navigate('/dashboard')} className="aa-campaign-create__back">
          <ArrowLeft className="h-4 w-4" />
          Dashboard
        </button>

        <section className="aa-campaign-create__layout">
          <aside className="aa-campaign-create__sidebar">
            <div className="aa-campaign-create__intro">
              <p className="aa-campaign-create__eyebrow"><span /> CAMPAIGN LAUNCH</p>
              <h1>
                Build a campaign with spend control from the start.
              </h1>
              <p>
                Create the buying container first, then attach creatives and activate once moderation and funding are ready.
              </p>
            </div>

            <div className="aa-campaign-create__balance">
              <p><WalletCards className="h-4 w-4" /> AVAILABLE BALANCE</p>
              <strong className="mt-3 block text-[40px] font-semibold leading-[1.10] text-[#151713]">
                KES {balance.toFixed(2)}
              </strong>
              <button type="button" onClick={() => navigate('/payments')}>
                <CreditCard className="h-4 w-4" />
                Add funds <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="aa-campaign-create__checks">
              <div className="aa-campaign-create__checks-heading">
                <p className="aa-campaign-create__eyebrow"><span /> LAUNCH CHECKS</p>
                <span>{[
                  totalBudget > 0,
                  Boolean(campaignPlan.objective),
                  campaignPlan.channels.length > 0,
                  Boolean(formData.daily_budget),
                  false,
                ].filter(Boolean).length}/5</span>
              </div>
              <div className="aa-campaign-create__check-list">
                {[
                  { title: 'Budget', copy: totalBudget > 0 ? `Total budget set at KES ${totalBudget.toFixed(2)}` : 'Set a total budget', complete: totalBudget > 0 },
                  { title: 'Objective', copy: objectiveLabels[campaignPlan.objective], complete: Boolean(campaignPlan.objective) },
                  { title: 'Channels', copy: selectedFormats, complete: campaignPlan.channels.length > 0 },
                  { title: 'Pacing', copy: pacing ? `About ${pacing} day${pacing === 1 ? '' : 's'} at this daily cap` : 'Optional daily cap not set', complete: Boolean(formData.daily_budget) },
                  { title: 'Creative', copy: 'Add creatives after campaign creation', complete: false },
                ].map(({ title, copy, complete }) => (
                  <div key={title} className={`aa-campaign-create__check ${complete ? 'is-complete' : ''}`}>
                    <span className="aa-campaign-create__check-mark">{complete ? <Check className="h-3 w-3" /> : null}</span>
                    <span><strong>{title}</strong><small>{copy}</small></span>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <section className="aa-campaign-create__form-card">
            <div className="aa-campaign-create__form-heading">
              <div>
                <p className="aa-campaign-create__eyebrow"><span /> SETUP</p>
                <h2>Campaign details</h2>
              </div>
              <span className="aa-campaign-create__step">STEP 01 <i /> BUILD</span>
            </div>

            <form onSubmit={handleSubmit} className="aa-campaign-create__form">
              {error && (
                <div className="rounded-lg bg-[#f7f5ef] px-4 py-3 text-sm font-medium text-black/80">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-lg bg-[#f7f5ef] px-4 py-3 text-sm font-medium text-black/80">
                  {success}
                </div>
              )}

              <FormSection icon={Megaphone} title="Identity">
                <Field label="Campaign Name">
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="June Nairobi retail push"
                    className="form-input"
                  />
                </Field>
              </FormSection>

              <FormSection icon={Layers3} title="Media Plan">
                <div className="aa-campaign-create__field-grid">
                  <Field label="Objective">
                    <select
                      value={campaignPlan.objective}
                      onChange={(event) => setCampaignPlan({ ...campaignPlan, objective: event.target.value })}
                      className="form-input"
                    >
                      <option value="awareness">Awareness and reach</option>
                      <option value="traffic">Traffic and clicks</option>
                      <option value="conversion">Conversions and leads</option>
                      <option value="retention">Retention and re-engagement</option>
                    </select>
                  </Field>
                  <Field label="Primary Market">
                    <select
                      value={campaignPlan.market}
                      onChange={(event) => setCampaignPlan({ ...campaignPlan, market: event.target.value })}
                      className="form-input"
                    >
                      <option value="Kenya">Kenya</option>
                      <option value="Uganda">Uganda</option>
                      <option value="Tanzania">Tanzania</option>
                      <option value="Rwanda">Rwanda</option>
                      <option value="Multi-market">Multi-market</option>
                    </select>
                  </Field>
                </div>
                <div className="aa-campaign-create__channels">
                  <span className="form-label">Channel Mix</span>
                  <div>
                    {channels.map(({ id, label, status }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleChannel(id)}
                        className={campaignPlan.channels.includes(id) ? 'is-selected' : ''}
                        aria-pressed={campaignPlan.channels.includes(id)}
                      >
                        <span className="text-sm font-semibold text-[#151713]">{label}</span>
                        <span className="mt-2 block text-xs text-[#777c72]">{status}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </FormSection>

              <FormSection icon={ShieldCheck} title="Controls">
                <div className="aa-campaign-create__field-grid">
                  <label className="aa-campaign-create__safety">
                    <span>
                      <strong>Brand-safe supply</strong>
                      <small>Exclude unsafe publisher environments.</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={campaignPlan.brandSafety}
                      onChange={() => setCampaignPlan({ ...campaignPlan, brandSafety: !campaignPlan.brandSafety })}
                    />
                  </label>
                  <Field label="Reporting Cadence">
                    <select
                      value={campaignPlan.reportingCadence}
                      onChange={(event) => setCampaignPlan({ ...campaignPlan, reportingCadence: event.target.value })}
                      className="form-input"
                    >
                      <option value="daily">Daily performance report</option>
                      <option value="weekly">Weekly summary</option>
                      <option value="end">End-of-campaign report</option>
                    </select>
                  </Field>
                </div>
                <p className="aa-campaign-create__helper">
                  These planning choices guide setup now. The campaign container is created first; targeting and channel execution can be expanded as inventory modules mature.
                </p>
              </FormSection>

              <FormSection icon={WalletCards} title="Budget">
                <div className="aa-campaign-create__field-grid">
                  <Field label="Total Budget (KES)">
                    <input
                      type="number"
                      name="total_budget"
                      value={formData.total_budget}
                      onChange={handleChange}
                      required
                      step="0.01"
                      min="1"
                      placeholder="50000"
                      className="form-input"
                    />
                  </Field>
                  <Field label="Daily Budget (KES)">
                    <input
                      type="number"
                      name="daily_budget"
                      value={formData.daily_budget}
                      onChange={handleChange}
                      step="0.01"
                      min="0"
                      placeholder="5000"
                      className="form-input"
                    />
                  </Field>
                </div>
              </FormSection>

              <FormSection icon={Target} title="Bidding">
                <div className="aa-campaign-create__field-grid">
                  <Field label="Bid Type">
                    <select name="bid_type" value={formData.bid_type} onChange={handleChange} className="form-input">
                      <option value="cpm">CPM / Cost per 1000 impressions</option>
                      <option value="cpc">CPC / Cost per click</option>
                      <option value="cpa">CPA / Cost per action</option>
                    </select>
                  </Field>
                  <Field label="Bid Amount (KES)">
                    <input
                      type="number"
                      name="bid_amount"
                      value={formData.bid_amount}
                      onChange={handleChange}
                      required
                      step="0.01"
                      min="0.01"
                      placeholder="250"
                      className="form-input"
                    />
                  </Field>
                </div>
                <p className="aa-campaign-create__helper">
                  {formData.bid_type === 'cpm' && 'Use CPM when reach and awareness are the main goal.'}
                  {formData.bid_type === 'cpc' && 'Use CPC when traffic quality matters more than raw reach.'}
                  {formData.bid_type === 'cpa' && 'Use CPA when conversion tracking is ready and reliable.'}
                </p>
              </FormSection>

              <FormSection icon={CalendarDays} title="Flight Dates">
                <div className="aa-campaign-create__field-grid">
                  <Field label="Start Date">
                    <input type="date" name="start_date" value={formData.start_date} onChange={handleChange} className="form-input" />
                  </Field>
                  <Field label="End Date">
                    <input type="date" name="end_date" value={formData.end_date} onChange={handleChange} className="form-input" />
                  </Field>
                </div>
              </FormSection>

              <div className="aa-campaign-create__form-actions">
                <button type="button" onClick={() => navigate('/dashboard')} disabled={loading} className="aa-campaign-create__cancel">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="aa-campaign-create__submit">
                  <Plus className="h-4 w-4" />
                  {loading ? 'Creating...' : 'Create campaign'}
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </form>
          </section>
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

const FormSection = ({ icon: Icon, title, children }) => (
  <section className="aa-campaign-create__form-section">
    <div className="aa-campaign-create__section-title">
      <span>
        <Icon className="h-4 w-4" />
      </span>
      <h3>{title}</h3>
    </div>
    {children}
  </section>
);

const channels = [
  { id: 'display', label: 'Display Ads', status: 'Live inventory' },
  { id: 'native', label: 'Native Ads', status: 'Planned module' },
  { id: 'push', label: 'Push / Interstitial', status: 'Planned module' },
  { id: 'messaging', label: 'WhatsApp / Telegram', status: 'Planned module' },
  { id: 'pdooh', label: 'pDOOH / Transit', status: 'Partnership module' },
  { id: 'audio', label: 'Radio / Audio', status: 'Partnership module' },
];

const channelLabels = channels.reduce((map, channel) => ({ ...map, [channel.id]: channel.label }), {});

const objectiveLabels = {
  awareness: 'Awareness and reach',
  traffic: 'Traffic and clicks',
  conversion: 'Conversions and leads',
  retention: 'Retention and re-engagement',
};

export default CreateCampaign;
