import samples from './sample-reports.json';
import { PollutionReport, SamplePreset, Severity, WasteCategory } from './types';

/** Mangroves in the sheltered lagoon east of Al Mirfa town. */
export const AL_MIRFA_CENTER: [number, number] = [24.09014, 53.52999];
export const AL_MIRFA_ZOOM = 16;

export const CLEANUP_CREWS = [
  'Illustrative Crew A',
  'Illustrative Crew B',
  'Illustrative Crew C',
  'Illustrative Crew D',
];

/** Outlines traced by hand over the satellite view. They are not survey boundaries. */
export const MANGROVE_HABITAT_ZONES: Array<{
  name: string;
  note: string;
  coords: [number, number][];
}> = [
  {
    name: 'Illustrative: lagoon mangroves',
    note: 'Traced from satellite view, not a survey',
    coords: [
      [24.09102, 53.52688],
      [24.09107, 53.52892],
      [24.09176, 53.52999],
      [24.09176, 53.53171],
      [24.09102, 53.53289],
      [24.09004, 53.53278],
      [24.08941, 53.5323],
      [24.08921, 53.52967],
      [24.08921, 53.52784],
      [24.0896, 53.52672],
    ],
  },
];

export const HOTSPOT_ZONES = [
  { name: 'Illustrative: West Channel Inlet', lat: 24.09088, lng: 53.52806, radius: 45 },
  { name: 'Illustrative: South Mangrove Edge', lat: 24.0895, lng: 53.53096, radius: 45 },
  { name: 'Illustrative: East Tidal Bend', lat: 24.09073, lng: 53.53278, radius: 40 },
];

export function calculatePriorityScore(params: {
  category: WasteCategory;
  severity: Severity;
  nearRoots?: boolean;
  entanglementRisk?: boolean;
  hoursOpen?: number;
}): { score: number; suggestedSeverity: Severity; reasons: string[] } {
  const reasons: string[] = [];
  let score = 20;

  const categoryWeights: Record<WasteCategory, number> = {
    'Fishing Net': 34,
    'Ropes & Lines': 28,
    'Plastic Bags': 20,
    'Plastic Bottles': 14,
    'Metal & Solid Waste': 18,
    'Unidentified Debris': 22,
  };
  score += categoryWeights[params.category] ?? 15;
  if (params.category === 'Fishing Net' || params.category === 'Ropes & Lines') {
    reasons.push('High wildlife & crab entanglement hazard');
  }

  const sevWeights: Record<Severity, number> = {
    Critical: 26,
    High: 18,
    Medium: 10,
    Low: 4,
  };
  score += sevWeights[params.severity];

  if (params.nearRoots !== false) {
    score += 12;
    reasons.push('Located within mangrove pneumatophore root zone');
  }
  if (params.entanglementRisk) {
    score += 10;
    reasons.push('Potential entanglement risk for roots and wildlife');
  }
  if ((params.hoursOpen ?? 0) > 24) {
    score += 8;
    reasons.push('Unresolved for >24 hours across tidal cycles');
  }

  const clamped = Math.min(100, Math.max(10, score));
  const suggestedSeverity: Severity =
    clamped >= 80 ? 'Critical' : clamped >= 62 ? 'High' : clamped >= 40 ? 'Medium' : 'Low';

  return { score: clamped, suggestedSeverity, reasons };
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'sample-ghost-net',
    name: 'Fishing net caught on a mangrove root',
    image: '/images/before.jpg',
    lat: 24.08988,
    lng: 53.52993,
    zone: 'Illustrative: West Channel Inlet',
    category: 'Fishing Net',
    severity: 'High',
    ecologicalRisk:
      'Nets caught on mangrove roots can trap fish, crabs and shorebirds when the tide returns.',
    recommendedAction: 'Visit at low tide and cut the net free without breaking roots.',
    description:
      'Stand on the sand, water on your left. Find the bent grey root: the orange net hangs on it.',
    detections: [
      {
        id: 'det-1',
        label: 'Fishing net',
        category: 'Fishing Net',
        bbox: [27, 50, 55, 46],
        isNatural: false,
      },
    ],
  },
];

export const INITIAL_REPORTS = samples as PollutionReport[];
