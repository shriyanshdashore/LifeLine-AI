import { ScheduleSlot } from '../types';
import { buildGoogleMapsUrl } from './locationService';

/**
 * Parses a human-readable time string like "08:00 AM", "02:30 PM", or "10:00 AM (Sunday)"
 * into a Date object for today in the user's local device timezone.
 */
export function parseScheduledTimeToday(timeStr: string, referenceNow: Date = new Date()): Date | null {
  if (!timeStr) return null;
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();

  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  const target = new Date(referenceNow);
  target.setHours(hours, minutes, 0, 0);
  return target;
}

/**
 * Finds the next upcoming unconfirmed dose relative to the current device clock.
 */
export function getNextScheduledDose(
  schedule: ScheduleSlot[],
  now: Date = new Date()
): { slot: ScheduleSlot; scheduledAt: Date; minutesUntil: number } | null {
  const candidates: { slot: ScheduleSlot; scheduledAt: Date; minutesUntil: number }[] = [];

  for (const slot of schedule) {
    if (slot.status === 'taken' || slot.status === 'skipped') continue;
    const dt = parseScheduledTimeToday(slot.scheduledTime, now);
    if (!dt) continue;
    const diffMin = Math.round((dt.getTime() - now.getTime()) / 60000);
    if (diffMin >= -15) {
      candidates.push({ slot, scheduledAt: dt, minutesUntil: diffMin });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  return candidates[0];
}

/**
 * Builds a clear Missed-Dose SMS alert message for the caregiver.
 */
export function buildMissedDoseSms(params: {
  patientName: string;
  slot: ScheduleSlot;
  caregiverName: string;
  lat?: number;
  lng?: number;
}): string {
  const { patientName, slot, caregiverName, lat, lng } = params;
  const mapUrl = typeof lat === 'number' && typeof lng === 'number' ? buildGoogleMapsUrl(lat, lng) : '';
  return [
    `⚠️ LIFELINE AI MISSED DOSE ALERT`,
    `Hi ${caregiverName}, ${patientName} has not confirmed their scheduled medication:`,
    `• Medicine: ${slot.medicationName} (${slot.strength})`,
    `• Scheduled Time: ${slot.scheduledTime}`,
    `• Dosage: ${slot.dosage}`,
    `Please check in with ${patientName} to ensure they take their dose safely.`,
    mapUrl ? `Patient Location: ${mapUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
