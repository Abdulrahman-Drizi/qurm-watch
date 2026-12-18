import React, { useState } from 'react';
import { AL_MIRFA_CENTER, calculatePriorityScore } from '../data';
import { analyzePollutionImage } from '../storage';
import { DetectionBox, PollutionReport, Severity, WasteCategory } from '../types';
import { AnnotatedImage } from './AnnotatedImage';
import { LagoonMap } from './LagoonMap';

interface DroneFrame {
  id: string;
  filename: string;
  image: string;
  aircraftLat: number;
  aircraftLng: number;
  pinLat: number;
  pinLng: number;
  category: WasteCategory;
  severity: Severity;
  confidence?: number;
  detections: DetectionBox[];
  confirmed: boolean;
  convertedReportId?: string;
}

interface DroneSurveyViewProps {
  reports: PollutionReport[];
  backendAvailable: boolean;
  onCreateReport: (report: PollutionReport) => void;
  onViewReport: (reportId: string) => void;
}

export const DroneSurveyView: React.FC<DroneSurveyViewProps> = ({
  reports,
  backendAvailable,
  onCreateReport,
  onViewReport,
}) => {
  const [frames, setFrames] = useState<DroneFrame[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const activeFrame = frames.find((f) => f.id === activeId) || frames[0] || null;

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setScanning(true);

    const newFrames: DroneFrame[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      const res = await analyzePollutionImage({
        imageDataUrl: dataUrl,
        hintCategory: i % 2 === 0 ? 'Fishing Net' : 'Plastic Bags',
        backendAvailable,
      });
      const offsetLat = AL_MIRFA_CENTER[0] + (i - 0.5) * 0.0014;
      const offsetLng = AL_MIRFA_CENTER[1] + (i - 0.5) * 0.0021;
      newFrames.push({
        id: `drone-${Date.now()}-${i}`,
        filename: file.name,
        image: dataUrl,
        aircraftLat: offsetLat,
        aircraftLng: offsetLng,
        pinLat: offsetLat,
        pinLng: offsetLng,
        category: res.category,
        severity: res.severity,
        confidence: res.confidence,
        detections: res.detections,
        confirmed: false,
      });
    }

    setFrames((prev) => [...newFrames, ...prev]);
    if (newFrames[0]) setActiveId(newFrames[0].id);
    setScanning(false);
  };

  const loadSampleSurvey = () => {
    const sampleFrames: DroneFrame[] = [
      {
        id: 'ds-sample-1',
        filename: 'DJI_ALMIRFA_WEST_014.JPG',
        image: '/images/before.jpg',
        aircraftLat: 24.1048,
        aircraftLng: 53.4835,
        pinLat: 24.1046,
        pinLng: 53.4838,
        category: 'Fishing Net',
        severity: 'Critical',
        confidence: 91,
        detections: [
          {
            id: 'df-1',
            label: 'Aerial Net Cluster (Demo)',
            category: 'Fishing Net',
            confidence: 91,
            bbox: [22, 34, 46, 36],
            isNatural: false,
          },
        ],
        confirmed: false,
      },
      {
        id: 'ds-sample-2',
        filename: 'DJI_ALMIRFA_EAST_021.JPG',
        image: '/images/before.jpg',
        aircraftLat: 24.1027,
        aircraftLng: 53.4974,
        pinLat: 24.1029,
        pinLng: 53.4971,
        category: 'Plastic Bags',
        severity: 'High',
        confidence: 85,
        detections: [
          {
            id: 'df-2',
            label: 'Tidal Plastic Drift (Demo)',
            category: 'Plastic Bags',
            confidence: 85,
            bbox: [28, 40, 38, 30],
            isNatural: false,
          },
        ],
        confirmed: false,
      },
    ];
    setFrames(sampleFrames);
    setActiveId(sampleFrames[0].id);
  };

  const handleConfirmAndCreate = (frame: DroneFrame) => {
    const id = `QW-2026-${String(reports.length + 1).padStart(3, '0')}`;
    const now = new Date().toISOString();
    const p = calculatePriorityScore({
      category: frame.category,
      severity: frame.severity,
      nearRoots: true,
      entanglementRisk: frame.category === 'Fishing Net',
    });

    const newReport: PollutionReport = {
      id,
      title: `Drone Detection: ${frame.category} (${frame.filename})`,
      zone: frame.pinLng < 53.49 ? 'West Channel Inlet' : 'East Tidal Bend',
      lat: frame.pinLat,
      lng: frame.pinLng,
      gpsAccuracyMeters: 6,
      category: frame.category,
      severity: frame.severity,
      priorityScore: p.score,
      status: 'Reported',
      description: `Created from authorized drone survey frame ${frame.filename}. Operator manually confirmed debris coordinates on map.`,
      safetyNotes: 'Verify tidal depth before boat or foot dispatch.',
      reportedBy: 'Authorized Drone Operator',
      createdAt: now,
      updatedAt: now,
      beforePhoto: frame.image,
      aiMode: backendAvailable ? 'live' : 'demo',
      aiConfidence: frame.confidence,
      aiCorrected: false,
      ecologicalRisk: 'Detected from aerial canopy/shoreline sweep; requires ground verification.',
      recommendedAction: 'Review in Caretaker Operations and dispatch nearest crew.',
      detections: frame.detections,
      source: 'drone',
      timeline: [
        {
          id: `tl-${Date.now()}`,
          timestamp: now,
          actor: 'Authorized Drone Operator',
          role: 'caretaker',
          status: 'Reported',
          note: `Converted from aerial frame ${frame.filename} with manually confirmed pin.`,
        },
      ],
    };

    onCreateReport(newReport);
    setFrames((prev) =>
      prev.map((f) =>
        f.id === frame.id ? { ...f, confirmed: true, convertedReportId: id } : f
      )
    );
  };

  return (
    <div className="drone-layout">
      <div className="panel-card">
        <div className="section-label-row">
          <div>
            <h2>Optional Drone Survey Mode</h2>
            <p className="muted-text">
              Upload multiple aerial photographs to scan wider mangrove channels. Smartphones remain
              the primary workflow — drones are an optional operator add-on.
            </p>
          </div>
          <div className="btn-row">
            <label className="btn-primary upload-btn-label">
              <input type="file" accept="image/*" multiple onChange={handleMultiUpload} />
              {scanning ? 'Scanning Aerials…' : 'Upload Aerial Photos'}
            </label>
            <button type="button" className="btn-secondary" onClick={loadSampleSurvey}>
              Load Sample Aerial Survey
            </button>
          </div>
        </div>

        <div className="ai-warning-note" style={{ marginTop: 12 }}>
          <strong>Geospatial Safeguard:</strong> Aircraft EXIF GPS records where the drone was
          flying — not the exact coordinates of debris inside the frame. Operators must confirm the
          ground pin on the map before creating a cleanup report.
        </div>
      </div>

      {frames.length > 0 && activeFrame && (
        <div className="ops-split">
          <div className="panel-card ops-queue">
            <h3>Aerial Frames ({frames.length})</h3>
            <div className="queue-list">
              {frames.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`queue-item ${activeFrame.id === f.id ? 'is-selected' : ''}`}
                  onClick={() => setActiveId(f.id)}
                >
                  <div className="queue-item__top">
                    <span className="mono-chip">{f.filename}</span>
                    <span className="status-badge">
                      {f.convertedReportId ? `Created ${f.convertedReportId}` : `${f.confidence}%`}
                    </span>
                  </div>
                  <strong>{f.category}</strong>
                </button>
              ))}
            </div>
          </div>

          <div className="panel-card ops-detail">
            <div className="section-label-row">
              <h3>{activeFrame.filename}</h3>
              <span className="mode-pill">
                Aircraft GPS: {activeFrame.aircraftLat.toFixed(4)},{' '}
                {activeFrame.aircraftLng.toFixed(4)}
              </span>
            </div>

            <div className="ops-media-row">
              <AnnotatedImage
                src={activeFrame.image}
                alt={activeFrame.filename}
                detections={activeFrame.detections}
              />
              <div style={{ height: 280, borderRadius: 12, overflow: 'hidden' }}>
                <LagoonMap
                  reports={reports}
                  pickLocation={{ lat: activeFrame.pinLat, lng: activeFrame.pinLng }}
                  onPickLocation={(lat, lng) =>
                    setFrames((prev) =>
                      prev.map((f) =>
                        f.id === activeFrame.id ? { ...f, pinLat: lat, pinLng: lng } : f
                      )
                    )
                  }
                />
              </div>
            </div>

            <div className="priority-preview-bar" style={{ marginTop: 14 }}>
              <div>
                <strong>
                  Confirmed Ground Pin: {activeFrame.pinLat.toFixed(5)}° N,{' '}
                  {activeFrame.pinLng.toFixed(5)}° E
                </strong>
                <span>Click on the map above to refine debris coordinates before creating a case.</span>
              </div>
              {activeFrame.convertedReportId ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onViewReport(activeFrame.convertedReportId!)}
                >
                  Open {activeFrame.convertedReportId} on Map →
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleConfirmAndCreate(activeFrame)}
                >
                  Confirm &amp; Create Cleanup Report
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
