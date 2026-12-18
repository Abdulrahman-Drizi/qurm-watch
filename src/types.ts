export type Role = 'visitor' | 'caretaker' | 'crew' | 'authority';

export type NavTab =
  | 'overview'
  | 'map'
  | 'report'
  | 'operations'
  | 'simulation'
  | 'evidence'
  | 'drone'
  | 'insights';

export type Language = 'en' | 'ar';

export type ReportStatus =
  | 'Reported'
  | 'Under Review'
  | 'Approved'
  | 'Assigned'
  | 'In Progress'
  | 'Awaiting Verification'
  | 'Verified'
  | 'Rejected'
  | 'Duplicate'
  | 'Reopened'
  | 'Inaccessible';

export type WasteCategory =
  | 'Fishing Net'
  | 'Plastic Bottles'
  | 'Plastic Bags'
  | 'Ropes & Lines'
  | 'Metal & Solid Waste'
  | 'Unidentified Debris';

export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export type VerificationVerdict =
  | 'Appears removed'
  | 'Partially removed'
  | 'Still visible'
  | 'New debris detected'
  | 'Insufficient evidence';

export interface DetectionBox {
  id: string;
  label: string;
  category: WasteCategory | 'Natural Mangrove Root';
  confidence?: number;
  /** Percentage coordinates [x, y, width, height] from 0..100 */
  bbox: [number, number, number, number];
  isNatural: boolean;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: Role | 'system';
  status: ReportStatus;
  note: string;
}

export interface VerificationResult {
  verdict: VerificationVerdict;
  confidence: number;
  notes: string;
  mode: 'demo' | 'live';
  analyzedAt: string;
}

export interface PollutionReport {
  id: string;
  title: string;
  zone: string;
  lat: number;
  lng: number;
  gpsAccuracyMeters?: number;
  category: WasteCategory;
  severity: Severity;
  priorityScore: number;
  priorityOverride?: Severity;
  status: ReportStatus;
  description: string;
  safetyNotes: string;
  reportedBy: string;
  assignedCrew?: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  beforePhoto: string;
  afterPhoto?: string;
  aiMode: 'demo' | 'live' | 'manual';
  aiConfidence?: number;
  aiCorrected: boolean;
  ecologicalRisk: string;
  recommendedAction: string;
  detections: DetectionBox[];
  verification?: VerificationResult;
  possibleDuplicateOf?: string;
  source: 'smartphone' | 'drone' | 'sample';
  timeline: TimelineEvent[];
}

export interface SamplePreset {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  afterImage: string;
  lat: number;
  lng: number;
  zone: string;
  category: WasteCategory;
  severity: Severity;
  aiConfidence: number;
  ecologicalRisk: string;
  recommendedAction: string;
  description: string;
  detections: DetectionBox[];
}
