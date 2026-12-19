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

      const prompt = `You are LifeLine AI, a friendly care buddy. Answer the user's question in a warm, casual, super short way (1-3 crisp lines max, no long paragraphs). Use ONLY the facts below:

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
  if (lower.includes('doctor') || lower.includes('dr') || lower.includes('doc') || lower.includes('physician') || lower.includes('advice')) {
    const docMsgs = careMessages.filter((m) => m.senderRole === 'doctor');
    if (docMsgs.length === 0) {
      return `No notes from ${patientProfile.physicianName || 'your doctor'} yet.`;
    }
    return `🩺 ${patientProfile.physicianName || 'Doc'} said: "${docMsgs[0].message}" (${docMsgs[0].timestamp})`;
  }

  // 3. Caregiver-specific question
  if (lower.includes('caregiver') || lower.includes('caretaker') || lower.includes('family') || lower.includes('refill')) {
    const cgMsgs = careMessages.filter((m) => m.senderRole === 'caregiver');
    if (cgMsgs.length === 0) {
      return 'No caregiver updates in chat yet.';
    }
    return `👨‍👩‍👦 ${cgMsgs[0].senderName.split(' ')[0]}: "${cgMsgs[0].message}" (${cgMsgs[0].timestamp})`;
  }

  // 4. Allergies or conditions
  if (lower.includes('allerg') || lower.includes('condition') || lower.includes('blood')) {
    return `Blood: ${patientProfile.bloodGroup} • Allergies: ${patientProfile.allergies.join(', ') || 'None'}`;
  }

  // 5. Active medicines list
  if (lower.includes('medicine') || lower.includes('meds') || lower.includes('dawai') || lower.includes('tablet')) {
    if (medications.length === 0) return 'No active meds right now.';
    return `💊 Your meds: ${medications.map((m) => `${m.name} (${m.strength})`).join(', ')}`;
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
      const m = matchedMsgs[0];
      return `💬 ${m.senderName.split(' ')[0]} (${m.senderRole}): "${m.message}"`;
    }
  }

  // 7. Default accurate overview
  const takenCount = schedule.filter((s) => s.status === 'taken').length;
  return `${takenCount}/${schedule.length} doses done today! Ask me "summarize chat", "what did doc say?", or "my meds?".`;
}
