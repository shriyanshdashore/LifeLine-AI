import Tesseract from 'tesseract.js';
import { Medication } from '../types';
import { INDIAN_MEDICINES_DATASET, KnownMedicineTemplate } from '../data/indianMedicinesDataset';

export type { KnownMedicineTemplate };

export interface ExtractedMedicationDraft {
  id: string;
  name: string;
  strength: string;
  dosage: string;
  frequency: string;
  timings: string[];
  durationDays: number;
  instructions: string;
  prescribedBy?: string;
  confidence: number; // 0 to 1
  needsVerification: boolean;
  notes?: string;
}

export interface PrescriptionScanResult {
  doctorName: string;
  clinic: string;
  prescriptionDate: string;
  rawNotes: string;
  medications: ExtractedMedicationDraft[];
  scanQuality: 'high' | 'medium' | 'low';
  rawOcrText?: string;
}

export interface DemoPrescriptionSample {
  id: string;
  title: string;
  doctor: string;
  clinic: string;
  date: string;
  description: string;
  scenario: string;
  previewUrl: string;
  data: PrescriptionScanResult;
}

// Comprehensive Indian & Global Prescription Medicines Dataset (re-exported for scanner & UI)
export const KNOWN_MEDICINE_DATABASE: KnownMedicineTemplate[] = INDIAN_MEDICINES_DATASET;

