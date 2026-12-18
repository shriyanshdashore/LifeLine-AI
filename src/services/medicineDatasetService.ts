import { INDIAN_MEDICINES_DATASET, KnownMedicineTemplate } from '../data/indianMedicinesDataset';

export interface MedicineSearchSuggestion {
  name: string;
  genericSalt: string;
  strength: string;
  category: string;
  source: 'indian_dataset' | 'nlm_rxterms';
  template?: KnownMedicineTemplate;
}

/**
 * Fast offline search across the curated Indian & Global Clinical Medicines Dataset.
 * Never throws; returns matching suggestions sorted by relevance.
 */
export function searchLocalMedicines(query: string, limit = 8): MedicineSearchSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return INDIAN_MEDICINES_DATASET.slice(0, limit).map((m) => ({
      name: m.name,
      genericSalt: m.genericSalt,
      strength: m.defaultStrength,
      category: m.category,
      source: 'indian_dataset',
      template: m,
    }));
  }

  const scored: { score: number; med: KnownMedicineTemplate }[] = [];

  for (const med of INDIAN_MEDICINES_DATASET) {
    const nameLower = med.name.toLowerCase();
    const saltLower = med.genericSalt.toLowerCase();
    const catLower = med.category.toLowerCase();

    let score = 0;
    if (nameLower.startsWith(q)) score = 100;
    else if (med.aliases.some((a) => a.toLowerCase() === q)) score = 95;
    else if (med.aliases.some((a) => a.toLowerCase().startsWith(q))) score = 85;
    else if (nameLower.includes(q)) score = 70;
    else if (saltLower.includes(q)) score = 60;
    else if (med.aliases.some((a) => a.toLowerCase().includes(q))) score = 50;
    else if (catLower.includes(q)) score = 30;

    if (score > 0) {
      scored.push({ score, med });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ med }) => ({
    name: med.name,
    genericSalt: med.genericSalt,
    strength: med.defaultStrength,
    category: med.category,
    source: 'indian_dataset',
    template: med,
  }));
}

/**
 * Safe live lookup against US National Library of Medicine (NIH) ClinicalTables RxTerms API.
 * Completely free, no API key required, 3-second timeout, and fails silently when offline.
 */
export async function searchOnlineRxTerms(query: string, limit = 5): Promise<MedicineSearchSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);

  try {
    const url = `https://clinicaltables.nlm.nih.gov/api/rxterms/v3/search?terms=${encodeURIComponent(q)}&ef=STRENGTHS_AND_FORMS&maxList=${limit}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];

    const data = await res.json();
    // ClinicalTables v3 format: [total, codes[], extraFieldsHash, displayStrings[][]]
    const names: string[] = Array.isArray(data?.[1]) ? data[1] : [];
    const strengthsMap: Record<string, string[]> = data?.[2]?.STRENGTHS_AND_FORMS || {};

    return names.map((medName, idx) => {
      const strengths = Array.isArray(strengthsMap) ? strengthsMap[idx] : undefined;
      const firstStrength = Array.isArray(strengths) && strengths.length > 0 ? String(strengths[0]) : 'Standard dose';
      return {
        name: String(medName),
        genericSalt: String(medName),
        strength: firstStrength,
        category: 'NIH RxTerms Live',
        source: 'nlm_rxterms' as const,
      };
    });
  } catch {
    // Offline or timeout — fail gracefully with zero errors
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Hybrid search: instant local Indian dataset + optional live NIH RxTerms fallback.
 */
export async function searchMedicinesHybrid(query: string): Promise<MedicineSearchSuggestion[]> {
  const local = searchLocalMedicines(query, 8);
  if (local.length >= 4 || query.trim().length < 3) {
    return local;
  }

  const online = await searchOnlineRxTerms(query, 5);
  const existingLower = new Set(local.map((m) => m.name.toLowerCase()));
  const merged = [...local];

  for (const item of online) {
    if (!existingLower.has(item.name.toLowerCase())) {
      merged.push(item);
      existingLower.add(item.name.toLowerCase());
    }
  }
  return merged.slice(0, 10);
}
