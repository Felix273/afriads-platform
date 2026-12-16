// src/pages/Homepage.js
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, BarChart3, CheckCircle2, FileText, Globe2, Radio, ShieldCheck, Smartphone, Truck, WalletCards, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';

const Homepage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isAdvertiser, isPublisher, isAdmin } = useAuth();
  const [selectedStudy, setSelectedStudy] = useState(null);

  const enterApp = () => {
    if (!isAuthenticated) navigate('/register');
    else if (isAdmin) navigate('/admin/ad-ops');
    else if (isPublisher) navigate('/publisher/dashboard');
    else if (isAdvertiser) navigate('/dashboard');
    else navigate('/dashboard');
  };

  const primaryCta = isAuthenticated ? 'Open workspace' : 'Open account';

  return (
    <div className="aa-home">
      <Navbar transparent />

      <main>
        <section className="aa-home-hero">
          <div className="aa-home-hero__inner">
            <div className="aa-home-hero__copy">
              <span className="aa-home-eyebrow">Kenya-first media marketplace</span>
              <h1>Make every impression <em>mean more.</em></h1>
              <p className="aa-home-hero__description">
                One connected network for brands that need measurable reach and publishers who deserve better value for their audience.
              </p>
              <div className="aa-home-hero__actions">
                <button onClick={enterApp} className="aa-home-hero__primary">
                  {primaryCta} <ArrowUpRight className="h-4 w-4" />
                </button>
                <a href="#workflow" className="aa-home-hero__secondary">
                  See how it works <span aria-hidden="true">→</span>
                </a>
              </div>
              <div className="aa-home-hero__trust">
                <span className="aa-home-hero__trust-mark" aria-hidden="true">
                  <span>A</span><span>P</span><span>↗</span>
                </span>
                <span>Built for the people moving East Africa forward</span>
              </div>
            </div>

            <div className="aa-home-hero__visual" aria-label="AfriAds campaign performance preview">
              <div className="aa-signal-orbit"><span className="aa-signal-dot" /></div>
              <div className="aa-dashboard-card">
                <div className="aa-dashboard-card__top">
                  <div className="aa-dashboard-card__brand">
                    <span className="aa-dashboard-card__brand-mark">A</span>
                    Campaign overview
                  </div>
                  <span className="aa-live-status">DELIVERY LIVE</span>
                </div>
                <div className="aa-dashboard-card__body">
                  <div className="aa-dashboard-card__heading">
                    <div>
                      <p>Total impressions</p>
                      <strong>1,284,390</strong>
                    </div>
                    <span className="aa-dashboard-card__change">↗ 18.6%</span>
                  </div>
                  <div className="aa-dashboard-card__chart">
                    <svg viewBox="0 0 480 162" preserveAspectRatio="none" aria-hidden="true">
                      <defs>
                        <linearGradient id="campaign-area" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#9ccf58" stopOpacity=".34" />
                          <stop offset="100%" stopColor="#9ccf58" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path d="M0 126 C28 115 37 121 62 105 S100 103 122 90 155 102 178 79 208 84 232 67 266 71 290 49 323 66 348 42 378 50 402 27 440 38 480 10 V162 H0Z" fill="url(#campaign-area)" />
                      <path d="M0 126 C28 115 37 121 62 105 S100 103 122 90 155 102 178 79 208 84 232 67 266 71 290 49 323 66 348 42 378 50 402 27 440 38 480 10" fill="none" stroke="#548b41" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                      <circle cx="402" cy="27" r="5" fill="#c9ef5b" stroke="#fff" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                    </svg>
                  </div>
                  <div className="aa-dashboard-card__metrics">
                    <div className="aa-dashboard-card__metric"><p>Clicks</p><strong>24,810</strong></div>
                    <div className="aa-dashboard-card__metric"><p>CTR</p><strong>2.14%</strong></div>
                    <div className="aa-dashboard-card__metric"><p>Market</p><strong>Nairobi</strong></div>
                  </div>
                  <div className="aa-dashboard-card__foot">
                    <WalletCards className="h-4 w-4" />
                    Wallet-funded delivery
                    <strong>M-Pesa ready</strong>
                  </div>
                </div>
              </div>
              <div className="aa-float-note aa-float-note--top">
                <span className="aa-float-note__icon"><Globe2 className="h-4 w-4" /></span>
                <span><small>Verified network</small><strong>Publisher quality checked</strong></span>
              </div>
              <div className="aa-float-note aa-float-note--bottom">
                <span className="aa-float-note__icon"><BarChart3 className="h-4 w-4" /></span>
                <span><small>Performance signal</small><strong>Results in real time</strong></span>
              </div>
            </div>
          </div>
        </section>

        <div className="aa-home-strip" aria-label="AfriAds platform capabilities">
          <div className="aa-home-strip__item"><strong>One network</strong><span>Brands and publishers, connected</span></div>
          <div className="aa-home-strip__item"><strong>Local by design</strong><span>Built around East African markets</span></div>
          <div className="aa-home-strip__item"><strong>Clear controls</strong><span>Review, approve, and measure</span></div>
          <div className="aa-home-strip__item"><strong>Money in motion</strong><span>Local funding and payouts</span></div>
        </div>

        <section id="network" className="aa-home-network">
          <div className="aa-home-container">
            <div className="aa-home-section-heading aa-home-network__heading">
              <div>
                <span className="aa-home-section-label"><span>01</span> The network</span>
                <h2>One marketplace.<br /><em>More meaningful</em> media.</h2>
              </div>
              <p>AfriAds brings the people, inventory, and controls behind digital advertising into one connected place.</p>
            </div>

            <div className="aa-home-network__grid">
              {features.map(({ icon: Icon, title, description }, index) => (
                <article key={title} className="aa-network-feature">
                  <div className="aa-network-feature__top">
                    <span className="aa-network-feature__number">0{index + 1}</span>
                    <span className="aa-network-feature__icon"><Icon className="h-5 w-5" strokeWidth={1.7} /></span>
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="formats" className="aa-home-formats">
          <div className="aa-home-container aa-home-formats__layout">
            <div className="aa-home-formats__intro">
              <span className="aa-home-section-label"><span>02</span> Inventory, with intent</span>
              <h2>Start with what works.<br /><em>Grow into what’s next.</em></h2>
              <p>See what is available now and what is on the roadmap—without confusing planned formats for live inventory.</p>
              <div className="aa-home-formats__legend">
                <span><i className="is-live" /> Available now</span>
                <span><i /> In development</span>
              </div>
            </div>
            <div className="aa-format-list">
              {formats.map(({ icon: Icon, title, status, copy }, index) => (
                <article key={title} className="aa-format-row">
                  <span className="aa-format-row__index">0{index + 1}</span>
                  <span className="aa-format-row__icon"><Icon className="h-5 w-5" strokeWidth={1.7} /></span>
                  <div className="aa-format-row__copy">
                    <div className="aa-format-row__title">
                      <h3>{title}</h3>
                      <span className={status === 'Live' ? 'is-live' : ''}>{status === 'Live' ? 'Available' : 'On the roadmap'}</span>
                    </div>
                    <p>{copy}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="proof" className="aa-home-blueprints">
          <div className="aa-home-container">
            <div className="aa-home-section-heading aa-home-blueprints__heading">
              <div>
                <span className="aa-home-section-label"><span>03</span> Campaign blueprints</span>
                <h2>Good campaigns begin<br />with a <em>clear signal.</em></h2>
              </div>
              <p>Explore illustrative planning concepts for different goals and audiences. These are examples, not reported client results.</p>
            </div>

            <div className="aa-blueprint-grid">
              {caseStudies.map((study, index) => (
                <article key={study.title} className={`aa-blueprint aa-blueprint--${index + 1}`}>
                  <div className="aa-blueprint__art">
                    <span className="aa-blueprint__index">CONCEPT 0{index + 1}</span>
                    <span className="aa-blueprint__channel"><study.icon className="h-3.5 w-3.5" />{study.channel}</span>
                    <div className={`aa-blueprint__graphic aa-blueprint__graphic--${study.art.shape || (study.art.device ? 'device' : 'bars')}`} aria-hidden="true">
                      {study.art.device ? (
                        <div className="aa-blueprint__device"><span /><i /><i /><i /></div>
                      ) : (
                        <div className="aa-blueprint__bars">{[38, 63, 47, 78, 56, 92].map((height) => <i key={height} style={{ height: `${height}%` }} />)}</div>
                      )}
                      <span className="aa-blueprint__orb" />
                      <span className="aa-blueprint__orb aa-blueprint__orb--small" />
                    </div>
                    <div className="aa-blueprint__art-foot">
                      <span>{study.art.label}</span>
                      <span>{study.stage} / PLANNING</span>
                    </div>
                  </div>
                  <div className="aa-blueprint__body">
                    <h3>{study.title}</h3>
                    <p>{study.copy}</p>
                    <div className="aa-blueprint__tags">
                      {study.stack.map((item) => <span key={item}>{item}</span>)}
                    </div>
                    <button type="button" onClick={() => setSelectedStudy(study)}>
                      Explore the blueprint <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {selectedStudy && (
          <div className="aa-blueprint-modal__backdrop" role="presentation" onClick={() => setSelectedStudy(null)}>
            <div className="aa-blueprint-modal" role="dialog" aria-modal="true" aria-labelledby="blueprint-title" onClick={(event) => event.stopPropagation()}>
              <div className="aa-blueprint-modal__header">
                <div>
                  <span className="aa-home-section-label"><span>PLANNING CONCEPT</span> {selectedStudy.channel}</span>
                  <h3 id="blueprint-title">{selectedStudy.title}</h3>
                </div>
                <button type="button" onClick={() => setSelectedStudy(null)} className="aa-blueprint-modal__close" aria-label="Close campaign blueprint">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="aa-blueprint-modal__body">
                <div className="aa-blueprint-modal__summary">
                  <selectedStudy.icon className="h-6 w-6" />
                  <span>{selectedStudy.art.label}</span>
                  <p>{selectedStudy.copy}</p>
                  <small>Illustrative planning concept · not reported campaign performance</small>
                </div>
                <div className="aa-blueprint-modal__plan">
                  <h4>Planning considerations</h4>
                  <div>
                    {selectedStudy.playbook.map(([label, value]) => (
                      <div key={label}>
                        <span>{label}</span>
                        <p>{value}</p>
                      </div>
                    ))}
                  </div>
                  <button onClick={enterApp} className="aa-home-hero__primary">
                    {isAuthenticated ? 'Open workspace' : 'Create your workspace'} <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <section id="workflow" className="aa-home-workflow">
          <div className="aa-home-container">
            <div className="aa-home-section-heading aa-home-workflow__heading">
              <div>
                <span className="aa-home-section-label"><span>04</span> A clearer way through</span>
                <h2>From first brief<br />to <em>measured delivery.</em></h2>
              </div>
              <p>Every step stays visible, so teams know what is ready, what needs review, and what is moving.</p>
            </div>
            <div className="aa-workflow">
              {steps.map(([title, detail], index) => (
                <article key={title} className="aa-workflow__step">
                  <span className="aa-workflow__number">0{index + 1}</span>
                  <span className="aa-workflow__line" />
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="trust" className="aa-home-trust">
          <div className="aa-home-container aa-home-trust__layout">
            <div className="aa-home-trust__intro">
              <span className="aa-home-section-label"><span>05</span> Trust is built in</span>
              <h2>Good media needs<br /><em>good guardrails.</em></h2>
              <p>Approval, safety, and payment steps are part of the platform—not an afterthought.</p>
              <div className="aa-home-trust__payments">
                <span>Local payment rails</span>
                <strong>M-Pesa</strong><i /> <strong>Cards</strong><i /> <strong>Bank transfer</strong>
              </div>
            </div>
            <div className="aa-trust-list">
              {trust.map(([title, copy], index) => (
                <article key={title} className="aa-trust-item">
                  <span>0{index + 1}</span>
                  <div><h3>{title}</h3><p>{copy}</p></div>
                  <CheckCircle2 className="h-5 w-5" />
                </article>
              ))}
              <div className="aa-trust-note">
                <ShieldCheck className="h-5 w-5" />
                <p>Clear status at every stage—from submitted to approved to live.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="aa-home-cta">
          <div className="aa-home-cta__orb" aria-hidden="true" />
          <div className="aa-home-container aa-home-cta__inner">
            <span className="aa-home-section-label"><span>06</span> Your next move</span>
            <h2>Bring your audience.<br />Let’s <em>make it count.</em></h2>
            <div className="aa-home-cta__bottom">
              <p>Build a smarter media plan with the people and inventory that move this region.</p>
              <button onClick={enterApp} className="aa-home-hero__primary">
                {primaryCta} <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        <footer className="aa-home-footer">
          <div className="aa-home-container aa-home-footer__inner">
            <Link to="/" className="aa-brand" aria-label="AfriAds home">
              <span className="aa-brand__mark">A</span>
              <span className="aa-brand__name">afriads<span>.</span></span>
            </Link>
            <p>Media that moves with East Africa.</p>
            <span>© {new Date().getFullYear()} AfriAds Network</span>
          </div>
        </footer>
      </main>
    </div>
  );
};

const features = [
  { icon: Globe2, title: 'Verified supply', description: 'Publishers submit websites and zones for approval before inventory is sold.' },
  { icon: Smartphone, title: 'M-Pesa funding', description: 'Advertisers can validate the wallet flow in sandbox before going live.' },
  { icon: ShieldCheck, title: 'Moderation', description: 'Creatives, websites, and suspicious traffic have real operator controls.' },
  { icon: BarChart3, title: 'Reporting', description: 'Delivery, spend, clicks, and CTR stay visible in practical dashboards.' },
];

const formats = [
  { icon: BarChart3, title: 'Display Ads', status: 'Live', copy: 'Standard banners and placements across approved publisher sites.' },
  { icon: Smartphone, title: 'Push and Interstitial', status: 'Planned', copy: 'Mobile-first engagement formats for high-intent campaign moments.' },
  { icon: Globe2, title: 'Native Ads', status: 'Planned', copy: 'Content-led placements designed to sit naturally inside publisher environments.' },
  { icon: Radio, title: 'Radio and Audio', status: 'Planned', copy: 'A future lane for regional reach when inventory partnerships are ready.' },
  { icon: Truck, title: 'Transit and pDOOH', status: 'Planned', copy: 'A roadmap lane for matatu, outdoor, and place-based media buying.' },
  { icon: FileText, title: 'Messaging Ads', status: 'Planned', copy: 'WhatsApp, Telegram, and SMS-style campaign workflows as the platform matures.' },
];

const caseStudies = [
  {
    channel: 'Awareness',
    icon: Radio,
    title: 'Electric mobility launch in Nairobi',
    copy: 'A sample media plan for introducing a new mobility service to commuters and city-focused audiences.',
    stage: 'Launch',
    stack: ['Display', 'Geo focus', 'Daily pacing'],
    playbook: [
      ['Audience signal', 'Urban commuters, mobility readers, and high-frequency local news inventory.'],
      ['Media mix', 'Verified display placements with daily pacing and creative approval before activation.'],
      ['Control layer', 'Publisher review, fraud blocklist monitoring, and wallet-funded spend control.'],
    ],
    art: { bg: 'bg-[#3910a8]', label: 'Electric mobility', shape: 'route' },
  },
  {
    channel: 'Performance',
    icon: WalletCards,
    title: 'Fintech adoption for mobile-first audiences',
    copy: 'A sample campaign approach for explaining a digital wallet and reaching finance-minded audiences.',
    stage: 'Scale',
    stack: ['Fintech', 'Mobile', 'CPC'],
    playbook: [
      ['Audience signal', 'Mobile-first users on publisher categories where finance and utility content over-index.'],
      ['Media mix', 'Display now, with messaging and push as planned expansion modules for retargeting.'],
      ['Control layer', 'M-Pesa wallet funding, daily performance reporting, and creative compliance checks.'],
    ],
    art: { bg: 'bg-[#0abf83]', label: 'Wallet adoption', device: true },
  },
  {
    channel: 'Ticketing',
    icon: Smartphone,
    title: 'Event discovery for mobile audiences',
    copy: 'A sample media plan for a ticketing service looking to reach people exploring events and cinema.',
    stage: 'Intent',
    stack: ['Mobile', 'Events', 'Retargeting'],
    playbook: [
      ['Audience signal', 'Entertainment, events, campus, lifestyle, and city-guide publisher environments.'],
      ['Media mix', 'Mobile display placements with creative variants for events, cinema, and transport contexts.'],
      ['Control layer', 'Moderated creatives, live CTR tracking, and campaign-level spend caps.'],
    ],
    art: { bg: 'bg-[#cfefff]', label: 'Mobile ticketing', device: true },
  },
  {
    channel: 'Weather trigger',
    icon: ShieldCheck,
    title: 'Weather-aware retail promotion',
    copy: 'A sample planning concept for matching retail messages to location and seasonal context.',
    stage: 'Signal',
    stack: ['Weather', 'Retail', 'Regions'],
    playbook: [
      ['Audience signal', 'Regional inventory grouped around weather-sensitive demand moments.'],
      ['Media mix', 'Display placements supported by planned contextual triggers as the platform matures.'],
      ['Control layer', 'Market-level pacing, approved publishers, and creative rotation by condition.'],
    ],
    art: { bg: 'bg-[#26302c]', label: 'Weather signal', shape: 'bars' },
  },
  {
    channel: 'B2B scale',
    icon: Globe2,
    title: 'Trade and procurement audiences',
    copy: 'A sample B2B plan for reaching readers around trade, logistics, business, and procurement.',
    stage: 'B2B',
    stack: ['Procurement', 'Niche supply', 'CPM'],
    playbook: [
      ['Audience signal', 'Business, trade, logistics, finance, and procurement-adjacent inventory clusters.'],
      ['Media mix', 'High-reach CPM buys across verified publisher supply and planned B2B native placements.'],
      ['Control layer', 'Frequency discipline, budget pacing, and transparent end-of-campaign reporting.'],
    ],
    art: { bg: 'bg-[#3f3328]', label: 'B2B audience', shape: 'bars' },
  },
  {
    channel: 'Messaging',
    icon: FileText,
    title: 'SME finance engagement',
    copy: 'A sample outreach concept for small businesses interested in financial tools and services.',
    stage: 'Engage',
    stack: ['Messaging', 'SME', 'Leads'],
    playbook: [
      ['Audience signal', 'SME owners, finance readers, and community-led channels prepared for messaging inventory.'],
      ['Media mix', 'Display today, with Telegram and WhatsApp-style workflows represented as planned modules.'],
      ['Control layer', 'Lead-intent reporting, creative approvals, and auditable campaign funding.'],
    ],
    art: { bg: 'bg-[#08b883]', label: 'SME finance', device: true },
  },
];

const steps = [
  ['Plan', 'Set your campaign goal, audience, and budget before you buy.'],
  ['Fund', 'Add campaign funds through the available wallet payment flow.'],
  ['Review', 'Submit creative for review before it appears in live placements.'],
  ['Measure', 'Follow delivery and engagement, then refine your next move.'],
];

const trust = [
  ['Supply review', 'Publisher websites move through approval before inventory is sold.'],
  ['Creative moderation', 'Campaign assets can be checked before they reach live placements.'],
  ['Fraud controls', 'Suspicious traffic can be tracked, blocked, and reviewed by operators.'],
];

export default Homepage;