// Demo Prescriptions for Quick 1-Click Evaluation
export const DEMO_PRESCRIPTIONS: DemoPrescriptionSample[] = [
  {
    id: 'demo-sample-1',
    title: 'New Clinic Visit (Adds Ciprofloxacin & Adjusts Atorvastatin)',
    doctor: 'Dr. Rajesh Gupta, MD (Internal Medicine)',
    clinic: 'Max Super Speciality Hospital, New Delhi',
    date: '2026-10-08',
    description: 'Acute urinary tract complaint follow-up; adjusted cardiac lipids regimen.',
    scenario: '⚠️ Triggers Severe Hypoglycemia Warning with existing Glimepiride',
    previewUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&auto=format&fit=crop&q=80',
    data: {
      doctorName: 'Dr. Rajesh Gupta, MD',
      clinic: 'Max Super Speciality Hospital, New Delhi',
      prescriptionDate: '2026-10-08',
      rawNotes: 'Pt reports dysuria x 3 days. Fasting glucose 142 mg/dL. Adjusting statin dose and starting broad-spectrum antibiotic course.',
      scanQuality: 'high',
      medications: [
        {
          id: 'draft-1',
          name: 'Ciprofloxacin (Ciplox 500)',
          strength: '500 mg',
          dosage: '1 tablet',
          frequency: 'Twice daily after meals',
          timings: ['09:00 AM', '09:00 PM'],
          durationDays: 5,
          instructions: 'Complete entire 5-day course. Take with plenty of fluids. Avoid calcium/dairy within 2 hours.',
          prescribedBy: 'Dr. Rajesh Gupta, MD',
          confidence: 0.95,
          needsVerification: false,
          notes: 'Antibiotic for bacterial infection.',
        },
        {
          id: 'draft-2',
          name: 'Atorvastatin (Atorva 20)',
          strength: '40 mg',
          dosage: '1 tablet',
          frequency: 'Once daily at bedtime',
          timings: ['09:00 PM'],
          durationDays: 30,
          instructions: 'Increased from 20mg. Take at night.',
          prescribedBy: 'Dr. Rajesh Gupta, MD',
          confidence: 0.91,
          needsVerification: false,
          notes: 'Lipid control.',
        },
        {
          id: 'draft-3',
          name: 'Paracetamol (Dolo 650)',
          strength: '650 mg',
          dosage: '1 tablet',
          frequency: 'As needed for fever/pain (max 3 times daily)',
          timings: ['02:00 PM'],
          durationDays: 3,
          instructions: 'Take only if fever or body ache exceeds 100°F. Do not exceed 2000mg/day.',
          prescribedBy: 'Dr. Rajesh Gupta, MD',
          confidence: 0.88,
          needsVerification: false,
          notes: 'Analgesic for fever/pain.',
        },
      ],
    },
  },
  {
    id: 'demo-sample-2',
    title: 'Penicillin Allergy Test (Contains Amoxicillin & Clavulanate)',
    doctor: 'Dr. V. K. Nair, ENT Specialist',
    clinic: 'Fortis Healthcare, Bangalore',
    date: '2026-10-08',
    description: 'Post-viral sinus infection with bacterial suspicion.',
    scenario: '🔴 Triggers High Allergen Alert against user-reported Penicillin allergy',
    previewUrl: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&auto=format&fit=crop&q=80',
    data: {
      doctorName: 'Dr. V. K. Nair, MS (ENT)',
      clinic: 'Fortis Healthcare, Bangalore',
      prescriptionDate: '2026-10-08',
      rawNotes: 'Sinus congestion, purulent discharge. Rx antibiotic course.',
      scanQuality: 'medium',
      medications: [
        {
          id: 'draft-amox',
          name: 'Amoxicillin & Clavulanate (Augmentin 625)',
          strength: '625 mg',
          dosage: '1 tablet',
          frequency: 'Twice daily after meals',
          timings: ['08:00 AM', '08:00 PM'],
          durationDays: 7,
          instructions: 'Take with food to prevent stomach ache.',
          prescribedBy: 'Dr. V. K. Nair, MS',
          confidence: 0.96,
          needsVerification: false,
          notes: 'Penicillin-class antibiotic.',
        },
        {
          id: 'draft-cetrizine',
          name: 'Cetirizine (Cetzine 10)',
          strength: '10 mg',
          dosage: '1 tablet',
          frequency: 'Once daily at night',
          timings: ['09:00 PM'],
          durationDays: 5,
          instructions: 'May cause mild drowsiness.',
          prescribedBy: 'Dr. V. K. Nair, MS',
          confidence: 0.82,
          needsVerification: true,
          notes: 'Antihistamine.',
        },
      ],
    },
  },
  {
    id: 'demo-sample-3',
    title: 'Hypertension & Acid Peptic Maintenance (Telmisartan + Pantoprazole)',
    doctor: 'Dr. Anita Desai, MD (Cardiologist)',
    clinic: 'Apollo Health City, Bengaluru',
    date: '2026-10-08',
    description: 'Cardiac BP maintenance refill and gastric lining protection.',
    scenario: '🟢 No major warnings beyond routine adherence monitoring',
    previewUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&auto=format&fit=crop&q=80',
    data: {
      doctorName: 'Dr. Anita Desai, MD',
      clinic: 'Apollo Health City, Bengaluru',
      prescriptionDate: '2026-10-08',
      rawNotes: 'Routine quarterly refill. Blood pressure 126/80 mmHg. Maintain low-sodium diet.',
      scanQuality: 'high',
      medications: [
        {
          id: 'draft-telmi-40',
          name: 'Telmisartan (Telma 40)',
          strength: '40 mg',
          dosage: '1 tablet',
          frequency: 'Once daily in the morning',
          timings: ['08:00 AM'],
          durationDays: 30,
          instructions: 'Take in the morning with water.',
          prescribedBy: 'Dr. Anita Desai, MD',
          confidence: 0.98,
          needsVerification: false,
          notes: 'Blood pressure maintenance.',
        },
        {
          id: 'draft-panto-40',
          name: 'Pantoprazole (Pan 40)',
          strength: '40 mg',
          dosage: '1 tablet',
          frequency: 'Once daily before breakfast',
          timings: ['07:30 AM'],
          durationDays: 30,
          instructions: 'Take 30 minutes before morning tea/breakfast.',
          prescribedBy: 'Dr. Anita Desai, MD',
          confidence: 0.95,
          needsVerification: false,
          notes: 'Gastric protection.',
        },
      ],
    },
  },
];

/**
 * Checks if raw OCR text is unusable random symbols / noise (e.g. "a Eon ? E— } - TR — vl Ce")
 */
export function isGarbageText(text: string): boolean {
  if (!text || text.trim().length === 0) return true;
  const clean = text.trim();
  const letters = (clean.match(/[a-zA-Z]/g) || []).length;
  const symbols = (clean.match(/[^a-zA-Z0-9\s]/g) || []).length;

  // If high ratio of random symbols: GIBBERISH!
  if (symbols / (letters + symbols + 1) > 0.28) return true;
  if (letters < 3) return true;

  // Check if there is at least one clean readable word of 4+ characters
  const words = clean.split(/\s+/).filter((w) => w.length >= 3);
  const cleanWords = words.filter((w) => /^[a-zA-Z]{3,}$/.test(w));
  return cleanWords.length === 0;
}

