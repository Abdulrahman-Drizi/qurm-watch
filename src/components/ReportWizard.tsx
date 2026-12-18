import React, { useMemo, useState } from 'react';
import { AL_MIRFA_CENTER, SAMPLE_PRESETS, calculatePriorityScore } from '../data';
import {
  analyzePollutionImage, preparePhoto,
  findPotentialDuplicates,
} from '../storage';
import {
  DetectionBox,
  PollutionReport,
  Severity,
  WasteCategory,
} from '../types';
import { AnnotatedImage } from './AnnotatedImage';
import { LagoonMap } from './LagoonMap';

interface ReportWizardProps {
  reports: PollutionReport[];
  backendAvailable: boolean;
  onSubmitReport: (report: PollutionReport) => void;
  onViewOnMap: (reportId: string) => void;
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

export const ReportWizard: React.FC<ReportWizardProps> = ({
  reports,
  backendAvailable,
  onSubmitReport,
  onViewOnMap,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [photo, setPhoto] = useState<string>('');
  const [sourceType, setSourceType] = useState<'smartphone' | 'sample'>('smartphone');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiMode, setAiMode] = useState<PollutionReport['aiMode']>('demo');
  const [aiConfidence, setAiConfidence] = useState<number>();
  const [aiCorrected, setAiCorrected] = useState(false);
  const [detections, setDetections] = useState<DetectionBox[]>([]);
  const [ecologicalRisk, setEcologicalRisk] = useState('');
  const [recommendedAction, setRecommendedAction] = useState('');

  const [category, setCategory] = useState<WasteCategory>('Fishing Net');
  const [severity, setSeverity] = useState<Severity>('High');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [zone, setZone] = useState('Illustrative: West Channel Inlet');
  const [lat, setLat] = useState(AL_MIRFA_CENTER[0] + 0.0018);
  const [lng, setLng] = useState(AL_MIRFA_CENTER[1] - 0.0032);
  const [accuracy, setAccuracy] = useState<number>();
  const [gpsStatus, setGpsStatus] = useState('Choose a map pin');
  const [reporterName, setReporterName] = useState('Visitor Report');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const duplicateMatch = useMemo(
    () => findPotentialDuplicates(reports, lat, lng, category),
    [reports, lat, lng, category]
  );

  const priorityPreview = useMemo(
    () =>
      calculatePriorityScore({
        category,
        severity,
        nearRoots: true,
        entanglementRisk: category === 'Fishing Net' || category === 'Ropes & Lines',
      }),
    [category, severity]
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    try {
      const dataUrl = await preparePhoto(file);
      setPhoto(dataUrl);
      setDescription('');
      setSourceType('smartphone');
      setAnalyzing(true);
      const res = await analyzePollutionImage({
        imageDataUrl: dataUrl,
        hintCategory: category,
        backendAvailable,
      });
      setAiMode(res.mode);
      setCategory(res.category);
      setSeverity(res.severity);
      setAiConfidence(res.confidence);
      setDetections(res.detections);
      setEcologicalRisk(res.ecologicalRisk);
      setRecommendedAction(res.recommendedAction);
      setTitle(`${res.category} near ${zone}`);
      setAiCorrected(false);
      setAnalyzing(false);
      setStep(2);
    } catch { setAnalyzing(false); window.alert('Could not read this photo. Try a JPEG or PNG.'); }
  };

  const handleLoadSample = async (presetId: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId) || SAMPLE_PRESETS[0];
    setPhoto(preset.image);
    setSourceType('sample');
    setAnalyzing(true);
    setTimeout(() => {
      setAiMode('demo');
      setCategory(preset.category);
      setSeverity(preset.severity);
      setAiConfidence(preset.aiConfidence);
      setDetections(preset.detections);
      setEcologicalRisk(preset.ecologicalRisk);
      setRecommendedAction(preset.recommendedAction);
      setTitle(preset.name);
      setDescription(preset.description);
      setAccuracy(undefined);
      setLat(preset.lat);
      setLng(preset.lng);
      setZone(preset.zone);
      setAiCorrected(false);
      setAnalyzing(false);
      setStep(2);
    }, 350);
  };

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Browser GPS unavailable — click map to place pin');
      return;
    }
    setGpsStatus('Acquiring GPS lock…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(5)));
        setLng(Number(pos.coords.longitude.toFixed(5)));
        setAccuracy(pos.coords.accuracy);
        setGpsStatus(`GPS Locked (±${Math.round(pos.coords.accuracy)}m)`);
      },
      () => {
        setGpsStatus('GPS unavailable. Choose the patch on the map.');
      },
      { timeout: 4000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = 'QW-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const newReport: PollutionReport = {
      id,
      title: title.trim() || `${category} near ${zone}`,
      zone,
      lat,
      lng,
      gpsAccuracyMeters: accuracy,
      category,
      severity,
      priorityScore: priorityPreview.score,
      status: duplicateMatch ? 'Under Review' : 'Reported',
      description:
        description.trim() ||
        `Suspected ${category.toLowerCase()} reported in ${zone}.`,
      safetyNotes:
        category === 'Fishing Net' || category === 'Ropes & Lines'
          ? 'Do not pull entangled lines over mangrove pneumatophores; wait for authorized crew with shears.'
          : 'Standard shoreline access; wear protective gloves.',
      reportedBy: reporterName.trim() || 'Visitor',
      createdAt: now,
      updatedAt: now,
      beforePhoto: photo,
      aiMode,
      aiConfidence,
      aiCorrected,
      ecologicalRisk,
      recommendedAction,
      detections,
      possibleDuplicateOf: duplicateMatch?.id,
      source: sourceType,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          timestamp: now,
          actor: reporterName.trim() || 'Visitor',
          role: 'visitor',
          status: duplicateMatch ? 'Under Review' : 'Reported',
          note:
            sourceType === 'sample'
              ? 'Submitted via Demo Sample Case walkthrough.'
              : 'Submitted via Qurm Watch smart reporting flow.',
        },
      ],
    };
    onSubmitReport(newReport);
    setSubmittedId(id);
  };

  if (submittedId) {
    return (
      <section className="panel-card success-card">
        <span className="pill-badge pill-green">Report Submitted</span>
        <h2>Case {submittedId} is now live</h2>
        <p className="muted-text">
          Your report has been added to the shared Al Mirfa Lagoon map and queued in the
          Caretaker Operations dashboard with an intelligent priority score of{' '}
          <strong>{priorityPreview.score}/100</strong>.
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onViewOnMap(submittedId)}
          >
            Inspect Case on Live Map →
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSubmittedId(null);
              setStep(1);
              setPhoto('');
            }}
          >
            Submit Another Report
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="wizard-layout">
      <div className="panel-card">
        <div className="wizard-steps">
          <span className={step === 1 ? 'is-current' : step > 1 ? 'is-done' : ''}>
            1. Photo &amp; AI Scan
          </span>
          <span className={step === 2 ? 'is-current' : step > 2 ? 'is-done' : ''}>
            2. Review &amp; Correct
          </span>
          <span className={step === 3 ? 'is-current' : ''}>
            3. Pin Location &amp; Submit
          </span>
        </div>

        {step === 1 && (
          <div className="wizard-step-body">
            <h2>Report mangrove debris</h2>
            <p className="muted-text">
              Upload a photo and mark the debris. When available, live AI can suggest boxes for review.
            </p>

            <label className="upload-dropzone">
              <input
                type="file"
                accept="image/*"
                disabled={analyzing} capture="environment"
                onChange={handleFileUpload}
              />
              <strong>{analyzing ? 'Analyzing photograph…' : 'Take Photo or Upload Image'}</strong>
              <span>Supports JPG, PNG, WebP · Smartphone or Camera</span>
            </label>

            <div className="divider-label">
              <span>Or Try Demo Mode Sample Case (No API Key Required)</span>
            </div>

            <div className="sample-preset-grid">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  disabled={analyzing} key={preset.id}
                  type="button"
                  className="sample-preset-btn"
                  onClick={() => handleLoadSample(preset.id)}
                >
                  <img src={preset.image} alt={preset.name} />
                  <div>
                    <strong>{preset.name}</strong>
                    <span>Illustrative image, not Al Mirfa</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="wizard-step-body">
            <div className="section-label-row">
              <h3>Review the photo</h3>
              <span className="mode-pill">
                {aiMode === 'manual' ? 'AI unavailable, mark the debris yourself' : aiMode === 'demo' ? 'Prepared sample, not AI output' : 'Live Vision AI'}
                {aiMode === 'live' && aiConfidence != null && ` - ${aiConfidence}%`}
              </span>
            </div>

            <AnnotatedImage src={photo} alt="Reported debris" onMark={aiMode === 'manual' ? bbox => setDetections([{ id: 'reporter-box', label: 'Marked by reporter', category, bbox, isNatural: false }]) : undefined} detections={detections} />

            <div className="ai-warning-note">
              Review the location and category of suspected waste before dispatch.
            </div>

            <div className="form-grid">
              <label>
                <span>Waste category</span>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as WasteCategory);
                    setAiCorrected(true);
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
                <span>Estimated Severity</span>
                <select
                  value={severity}
                  onChange={(e) => {
                    setSeverity(e.target.value as Severity);
                    setAiCorrected(true);
                  }}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="full-span">
                <span>Report Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Fishing net tangled on west channel roots"
                />
              </label>

              <label className="full-span">
                <span>Optional Field Description</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Where should the crew stand? Include a landmark or approach note."
                />
              </label>
            </div>

            <div className="priority-preview-bar">
              <div>
                <strong>Suggested Priority Score: {priorityPreview.score}/100</strong>
                <span>{priorityPreview.reasons.join(' · ') || 'Standard coastal debris'}</span>
              </div>
              <button type="button" className="btn-primary" onClick={() => setStep(3)}>
                Confirm &amp; Set Location →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <form className="wizard-step-body" onSubmit={handleSubmit}>
            <div className="section-label-row">
              <h3>Confirm Location at Al Mirfa Lagoon</h3>
              <button type="button" className="btn-secondary" onClick={handleUseBrowserGps}>
                Use My GPS
              </button>
            </div>
            <p className="muted-text">
              Click anywhere on the map to adjust the exact debris pin. Current:{' '}
              <span className="mono-chip">
                {lat.toFixed(5)}, {lng.toFixed(5)}
              </span>{' '}
              ({gpsStatus})
            </p>

            <div style={{ height: 300, borderRadius: 12, overflow: 'hidden', marginBottom: 12 }}>
              <LagoonMap
                reports={reports}
                pickLocation={{ lat, lng }}
                onPickLocation={(newLat, newLng) => {
                  setLat(newLat);
                  setLng(newLng);
                  setAccuracy(undefined);
                  setGpsStatus('Manually pinned on map');
                }}
              />
            </div>

            {duplicateMatch && (
              <div className="duplicate-alert">
                <strong>Possible Duplicate Detected:</strong> Case{' '}
                <span className="mono-chip">{duplicateMatch.id}</span> ({duplicateMatch.category},{' '}
                {duplicateMatch.status}) was already reported nearby. Submitting will flag this for
                caretaker merge review.
              </div>
            )}

            <div className="form-grid">
              <label>
                <span>Lagoon Zone</span>
                <select value={zone} onChange={(e) => setZone(e.target.value)}>
                  <option>Illustrative: West Channel Inlet</option>
                  <option>Illustrative: Fisherman’s Pier Edge</option>
                  <option>Illustrative: East Tidal Bend</option>
                  <option>Illustrative: North Lagoon Inlet</option>
                </select>
              </label>
              <label>
                <span>Your Name (Optional)</span>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                />
              </label>
            </div>

            <div className="btn-row" style={{ marginTop: 14 }}>
              <button type="button" className="btn-secondary" onClick={() => setStep(2)}>
                ← Back
              </button>
              <button type="submit" className="btn-primary">
                Submit Pollution Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
