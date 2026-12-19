export type PillShape = 'oval' | 'round' | 'capsule' | 'oblong' | 'softgel' | 'syrup' | 'drops' | 'inhaler';

export interface PillVisualSpec {
  shape: PillShape;
  primaryColor: string;
  secondaryColor?: string;
  imprint: string;
  appearanceLabel: string;
  matchHint: string;
}

const PILL_CATALOG: { keywords: string[]; spec: PillVisualSpec }[] = [
  {
    keywords: ['metformin', 'glycomet', 'glucophage'],
    spec: {
      shape: 'oval',
      primaryColor: '#f8fafc',
      imprint: '500',
      appearanceLabel: 'White Oval Tablet',
      matchHint: 'Smooth white oval tablet, medium-large size.',
    },
  },
  {
    keywords: ['telmisartan', 'telma'],
    spec: {
      shape: 'oblong',
      primaryColor: '#fbcfe8',
      secondaryColor: '#ffffff',
      imprint: 'T40',
      appearanceLabel: 'Pink & White Oblong Tablet',
      matchHint: 'Two-tone pink/white capsule-shaped tablet.',
    },
  },
  {
    keywords: ['atorvastatin', 'atorva', 'rosuvas'],
    spec: {
      shape: 'round',
      primaryColor: '#f1f5f9',
      imprint: 'AT20',
      appearanceLabel: 'White Round Tablet',
      matchHint: 'Small round white film-coated tablet.',
    },
  },
  {
    keywords: ['glimepiride', 'amaryl'],
    spec: {
      shape: 'oblong',
      primaryColor: '#bbf7d0',
      imprint: 'G1',
      appearanceLabel: 'Light Green Oblong Tablet',
      matchHint: 'Small pale green scored tablet.',
    },
  },
  {
    keywords: ['pan-d', 'pand', 'pantoprazole', 'omez', 'omeprazole', 'razo'],
    spec: {
      shape: 'capsule',
      primaryColor: '#0284c7',
      secondaryColor: '#f8fafc',
      imprint: 'PAN',
      appearanceLabel: 'Blue & White Capsule',
      matchHint: 'Two-piece blue cap and white body capsule.',
    },
  },
  {
    keywords: ['evion', 'vitamin e', 'calcirol'],
    spec: {
      shape: 'softgel',
      primaryColor: '#10b981',
      imprint: '400',
      appearanceLabel: 'Green Softgel Capsule',
      matchHint: 'Translucent emerald-green oval softgel.',
    },
  },
  {
    keywords: ['dolo', 'paracetamol', 'crocin', 'calpol'],
    spec: {
      shape: 'oblong',
      primaryColor: '#ffffff',
      imprint: 'D650',
      appearanceLabel: 'White Scored Oblong Tablet',
      matchHint: 'White oblong tablet with center score line.',
    },
  },
  {
    keywords: ['augmentin', 'clavam', 'amoxicillin'],
    spec: {
      shape: 'oval',
      primaryColor: '#fefce8',
      imprint: 'AC',
      appearanceLabel: 'Off-White Oval Tablet',
      matchHint: 'Large cream-white oval film-coated tablet.',
    },
  },
  {
    keywords: ['azithral', 'azithromycin', 'azee'],
    spec: {
      shape: 'oval',
      primaryColor: '#f9a8d4',
      imprint: 'AZ5',
      appearanceLabel: 'Pink Oval Tablet',
      matchHint: 'Glossy pink oval tablet.',
    },
  },
  {
    keywords: ['montair', 'montelukast', 'cetzine', 'cetirizine', 'allegra'],
    spec: {
      shape: 'round',
      primaryColor: '#fef08a',
      imprint: 'MLC',
      appearanceLabel: 'Light Yellow Round Tablet',
      matchHint: 'Small round pale yellow/cream tablet.',
    },
  },
  {
    keywords: ['ecosprin', 'aspirin', 'clopilet'],
    spec: {
      shape: 'round',
      primaryColor: '#fda4af',
      imprint: '75',
      appearanceLabel: 'Small Pink Round Tablet',
      matchHint: 'Tiny enteric-coated pink/reddish round tablet.',
    },
  },
  {
    keywords: ['shelcal', 'calcium'],
    spec: {
      shape: 'oval',
      primaryColor: '#f8fafc',
      imprint: 'SC',
      appearanceLabel: 'White Large Oval Tablet',
      matchHint: 'Large white oval calcium tablet.',
    },
  },
  {
    keywords: ['thyronorm', 'levothyroxine', 'eltroxin'],
    spec: {
      shape: 'round',
      primaryColor: '#fed7aa',
      imprint: '50',
      appearanceLabel: 'Small Peach Round Tablet',
      matchHint: 'Very small round peach/off-white tablet.',
    },
  },
];

export function getPillVisualSpec(medicationName: string, dosage: string = ''): PillVisualSpec {
  const lower = `${medicationName} ${dosage}`.toLowerCase();

  if (lower.includes('syrup') || lower.includes('ml')) {
    return {
      shape: 'syrup',
      primaryColor: '#d97706',
      imprint: 'ML',
      appearanceLabel: 'Liquid Syrup Bottle',
      matchHint: 'Shake well and measure exact ml with dosing cap.',
    };
  }
  if (lower.includes('drop') || lower.includes('tears')) {
    return {
      shape: 'drops',
      primaryColor: '#0ea5e9',
      imprint: 'EYE',
      appearanceLabel: 'Dropper Bottle',
      matchHint: 'Clean dropper tip; instill prescribed drops.',
    };
  }
  if (lower.includes('inhaler') || lower.includes('puff') || lower.includes('foracort') || lower.includes('budecort')) {
    return {
      shape: 'inhaler',
      primaryColor: '#0284c7',
      secondaryColor: '#f8fafc',
      imprint: 'MDI',
      appearanceLabel: 'Metered-Dose Inhaler',
      matchHint: 'Shake canister and rinse mouth after inhalation.',
    };
  }

  for (const item of PILL_CATALOG) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return item.spec;
    }
  }

  if (lower.includes('capsule')) {
    return {
      shape: 'capsule',
      primaryColor: '#0ea5e9',
      secondaryColor: '#f8fafc',
      imprint: 'RX',
      appearanceLabel: 'Two-Tone Capsule',
      matchHint: 'Verify capsule strength on blister strip before taking.',
    };
  }

  return {
    shape: 'round',
    primaryColor: '#e2e8f0',
    imprint: 'RX',
    appearanceLabel: 'Standard White Tablet',
    matchHint: 'Verify tablet name and strength on blister pack.',
  };
}