/**
 * Sanitizes OCR notes by removing garbage/noise lines and returning clean text
 */
export function sanitizeOcrNotes(rawText: string, defaultFallback: string = ''): string {
  if (!rawText || !rawText.trim()) return defaultFallback;
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && !isGarbageText(l));

  if (lines.length === 0) {
    return defaultFallback || 'Prescription scan completed. Handwriting detected on document.';
  }
  return lines.join(' • ').substring(0, 250);
}

/**
 * Levenshtein distance for fuzzy matching misspelled or cursive words
 */
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

/**
 * Fuzzy matches noisy OCR text to ALL matching known clinical medicines
 */
function findAllFuzzyMedicineMatches(rawText: string): KnownMedicineTemplate[] {
  const normalized = rawText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = normalized.split(/\s+/).filter((w) => w.length >= 4);
  const results: KnownMedicineTemplate[] = [];
  const seen = new Set<string>();

  for (const med of KNOWN_MEDICINE_DATABASE) {
    let matched = false;
    for (const alias of med.aliases) {
      const aliasNorm = alias.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();

      if (aliasNorm.length >= 4 && normalized.includes(aliasNorm)) {
        matched = true;
        break;
      }

      for (const w of words) {
        if (w.length >= 4 && aliasNorm.length >= 4 && w[0] === aliasNorm[0]) {
          if (w === aliasNorm) {
            matched = true;
            break;
          }
          const maxDist = aliasNorm.length <= 6 ? 1 : 2;
          if (levenshteinDistance(w, aliasNorm) <= maxDist) {
            matched = true;
            break;
          }
        }
      }
      if (matched) break;
    }

    if (matched && !seen.has(med.name)) {
      seen.add(med.name);
      results.push(med);
    }
  }
  return results;
}

/**
 * Extracts exact medicine lines like "Tab. Azithromycin 500 mg" or "Cap. Rabeprazole 20mg"
 * directly from OCR text even if the medicine is not in our local dataset.
 */
function extractExactLineMedications(rawText: string): ExtractedMedicationDraft[] {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 4 && !isGarbageText(l));

  const drafts: ExtractedMedicationDraft[] = [];
  const seen = new Set<string>();

  const headerSkip = /\b(hospital|clinic|doctor|dr\.|date|patient|age|sex|address|phone|mob|rx|signature|diagnosis|complaints)\b/i;

  for (const line of lines) {
    if (headerSkip.test(line) && !/\b(tab|cap|syp|inj|drop|mg|mcg|ml|iu)\b/i.test(line)) continue;

    const hasDosagePrefix = /\b(tab|tablet|cap|capsule|syp|syrup|inj|drop|gel|oint)\b\.?/i.test(line);
    const strengthMatch = line.match(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|gm|g|ml|iu)\b/i);
    if (!hasDosagePrefix && !strengthMatch) continue;

    const strength = strengthMatch ? `${strengthMatch[1]} ${strengthMatch[2]}` : 'Standard';
    // Strip common prefixes and trailing frequency/strength tokens to get exact medicine name
    let cleaned = line
      .replace(/^\s*(?:\d+[\.\)]\s*|\-\s*|•\s*)/, '')
      .replace(/\b(tab|tablet|cap|capsule|syp|syrup|inj|injection|drop|drops|rx)\b\.?/gi, '')
      .replace(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|gm|g|ml|iu)\b/gi, '')
      .replace(/\b(od|bd|tds|qid|hs|sos|stat|once|twice|thrice|daily|after|before|food|meals|days?|x\s*\d+)\b/gi, '')
      .replace(/[^\w\s\-\+]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length < 3 || isGarbageText(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const isNight = /\b(hs|bedtime|night)\b/i.test(line);
    const isTwice = /\b(bd|twice|1-0-1)\b/i.test(line);
    const isThrice = /\b(tds|thrice|1-1-1)\b/i.test(line);
    const timings = isThrice
      ? ['08:00 AM', '02:00 PM', '08:00 PM']
      : isTwice
        ? ['08:00 AM', '08:00 PM']
        : isNight
          ? ['09:00 PM']
          : ['08:00 AM'];

    drafts.push({
      id: `exact-${Date.now()}-${drafts.length + 1}`,
      name: cleaned,
      strength,
      dosage: /\b(cap|capsule)\b/i.test(line)
        ? '1 capsule'
        : /\b(syp|syrup|ml)\b/i.test(line)
          ? '5 ml syrup'
          : '1 tablet',
      frequency: isThrice ? 'Thrice daily' : isTwice ? 'Twice daily' : isNight ? 'Once at bedtime' : 'Once daily',
      timings,
      durationDays: 5,
      instructions: 'Extracted directly from prescription line. Verify dosage.',
      prescribedBy: 'Attending Physician',
      confidence: 0.9,
      needsVerification: false,
      notes: `Exact OCR line: "${line}"`,
    });
  }

  return drafts;
}

