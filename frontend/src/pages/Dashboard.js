// src/pages/Dashboard.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CreditCard,
  Eye,
  MousePointerClick,
  Plus,
  RadioTower,
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  CircleDashed,
  Compass,
  Layers3,
  Smartphone,
  Wallet,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { campaignAPI } from '../services/api';

const money = (value) => `KES ${Number(value || 0).toFixed(2)}`;

const Dashboard = () => {
  const { user, isAdvertiser, isPublisher, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState({
    totalCampaigns: 0,
    activeCampaigns: 0,
    totalSpent: 0,
    totalImpressions: 0,
    totalClicks: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadCampaigns = async () => {
    try {
      const response = await campaignAPI.getAll({ limit: 5 });
      const campaignsData = response.data.data.campaigns || [];
      setCampaigns(campaignsData);

      setStats({
        totalCampaigns: campaignsData.length,
        activeCampaigns: campaignsData.filter((campaign) => campaign.status === 'active').length,
        totalSpent: campaignsData.reduce((sum, campaign) => sum + parseFloat(campaign.total_spend || 0), 0),
        totalImpressions: campaignsData.reduce((sum, campaign) => sum + parseInt(campaign.total_impressions || 0, 10), 0),
        totalClicks: campaignsData.reduce((sum, campaign) => sum + parseInt(campaign.total_clicks || 0, 10), 0),
      });
    } catch (error) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isPublisher) {
      navigate('/publisher/dashboard');
    } else if (isAdmin) {
      navigate('/admin/ad-ops');
    } else if (isAdvertiser) {
      loadCampaigns();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPublisher, isAdmin, isAdvertiser, navigate]);

  const ctr = stats.totalImpressions > 0
    ? ((stats.totalClicks / stats.totalImpressions) * 100).toFixed(2)
    : '0.00';

  return (
    <div className="app-shell aa-advertiser">
      <Navbar />

      <main className="aa-wide aa-advertiser__main">
        <section className="aa-advertiser__overview">
          <div className="aa-advertiser__intro">
            <div className="aa-advertiser__intro-copy">
              <p className="aa-advertiser__eyebrow"><span /> ADVERTISER WORKSPACE</p>
              <h1>Make your next<br /><em>move count.</em></h1>
              <p className="aa-advertiser__welcome">
                {user?.company_name || user?.first_name
                  ? `Good to have you here, ${user?.company_name || user?.first_name}. Your campaigns, spend, and delivery—all in one place.`
                  : 'Your campaigns, spend, and delivery—all in one place.'}
              </p>
              <div className="aa-advertiser__actions">
                <button onClick={() => navigate('/campaigns/new')} className="aa-advertiser__primary">
                  <Plus className="h-4 w-4" /> Create a campaign <ArrowRight className="h-4 w-4" />
                </button>
                <button onClick={() => navigate('/analytics')} className="aa-advertiser__secondary">
                  <BarChart3 className="h-4 w-4" /> View analytics
                </button>
              </div>
            </div>
            <div className="aa-advertiser__signal" aria-hidden="true">
              <span className="aa-advertiser__signal-ring aa-advertiser__signal-ring--outer" />
              <span className="aa-advertiser__signal-ring aa-advertiser__signal-ring--inner" />
              <span className="aa-advertiser__signal-dot" />
              <span className="aa-advertiser__signal-caption">REACH<br />WITH INTENT</span>
            </div>
            <div className="aa-advertiser__metrics" aria-label="Campaign performance overview">
              {[
                { label: 'Campaigns', value: stats.totalCampaigns, icon: RadioTower },
                { label: 'Active', value: stats.activeCampaigns, icon: Activity },
                { label: 'Total spend', value: money(stats.totalSpent), icon: Wallet },
                { label: 'Impressions', value: stats.totalImpressions.toLocaleString(), icon: Eye },
                { label: 'Click-through rate', value: `${ctr}%`, icon: MousePointerClick },
              ].map(({ label, value, icon: Icon }, index) => (
                <div key={label} className={`aa-advertiser__metric ${index === 0 ? 'aa-advertiser__metric--featured' : ''}`}>
                  <span className="aa-advertiser__metric-icon"><Icon className="h-[17px] w-[17px]" /></span>
                  <span className="aa-advertiser__metric-label">{label}</span>
                  <strong>{value}</strong>
                  {index === 0 && <span className="aa-advertiser__metric-note"><ArrowDownRight className="h-3 w-3" /> your media desk</span>}
                </div>
              ))}
            </div>
          </div>

          <aside className="aa-advertiser__readiness">
            <div className="aa-advertiser__readiness-heading">
              <span className="aa-advertiser__eyebrow"><span /> BEFORE YOU LAUNCH</span>
              <span className="aa-advertiser__readiness-count"><CircleDashed className="h-4 w-4" /> 3 steps</span>
            </div>
            <h2>Ready when<br />you are.</h2>
            <p className="aa-advertiser__readiness-copy">A few things that help every campaign get off to a good start.</p>
            <div className="aa-advertiser__checklist">
              {[
                { title: 'Choose your audience', detail: 'Find the right Kenyan readers and channels.', icon: Compass },
                { title: 'Fund your campaign', detail: 'M-Pesa sandbox is ready for test payments.', icon: Wallet },
                { title: 'Prepare your creative', detail: 'Upload assets for a quick moderation review.', icon: Layers3 },
              ].map(({ title, detail, icon: Icon }, index) => (
                <div className="aa-advertiser__checklist-item" key={title}>
                  <span className="aa-advertiser__checklist-icon"><Icon className="h-4 w-4" /></span>
                  <span className="aa-advertiser__checklist-copy"><strong>{title}</strong><small>{detail}</small></span>
                  <span className="aa-advertiser__checklist-index">0{index + 1}</span>
                </div>
              ))}
            </div>
            <button onClick={() => navigate('/payments')} className="aa-advertiser__payments">
              <CreditCard className="h-4 w-4" /> Payment history <ArrowRight className="h-4 w-4" />
            </button>
          </aside>
        </section>

        <section className="aa-advertiser__campaigns">
          <div className="aa-advertiser__section-head">
            <div>
              <p className="aa-advertiser__eyebrow"><span /> YOUR MEDIA</p>
              <h2>Campaigns<span className="aa-advertiser__heading-period">.</span></h2>
              <p>Everything you’re running, at a glance.</p>
            </div>
            <button onClick={() => navigate('/campaigns/new')} className="aa-advertiser__outline-button">
              <Plus className="h-4 w-4" /> New campaign
            </button>
          </div>

          <div className="aa-advertiser__campaign-body">
            {loading ? (
              <div className="aa-advertiser__loading" role="status">Loading your campaigns...</div>
            ) : campaigns.length === 0 ? (
              <div className="aa-advertiser__empty">
                <div className="aa-advertiser__empty-art" aria-hidden="true">
                  <span className="aa-advertiser__empty-orbit" />
                  <span className="aa-advertiser__empty-core"><RadioTower className="h-7 w-7" /></span>
                  <span className="aa-advertiser__empty-spark aa-advertiser__empty-spark--one" />
                  <span className="aa-advertiser__empty-spark aa-advertiser__empty-spark--two" />
                </div>
                <div className="aa-advertiser__empty-copy">
                  <span className="aa-advertiser__empty-kicker"><BadgeCheck className="h-4 w-4" /> A fresh start</span>
                  <h3>Your next campaign<br /><em>starts here.</em></h3>
                  <p>Choose your audience, set a budget, and bring your message to the publishers who matter.</p>
                  <button onClick={() => navigate('/campaigns/new')} className="aa-advertiser__primary">
                    <Plus className="h-4 w-4" /> Build your first campaign <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="aa-advertiser__empty-aside">
                  <span>01 <i /> 03</span>
                  <small>Plan with purpose.<br />Grow with every impression.</small>
                </div>
              </div>
            ) : (
              <div className="aa-advertiser__table-wrap">
                <table className="aa-advertiser__table">
                  <thead>
                    <tr>
                      <th>Campaign</th>
                      <th>Status</th>
                      <th>Budget</th>
                      <th>Impressions</th>
                      <th>Clicks</th>
                      <th>CTR</th>
                      <th aria-label="Open campaign"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map((campaign) => {
                      const campaignCtr = campaign.total_impressions > 0
                        ? ((campaign.total_clicks / campaign.total_impressions) * 100).toFixed(2)
                        : '0.00';
                      const openCampaign = () => navigate(`/campaigns/${campaign.id}/creatives`);

                      return (
                        <tr
                          key={campaign.id}
                          onClick={openCampaign}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              openCampaign();
                            }
                          }}
                          className="aa-advertiser__campaign-row"
                          tabIndex={0}
                        >
                          <td className="aa-advertiser__campaign-name">{campaign.name}</td>
                          <td>
                            <span className={`aa-advertiser__status ${campaign.status === 'active' ? 'is-active' : ''}`}>
                              <i /> {campaign.status}
                            </span>
                          </td>
                          <td>{money(campaign.total_budget)}</td>
                          <td>{parseInt(campaign.total_impressions || 0, 10).toLocaleString()}</td>
                          <td>{parseInt(campaign.total_clicks || 0, 10).toLocaleString()}</td>
                          <td>{campaignCtr}%</td>
                          <td className="aa-advertiser__campaign-arrow"><ArrowUpRight className="h-4 w-4" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="aa-advertiser__formats">
          <div className="aa-advertiser__formats-heading">
            <div>
              <p className="aa-advertiser__eyebrow"><span /> THE NETWORK</p>
              <h2>Reach that’s <em>going places.</em></h2>
            </div>
            <span>BUILT FOR EAST AFRICA <ArrowUpRight className="h-4 w-4" /></span>
          </div>
          {[
            { label: 'Available now', title: 'Display placements', copy: 'Approved publisher inventory and creative moderation.', icon: RadioTower, status: 'LIVE' },
            { label: 'On the roadmap', title: 'Native and push', copy: 'Mobile-first formats as the network grows.', icon: Smartphone, status: 'NEXT' },
            { label: 'Growing together', title: 'pDOOH and transit', copy: 'Outdoor, matatu, and place-based media partnerships.', icon: Compass, status: 'PARTNERS' },
          ].map(({ label, title, copy, icon: Icon, status }, index) => (
            <article key={title} className="aa-advertiser__format-card">
              <div className="aa-advertiser__format-top">
                <span className="aa-advertiser__format-icon"><Icon className="h-5 w-5" /></span>
                <span className="aa-advertiser__format-index">0{index + 1}</span>
                <span className="aa-advertiser__format-status">{status}</span>
              </div>
              <p className="aa-advertiser__format-label">{label}</p>
              <h3>{title}</h3>
              <p className="aa-advertiser__format-copy">{copy}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
