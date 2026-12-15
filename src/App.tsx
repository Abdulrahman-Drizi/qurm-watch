import React, { useEffect, useMemo, useState } from 'react';
import { CaseDrawer } from './components/CaseDrawer';
import { DroneSurveyView } from './components/DroneSurveyView';
import { InsightsView } from './components/InsightsView';
import { LagoonMap } from './components/LagoonMap';
import { OperationsView } from './components/OperationsView';
import { ReportWizard } from './components/ReportWizard';
import { SampleWalkthrough } from './components/SampleWalkthrough';
import { INITIAL_REPORTS } from './data';
import { TRANSLATIONS } from './i18n';
import {
  appendTimeline,
  checkBackendHealth,
  loadReports,
  persistNewReport,
  persistReportPatch,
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

const NAV_TABS: NavTab[] = ['overview', 'map', 'report', 'operations', 'drone', 'insights'];
const ROLES: Role[] = ['visitor', 'caretaker', 'crew', 'authority'];

export function App() {
  const [tab, setTab] = useState<NavTab>('overview');
  const [role, setRole] = useState<Role>('visitor');
  const [lang, setLang] = useState<Language>('en');
  const [reports, setReports] = useState<PollutionReport[]>(INITIAL_REPORTS);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [aiMode, setAiMode] = useState<'demo' | 'live'>('demo');

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [opsFocusId, setOpsFocusId] = useState<string | null>(null);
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
    (async () => {
      const health = await checkBackendHealth();
      if (!mounted) return;
      setBackendAvailable(health.backendAvailable);
      setAiMode(health.mode);
      const loaded = await loadReports(health.backendAvailable);
      if (mounted) setReports(loaded);
    })();
    return () => {
      mounted = false;
    };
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
    persistNewReport(newReport, backendAvailable);
  };

  const handleUpdateReport = (
    updated: PollutionReport,
    patch: Partial<PollutionReport>
  ) => {
    setReports((prev) => {
      const next = prev.map((r) => (r.id === updated.id ? updated : r));
      saveReportsLocal(next);
      return next;
    });
    persistReportPatch(updated.id, patch, backendAvailable);
  };

  const verifiedCount = reports.filter((r) => r.status === 'Verified').length;
  const activeCount = reports.filter(
    (r) => !['Verified', 'Rejected', 'Duplicate'].includes(r.status)
  ).length;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__brand" onClick={() => setTab('overview')}>
          <div className="brand-mark" aria-hidden="true">
            🌿
          </div>
          <div>
            <div className="brand-title-row">
              <strong>{t.brand}</strong>
              <span className="hackathon-chip">{t.hackathonBadge}</span>
            </div>
            <span className="brand-sub">{t.tagline}</span>
          </div>
        </div>

        <nav className="main-nav" aria-label="Primary navigation">
          {NAV_TABS.map((key) => (
            <button
              key={key}
              type="button"
              className={`nav-link ${tab === key ? 'is-active' : ''}`}
              onClick={() => setTab(key)}
            >
              {t.nav[key]}
            </button>
          ))}
        </nav>

        <div className="topbar__actions">
          <span
            className={`mode-indicator ${aiMode === 'live' ? 'is-live' : 'is-demo'}`}
            title={
              aiMode === 'live'
                ? 'Backend vision API configured'
                : 'Using clearly labeled Demo Mode sample detections'
            }
          >
            {aiMode === 'live' ? t.liveMode : t.demoMode}
          </span>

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
                Role: {t.roles[r]}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="lang-btn"
            onClick={() => setLang((l) => (l === 'en' ? 'ar' : 'en'))}
          >
            {lang === 'en' ? 'العربية' : 'EN'}
          </button>

          <button
            type="button"
            className="btn-sample"
            onClick={() => setShowWalkthrough((v) => !v)}
          >
            {t.trySampleCase}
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
            <section className="hero-split">
              <div className="panel-card hero-copy">
                <span className="pill-badge pill-green">
                  Tatweer Hackathon · Track 1: Environment · Team CyberSound
                </span>
                <h1>From spotting mangrove pollution to proving its removal.</h1>
                <p className="hero-lead">
                  Qurm Watch protects Al Mirfa Lagoon’s mangrove ecosystem by connecting visitors,
                  environmental caretakers, and cleanup crews through AI-assisted debris detection,
                  prioritized dispatch, and before-and-after verification.
                </p>

                <div className="btn-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setTab('report')}
                  >
                    + {t.reportCta}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowWalkthrough(true)}
                  >
                    ▶ {t.trySampleCase}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setTab('map')}
                  >
                    Open Full Live Map
                  </button>
                </div>

                <div className="overview-kpis">
                  <div>
                    <strong>{reports.length}</strong>
                    <span>Tracked Cases</span>
                  </div>
                  <div>
                    <strong>{activeCount}</strong>
                    <span>Active Operations</span>
                  </div>
                  <div>
                    <strong>{verifiedCount}</strong>
                    <span>Verified Cleanups</span>
                  </div>
                </div>
              </div>

              <div className="panel-card hero-map-card">
                <div className="hero-map-header">
                  <strong>{t.alMirfa}</strong>
                  <span className="mono-chip">24.1018° N, 53.4888° E</span>
                </div>
                <div style={{ height: 390, borderRadius: 12, overflow: 'hidden' }}>
                  <LagoonMap
                    reports={reports}
                    selectedId={selectedReportId}
                    onSelectReport={(r) => setSelectedReportId(r.id)}
                  />
                </div>
              </div>
            </section>

            <section className="panel-card workflow-strip">
              <h3>Closed-Loop Mangrove Protection Workflow</h3>
              <div className="workflow-nodes">
                {[
                  ['1. Detect', 'AI spots debris & excludes roots'],
                  ['2. Locate', 'GPS pin + duplicate check'],
                  ['3. Prioritize', 'Score entanglement & habitat risk'],
                  ['4. Assign', 'Caretaker dispatches crew'],
                  ['5. Clean', 'Crew follows safety & access notes'],
                  ['6. Verify', 'Before/after AI + caretaker sign-off'],
                  ['7. Monitor', 'Live hotspot & response intelligence'],
                ].map(([head, sub]) => (
                  <div key={head} className="workflow-node">
                    <strong>{head}</strong>
                    <span>{sub}</span>
                  </div>
                ))}
              </div>
            </section>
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

        {tab === 'drone' && (
          <DroneSurveyView
            reports={reports}
            backendAvailable={backendAvailable}
            onCreateReport={handleCreateReport}
            onViewReport={(id) => {
              setSelectedReportId(id);
              setTab('map');
            }}
          />
        )}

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