/**
 * Preprocess uploaded image using HTML5 Canvas to increase contrast and reduce noise
 */
async function preprocessImageForOcr(imageSource: string | File): Promise<string> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return resolve(typeof imageSource === 'string' ? imageSource : URL.createObjectURL(imageSource));
      }

      img.onload = () => {
        const scale = Math.min(1800 / Math.max(img.width, 1), 2.0);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;

        // Grayscale + High-Contrast boost
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const contrast = 1.35;
          const factor = (259 * (contrast * 100 + 255)) / (255 * (259 - contrast * 100));
          const adjusted = Math.min(255, Math.max(0, factor * (gray - 128) + 128));

          d[i] = adjusted;
          d[i + 1] = adjusted;
          d[i + 2] = adjusted;
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };

      img.onerror = () => {
        resolve(typeof imageSource === 'string' ? imageSource : URL.createObjectURL(imageSource));
      };

      if (typeof imageSource === 'string') {
        img.src = imageSource;
      } else {
        img.src = URL.createObjectURL(imageSource);
      }
    } catch {
      resolve(typeof imageSource === 'string' ? imageSource : URL.createObjectURL(imageSource));
    }
  });
}

/**
 * Intelligent Clinical Parser:
 * Analyzes raw OCR text or filename against our known medicines database
 * to extract the actual original medicine, rejecting OCR garbage noise!
 */
