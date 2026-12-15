import { INITIAL_REPORTS, calculatePriorityScore } from './data';
import {
  DetectionBox,
  PollutionReport,
  ReportStatus,
  Role,
  Severity,
  VerificationResult,
  WasteCategory,
} from './types';

const STORAGE_KEY = 'qurm-watch-v2-reports';

export async function checkBackendHealth(): Promise<{
  backendAvailable: boolean;
  mode: 'demo' | 'live';
}> {
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return { backendAvailable: false, mode: 'demo' };
    const data = await res.json();
    return {
      backendAvailable: true,
      mode: data.mode === 'live' ? 'live' : 'demo',
    };
  } catch {
    return { backendAvailable: false, mode: 'demo' };
  }
}

export async function loadReports(backendAvailable: boolean): Promise<PollutionReport[]> {
  if (backendAvailable) {
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.reports) && data.reports.length > 0) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.reports));
          return data.reports;
        }
      }
    } catch {
      // Fall back to localStorage
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore parse error
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_REPORTS));
  return INITIAL_REPORTS;
}

export function saveReportsLocal(reports: PollutionReport[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore quota errors on large base64 images
  }
}

export async function persistNewReport(
  report: PollutionReport,
  backendAvailable: boolean
): Promise<void> {
  if (!backendAvailable) return;
  try {
    await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
  } catch {
    // Local state already saved
  }
}

export async function persistReportPatch(
  id: string,
  patch: Partial<PollutionReport>,
  backendAvailable: boolean
): Promise<void> {
  if (!backendAvailable) return;
  try {
    await fetch(`/api/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  } catch {
    // Local state already saved
  }
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findPotentialDuplicates(
  reports: PollutionReport[],
  lat: number,
  lng: number,
  category: WasteCategory
): PollutionReport | undefined {
  return reports.find((r) => {
    if (r.status === 'Verified' || r.status === 'Rejected' || r.status === 'Duplicate') {
      return false;
    }
    const dist = haversineMeters(lat, lng, r.lat, r.lng);
    return dist < 140 && r.category === category;
  });
}

export async function analyzePollutionImage(params: {
  imageDataUrl: string;
  hintCategory?: WasteCategory;
  backendAvailable: boolean;
}): Promise<{
  mode: 'demo' | 'live';
  category: WasteCategory;
  severity: Severity;
  confidence: number;
  ecologicalRisk: string;
  recommendedAction: string;
  detections: DetectionBox[];
}> {
  if (params.backendAvailable) {
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: params.imageDataUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.mode === 'live' && data.result) {
          const r = data.result;
          const detections: DetectionBox[] = (r.detections || []).map(
            (d: any, idx: number) => ({
              id: `live-${idx}`,
              label: String(d.label || 'Suspected debris'),
              category: d.category || 'Unidentified Debris',
              confidence: Number(d.confidence || 75),
              bbox: Array.isArray(d.bbox) && d.bbox.length === 4 ? d.bbox : [24, 30, 44, 36],
              isNatural: Boolean(d.isNatural),
            })
          );
          const primary = detections.find((d) => !d.isNatural);
          return {
            mode: 'live',
            category:
              (primary?.category as WasteCategory) || params.hintCategory || 'Unidentified Debris',
            severity: r.severity || 'Medium',
            confidence: primary?.confidence || 78,
            ecologicalRisk: r.ecologicalRisk || 'Potential marine debris hazard near mangrove roots.',
            recommendedAction:
              r.recommendedAction || 'Review detection and dispatch cleanup crew if confirmed.',
            detections,
          };
        }
      }
    } catch {
      // Fall back to clearly labeled Demo Mode
    }
  }

  // Demo Mode: deterministic, clearly labeled sample analysis
  const cat = params.hintCategory || 'Fishing Net';
  const isNet = cat === 'Fishing Net' || cat === 'Ropes & Lines';
  const severity: Severity = isNet ? 'Critical' : cat === 'Plastic Bags' ? 'High' : 'Medium';
  const confidence = isNet ? 92 : 84;

  return {
    mode: 'demo',
    category: cat,
    severity,
    confidence,
    ecologicalRisk: isNet
      ? 'High entanglement risk for crabs, juvenile fish, and mangrove pneumatophores.'
      : 'Synthetic debris may fragment into microplastics or smother young mangrove seedlings.',
    recommendedAction: isNet
      ? 'Dispatch crew at low tide with line-cutters; avoid pulling directly on aerial roots.'
      : 'Schedule shoreline removal and verify with a follow-up photograph.',
    detections: [
      {
        id: 'demo-debris-1',
        label: `Suspected ${cat} (Demo Detection)`,
        category: cat,
        confidence,
        bbox: [22, 34, 46, 36],
        isNatural: false,
      },
      {
        id: 'demo-root-1',
        label: 'Mangrove Roots / Branches (Natural — Excluded)',
        category: 'Natural Mangrove Root',
        confidence: 95,
        bbox: [10, 14, 26, 54],
        isNatural: true,
      },
    ],
  };
}

export async function compareBeforeAfterImages(params: {
  beforePhoto: string;
  afterPhoto: string;
  category: WasteCategory;
  backendAvailable: boolean;
}): Promise<VerificationResult> {
  if (params.backendAvailable) {
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beforeImage: params.beforePhoto,
          afterImage: params.afterPhoto,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.mode === 'live' && data.result) {
          return {
            verdict: data.result.verdict || 'Appears removed',
            confidence: Number(data.result.confidence || 85),
            notes:
              data.result.notes ||
              'Live Vision AI compared the before and after images.',
            mode: 'live',
            analyzedAt: new Date().toISOString(),
          };
        }
      }
    } catch {
      // Fall back to Demo Mode
    }
  }

  const sameImage = params.beforePhoto === params.afterPhoto;
  return {
    verdict: sameImage ? 'Still visible' : 'Appears removed',
    confidence: sameImage ? 91 : 90,
    notes: sameImage
      ? 'Demo comparison: follow-up image matches original debris frame — suspected waste still visible.'
      : `Demo comparison: previously flagged ${params.category.toLowerCase()} region appears clear; accounting for camera angle and tidal lighting shifts. Caretaker final sign-off required.`,
    mode: 'demo',
    analyzedAt: new Date().toISOString(),
  };
}

export function appendTimeline(
  report: PollutionReport,
  nextStatus: ReportStatus,
  actor: string,
  role: Role | 'system',
  note: string,
  extra?: Partial<PollutionReport>
): PollutionReport {
  const now = new Date().toISOString();
  const updated: PollutionReport = {
    ...report,
    ...extra,
    status: nextStatus,
    updatedAt: now,
    timeline: [
      ...report.timeline,
      {
        id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        actor,
        role,
        status: nextStatus,
        note,
      },
    ],
  };
  if (nextStatus === 'Verified') {
    updated.verifiedAt = now;
  }
  if (extra?.category || extra?.severity) {
    const p = calculatePriorityScore({
      category: updated.category,
      severity: updated.priorityOverride || updated.severity,
      nearRoots: true,
      entanglementRisk:
        updated.category === 'Fishing Net' || updated.category === 'Ropes & Lines',
    });
    updated.priorityScore = p.score;
  }
  return updated;
}
