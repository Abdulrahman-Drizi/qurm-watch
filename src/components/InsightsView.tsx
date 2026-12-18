import React, { useMemo } from 'react';
import { PollutionReport, WasteCategory } from '../types';

interface InsightsViewProps {
  reports: PollutionReport[];
}

export const InsightsView: React.FC<InsightsViewProps> = ({ reports }) => {
  const analytics = useMemo(() => {
    const total = reports.length;
    const verified = reports.filter((r) => r.status === 'Verified');
    const active = reports.filter(
      (r) => !['Verified', 'Rejected', 'Duplicate'].includes(r.status)
    );
    const verificationRate = total > 0 ? Math.round((verified.length / total) * 100) : 0;

    // Average response time from actual createdAt -> verifiedAt
    const durationsHrs = verified
      .filter((r) => r.verifiedAt)
      .map((r) => {
        const start = new Date(r.createdAt).getTime();
        const end = new Date(r.verifiedAt!).getTime();
        return Math.max(0.1, (end - start) / 3600000);
      });
    const avgResponseHours =
      durationsHrs.length > 0
        ? (durationsHrs.reduce((a, b) => a + b, 0) / durationsHrs.length).toFixed(1)
        : '—';

    const byCategory = new Map<WasteCategory, number>();
    const byZone = new Map<string, number>();
    const byStatus = new Map<string, number>();

    reports.forEach((r) => {
      byCategory.set(r.category, (byCategory.get(r.category) || 0) + 1);
      byZone.set(r.zone, (byZone.get(r.zone) || 0) + 1);
      byStatus.set(r.status, (byStatus.get(r.status) || 0) + 1);
    });

    const categoryRows = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);
    const zoneRows = Array.from(byZone.entries()).sort((a, b) => b[1] - a[1]);
    const statusRows = Array.from(byStatus.entries()).sort((a, b) => b[1] - a[1]);

    return {
      total,
      verifiedCount: verified.length,
      activeCount: active.length,
      verificationRate,
      avgResponseHours,
      categoryRows,
      zoneRows,
      statusRows,
    };
  }, [reports]);

  const maxCat = Math.max(1, ...analytics.categoryRows.map(([, c]) => c));
  const maxZone = Math.max(1, ...analytics.zoneRows.map(([, c]) => c));

  return (
    <div className="insights-layout">
      <div className="insights-header">
        <div>
          <h2>Environmental Intelligence — Al Mirfa Lagoon</h2>
          <p className="muted-text">
            All metrics below are computed directly from stored case records. No synthetic carbon or
            weight estimates are fabricated.
          </p>
        </div>
      </div>

      <div className="kpi-grid-4">
        <div className="panel-card kpi-card">
          <span>Total Pollution Reports</span>
          <strong>{analytics.total}</strong>
          <small>Tracked in shared database</small>
        </div>
        <div className="panel-card kpi-card">
          <span>Verified Cleanups</span>
          <strong>{analytics.verifiedCount}</strong>
          <small>Before &amp; after evidence approved</small>
        </div>
        <div className="panel-card kpi-card">
          <span>Active &amp; Unresolved</span>
          <strong>{analytics.activeCount}</strong>
          <small>Awaiting review, crew, or verification</small>
        </div>
        <div className="panel-card kpi-card">
          <span>Verification Rate</span>
          <strong>{analytics.verificationRate}%</strong>
          <small>Avg. resolution: {analytics.avgResponseHours} hrs</small>
        </div>
      </div>

      <div className="insights-charts-grid">
        <div className="panel-card">
          <h3>Most Frequently Detected Waste Categories</h3>
          <div className="bar-chart">
            {analytics.categoryRows.map(([cat, count]) => (
              <div key={cat} className="bar-row">
                <div className="bar-label">
                  <span>{cat}</span>
                  <strong>{count}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-fill--teal"
                    style={{ width: `${(count / maxCat) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <h3>Recurring Pollution Hotspots</h3>
          <div className="bar-chart">
            {analytics.zoneRows.map(([zone, count]) => (
              <div key={zone} className="bar-row">
                <div className="bar-label">
                  <span>{zone}</span>
                  <strong>{count} cases</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-fill--amber"
                    style={{ width: `${(count / maxZone) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card full-span">
          <h3>Report Lifecycle Distribution</h3>
          <div className="status-chip-grid">
            {analytics.statusRows.map(([status, count]) => (
              <div key={status} className="status-stat-pill">
                <span>{status}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
