import { INITIAL_REPORTS, calculatePriorityScore } from './data';
import {
  DetectionBox,
  PollutionReport,
  ReportStatus,
  Role,
  Severity,
  VerificationResult,
  TimelineEvent,
  WasteCategory,
} from './types';

const STORAGE_KEY = 'qurm-watch-v3-reports';

export const apiUrl = (path: string) => (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + path;

export async function remoteReports(): Promise<PollutionReport[]> {
  const response = await fetch(apiUrl('/api/reports'), {signal: AbortSignal.timeout(8000), cache: 'no-store'});
  if (!response.ok) throw new Error('Sync unavailable');
  const {reports} = await response.json();
  if (!Array.isArray(reports)) throw new Error('Invalid report list');
  // Older releases seeded five samples that reused one photo. Ignore any still held by the server.
  return reports.filter(report => !/^QW-2026-00[1-5]$/.test(report.id)).map(normalizeReport);
}

export function localReports(): PollutionReport[] {
  try {
    const records = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(records)) return records.map(normalizeReport);
  } catch { /* Use built-in examples on first visit. */ }
  return INITIAL_REPORTS;
}

function normalizeReport(report: PollutionReport): PollutionReport {
      if (report.beforePhoto !== '/images/before.jpg' && report.aiMode === 'demo') {
        return {...report, aiMode: 'manual', detections: [], verification: undefined, aiConfidence: undefined,
          ecologicalRisk: '', recommendedAction: '', timeline: report.timeline.map((event: TimelineEvent) =>
            ({...event, note: event.note.split(' AI assessment:')[0]}))};
      }
      if (report.beforePhoto !== '/images/before.jpg' && report.verification?.mode === 'demo') return {...report, verification:undefined};
      return report;
}

export async function preparePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve,reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Image unavailable')), 'image/jpeg', .82));
  const url = '/local-photos/' + crypto.randomUUID();
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), {once:true}));
  await (await caches.open('qurm-photos')).put(url, new Response(blob, {headers:{'Content-Type':'image/jpeg'}}));
  return url;
}

async function photoData(url: string): Promise<string> {
  if (url.startsWith('data:image/')) return url;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Image unavailable');
  const blob = await response.blob();
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function syncReport(report: PollutionReport, existing: boolean) {
  const record = {...report};
  for (const key of ['beforePhoto','afterPhoto'] as const) {
    const url = record[key];
    if (!url || !(url.startsWith('/local-photos/') || url.startsWith('data:'))) continue;
    const upload = await fetch(apiUrl('/api/upload'), {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({dataUrl: await photoData(url)})});
    if (!upload.ok) throw new Error('Upload failed');
    record[key] = apiUrl((await upload.json()).url);
  }
  const response = await fetch(apiUrl('/api/reports' + (existing ? '/' + encodeURIComponent(record.id) : '')), {
    method: existing ? 'PATCH' : 'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(record)
  });
  if (!response.ok) throw new Error('Sync failed');
  return (await response.json()).report as PollutionReport;
}

export function saveReportsLocal(reports: PollutionReport[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore quota errors on large base64 images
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
    // About the error of a phone GPS fix. A wider radius flags separate items as duplicates.
    return dist < 30 && r.category === category;
  });
}

export async function analyzePollutionImage(params: {
  imageDataUrl: string;
  hintCategory?: WasteCategory;
  backendAvailable: boolean;
}): Promise<{
  mode: 'manual' | 'live';
  category: WasteCategory;
  severity: Severity;
  confidence?: number;
  ecologicalRisk: string;
  recommendedAction: string;
  detections: DetectionBox[];
}> {
  if (params.backendAvailable) {
    try {
      const res = await fetch(apiUrl('/api/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: await photoData(params.imageDataUrl) }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.mode === 'live' && data.result) {
          const r = data.result;
          const detections: DetectionBox[] = (r.detections || []).filter((d: any) => Array.isArray(d.bbox) && d.bbox.length === 4 && d.bbox.every(Number.isFinite)).map(
            (d: any, idx: number) => ({
              id: `live-${idx}`,
              label: String(d.label || 'Suspected debris'),
              category: d.category || 'Unidentified Debris',
              confidence: Number.isFinite(d.confidence) ? d.confidence : undefined,
              bbox: d.bbox,
              isNatural: Boolean(d.isNatural),
            })
          );
          const primary = detections.find((d) => !d.isNatural);
          return {
            mode: 'live',
            category:
              (primary?.category as WasteCategory) || params.hintCategory || 'Unidentified Debris',
            severity: r.severity || 'Medium',
            confidence: primary?.confidence,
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

  return {
    mode: 'manual',
    category: 'Unidentified Debris',
    severity: 'Medium',
    ecologicalRisk: '',
    recommendedAction: '',
    detections: [],
  };
}

export async function compareBeforeAfterImages(params: {
  beforePhoto: string;
  afterPhoto: string;
  category: WasteCategory;
  backendAvailable: boolean;
}): Promise<VerificationResult | undefined> {
  if (params.backendAvailable) {
    try {
      const res = await fetch(apiUrl('/api/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beforeImage: await photoData(params.beforePhoto),
          afterImage: await photoData(params.afterPhoto),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.mode === 'live' && ['Appears removed', 'Partially removed', 'Still visible', 'New debris detected', 'Insufficient evidence'].includes(data.result?.verdict) && Number.isFinite(data.result.confidence)) {
          return {
            verdict: data.result.verdict,
            confidence: data.result.confidence,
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

  return undefined;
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
