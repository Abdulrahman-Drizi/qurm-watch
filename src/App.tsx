import React, { useEffect, useMemo, useState } from 'react';
import { CaseDrawer } from './components/CaseDrawer';
import { InsightsView } from './components/InsightsView';
import { LagoonMap } from './components/LagoonMap';
import { OperationsView } from './components/OperationsView';
import { ReportWizard } from './components/ReportWizard';
import { SampleWalkthrough } from './components/SampleWalkthrough';
import { TRANSLATIONS } from './i18n';
import {
  appendTimeline,
  localReports, remoteReports, syncReport,
  saveReportsLocal,
} from './storage';
import {
  Language,
  NavTab,
  PollutionReport,
  ReportStatus,
  Role,
  Severity,
  WasteCategory,
} from './types';

const Simulation = React.lazy(() => import('./simulation/Simulation'));
const MAIN_TABS: NavTab[] = ['simulation', 'report', 'map', 'operations'];
const MORE_TABS: NavTab[] = ['overview', 'insights', 'evidence'];
const ROLES: Role[] = ['visitor', 'caretaker', 'crew', 'authority'];

export function App() {
  const [tab, setTab] = useState<NavTab>('simulation');
  const [role, setRole] = useState<Role>('visitor');
  const [lang, setLang] = useState<Language>('en');
  const [reports, setReports] = useState<PollutionReport[]>(localReports);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [syncStatus, setSyncStatus] = useState('Connecting to live sync');
  const latest = React.useRef(reports);
  latest.current = reports;

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [opsFocusId, setOpsFocusId] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [showWalkthrough, setShowWalkthrough] = useState(false);

  // Live Map filters
  const [filterCategory, setFilterCategory] = useState<WasteCategory | 'All'>('All');
  const [filterSeverity, setFilterSeverity] = useState<Severity | 'All'>('All');
  const [filterStatus, setFilterStatus] = useState<ReportStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();
    const poll = async () => {
      try {
        const remote = await remoteReports();
        if (!mounted) return;
        setBackendAvailable(true);
        const merged = new Map(remote.map(report => [report.id,report]));
        for (const local of latest.current) {
          const other = merged.get(local.id);
          if (!other || local.updatedAt > other.updatedAt)
            merged.set(local.id, await syncReport(local, !!other));
        }
        if (!mounted) return;
        let pending = false;
        for (const local of latest.current) {
          const server = merged.get(local.id);
          if (!server || local.updatedAt > server.updatedAt) { merged.set(local.id,local); pending = true; }
        }
        const next = Array.from(merged.values());
        setReports(next);
        saveReportsLocal(next);
        setSyncStatus(pending ? 'This device only' : 'Live, synced');
      } catch {
        if (!mounted) return;
        setBackendAvailable(false);
        setSyncStatus(Date.now()-started < 90000 ? 'Connecting to live sync' : 'This device only');
      }
      if (mounted) timer = setTimeout(poll, 4000);
    };
    poll();
    return () => { mounted = false; clearTimeout(timer); };
  }, []);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (filterCategory !== 'All' && r.category !== filterCategory) return false;
      const effSev = r.priorityOverride || r.severity;
      if (filterSeverity !== 'All' && effSev !== filterSeverity) return false;
      if (filterStatus !== 'All' && r.status !== filterStatus) return false;
      if (
        searchQuery.trim() &&
        !`${r.id} ${r.title} ${r.zone} ${r.category}`
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [reports, filterCategory, filterSeverity, filterStatus, searchQuery]);

  const selectedReport = useMemo(
    () => reports.find((r) => r.id === selectedReportId) || null,
    [reports, selectedReportId]
  );

  const handleCreateReport = (newReport: PollutionReport) => {
    setReports((prev) => {
      const next = [newReport, ...prev];
      saveReportsLocal(next);
      return next;
    });
    setSyncStatus('This device only');
  };

  const handleUpdateReport = (
    updated: PollutionReport,
    _patch: Partial<PollutionReport>
  ) => {
    setReports((prev) => {
      const next = prev.map((r) => (r.id === updated.id ? updated : r));
      saveReportsLocal(next);
      return next;
    });
    setSyncStatus('This device only');
  };

  const verifiedCount = reports.filter((r) => r.status === 'Verified').length;
  const activeCount = reports.filter(
    (r) => !['Verified', 'Rejected', 'Duplicate'].includes(r.status)
  ).length;

  return (
    <div className={tab === 'simulation' ? 'app-shell app-shell--simulation' : 'app-shell'}>
      <header className="topbar">
        <div className="topbar__brand" onClick={() => setTab('simulation')}>
          <div className="brand-mark" aria-hidden="true">
            🌿
          </div>
          <div>
            <div className="brand-title-row">
              <strong>{t.brand}</strong>
              <span className="hackathon-chip">{t.hackathonBadge}</span>
            </div>
            <span className="brand-sub">{syncStatus}</span>
          </div>
        </div>

        <nav className="main-nav" aria-label="Primary navigation">
          {[...MAIN_TABS, ...(showMore || MORE_TABS.includes(tab) ? MORE_TABS : [])].map((key) => (
            <button
              key={key}
              type="button"
              className={`nav-link ${tab === key ? 'is-active' : ''}`}
              onClick={() => { setTab(key); setShowMore(false); }}
            >
              {t.nav[key]}
            </button>
          ))}
          {!MORE_TABS.includes(tab) && (
            <button
              type="button"
              className="nav-link nav-more"
              aria-expanded={showMore}
              onClick={() => setShowMore((open) => !open)}
            >
              {showMore ? t.less : t.more}
            </button>
          )}
        </nav>

        <div className="topbar__actions">
          <select
            className="role-select"
            aria-label="Active prototype role"
            value={role}
            onChange={(e) => {
              const nextRole = e.target.value as Role;
              setRole(nextRole);
              if (nextRole === 'caretaker' || nextRole === 'crew') setTab('operations');
              if (nextRole === 'authority') setTab('insights');
            }}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t.roles[r]}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="lang-btn"
            onClick={() => setLang((l) => (l === 'en' ? 'ar' : 'en'))}
          >
            {lang === 'en' ? 'AR' : 'EN'}
          </button>
        </div>
      </header>

      <main className="main-content">
        <SampleWalkthrough
          open={showWalkthrough}
          onClose={() => setShowWalkthrough(false)}
          onNavigate={(nextTab, nextRole) => {
            if (nextRole) setRole(nextRole);
            setTab(nextTab);
          }}
        />

        {tab === 'overview' && (
          <div className="overview-layout">
            <div className="panel-card" style={{ padding: 14 }}>
              <div className="section-label-row" style={{ marginBottom: 10 }}>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setTab('report')}
                  >
                    + Report Trash
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowWalkthrough((v) => !v)}
                  >
                    Demo Guide
                  </button>
                </div>
                <div className="btn-row" style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                  <span><strong>{reports.length}</strong> Reports (includes illustrative cases)</span>
                  <span>·</span>
                  <span style={{ whiteSpace: 'nowrap' }}><strong>{activeCount}</strong> Active</span>
                  <span>·</span>
                  <span style={{ whiteSpace: 'nowrap' }}><strong>{verifiedCount}</strong> Verified</span>
                </div>
              </div>
              <div style={{ height: 'calc(100vh - 190px)', minHeight: 420, borderRadius: 12, overflow: 'hidden' }}>
                <LagoonMap
                  reports={reports}
                  selectedId={selectedReportId}
                  onSelectReport={(r) => setSelectedReportId(r.id)}
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'map' && (
          <div className="live-map-layout">
            <div className="panel-card map-sidebar">
              <div className="section-label-row">
                <h3>Al Mirfa Lagoon Cases</h3>
                <span className="mono-chip">{filteredReports.length} shown</span>
              </div>

              <input
                type="search"
                className="search-input"
                placeholder="Search ID, zone, debris…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <div className="filter-row">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value as any)}
                >
                  <option value="All">All Waste Types</option>
                  <option value="Fishing Net">Fishing Net</option>
                  <option value="Ropes & Lines">Ropes &amp; Lines</option>
                  <option value="Plastic Bags">Plastic Bags</option>
                  <option value="Plastic Bottles">Plastic Bottles</option>
                  <option value="Metal & Solid Waste">Metal &amp; Solid Waste</option>
                </select>

                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value as any)}
                >
                  <option value="All">All Severities</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Reported">Reported</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Awaiting Verification">Awaiting Verification</option>
                  <option value="Verified">Verified</option>
                  <option value="Inaccessible">Inaccessible</option>
                </select>
              </div>

              <div className="sidebar-report-list">
                {filteredReports.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`queue-item ${selectedReportId === r.id ? 'is-selected' : ''}`}
                    onClick={() => setSelectedReportId(r.id)}
                  >
                    <div className="queue-item__top">
                      <span className="mono-chip">{r.id}</span>
                      <span
                        className={`sev-badge sev-${(r.priorityOverride || r.severity).toLowerCase()}`}
                      >
                        {r.priorityOverride || r.severity}
                      </span>
                    </div>
                    <strong>{r.title}</strong>
                    <div className="queue-item__meta">
                      <span>{r.zone}</span>
                      <span>{r.status}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-card map-main-pane">
              <LagoonMap
                reports={filteredReports}
                selectedId={selectedReportId}
                onSelectReport={(r) => setSelectedReportId(r.id)}
                height="calc(100vh - 150px)"
              />
            </div>
          </div>
        )}

        {tab === 'report' && (
          <ReportWizard
            reports={reports}
            backendAvailable={backendAvailable}
            onSubmitReport={handleCreateReport}
            onViewOnMap={(id) => {
              setSelectedReportId(id);
              setTab('map');
            }}
          />
        )}

        {tab === 'operations' && (
          <OperationsView
            reports={reports}
            role={role}
            backendAvailable={backendAvailable}
            focusedReportId={opsFocusId}
            onUpdateReport={handleUpdateReport}
            appendTimeline={appendTimeline}
          />
        )}

        {tab === 'simulation' && (
          <React.Suspense fallback={<p className="simulation-loading" role="status">Loading the lagoon…</p>}>
            <Simulation onReport={() => setTab('report')} onCases={() => setTab('operations')} />
          </React.Suspense>
        )}
        {tab === 'evidence' && <section className="panel-card"><h2>Evidence</h2><p>Two people tried the app and sent feedback. Timed field tests: 0.</p>
          <h3>What users told us</h3><p>Both are university students, one of them at Al Ain University. They have not tried the version with these changes.</p>
          <table><thead><tr><th scope="col">What confused them</th><th scope="col">What we changed</th></tr></thead><tbody>
            <tr><td>It was not intuitive, and navigation was difficult</td><td>The menu went from seven items to four, plus More.</td></tr>
            <tr><td>The interface felt cluttered</td><td>The header and case counts take less space on phones.</td></tr>
            <tr><td>It was hard to see how the features connect to the cleanup process</td><td>Every case shows its step and the next action.</td></tr>
            <tr><td>The purpose should be explained more clearly</td><td>Not changed yet.</td></tr></tbody></table>
          <h3>Planned user test</h3><p>Time how long it takes to identify a target from a plain report and from a marked photo, pin and viewpoint. Alternate the order across matched targets. Record the role, elapsed seconds, unsuccessful attempts and any confusing steps.</p>
          <h3>Software checks</h3><p>The automated journey exercises reporting, assignment, follow-up upload and caretaker review at 1280 and 390 pixels. Model tests compare identical debris arrivals under equal search times.</p>
          <table><caption>Field test record</caption><tbody>{['Median search time with Qurm Watch','Median search time without Qurm Watch','Unsuccessful attempts'].map(row=><tr key={row}><th scope="row">{row}</th><td>Awaiting field notes</td></tr>)}</tbody></table>
          <h3>Prototype scope</h3><table><tbody><tr><th>Works today</th><td>Photo reporting, manual marks, crew assignment and caretaker review.</td></tr><tr><th>Simulated</th><td>Lagoon, tide, debris arrivals, crew search times and sample cases.</td></tr><tr><th>Not built yet</th><td>Measured tide forecasts and authenticated crew dispatch.</td></tr></tbody></table></section>}
        {tab === 'insights' && <InsightsView reports={reports} />}
      </main>

      <CaseDrawer
        report={selectedReport}
        onClose={() => setSelectedReportId(null)}
        onOpenOperations={(id) => {
          setOpsFocusId(id);
          setSelectedReportId(null);
          setRole('caretaker');
          setTab('operations');
        }}
      />
    </div>
  );
}

export default App;