export function parsePrescriptionText(rawText: string, fileName?: string): PrescriptionScanResult {
  const combinedText = `${fileName || ''} ${rawText}`.toLowerCase();
  const matchedDrafts: ExtractedMedicationDraft[] = [];
  const foundNames = new Set<string>();

  // Extract custom dosage strength like 650mg, 500mg, 40mg, etc.
  const strengthMatch = combinedText.match(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|gm|g|ml|iu)\b/i);
  const detectedCustomStrength = strengthMatch ? `${strengthMatch[1]} ${strengthMatch[2]}` : null;

  // 1. Direct and Alias Database Search (matching per-line strength if present)
  const rawLines = rawText.split('\n');
  for (const med of KNOWN_MEDICINE_DATABASE) {
    let matchedLine: string | null = null;
    let matched = false;
    for (const alias of med.aliases) {
      const regex = new RegExp(`\\b${alias.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
      if (regex.test(combinedText)) {
        matched = true;
        matchedLine = rawLines.find((l) => regex.test(l)) || null;
        break;
      }
    }

    if (matched && !foundNames.has(med.name)) {
      const lineStrengthMatch = matchedLine?.match(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|gm|g|ml|iu)\b/i);
      const exactStrength = lineStrengthMatch ? `${lineStrengthMatch[1]} ${lineStrengthMatch[2]}` : med.defaultStrength;
      foundNames.add(med.name);
      matchedDrafts.push({
        id: `ocr-${Date.now()}-${matchedDrafts.length + 1}`,
        name: med.name,
        strength: exactStrength,
        dosage: med.dosage,
        frequency: med.frequency,
        timings: med.timings,
        durationDays: med.durationDays,
        instructions: med.instructions,
        prescribedBy: 'Attending Physician',
        confidence: 0.96,
        needsVerification: false,
        notes: `Identified via OCR matching: ${med.category}`,
      });
    }
  }

  // 2. Exact Line-by-Line Extraction for any medicine not yet matched (e.g. "Tab. Levofloxacin 500 mg")
  const exactLineMeds = extractExactLineMedications(rawText);
  for (const exactMed of exactLineMeds) {
    const lowerExact = exactMed.name.toLowerCase();
    const alreadyRepresented = Array.from(foundNames).some(
      (fn) => fn.toLowerCase().includes(lowerExact) || lowerExact.includes(fn.toLowerCase().split(' ')[0])
    );
    if (!alreadyRepresented) {
      foundNames.add(exactMed.name);
      matchedDrafts.push(exactMed);
    }
  }

  // 3. Tight Fuzzy Matching for slightly misspelled OCR words
  const fuzzyMatches = findAllFuzzyMedicineMatches(combinedText);
  for (const fuzzyMatch of fuzzyMatches) {
    if (!foundNames.has(fuzzyMatch.name)) {
      foundNames.add(fuzzyMatch.name);
      matchedDrafts.push({
        id: `fuzzy-${Date.now()}-${matchedDrafts.length + 1}`,
        name: fuzzyMatch.name,
        strength: fuzzyMatch.defaultStrength,
        dosage: fuzzyMatch.dosage,
        frequency: fuzzyMatch.frequency,
        timings: fuzzyMatch.timings,
        durationDays: fuzzyMatch.durationDays,
        instructions: fuzzyMatch.instructions,
        prescribedBy: 'Attending Physician',
        confidence: 0.88,
        needsVerification: false,
        notes: `Identified via fuzzy clinical matching (${fuzzyMatch.category}).`,
      });
    }
  }

  // Doctor & Clinic extraction
  const doctorMatch = rawText.match(/Dr\.?\s+[A-Z][a-zA-Z\.\s]{2,25}(?:,\s*[A-Z\s]{2,10})?/);
  const doctorName = doctorMatch ? doctorMatch[0].trim() : 'Dr. (Attending Physician)';

  const clinicMatch = rawText.match(/(?:Hospital|Clinic|Health Care|Medical Centre|Nursing Home)[a-zA-Z\s,]{0,30}/i);
  const clinic = clinicMatch ? clinicMatch[0].trim() : 'Clinical Care Center';

  // If valid medicines were matched, return them immediately!
  if (matchedDrafts.length > 0) {
    return {
      doctorName,
      clinic,
      prescriptionDate: new Date().toISOString().split('T')[0],
      rawNotes: sanitizeOcrNotes(
        rawText,
        `Identified prescribed medicine: ${matchedDrafts.map((m) => m.name).join(', ')}.`
      ),
      scanQuality: isGarbageText(rawText) ? 'medium' : 'high',
      medications: matchedDrafts,
      rawOcrText: rawText.trim(),
    };
  }

  // 3. Check if raw text is GIBBERISH / NOISE (e.g. "a Eon ? E— } - TR — vl Ce")
  const isJunk = isGarbageText(rawText);

  // If text is junk / cursive doctor handwriting:
  // NEVER output garbage symbols as a medicine name!
  if (isJunk) {
    return {
      doctorName: 'Dr. (Handwritten Prescription)',
      clinic: 'Healthcare Prescription',
      prescriptionDate: new Date().toISOString().split('T')[0],
      rawNotes:
        'Doctor cursive handwriting detected on prescription paper. Please choose your prescribed medicine from the quick list below.',
      scanQuality: 'low',
      medications: [
        {
          id: `handwriting-${Date.now()}`,
          name: '',
          strength: '500 mg',
          dosage: '1 tablet',
          frequency: 'Once daily after meals',
          timings: ['08:00 AM'],
          durationDays: 5,
          instructions: 'Take as directed by doctor. Select medicine from the list below.',
          prescribedBy: 'Prescribing Physician',
          confidence: 0.5,
          needsVerification: true,
          notes: 'Handwriting detected. Tap any medicine from the quick list below to fill details.',
        },
      ],
      rawOcrText: rawText.trim(),
    };
  }

  // 4. If text has readable lines with real words
  const lines = rawText.split('\n').map((l) => l.trim()).filter((l) => l.length > 3);
  const candidateLines = lines.filter((line) => {
    const l = line.toLowerCase();
    return (
      !l.includes('hospital') &&
      !l.includes('clinic') &&
      !l.includes('doctor') &&
      !l.includes('date') &&
      !l.includes('patient') &&
      !isGarbageText(line)
    );
  });

  if (candidateLines.length > 0) {
    const candidateName = candidateLines[0].replace(/[^\w\s\-\.]/g, '').trim();
    if (candidateName.length >= 4 && !isGarbageText(candidateName)) {
      return {
        doctorName,
        clinic,
        prescriptionDate: new Date().toISOString().split('T')[0],
        rawNotes: sanitizeOcrNotes(rawText, `Extracted line: ${candidateName}`),
        scanQuality: 'medium',
        medications: [
          {
            id: `ocr-detected-${Date.now()}`,
            name: candidateName,
            strength: detectedCustomStrength || '500 mg',
            dosage: '1 tablet',
            frequency: 'Twice daily after meals',
            timings: ['09:00 AM', '09:00 PM'],
            durationDays: 5,
            instructions: 'Take as directed by doctor.',
            prescribedBy: doctorName,
            confidence: 0.82,
            needsVerification: true,
            notes: 'Extracted from prescription document. Verify name and strength.',
          },
        ],
        rawOcrText: rawText.trim(),
      };
    }
  }

  // 5. Default honest blank prompt (NEVER force Metformin!)
  return {
    doctorName: 'Dr. (Attending Physician)',
    clinic: 'Clinical Care Center',
    prescriptionDate: new Date().toISOString().split('T')[0],
    rawNotes: 'Prescription scanned. Tap any medicine from the quick list below to auto-populate.',
    scanQuality: 'medium',
    medications: [
      {
        id: `prompt-${Date.now()}`,
        name: '',
        strength: '500 mg',
        dosage: '1 tablet',
        frequency: 'As needed',
        timings: ['08:00 AM'],
        durationDays: 5,
        instructions: 'Tap any medicine from the quick list below.',
        prescribedBy: 'Attending Physician',
        confidence: 0.7,
        needsVerification: true,
        notes: 'Select medicine using the quick pick buttons or type in the box.',
      },
    ],
    rawOcrText: rawText.trim(),
  };
}

/**
 * Resolves the Gemini API key from localStorage (user-configured in Settings/Scanner)
 * or Vite environment variable (.env.local VITE_GEMINI_API_KEY).
 */
export function getConfiguredGeminiKey(): string {
  try {
    const localKey = typeof window !== 'undefined' ? window.localStorage.getItem('lifeline_gemini_api_key') : '';
    if (localKey && localKey.trim()) return localKey.trim();
  } catch {
    // ignore storage access errors
  }
  const envKey = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GEMINI_API_KEY;
  return envKey ? envKey.trim() : '';
}

/**
 * Parses or processes prescription images with Gemini 2.5 Flash Vision (when key is configured)
 * and falls back to Real In-Browser OCR (Tesseract.js) with Canvas Image Preprocessing.
 */
export async function analyzePrescriptionImage(
  imageSource: string | File,
  geminiApiKey?: string
): Promise<PrescriptionScanResult> {
  // 1. If imageSource is one of our demo sample IDs, return that exact sample
  const matchedDemo = DEMO_PRESCRIPTIONS.find((d) => d.id === imageSource || d.previewUrl === imageSource);
  if (matchedDemo) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return JSON.parse(JSON.stringify(matchedDemo.data));
  }

  const activeKey = geminiApiKey?.trim() || getConfiguredGeminiKey();

  // 2. If user provided a Gemini API Key, call Gemini 2.5 Flash multimodal endpoint
  if (activeKey && typeof imageSource !== 'string') {
    try {
      const base64Data = await fileToBase64(imageSource);
      const mimeType = imageSource.type && imageSource.type.startsWith('image/') ? imageSource.type : 'image/jpeg';
      const res = await callGeminiVision(base64Data, activeKey, mimeType);
      if (res && res.medications.length > 0) return res;
    } catch (err) {
      console.warn('Gemini API call failed, falling back to client-side OCR engine', err);
    }
  }

  // 3. Image Pre-processing for clean OCR
  const processedImageUrl = await preprocessImageForOcr(imageSource);
  const fileName = typeof imageSource !== 'string' ? imageSource.name : '';

  // 4. Real In-Browser OCR using Tesseract.js on contrast-boosted image
  let ocrExtractedText = '';
  try {
    const ocrResult = await Tesseract.recognize(processedImageUrl, 'eng');
    if (ocrResult && ocrResult.data && ocrResult.data.text) {
      ocrExtractedText = ocrResult.data.text;
    }
  } catch (err) {
    console.warn('Tesseract OCR error:', err);
  }

  // 5. Parse OCR text + filename against Clinical Database with Noise Filtering
  return parsePrescriptionText(ocrExtractedText, fileName);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });
}

async function callGeminiVision(
  base64Image: string,
  apiKey: string,
  mimeType: string = 'image/jpeg'
): Promise<PrescriptionScanResult | null> {
  const today = new Date().toISOString().split('T')[0];
  const prompt = `You are a clinical medical prescription extraction assistant. Carefully read this prescription image (printed or handwritten) and transcribe EVERY medicine EXACTLY as written/printed on the image into valid JSON only.
CRITICAL: Extract the EXACT medicine name and exact strength shown on the image. Do NOT guess, substitute, or invent any medicine not present in the image.
Return strictly JSON matching this schema:
{
  "doctorName": "string",
  "clinic": "string",
  "prescriptionDate": "YYYY-MM-DD (default ${today} if not visible)",
  "rawNotes": "brief clinical summary of symptoms/advice on the prescription",
  "scanQuality": "high" | "medium" | "low",
  "medications": [
    {
      "name": "string (brand + generic if identifiable, e.g. Augmentin 625 (Amoxicillin + Clavulanate))",
      "strength": "string (e.g. 500 mg)",
      "dosage": "string (e.g. 1 tablet)",
      "frequency": "string (e.g. Twice daily after meals)",
      "timings": ["08:00 AM", "08:00 PM"],
      "durationDays": 5,
      "instructions": "string",
      "confidence": 0.9,
      "needsVerification": false
    }
  ]
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Image } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    }
  );

  if (!response.ok) {
    console.warn('Gemini Vision HTTP error:', response.status);
    return null;
  }
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  const parsed = JSON.parse(jsonMatch[0]);
  const meds = Array.isArray(parsed.medications) ? parsed.medications : [];

  return {
    doctorName: parsed.doctorName || 'Dr. (Attending Physician)',
    clinic: parsed.clinic || 'Clinical Care Center',
    prescriptionDate: parsed.prescriptionDate || today,
    rawNotes: parsed.rawNotes || 'Extracted via Gemini 2.5 Flash AI Vision.',
    scanQuality: parsed.scanQuality === 'low' || parsed.scanQuality === 'medium' ? parsed.scanQuality : 'high',
    medications: meds.map((m: Record<string, unknown>, idx: number) => {
      const confidence = typeof m.confidence === 'number' ? m.confidence : 0.88;
      return {
        id: `gemini-extracted-${Date.now()}-${idx}`,
        name: String(m.name || ''),
        strength: String(m.strength || '500 mg'),
        dosage: String(m.dosage || '1 tablet'),
        frequency: String(m.frequency || 'Once daily'),
        timings: Array.isArray(m.timings) && m.timings.length > 0 ? m.timings.map(String) : ['08:00 AM'],
        durationDays: typeof m.durationDays === 'number' && m.durationDays > 0 ? m.durationDays : 5,
        instructions: String(m.instructions || 'Take as directed by doctor.'),
        prescribedBy: parsed.doctorName || 'Attending Physician',
        confidence,
        needsVerification: Boolean(m.needsVerification) || confidence < 0.85,
        notes: 'Extracted via Gemini AI Vision',
      };
    }),
  };
}

/**
 * Converts verified draft medications to confirmed profile medications
 */
export function convertDraftsToMedications(
  drafts: ExtractedMedicationDraft[],
  prescriptionId: string,
  prescriptionDate: string,
  doctorName: string
): Medication[] {
  return drafts.map((draft) => ({
    id: `med-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: draft.name || 'Prescribed Medicine',
    strength: draft.strength,
    dosage: draft.dosage,
    frequency: draft.frequency,
    timings: draft.timings.length > 0 ? draft.timings : ['08:00 AM'],
    durationDays: draft.durationDays || 30,
    instructions: draft.instructions || '',
    prescribedBy: doctorName || draft.prescribedBy || 'Attending Physician',
    prescriptionId,
    prescriptionDate,
    confidence: draft.confidence,
    status: 'active',
    source: 'user_confirmed',
    notes: draft.notes,
  }));
}
