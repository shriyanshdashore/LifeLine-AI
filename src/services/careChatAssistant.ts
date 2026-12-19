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
  const { careMessages, patientProfile, medications, schedule } = ctx;
  const docMsgs = careMessages.filter((m) => m.senderRole === 'doctor');
  const cgMsgs = careMessages.filter((m) => m.senderRole === 'caregiver');
  const ptMsgs = careMessages.filter((m) => m.senderRole === 'patient');

  const takenCount = schedule.filter((s) => s.status === 'taken').length;
  const pendingList = schedule
    .filter((s) => s.status !== 'taken' && s.status !== 'skipped')
    .map((s) => `${s.medicationName} (${s.scheduledTime})`);

  const lines: string[] = [
    `📋 3-Way Care Chat Summary for ${patientProfile.name}:`,
    '',
    `🩺 Doctor (${patientProfile.physicianName || 'Attending Physician'}):`,
    ...(docMsgs.length > 0
      ? docMsgs.slice(0, 4).map((m) => `• [${m.timestamp}] ${m.message}`)
      : ['• No doctor messages recorded in chat yet.']),
    '',
    `👨‍👩‍👦 Caregiver Updates:`,
    ...(cgMsgs.length > 0
      ? cgMsgs.slice(0, 4).map((m) => `• [${m.timestamp}] ${m.senderName}: ${m.message}`)
      : ['• No caregiver messages recorded yet.']),
    '',
    `👤 Patient Notes:`,
    ...(ptMsgs.length > 0
      ? ptMsgs.slice(0, 4).map((m) => `• [${m.timestamp}] ${m.message}`)
      : ['• No patient messages recorded yet.']),
    '',
    `💊 Medications & Today's Status: ${takenCount}/${schedule.length} doses taken (${medications.length} active meds).`,
    ...(pendingList.length > 0 ? [`⏳ Remaining today: ${pendingList.join(', ')}`] : ['✅ All doses for today completed!']),
  ];

  return lines.join('\n');
}

/**
 * Answers any question about the 3-way Care Chat, Doctor's advice, Caregiver updates,
 * Medications, Allergies, or Schedule using Gemini 2.5 Flash (when key is set)
 * with an accurate grounded local Q&A fallback.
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

      const prompt = `You are LifeLine AI Care Assistant. Answer the user's question accurately, concisely, and helpfully using ONLY the provided 3-way Care Chat transcript and patient clinical context below. Do not invent facts.

PATIENT: ${ctx.patientProfile.name}, Age ${ctx.patientProfile.age}, Blood Group ${ctx.patientProfile.bloodGroup}
DOCTOR: ${ctx.patientProfile.physicianName || 'Attending Physician'} (${ctx.patientProfile.physicianPhone || 'N/A'})
ALLERGIES: ${ctx.patientProfile.allergies.join(', ') || 'None'}
CONDITIONS: ${ctx.patientProfile.userConditions.join(', ') || 'None'}

ACTIVE MEDICATIONS:
${medsText || 'None'}

TODAY'S SCHEDULE:
${scheduleText || 'None'}

3-WAY CARE CHAT TRANSCRIPT (Doctor, Patient, Caregiver):
${chatTranscript || 'No chat messages yet.'}

USER QUESTION: "${q}"`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2 },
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
      // Fall back cleanly to local grounded Q&A
    }
  }

  return answerCareChatLocally(q, ctx);
}

function answerCareChatLocally(question: string, ctx: CareChatContext): string {
  const lower = question.toLowerCase();
  const { careMessages, patientProfile, medications, schedule } = ctx;

  // 1. Summary request
  if (
    lower.includes('summar') ||
    lower.includes('recap') ||
    lower.includes('overview') ||
    lower.includes('chat') ||
    lower.includes('kya baat') ||
    lower.includes('pura')
  ) {
    return buildCareChatSummary(ctx);
  }

  // 2. Doctor-specific question
  if (lower.includes('doctor') || lower.includes('dr') || lower.includes('physician') || lower.includes('advice')) {
    const docMsgs = careMessages.filter((m) => m.senderRole === 'doctor');
    if (docMsgs.length === 0) {
      return `Attending Doctor is ${patientProfile.physicianName || 'not set'} (${patientProfile.physicianPhone || 'no phone'}). No doctor messages are in the chat yet.`;
    }
    return `🩺 Latest from ${patientProfile.physicianName || 'Doctor'}:\n${docMsgs
      .slice(0, 3)
      .map((m) => `• [${m.timestamp}] ${m.message}`)
      .join('\n')}`;
  }

  // 3. Caregiver-specific question
  if (lower.includes('caregiver') || lower.includes('caretaker') || lower.includes('family') || lower.includes('refill')) {
    const cgMsgs = careMessages.filter((m) => m.senderRole === 'caregiver');
    if (cgMsgs.length === 0) {
      return 'No caregiver messages have been posted in the 3-way chat yet.';
    }
    return `👨‍👩‍👦 Latest Caregiver Updates:\n${cgMsgs
      .slice(0, 3)
      .map((m) => `• [${m.timestamp}] ${m.senderName}: ${m.message}`)
      .join('\n')}`;
  }

  // 4. Allergies or conditions
  if (lower.includes('allerg') || lower.includes('condition') || lower.includes('blood')) {
    return `👤 ${patientProfile.name} (${patientProfile.age}y, Blood Group: ${patientProfile.bloodGroup})\n• Allergies: ${patientProfile.allergies.join(', ') || 'None'}\n• Conditions: ${patientProfile.userConditions.join(', ') || 'None'}`;
  }

  // 5. Active medicines list
  if (lower.includes('medicine') || lower.includes('meds') || lower.includes('dawai') || lower.includes('tablet')) {
    if (medications.length === 0) return 'No active medications listed.';
    return `💊 Active Medications (${medications.length}):\n${medications
      .map((m) => `• ${m.name} (${m.strength}) — ${m.frequency} at ${m.timings.join(', ')}`)
      .join('\n')}`;
  }

  // 6. Keyword search across 3-way chat messages
  const keywords = lower
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['what', 'did', 'the', 'about', 'tell', 'kya', 'hai', 'mein'].includes(w));

  if (keywords.length > 0) {
    const matchedMsgs = careMessages.filter((m) =>
      keywords.some((kw) => m.message.toLowerCase().includes(kw) || m.senderName.toLowerCase().includes(kw))
    );
    if (matchedMsgs.length > 0) {
      return `💬 Matching Care Chat Updates:\n${matchedMsgs
        .slice(0, 4)
        .map((m) => `• [${m.timestamp}] ${m.senderRole.toUpperCase()} (${m.senderName}): ${m.message}`)
        .join('\n')}`;
    }
  }

  // 7. Default accurate overview
  const takenCount = schedule.filter((s) => s.status === 'taken').length;
  return `Here is the current status for ${patientProfile.name}: ${takenCount}/${schedule.length} doses taken today, ${careMessages.length} message(s) in the 3-way Care Chat. Ask me to "Summarize chat", "What did the doctor say?", or "What are my active medicines?".`;
}
