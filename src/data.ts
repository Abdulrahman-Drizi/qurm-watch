import { PollutionReport, SamplePreset, Severity, WasteCategory } from './types';

export const AL_MIRFA_CENTER: [number, number] = [24.1018, 53.4888];

export const CLEANUP_CREWS = [
  'Al Dhafra Coastal Unit A',
  'Mirfa Mangrove Rangers',
  'Marine Debris Response B',
  'Authorized Volunteer Team',
];

export const MANGROVE_HABITAT_ZONES: Array<{
  name: string;
  protectionLevel: string;
  coords: [number, number][];
}> = [
  {
    name: 'Al Mirfa West Mangrove Belt (Protected)',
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
    name: 'East Tidal Channel & Pneumatophore Flats',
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
  { name: 'West Channel Inlet', lat: 24.1041, lng: 53.4842, radius: 190 },
  { name: 'Fisherman’s Pier Edge', lat: 24.1006, lng: 53.4936, radius: 165 },
  { name: 'East Tidal Bend', lat: 24.1029, lng: 53.4968, radius: 140 },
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
    reasons.push('Active root/fauna entanglement detected');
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
    zone: 'West Channel Inlet',
    category: 'Fishing Net',
    severity: 'Critical',
    aiConfidence: 93,
    ecologicalRisk:
      'Ghost net wrapped around Avicennia marina prop roots; high risk of trapping juvenile fish, crabs, and shorebirds during high tide.',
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
        label: 'Mangrove Prop Roots (Natural — Excluded)',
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
    zone: 'Fisherman’s Pier Edge',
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

export const INITIAL_REPORTS: PollutionReport[] = [
  {
    id: 'QW-2026-001',
    title: 'Snagged Ghost Net on West Channel Roots',
    zone: 'West Channel Inlet',
    lat: 24.1043,
    lng: 53.4841,
    gpsAccuracyMeters: 4,
    category: 'Fishing Net',
    severity: 'Critical',
    priorityScore: 92,
    status: 'Verified',
    description:
      'Large green nylon fishing net wrapped around three mature mangrove clusters near the west inlet.',
    safetyNotes: 'Low-tide access only. Wear cut-resistant gloves and avoid stepping on pneumatophores.',
    reportedBy: 'Amna Al Mazrouei (Visitor)',
    assignedCrew: 'Al Dhafra Coastal Unit A',
    createdAt: '2026-12-12T08:15:00Z',
    updatedAt: '2026-12-13T11:40:00Z',
    verifiedAt: '2026-12-13T11:40:00Z',
    beforePhoto: '/images/before.jpg',
    afterPhoto: '/images/after.jpg',
    aiMode: 'demo',
    aiConfidence: 94,
    aiCorrected: false,
    ecologicalRisk: 'Severe entanglement hazard for juvenile marine fauna and root suffocation.',
    recommendedAction: 'Priority manual extraction at low tide with root-safe shears.',
    detections: [
      {
        id: 'd-001-1',
        label: 'Entangled Fishing Net',
        category: 'Fishing Net',
        confidence: 94,
        bbox: [20, 32, 50, 40],
        isNatural: false,
      },
      {
        id: 'd-001-2',
        label: 'Mangrove Roots (Natural — Excluded)',
        category: 'Natural Mangrove Root',
        confidence: 97,
        bbox: [56, 18, 30, 56],
        isNatural: true,
      },
    ],
    verification: {
      verdict: 'Appears removed',
      confidence: 92,
      notes:
        'Follow-up photo shows previously flagged net region clear of synthetic mesh; mangrove roots intact despite afternoon shadow shift.',
      mode: 'demo',
      analyzedAt: '2026-12-13T11:10:00Z',
    },
    source: 'smartphone',
    timeline: [
      {
        id: 't1',
        timestamp: '2026-12-12T08:15:00Z',
        actor: 'Amna Al Mazrouei',
        role: 'visitor',
        status: 'Reported',
        note: 'Submitted photo from west boardwalk with GPS lock (±4m).',
      },
      {
        id: 't2',
        timestamp: '2026-12-12T09:05:00Z',
        actor: 'Dr. Rashid Al Dhaheri',
        role: 'caretaker',
        status: 'Approved',
        note: 'Confirmed critical entanglement risk and approved for dispatch.',
      },
      {
        id: 't3',
        timestamp: '2026-12-12T09:20:00Z',
        actor: 'Dr. Rashid Al Dhaheri',
        role: 'caretaker',
        status: 'Assigned',
        note: 'Assigned to Al Dhafra Coastal Unit A.',
      },
      {
        id: 't4',
        timestamp: '2026-12-13T09:45:00Z',
        actor: 'Al Dhafra Coastal Unit A',
        role: 'crew',
        status: 'Awaiting Verification',
        note: 'Removed 1.8m net segment and uploaded follow-up evidence.',
      },
      {
        id: 't5',
        timestamp: '2026-12-13T11:40:00Z',
        actor: 'Dr. Rashid Al Dhaheri',
        role: 'caretaker',
        status: 'Verified',
        note: 'Before-and-after comparison confirmed full removal.',
      },
    ],
  },
  {
    id: 'QW-2026-002',
    title: 'Braided Mooring Rope & Buoy Fragments',
    zone: 'Fisherman’s Pier Edge',
    lat: 24.1004,
    lng: 53.4934,
    gpsAccuracyMeters: 6,
    category: 'Ropes & Lines',
    severity: 'High',
    priorityScore: 76,
    status: 'Awaiting Verification',
    description: 'Frayed polypropylene mooring rope tangled near tidal culvert.',
    safetyNotes: 'Slippery mudflat footing; use shoreline grabber hook.',
    reportedBy: 'Omar Al Suwaidi (Visitor)',
    assignedCrew: 'Mirfa Mangrove Rangers',
    createdAt: '2026-12-14T10:20:00Z',
    updatedAt: '2026-12-15T07:50:00Z',
    beforePhoto: '/images/before.jpg',
    afterPhoto: '/images/after.jpg',
    aiMode: 'demo',
    aiConfidence: 87,
    aiCorrected: true,
    ecologicalRisk: 'Synthetic fibers shed microplastics and can snare wading birds.',
    recommendedAction: 'Caretaker to review uploaded after-photo before closing case.',
    detections: [
      {
        id: 'd-002-1',
        label: 'Synthetic Rope',
        category: 'Ropes & Lines',
        confidence: 87,
        bbox: [26, 38, 40, 32],
        isNatural: false,
      },
    ],
    verification: {
      verdict: 'Appears removed',
      confidence: 89,
      notes: 'Rope bundle no longer visible in follow-up frame; awaiting caretaker final sign-off.',
      mode: 'demo',
      analyzedAt: '2026-12-15T07:51:00Z',
    },
    source: 'smartphone',
    timeline: [
      {
        id: 't21',
        timestamp: '2026-12-14T10:20:00Z',
        actor: 'Omar Al Suwaidi',
        role: 'visitor',
        status: 'Reported',
        note: 'Photo uploaded near Fisherman’s Pier.',
      },
      {
        id: 't22',
        timestamp: '2026-12-14T11:15:00Z',
        actor: 'Sara Al Kaabi',
        role: 'caretaker',
        status: 'Assigned',
        note: 'Corrected category to Ropes & Lines and assigned Mirfa Mangrove Rangers.',
      },
      {
        id: 't23',
        timestamp: '2026-12-15T07:50:00Z',
        actor: 'Mirfa Mangrove Rangers',
        role: 'crew',
        status: 'Awaiting Verification',
        note: 'Rope cleared; after-cleanup photo submitted.',
      },
    ],
  },
  {
    id: 'QW-2026-003',
    title: 'Plastic Bags Trapped in East Tidal Bend',
    zone: 'East Tidal Bend',
    lat: 24.1031,
    lng: 53.4969,
    gpsAccuracyMeters: 5,
    category: 'Plastic Bags',
    severity: 'High',
    priorityScore: 72,
    status: 'Assigned',
    description: 'Several single-use plastic bags caught on outer mangrove branches after windy evening.',
    safetyNotes: 'Accessible by kayak or shallow wading at slack tide.',
    reportedBy: 'Drone Survey #DS-14',
    assignedCrew: 'Marine Debris Response B',
    createdAt: '2026-12-14T15:10:00Z',
    updatedAt: '2026-12-14T16:30:00Z',
    beforePhoto: '/images/before.jpg',
    aiMode: 'demo',
    aiConfidence: 84,
    aiCorrected: false,
    ecologicalRisk: 'Ingestion risk for sea turtles and smothering of young mangrove seedlings.',
    recommendedAction: 'Deploy 2-person kayak team during morning slack tide.',
    detections: [
      {
        id: 'd-003-1',
        label: 'Trapped Plastic Film / Bags',
        category: 'Plastic Bags',
        confidence: 84,
        bbox: [32, 28, 36, 34],
        isNatural: false,
      },
    ],
    source: 'drone',
    timeline: [
      {
        id: 't31',
        timestamp: '2026-12-14T15:10:00Z',
        actor: 'Drone Operator',
        role: 'caretaker',
        status: 'Reported',
        note: 'Confirmed from aerial survey frame #DS-14 with manual map pin.',
      },
      {
        id: 't32',
        timestamp: '2026-12-14T16:30:00Z',
        actor: 'Sara Al Kaabi',
        role: 'caretaker',
        status: 'Assigned',
        note: 'Assigned to Marine Debris Response B.',
      },
    ],
  },
  {
    id: 'QW-2026-004',
    title: 'PET Bottles & Food Wrappers Along Sandbar',
    zone: 'North Lagoon Inlet',
    lat: 24.1066,
    lng: 53.4898,
    gpsAccuracyMeters: 7,
    category: 'Plastic Bottles',
    severity: 'Medium',
    priorityScore: 54,
    status: 'Under Review',
    description: 'Scattered plastic bottles and snack wrappers washed onto the northern sandbar.',
    safetyNotes: 'Standard shoreline access; no protected root intrusion needed.',
    reportedBy: 'Khalid Al Mansoori (Visitor)',
    createdAt: '2026-12-15T06:45:00Z',
    updatedAt: '2026-12-15T06:50:00Z',
    beforePhoto: '/images/before.jpg',
    aiMode: 'demo',
    aiConfidence: 81,
    aiCorrected: false,
    ecologicalRisk: 'Moderate; likely to disperse into deeper channels on next high tide.',
    recommendedAction: 'Approve and include in daily volunteer shoreline sweep.',
    detections: [
      {
        id: 'd-004-1',
        label: 'Plastic Bottles',
        category: 'Plastic Bottles',
        confidence: 81,
        bbox: [25, 45, 38, 28],
        isNatural: false,
      },
    ],
    source: 'smartphone',
    timeline: [
      {
        id: 't41',
        timestamp: '2026-12-15T06:45:00Z',
        actor: 'Khalid Al Mansoori',
        role: 'visitor',
        status: 'Reported',
        note: 'Submitted via mobile browser.',
      },
      {
        id: 't42',
        timestamp: '2026-12-15T06:50:00Z',
        actor: 'Qurm Watch Triage',
        role: 'system',
        status: 'Under Review',
        note: 'Queued for caretaker review.',
      },
    ],
  },
  {
    id: 'QW-2026-005',
    title: 'Corroded Metal Drum in Deep Mudflat',
    zone: 'West Channel Inlet',
    lat: 24.1021,
    lng: 53.4818,
    gpsAccuracyMeters: 8,
    category: 'Metal & Solid Waste',
    severity: 'High',
    priorityScore: 70,
    status: 'Inaccessible',
    description: 'Partially buried rusted metal container inside dense mangrove root interior.',
    safetyNotes: 'Sharp corroded edges & unstable soft mud; requires specialized extraction rig.',
    reportedBy: 'Mirfa Mangrove Rangers',
    assignedCrew: 'Al Dhafra Coastal Unit A',
    createdAt: '2026-12-11T12:00:00Z',
    updatedAt: '2026-12-13T14:20:00Z',
    beforePhoto: '/images/before.jpg',
    aiMode: 'demo',
    aiConfidence: 79,
    aiCorrected: false,
    ecologicalRisk: 'Potential localized rust/residue leaching; sharp metal hazard.',
    recommendedAction: 'Escalate to environmental authority for low-impact winch extraction.',
    detections: [
      {
        id: 'd-005-1',
        label: 'Corroded Metal Container',
        category: 'Metal & Solid Waste',
        confidence: 79,
        bbox: [36, 38, 30, 32],
        isNatural: false,
      },
    ],
    source: 'smartphone',
    timeline: [
      {
        id: 't51',
        timestamp: '2026-12-11T12:00:00Z',
        actor: 'Mirfa Mangrove Rangers',
        role: 'crew',
        status: 'Reported',
        note: 'Logged during routine patrol.',
      },
      {
        id: 't52',
        timestamp: '2026-12-13T14:20:00Z',
        actor: 'Al Dhafra Coastal Unit A',
        role: 'crew',
        status: 'Inaccessible',
        note: 'Flagged as inaccessible without damaging dense root mat; escalated.',
      },
    ],
  },
];
