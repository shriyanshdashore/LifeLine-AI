import { Prescription } from '../types';

/**
 * Generates and downloads a clean, printable text prescription summary (.txt)
 * for any old or new prescription record.
 */
export function downloadPrescriptionFile(rx: Prescription, patientName: string = 'Patient'): void {
  const lines: string[] = [
    '====================================================',
    '           LIFELINE AI — PRESCRIPTION RECORD        ',
    '====================================================',
    `Title:        ${rx.title}`,
    `Status:       ${rx.status.toUpperCase()}`,
    `Date:         ${rx.date}`,
    `Patient:      ${patientName}`,
    `Doctor:       ${rx.doctorName}`,
    ...(rx.doctorPhone ? [`Doctor Phone: ${rx.doctorPhone}`] : []),
    `Clinic:       ${rx.clinic}`,
    '----------------------------------------------------',
    `PRESCRIBED MEDICATIONS (${rx.items.length}):`,
    '',
    ...rx.items.map(
      (m, i) =>
        `${i + 1}. ${m.name} (${m.strength})\n   Dosage: ${m.dosage} | Frequency: ${m.frequency}\n   Timings: ${m.timings.join(', ')}\n   Instructions: ${m.instructions || 'Take as directed'}`
    ),
    '',
    ...(rx.notes ? ['----------------------------------------------------', `CLINICAL NOTES:\n${rx.notes}`] : []),
    '====================================================',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${rx.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${rx.date}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
