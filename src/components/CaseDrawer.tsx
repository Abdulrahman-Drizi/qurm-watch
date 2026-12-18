import React from 'react';
import { PollutionReport } from '../types';
import { AnnotatedImage } from './AnnotatedImage';

interface CaseDrawerProps {
  report: PollutionReport | null;
  onClose: () => void;
  onOpenOperations?: (reportId: string) => void;
}

export const CaseDrawer: React.FC<CaseDrawerProps> = ({
  report,
  onClose,
  onOpenOperations,
}) => {
  if (!report) return null;

  const effectiveSeverity = report.priorityOverride || report.severity;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="case-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="case-drawer__header">
          <div>
            <div className="case-drawer__meta-row">
              <span className="mono-chip">{report.id}</span>
              <span className={`sev-badge sev-${effectiveSeverity.toLowerCase()}`}>
                {effectiveSeverity} · {report.priorityScore}/100
              </span>
              <span className="status-badge">{report.status}</span>
            </div>
            <h3>{report.title}</h3>
            <p className="muted-text">
              {report.zone} · {report.lat.toFixed(5)}° N, {report.lng.toFixed(5)}° E {report.gpsAccuracyMeters != null && `(GPS accuracy ${Math.round(report.gpsAccuracyMeters)} m)`}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="case-drawer__body">
          <div className="drawer-section">
            <div className="section-label-row">
              <span>Photo annotations</span>
              <span className="mode-pill">
                {report.aiMode === 'live' ? 'Live Vision AI' : report.beforePhoto === '/images/before.jpg' ? 'Prepared sample, not AI output' : 'Reporter review'}
              </span>
            </div>
            <AnnotatedImage
              src={report.beforePhoto}
              alt={report.title}
              detections={report.detections}
            />
            <div className="ai-insight-grid">
              <div>
                <strong>Category:</strong> {report.category}
                {report.aiCorrected && <span className="corrected-tag">Caretaker Corrected</span>}
              </div>
              <div>
                <strong>Ecological Risk:</strong> {report.ecologicalRisk}
              </div>
              <div>
                <strong>Recommended Action:</strong> {report.recommendedAction}
              </div>
            </div>
          </div>

          {report.afterPhoto && (
            <div className="drawer-section">
              <div className="section-label-row">
                <span>Before &amp; After Verification</span>
                {report.verification && (
                  <span className="verdict-pill">
                    {report.verification.mode === 'demo' && 'Prepared sample, not AI output. '}{report.verification.verdict} ({report.verification.confidence}%)
                  </span>
                )}
              </div>
              <div className="before-after-grid">
                <div>
                  <span className="ba-label">Before</span>
                  <img src={report.beforePhoto} alt="Before cleanup" className="ba-img" />
                </div>
                <div>
                  <span className="ba-label">After Cleanup</span>
                  <img src={report.afterPhoto} alt="After cleanup" className="ba-img" />
                </div>
              </div>
              {report.verification && (
                <p className="muted-text" style={{ marginTop: 8 }}>
                  {report.verification.notes}
                </p>
              )}
            </div>
          )}

          <div className="drawer-section">
            <div className="section-label-row">
              <span>Safety &amp; Field Notes</span>
            </div>
            <p>{report.description}</p>
            <div className="safety-callout">{report.safetyNotes}</div>
          </div>

          <div className="drawer-section">
            <div className="section-label-row">
              <span>Audit Timeline ({report.timeline.length})</span>
            </div>
            <ol className="timeline-list">
              {report.timeline.map((ev) => (
                <li key={ev.id} className="timeline-item">
                  <div className="timeline-dot" />
                  <div>
                    <div className="timeline-head">
                      <strong>{ev.status}</strong>
                      <span>
                        {ev.actor} · {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p>{ev.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="case-drawer__footer">
          <a
            href={`https://www.google.com/maps?q=${report.lat},${report.lng}`}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
          >
            Open GPS in Maps ↗
          </a>
          {onOpenOperations && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onOpenOperations(report.id)}
            >
              Manage in Operations →
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};
