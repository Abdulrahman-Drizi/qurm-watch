import React, { useMemo, useState } from 'react';
import { CLEANUP_CREWS } from '../data';
import { preparePhoto, compareBeforeAfterImages } from '../storage';
import {
  PollutionReport,
  Role,
  Severity,
  WasteCategory,
} from '../types';
import { AnnotatedImage } from './AnnotatedImage';
import { CaseSteps } from './CaseSteps';

interface OperationsViewProps {
  reports: PollutionReport[];
  role: Role;
  backendAvailable: boolean;
  focusedReportId?: string | null;
  onUpdateReport: (updated: PollutionReport, patch: Partial<PollutionReport>) => void;
  appendTimeline: (
    report: PollutionReport,
    nextStatus: PollutionReport['status'],
    actor: string,
    actorRole: Role | 'system',
    note: string,
    extra?: Partial<PollutionReport>
  ) => PollutionReport;
}

const CATEGORIES: WasteCategory[] = [
  'Fishing Net',
  'Plastic Bottles',
  'Plastic Bags',
  'Ropes & Lines',
  'Metal & Solid Waste',
  'Unidentified Debris',
];

const SEVERITIES: Severity[] = ['Critical', 'High', 'Medium', 'Low'];

export const OperationsView: React.FC<OperationsViewProps> = ({
  reports,
  role,
  backendAvailable,
  focusedReportId,
  onUpdateReport,
  appendTimeline,
}) => {
  const [mode, setMode] = useState<'caretaker' | 'crew'>(
    role === 'crew' ? 'crew' : 'caretaker'
  );
  const [selectedId, setSelectedId] = useState<string>(
    focusedReportId || reports[0]?.id || ''
  );
  const [crewPick, setCrewPick] = useState(CLEANUP_CREWS[0]);
  const [verifying, setVerifying] = useState(false);

  const selected = useMemo(
    () => reports.find((r) => r.id === selectedId) || reports[0],
    [reports, selectedId]
  );

  const needsReview = selected?.status === 'Reported' || selected?.status === 'Under Review';
  const canAssign = needsReview || selected?.status === 'Approved' ||
    selected?.status === 'Reopened' || selected?.status === 'Inaccessible';

  const stats = useMemo(() => {
    const incoming = reports.filter((r) =>
      ['Reported', 'Under Review', 'Reopened'].includes(r.status)
    ).length;
    const active = reports.filter((r) =>
      ['Approved', 'Assigned', 'In Progress'].includes(r.status)
    ).length;
    const awaiting = reports.filter((r) => r.status === 'Awaiting Verification').length;
    const verified = reports.filter((r) => r.status === 'Verified').length;
    return { incoming, active, awaiting, verified };
  }, [reports]);

  const handleAfterPhoto = async (report: PollutionReport, afterDataUrl: string) => {
    setVerifying(true);
    const verification = await compareBeforeAfterImages({
      beforePhoto: report.beforePhoto,
      afterPhoto: afterDataUrl,
      category: report.category,
      backendAvailable,
    });
    const next = appendTimeline(
      report,
      'Awaiting Verification',
      report.assignedCrew || 'Cleanup Crew',
      'crew',
      verification ? `Uploaded after-cleanup photo. AI assessment: ${verification.verdict} (${verification.confidence}%).` : 'Uploaded after-cleanup photo for caretaker review.',
      { afterPhoto: afterDataUrl, verification }
    );
    onUpdateReport(next, {
      status: next.status,
      afterPhoto: afterDataUrl,
      verification,
      timeline: next.timeline,
      updatedAt: next.updatedAt,
    });
    setVerifying(false);
  };

  const handleCrewFileChange = async (
    report: PollutionReport,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { await handleAfterPhoto(report, await preparePhoto(file)); } catch { setVerifying(false); window.alert('Could not read this photo.'); }
  };

  return (
    <div className="ops-container">
      <div className="ops-topbar">
        <div className="kpi-strip">
          <div className="kpi-mini">
            <span>Incoming Review</span>
            <strong>{stats.incoming}</strong>
          </div>
          <div className="kpi-mini">
            <span>Active Cleanup</span>
            <strong>{stats.active}</strong>
          </div>
          <div className="kpi-mini">
            <span>Awaiting Verification</span>
            <strong>{stats.awaiting}</strong>
          </div>
          <div className="kpi-mini">
            <span>Verified Clean</span>
            <strong>{stats.verified}</strong>
          </div>
        </div>

        <div className="segmented-toggle">
          <button
            type="button"
            className={mode === 'caretaker' ? 'is-active' : ''}
            onClick={() => setMode('caretaker')}
          >
            Caretaker Dashboard
          </button>
          <button
            type="button"
            className={mode === 'crew' ? 'is-active' : ''}
            onClick={() => setMode('crew')}
          >
            Cleanup Crew Field Mode
          </button>
        </div>
      </div>

      {mode === 'caretaker' && (
        <div className="ops-split">
          <div className="panel-card ops-queue">
            <h3>Case Queue ({reports.length})</h3>
            <div className="queue-list">
              {reports
                .slice()
                .sort((a, b) => b.priorityScore - a.priorityScore)
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`queue-item ${selected?.id === r.id ? 'is-selected' : ''}`}
                    onClick={() => setSelectedId(r.id)}
                  >
                    <div className="queue-item__top">
                      <span className="mono-chip">{r.id}</span>
                      <span
                        className={`sev-badge sev-${(r.priorityOverride || r.severity).toLowerCase()}`}
                      >
                        P{r.priorityScore}
                      </span>
                    </div>
                    <strong>{r.title}</strong>
                    <div className="queue-item__meta">
                      <span>{r.category}</span>
                      <span>{r.status}</span>
                    </div>
                  </button>
                ))}
            </div>
          </div>

          {selected && (
            <div className="panel-card ops-detail">
              <div className="section-label-row">
                <div>
                  <span className="mono-chip">{selected.id}</span>
                  <h2 style={{ marginTop: 6 }}>{selected.title}</h2>
                  <p className="muted-text">
                    {selected.zone} · Reported by {selected.reportedBy} · Status:{' '}
                    <strong>{selected.status}</strong>
                  </p>
                </div>
                <span
                  className={`sev-badge sev-${(selected.priorityOverride || selected.severity).toLowerCase()}`}
                >
                  {selected.priorityOverride || selected.severity} · {selected.priorityScore}/100
                </span>
              </div>

              <CaseSteps status={selected.status} />

              <div className="ops-media-row">
                <div>
                  <span className="ba-label">Before</span>
                  <AnnotatedImage
                    src={selected.beforePhoto}
                    alt={selected.title}
                    detections={selected.detections}
                  />
                </div>
                {selected.afterPhoto ? (
                  <div>
                    <span className="ba-label">After Cleanup Evidence</span>
                    <img src={selected.afterPhoto} alt="After cleanup" className="ba-img-large" />
                  </div>
                ) : (
                  <div className="after-placeholder">
                    <strong>No follow-up photo yet</strong>
                    <span>
                      Cleanup crew will upload post-cleanup evidence from Field Mode before
                      verification.
                    </span>
                  </div>
                )}
              </div>

              {selected.afterPhoto && selected.status === 'Awaiting Verification' && (
                <div className="verification-box">
                  <div>
                    {selected.verification ? <><strong>
                      {selected.verification.mode === 'demo' && 'Prepared sample, not AI output. '}Before/After Assessment: {selected.verification.verdict} (
                      {selected.verification.confidence}% confidence)
                    </strong>
                    <p>{selected.verification.notes}</p></> : <strong>Review both photos and decide whether the debris was removed.</strong>}
                  </div>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        const next = appendTimeline(
                          selected,
                          'Verified',
                          'Environmental Caretaker',
                          'caretaker',
                          'Caretaker reviewed before/after evidence and verified debris removal.'
                        );
                        onUpdateReport(next, {
                          status: 'Verified',
                          verifiedAt: next.verifiedAt,
                          timeline: next.timeline,
                          updatedAt: next.updatedAt,
                        });
                      }}
                    >
                      ✓ Verify Removal
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        const next = appendTimeline(
                          selected,
                          'Reopened',
                          'Environmental Caretaker',
                          'caretaker',
                          'Verification rejected — case reopened for follow-up cleanup.'
                        );
                        onUpdateReport(next, {
                          status: 'Reopened',
                          timeline: next.timeline,
                          updatedAt: next.updatedAt,
                        });
                      }}
                    >
                      ↺ Reopen Case
                    </button>
                  </div>
                </div>
              )}

              {canAssign && (
                <div className="ops-controls-grid">
                  <label>
                    <span>Review waste category</span>
                    <select
                      value={selected.category}
                      onChange={(e) => {
                        const cat = e.target.value as WasteCategory;
                        const next = appendTimeline(
                          selected,
                          selected.status,
                          'Environmental Caretaker',
                          'caretaker',
                          `Corrected waste classification to ${cat}.`,
                          { category: cat, aiCorrected: true }
                        );
                        onUpdateReport(next, {
                          category: cat,
                          aiCorrected: true,
                          priorityScore: next.priorityScore,
                          timeline: next.timeline,
                        });
                      }}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>Override Priority Severity</span>
                    <select
                      value={selected.priorityOverride || selected.severity}
                      onChange={(e) => {
                        const sev = e.target.value as Severity;
                        const next = appendTimeline(
                          selected,
                          selected.status,
                          'Environmental Caretaker',
                          'caretaker',
                          `Priority overridden to ${sev}.`,
                          { priorityOverride: sev }
                        );
                        onUpdateReport(next, {
                          priorityOverride: sev,
                          priorityScore: next.priorityScore,
                          timeline: next.timeline,
                        });
                      }}
                    >
                      {SEVERITIES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>Assign Cleanup Crew</span>
                    <div className="inline-assign">
                      <select value={crewPick} onChange={(e) => setCrewPick(e.target.value)}>
                        {CLEANUP_CREWS.map((crew) => (
                          <option key={crew} value={crew}>
                            {crew}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => {
                          const next = appendTimeline(
                            selected,
                            'Assigned',
                            'Environmental Caretaker',
                            'caretaker',
                            `Approved and assigned to ${crewPick}.`,
                            { assignedCrew: crewPick }
                          );
                          onUpdateReport(next, {
                            status: 'Assigned',
                            assignedCrew: crewPick,
                            timeline: next.timeline,
                            updatedAt: next.updatedAt,
                          });
                        }}
                      >
                        {needsReview ? 'Approve & Assign' : 'Assign crew'}
                      </button>
                    </div>
                  </label>
                </div>

              )}

              {needsReview && (
                <div className="btn-row" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      const next = appendTimeline(
                        selected,
                        'Approved',
                        'Environmental Caretaker',
                        'caretaker',
                        'Report approved for cleanup dispatch.'
                      );
                      onUpdateReport(next, { status: 'Approved', timeline: next.timeline });
                    }}
                  >
                    Approve Only
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      const next = appendTimeline(
                        selected,
                        'Duplicate',
                        'Environmental Caretaker',
                        'caretaker',
                        'Marked as duplicate of existing lagoon case.'
                      );
                      onUpdateReport(next, { status: 'Duplicate', timeline: next.timeline });
                    }}
                  >
                    Mark Duplicate
                  </button>
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={() => {
                      const next = appendTimeline(
                        selected,
                        'Rejected',
                        'Environmental Caretaker',
                        'caretaker',
                        'Rejected (false positive / natural mangrove debris).'
                      );
                      onUpdateReport(next, { status: 'Rejected', timeline: next.timeline });
                    }}
                  >
                    Reject Report
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {mode === 'crew' && (
        <div className="crew-grid">
          {reports
            .filter((r) => !['Rejected', 'Duplicate'].includes(r.status))
            .sort((a, b) => b.priorityScore - a.priorityScore)
            .map((r) => (
              <article key={r.id} className="panel-card crew-card">
                <div className="queue-item__top">
                  <span className="mono-chip">{r.id}</span>
                  <span className="status-badge">{r.status}</span>
                </div>
                <h3>{r.title}</h3>
                <CaseSteps status={r.status} />
                <p className="muted-text">
                  {r.zone} · {r.lat.toFixed(5)}°, {r.lng.toFixed(5)}° {r.gpsAccuracyMeters != null && `(GPS accuracy ${Math.round(r.gpsAccuracyMeters)} m)`}
                </p>

                <AnnotatedImage
                  src={r.beforePhoto}
                  alt={r.title}
                  detections={r.detections}
                  compact
                />

                <div className="safety-callout">
                  <strong>Safety &amp; Habitat Note:</strong> {r.safetyNotes}
                </div>

                {r.description && <p>{r.description}</p>}
                <div className="btn-row" style={{ flexWrap: 'wrap' }}>
                  <a
                    href={`https://www.google.com/maps?q=${r.lat},${r.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary"
                  >
                    Navigate ↗
                  </a>

                  {r.status === 'Assigned' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        const next = appendTimeline(
                          r,
                          'In Progress',
                          r.assignedCrew || 'Cleanup Crew',
                          'crew',
                          'Field crew arrived on site and began debris extraction.'
                        );
                        onUpdateReport(next, { status: 'In Progress', timeline: next.timeline });
                      }}
                    >
                      Start Cleanup
                    </button>
                  )}

                  {r.status === 'In Progress' && (
                    <>
                      <label className="btn-primary upload-btn-label">
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => handleCrewFileChange(r, e)}
                        />
                        {verifying ? 'Comparing…' : 'Upload After Photo'}
                      </label>
                      {r.beforePhoto === '/images/before.jpg' && <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleAfterPhoto(r, '/images/after.jpg')}
                      >
                        Demo: Use Clean After Photo
                      </button>}
                    </>
                  )}
                  {(r.status === 'Assigned' || r.status === 'In Progress') && (
                      <button
                        type="button"
                        className="btn-danger-outline"
                        onClick={() => {
                          const next = appendTimeline(
                            r,
                            'Inaccessible',
                            r.assignedCrew || 'Cleanup Crew',
                            'crew',
                            'Flagged as inaccessible / hazardous without specialized equipment.'
                          );
                          onUpdateReport(next, {
                            status: 'Inaccessible',
                            timeline: next.timeline,
                          });
                        }}
                      >
                        Flag Inaccessible
                      </button>
                  )}
                </div>
              </article>
            ))}
        </div>
      )}
    </div>
  );
};
