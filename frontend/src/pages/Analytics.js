// src/pages/Analytics.js
import React, { useEffect, useRef, useState } from 'react';
import { format, subDays } from 'date-fns';
import jsPDF from 'jspdf';
import { ArrowDownRight, ArrowUpRight, Download, Eye, FileText, MousePointerClick, RefreshCw, TrendingUp, WalletCards } from 'lucide-react';
import Papa from 'papaparse';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Navbar from '../components/Navbar';
import { adServeAPI, campaignAPI } from '../services/api';

const Analytics = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const refreshInterval = useRef(null);

  const [dateRange, setDateRange] = useState({
    start_date: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    end_date: format(new Date(), 'yyyy-MM-dd'),
  });
  const [compareRange, setCompareRange] = useState({
    enabled: false,
    start_date: format(subDays(new Date(), 60), 'yyyy-MM-dd'),
    end_date: format(subDays(new Date(), 31), 'yyyy-MM-dd'),
  });
  const [selectedCampaign, setSelectedCampaign] = useState('all');
  const [totals, setTotals] = useState({ impressions: 0, clicks: 0, spend: 0, ctr: 0 });
  const [compareTotals, setCompareTotals] = useState({ impressions: 0, clicks: 0, spend: 0, ctr: 0 });

  const loadData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      const campaignsResponse = await campaignAPI.getAll();
      setCampaigns(campaignsResponse.data.data.campaigns || []);

      const params = {
        start_date: dateRange.start_date,
        end_date: dateRange.end_date,
      };
      if (selectedCampaign !== 'all') params.campaign_id = selectedCampaign;

      const statsResponse = await adServeAPI.getStats(params);
      const statsData = (statsResponse.data.data || []).sort((a, b) => new Date(a.date) - new Date(b.date));
      setStats(statsData);
      setTotals(sumStats(statsData));

      if (compareRange.enabled) {
        const compareParams = {
          start_date: compareRange.start_date,
          end_date: compareRange.end_date,
        };
        if (selectedCampaign !== 'all') compareParams.campaign_id = selectedCampaign;
        const compareResponse = await adServeAPI.getStats(compareParams);
        setCompareTotals(sumStats(compareResponse.data.data || []));
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    if (autoRefresh) {
      refreshInterval.current = setInterval(() => loadData(true), 30000);
    }

    return () => {
      if (refreshInterval.current) clearInterval(refreshInterval.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange, selectedCampaign, autoRefresh, compareRange]);

  const calculateChange = (current, previous) => {
    if (!previous) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text('AfriAds Analytics Report', 20, 24);
    doc.setFontSize(11);
    doc.text(`Period: ${dateRange.start_date} to ${dateRange.end_date}`, 20, 34);
    doc.text(`Impressions: ${totals.impressions.toLocaleString()}`, 20, 52);
    doc.text(`Clicks: ${totals.clicks.toLocaleString()}`, 20, 62);
    doc.text(`CTR: ${totals.ctr.toFixed(2)}%`, 20, 72);
    doc.text(`Spend: KES ${totals.spend.toFixed(2)}`, 20, 82);
    doc.setFontSize(13);
    doc.text('Daily Performance', 20, 102);
    doc.setFontSize(9);
    let y = 114;
    stats.slice(0, 18).forEach((row) => {
      doc.text(
        `${format(new Date(row.date), 'MMM dd, yyyy')}  Impressions ${row.impressions || 0}  Clicks ${row.clicks || 0}  Spend KES ${parseFloat(row.total_cost || 0).toFixed(2)}`,
        20,
        y
      );
      y += 7;
    });
    doc.save(`afriads-analytics-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    setShowExportMenu(false);
  };

  const exportToCSV = () => {
    const csv = Papa.unparse(stats.map((row) => ({
      Date: format(new Date(row.date), 'yyyy-MM-dd'),
      Impressions: row.impressions,
      Clicks: row.clicks,
      CTR: row.ctr,
      Spend: parseFloat(row.total_cost || 0).toFixed(2),
    })));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `afriads-analytics-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportMenu(false);
  };

  const metricCards = [
    ['Impressions', totals.impressions.toLocaleString(), compareTotals.impressions, Eye, '#416f48'],
    ['Clicks', totals.clicks.toLocaleString(), compareTotals.clicks, MousePointerClick, '#b78139'],
    ['CTR', `${totals.ctr.toFixed(2)}%`, compareTotals.ctr, TrendingUp, '#2f6f4e'],
    ['Spend', `KES ${totals.spend.toFixed(2)}`, compareTotals.spend, WalletCards, '#173c2a'],
  ];
  const costPerClick = totals.clicks > 0 ? totals.spend / totals.clicks : null;
  const dailyEfficiency = stats.map((row) => ({
    ...row,
    cost_per_click: Number(row.clicks) > 0 ? Number(row.total_cost || 0) / Number(row.clicks) : 0,
  }));

  return (
    <div className="app-shell aa-analytics">
      <Navbar />

      <main className="aa-wide aa-analytics__main">
        <section className="aa-analytics__hero">
          <div className="aa-analytics__hero-top">
            <div>
              <p className="aa-analytics__eyebrow"><span /> REPORTING / PERFORMANCE</p>
              <h1>
                Campaign performance<br /><em>without the noise.</em>
              </h1>
              <p className="aa-analytics__intro">
                Review spend, delivery, click activity, and period movement across your active media buying window.
              </p>
            </div>
            <div className="aa-analytics__actions">
              <button onClick={() => setAutoRefresh(!autoRefresh)} className="aa-analytics__refresh" aria-pressed={autoRefresh}>
                <RefreshCw className={`h-4 w-4 ${autoRefresh ? 'animate-spin' : ''}`} />
                {autoRefresh ? 'Live refresh on' : 'Refresh off'}
              </button>
              <div className="aa-analytics__export">
                <button onClick={() => setShowExportMenu(!showExportMenu)} className="aa-analytics__export-button" aria-expanded={showExportMenu}>
                  <Download className="h-4 w-4" />
                  Export
                </button>
                {showExportMenu && (
                  <div className="aa-analytics__export-menu">
                    <button onClick={exportToPDF}>
                      <FileText className="h-4 w-4" />
                      PDF report
                    </button>
                    <button onClick={exportToCSV}>
                      <FileText className="h-4 w-4" />
                      CSV data
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="aa-analytics__filters">
            <div className="aa-analytics__filter-fields">
              <Field label="Campaign">
                <select aria-label="Campaign" value={selectedCampaign} onChange={(event) => setSelectedCampaign(event.target.value)} className="form-input">
                  <option value="all">All campaigns</option>
                  {campaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Start date">
                <input aria-label="Start date" type="date" value={dateRange.start_date} onChange={(event) => setDateRange({ ...dateRange, start_date: event.target.value })} className="form-input" />
              </Field>
              <Field label="End date">
                <input aria-label="End date" type="date" value={dateRange.end_date} onChange={(event) => setDateRange({ ...dateRange, end_date: event.target.value })} className="form-input" />
              </Field>
            </div>
            <div className="aa-analytics__compare">
              <label>
                <span>Compare previous period</span>
                <input
                  type="checkbox"
                  checked={compareRange.enabled}
                  onChange={() => setCompareRange({ ...compareRange, enabled: !compareRange.enabled })}
                  aria-label="Compare previous period"
                />
              </label>
              {compareRange.enabled && (
                <div className="aa-analytics__compare-dates">
                  <Field label="Compare start">
                    <input aria-label="Compare start date" type="date" value={compareRange.start_date} onChange={(event) => setCompareRange({ ...compareRange, start_date: event.target.value })} className="form-input" />
                  </Field>
                  <Field label="Compare end">
                    <input aria-label="Compare end date" type="date" value={compareRange.end_date} onChange={(event) => setCompareRange({ ...compareRange, end_date: event.target.value })} className="form-input" />
                  </Field>
                </div>
              )}
            </div>
          </div>
        </section>

        {loading ? (
          <div className="aa-analytics__loading" role="status">Gathering your campaign signals...</div>
        ) : (
          <>
            <div className="aa-analytics__metrics">
              {metricCards.map(([label, value, previous, Icon, color]) => {
                const rawCurrent = label === 'CTR' ? totals.ctr : label === 'Spend' ? totals.spend : Number(String(value).replace(/,/g, ''));
                const movement = compareRange.enabled ? calculateChange(rawCurrent, previous) : null;
                return (
                  <div key={label} className="aa-analytics__metric">
                    <p>
                      <Icon className="h-4 w-4" style={{ color }} />
                      {label}
                    </p>
                    <strong>{value}</strong>
                    {movement !== null && (
                      <span className={`aa-analytics__movement ${movement >= 0 ? 'is-positive' : 'is-negative'}`}>
                        {movement >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                        {previous === 0 && rawCurrent > 0 ? 'New activity' : `${movement >= 0 ? '+' : ''}${movement.toFixed(1)}% vs previous`}
                      </span>
                    )}
                  </div>
                );
              })}
              <div className="aa-analytics__metric aa-analytics__metric--efficiency">
                <p><TrendingUp className="h-4 w-4" /> Cost per click</p>
                <strong>{costPerClick === null ? '—' : `KES ${costPerClick.toFixed(2)}`}</strong>
                <span className="aa-analytics__metric-caption">{costPerClick === null ? 'No clicks in this period' : 'Average spend per click'}</span>
              </div>
            </div>

            <div className="aa-analytics__primary-grid">
              <section className="aa-analytics__chart-card aa-analytics__chart-card--delivery">
                <div className="aa-analytics__chart-heading">
                  <div>
                    <p className="aa-analytics__eyebrow"><span /> DAILY TREND</p>
                    <h2>Delivery and engagement</h2>
                  </div>
                  <div className="aa-analytics__legend">
                    <span><i className="is-impressions" /> Impressions</span>
                    <span><i className="is-clicks" /> Clicks</span>
                  </div>
                </div>
                {stats.length === 0 ? (
                  <ChartEmpty />
                ) : <div className="aa-analytics__chart">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={stats}>
                      <CartesianGrid stroke="#e9eee7" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={shortDate} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#858e82' }} />
                      <YAxis yAxisId="impressions" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#858e82' }} width={48} />
                      <YAxis yAxisId="clicks" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#858e82' }} width={42} />
                      <Tooltip content={<ChartTooltip />} />
                      <Area yAxisId="impressions" type="monotone" dataKey="impressions" stroke="#267b50" fill="#dceadc" fillOpacity={0.75} strokeWidth={2.5} name="Impressions" />
                      <Area yAxisId="clicks" type="monotone" dataKey="clicks" stroke="#c28a43" fill="#f3e7d4" fillOpacity={0.55} strokeWidth={2} name="Clicks" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>}
              </section>

              <section className="aa-analytics__notes-card">
                <p className="aa-analytics__eyebrow"><span /> OPERATIONS NOTES</p>
                <h2>What to watch</h2>
                <div className="aa-analytics__notes">
                  {buildNotes(totals, stats).map((note) => (
                    <div key={note.title}>
                      <strong>{note.title}</strong>
                      <p>{note.copy}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="aa-analytics__secondary-grid">
              <ChartCard title="Click-through rate" subtitle="CTR BY DAY" dataKey="ctr" name="CTR %" data={stats} color="#2f6f4e" suffix="%" />
              <ChartCard title="Spend over time" subtitle="DAILY SPEND" dataKey="total_cost" name="Spend KES" data={stats} color="#173c2a" prefix="KES " />
              <ChartCard title="Cost per click" subtitle="EFFICIENCY" dataKey="cost_per_click" name="Cost per click" data={dailyEfficiency.filter((row) => Number(row.clicks) > 0)} color="#b78139" prefix="KES " />
            </div>
          </>
        )}
      </main>
    </div>
  );
};

const sumStats = (rows) => {
  const impressions = rows.reduce((sum, row) => sum + parseInt(row.impressions || 0, 10), 0);
  const clicks = rows.reduce((sum, row) => sum + parseInt(row.clicks || 0, 10), 0);
  const spend = rows.reduce((sum, row) => sum + parseFloat(row.total_cost || 0), 0);
  return {
    impressions,
    clicks,
    spend,
    ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
  };
};

const shortDate = (date) => format(new Date(date), 'MMM dd');

const Field = ({ label, children }) => (
  <label className="block">
    <span className="form-label">{label}</span>
    <span className="mt-2 block">{children}</span>
  </label>
);

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="aa-analytics__tooltip">
      <p>{format(new Date(label), 'MMM dd, yyyy')}</p>
      {payload.map((entry) => (
        <span key={entry.name}>
          <span>{entry.name}</span>
          <strong>
            {entry.name.includes('CTR')
              ? `${Number(entry.value || 0).toFixed(2)}%`
              : entry.name.includes('Spend') || entry.name.includes('Cost')
                ? `KES ${Number(entry.value || 0).toFixed(2)}`
                : Number(entry.value || 0).toLocaleString()}
          </strong>
        </span>
      ))}
    </div>
  );
};

const ChartCard = ({ title, subtitle, data, dataKey, name, color, prefix = '', suffix = '' }) => (
  <section className="aa-analytics__chart-card">
    <div className="aa-analytics__chart-heading">
      <div>
        <p className="aa-analytics__eyebrow"><span /> {subtitle}</p>
        <h2>{title}</h2>
      </div>
    </div>
    {data.length === 0 ? <ChartEmpty /> : (
      <div className="aa-analytics__small-chart">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
          <BarChart data={data}>
            <CartesianGrid stroke="#e9eee7" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#858e82' }} />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#858e82' }}
              width={prefix ? 58 : 42}
              tickFormatter={(value) => `${prefix}${Number(value).toLocaleString()}${suffix}`}
            />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey={dataKey} name={name} fill={color} radius={[5, 5, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    )}
  </section>
);

const ChartEmpty = () => (
  <div className="aa-analytics__chart-empty">
    <span><TrendingUp className="h-5 w-5" /></span>
    <strong>No activity in this period</strong>
    <small>Chart data will appear here once campaign delivery is recorded.</small>
  </div>
);

const buildNotes = (totals, rows) => {
  const notes = [];
  if (totals.impressions === 0) {
    notes.push({
      title: 'No delivery recorded',
      copy: 'There is no impression activity in this date range. Confirm the campaign is approved, funded, and active.',
    });
  } else if (totals.ctr < 1) {
    notes.push({
      title: 'CTR below 1%',
      copy: 'Review creative clarity, placement quality, and bid competitiveness before adding more budget.',
    });
  } else {
    notes.push({
      title: 'CTR is holding',
      copy: 'Engagement is within a usable range. Scale carefully while watching spend per click.',
    });
  }

  const recent = rows.slice(-7).reduce((sum, row) => sum + parseInt(row.impressions || 0, 10), 0);
  notes.push({
    title: 'Recent delivery',
    copy: `${recent.toLocaleString()} impressions across the latest ${Math.min(rows.length, 7)} recorded day${Math.min(rows.length, 7) === 1 ? '' : 's'} in this range.`,
  });

  notes.push({
    title: 'Spend discipline',
    copy: totals.clicks > 0
      ? `Current cost per click is KES ${(totals.spend / totals.clicks).toFixed(2)}.`
      : 'No clicks are recorded yet, so cost per click cannot be calculated.',
  });
  return notes;
};

export default Analytics;
