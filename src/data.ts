import samples from './sample-reports.json';
import { PollutionReport, SamplePreset, Severity, WasteCategory } from './types';

export const AL_MIRFA_CENTER: [number, number] = [24.1018, 53.4888];

export const CLEANUP_CREWS = [
  'Illustrative Crew A',
  'Illustrative Crew B',
  'Illustrative Crew C',
  'Illustrative Crew D',
];

export const MANGROVE_HABITAT_ZONES: Array<{
  name: string;
  protectionLevel: string;
  coords: [number, number][];
}> = [
  {
    name: 'Illustrative: Al Mirfa West Mangrove Belt (Protected)',
    protectionLevel: 'Core Nursery Zone',
    coords: [
      [24.1062, 53.4795],
      [24.1088, 53.4865],
      [24.1045, 53.4912],
      [24.0998, 53.4872],
      [24.1012, 53.4804],
    ],
  },
  {
    name: 'Illustrative: East Tidal Channel & Pneumatophore Flats',
    protectionLevel: 'Sensitive Habitat',
    coords: [
      [24.1036, 53.4922],
      [24.1064, 53.4988],
      [24.1002, 53.5015],
      [24.0972, 53.4951],
    ],
  },
];

export const HOTSPOT_ZONES = [
  { name: 'Illustrative: West Channel Inlet', lat: 24.1041, lng: 53.4842, radius: 190 },
  { name: 'Illustrative: Fisherman’s Pier Edge', lat: 24.1006, lng: 53.4936, radius: 165 },
  { name: 'Illustrative: East Tidal Bend', lat: 24.1029, lng: 53.4968, radius: 140 },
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
    name: 'Entangled Fishing Net in Mangrove Roots',
    subtitle: 'Flagship Hackathon Case · Includes matching Before & After evidence',
    image: '/images/before.jpg',
    afterImage: '/images/after.jpg',
    lat: 24.1038,
    lng: 53.4851,
    zone: 'Illustrative: West Channel Inlet',
    category: 'Fishing Net',
    severity: 'Critical',
    aiConfidence: 93,
    ecologicalRisk:
      'Ghost net wrapped around Avicennia marina pencil-like breathing roots (pneumatophores); high risk of trapping juvenile fish, crabs, and shorebirds during high tide.',
    recommendedAction:
      'Dispatch trained coastal crew at low tide with line-cutters to untangle without snapping aerial roots.',
    description:
      'Abandoned monofilament fishing net snagged tightly across mangrove roots along the shallow west channel.',
    detections: [
      {
        id: 'det-1',
        label: 'Abandoned Fishing Net',
        category: 'Fishing Net',
        confidence: 93,
        bbox: [22, 34, 48, 38],
        isNatural: false,
      },
      {
        id: 'det-2',
        label: 'Illustrative mangrove roots (Natural — Excluded)',
        category: 'Natural Mangrove Root',
        confidence: 96,
        bbox: [10, 12, 30, 52],
        isNatural: true,
      },
    ],
  },
  {
    id: 'sample-bottles-channel',
    name: 'Clustered Plastic Bottles at Tidal Line',
    subtitle: 'High-tide accumulation along eastern boardwalk',
    image: '/images/before.jpg',
    afterImage: '/images/after.jpg',
    lat: 24.1011,
    lng: 53.4944,
    zone: 'Illustrative: Fisherman’s Pier Edge',
    category: 'Plastic Bottles',
    severity: 'Medium',
    aiConfidence: 88,
    ecologicalRisk:
      'UV degradation breaks PET bottles into microplastics inside tidal sediment.',
    recommendedAction:
      'Schedule routine shoreline sweep with grabbers and mesh collection sacks.',
    description: 'Accumulation of beverage bottles washed into the eastern tidal pocket.',
    detections: [
      {
        id: 'det-b1',
        label: 'Plastic Beverage Containers',
        category: 'Plastic Bottles',
        confidence: 88,
        bbox: [28, 42, 36, 30],
        isNatural: false,
      },
    ],
  },
];

export const INITIAL_REPORTS = samples as PollutionReport[];
