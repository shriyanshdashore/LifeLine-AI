import { CareMessage, Medication, PatientProfile, SafetyAlert, ScheduleSlot } from '../types';
import { getConfiguredGeminiKey } from './aiScanner';

export interface CareChatContext {
  careMessages: CareMessage[];
  patientProfile: PatientProfile;
  medications: Medication[];
  schedule: ScheduleSlot[];
  safetyAlerts: SafetyAlert[];
}

/**
 * Generates an accurate structured summary of the 3-way Doctor-Patient-Caregiver chat
 * along with current medication & schedule status.
 */
export function buildCareChatSummary(ctx: CareChatContext): string {
  const { careMessages, patientProfile, schedule } = ctx;
  const docMsg = careMessages.find((m) => m.senderRole === 'doctor');
  const cgMsg = careMessages.find((m) => m.senderRole === 'caregiver');
  const ptMsg = careMessages.find((m) => m.senderRole === 'patient');

  const takenCount = schedule.filter((s) => s.status === 'taken').length;
  const nextPending = schedule.find((s) => s.status !== 'taken' && s.status !== 'skipped');

  const lines: string[] = [
    `Quick recap for ${patientProfile.name}:`,
    docMsg ? `🩺 Doc: ${docMsg.message}` : `🩺 Doc: No new notes yet.`,
    cgMsg ? `👨‍👩‍👦 ${cgMsg.senderName.split(' ')[0]}: ${cgMsg.message}` : `👨‍👩‍👦 Caregiver: No updates yet.`,
    ...(ptMsg ? [`👤 You: ${ptMsg.message}`] : []),
    `💊 Today: ${takenCount}/${schedule.length} taken${nextPending ? ` • Next: ${nextPending.medicationName} (${nextPending.scheduledTime})` : ' • All done! ✅'}`,
  ];

  return lines.join('\n');
}

/**
 * Answers any question with just ONE casual, friendly recommendation line
 * without repeating verbatim chat quotes.
 */
export async function answerCareChatQuestion(question: string, ctx: CareChatContext): Promise<string> {
  const q = question.trim();
  const apiKey = getConfiguredGeminiKey();

  if (apiKey) {
    try {
      const chatTranscript = ctx.careMessages
        .slice()
        .reverse()
        .map((m) => `[${m.timestamp}] ${m.senderRole.toUpperCase()} (${m.senderName}): ${m.message}`)
        .join('\n');

      const medsText = ctx.medications
        .map((m) => `- ${m.name} ${m.strength} (${m.dosage}, ${m.frequency}, timings: ${m.timings.join(', ')})`)
        .join('\n');

      const scheduleText = ctx.schedule
        .map((s) => `- ${s.scheduledTime}: ${s.medicationName} ${s.strength} [${s.status}]`)
        .join('\n');

      const prompt = `You are LifeLine AI, a casual care buddy. Based on the care chat and meds below, give JUST ONE short, casual recommendation sentence (max 20 words). NEVER quote or repeat exact messages verbatim.

PATIENT: ${ctx.patientProfile.name}, Age ${ctx.patientProfile.age}, Blood ${ctx.patientProfile.bloodGroup}
ALLERGIES: ${ctx.patientProfile.allergies.join(', ') || 'None'}
MEDS: ${medsText || 'None'}
SCHEDULE: ${scheduleText || 'None'}
CHAT CONTEXT:
${chatTranscript || 'None'}

USER QUESTION: "${q}"`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3 },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && typeof text === 'string' && text.trim()) {
          return text.trim();
        }
      }
    } catch {
      // Fall back cleanly to local recommendation engine
    }
  }

  return answerCareChatLocally(q, ctx);
}

function answerCareChatLocally(question: string, ctx: CareChatContext): string {
  const lower = question.toLowerCase();
  const { careMessages, patientProfile, medications, schedule } = ctx;
  const takenCount = schedule.filter((s) => s.status === 'taken').length;
  const nextPending = schedule.find((s) => s.status !== 'taken' && s.status !== 'skipped');

  if (lower.includes('summar') || lower.includes('recap') || lower.includes('overview') || lower.includes('chat')) {
    return nextPending
      ? `Stay steady with your daily meds, grab your ${nextPending.medicationName} at ${nextPending.scheduledTime}, and let your caregiver know if you need anything.`
      : `You're all caught up on today's meds — just rest well and keep your caregiver updated if anything changes.`;
  }

  if (lower.includes('doctor') || lower.includes('dr') || lower.includes('doc') || lower.includes('physician') || lower.includes('advice')) {
    const hasDoc = careMessages.some((m) => m.senderRole === 'doctor');
    return hasDoc
      ? `Stick to your daily med routine and keep checking your vitals in the morning as your doctor advised.`
      : `No new doctor instructions yet — keep taking your regular doses on time and reach out if you feel off.`;
  }

  if (lower.includes('caregiver') || lower.includes('caretaker') || lower.includes('family') || lower.includes('refill')) {
    const hasCg = careMessages.some((m) => m.senderRole === 'caregiver');
    return hasCg
      ? `Your caregiver is on top of your refills and schedule, so just focus on taking your doses on time.`
      : `Tap "SMS + GPS" in Caregivers anytime if you want to give your family a quick update.`;
  }

  if (lower.includes('allerg') || lower.includes('condition') || lower.includes('blood')) {
    return `Avoid ${patientProfile.allergies.join(' & ') || 'known triggers'} and always double-check new prescriptions before taking them.`;
  }

  if (lower.includes('medicine') || lower.includes('meds') || lower.includes('dawai') || lower.includes('tablet')) {
    return medications.length > 0
      ? `Keep up with your ${medications.length} active meds today and take each dose with water or food as scheduled.`
      : `Scan your prescription or tap Add Med to set up your daily schedule.`;
  }

  return nextPending
    ? `You've done ${takenCount}/${schedule.length} doses today — just take ${nextPending.medicationName} at ${nextPending.scheduledTime} next.`
    : `All ${schedule.length} doses done today — great job staying consistent!`;
}
