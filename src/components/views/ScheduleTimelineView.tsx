import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Clock,
  CheckCircle2,
  XCircle,
  BellRing,
  AlertTriangle,
  UserCheck,
  Send,
  Sparkles,
  Calendar,
  Volume2,
  Plus,
  Eye,
  X,
  Trash2,
} from 'lucide-react';
import { ringMedicineBellAndSpeak } from '../../services/speechAssistant';
import { getPillVisualSpec, PillVisualSpec } from '../../services/pillVisuals';
import { getNextScheduledDose } from '../../services/reminderScheduler';
import { ScheduleSlot } from '../../types';

const PillGraphic: React.FC<{ spec: PillVisualSpec; large?: boolean }> = ({ spec, large = false }) => {
  const w = large ? 96 : 40;
  const h = large ? 56 : 24;

  if (spec.shape === 'round') {
    const dim = large ? 64 : 28;
    return (
      <div
        className="rounded-full border-2 border-slate-300 dark:border-slate-500 shadow-inner flex items-center justify-center font-mono font-black text-slate-700 select-none shrink-0"
        style={{
          width: dim,
          height: dim,
          backgroundColor: spec.primaryColor,
          fontSize: large ? 13 : 8,
        }}
      >
        {spec.imprint}
      </div>
    );
  }

  if (spec.shape === 'capsule') {
    return (
      <div
        className="rounded-full border-2 border-slate-300 dark:border-slate-500 shadow-inner overflow-hidden flex items-center justify-center font-mono font-black select-none shrink-0"
        style={{ width: w, height: h }}
      >
        <div
          className="w-1/2 h-full flex items-center justify-center text-white"
          style={{ backgroundColor: spec.primaryColor, fontSize: large ? 11 : 7 }}
        >
          {spec.imprint}
        </div>
        <div
          className="w-1/2 h-full"
          style={{ backgroundColor: spec.secondaryColor || '#ffffff' }}
        />
      </div>
    );
  }

  if (spec.shape === 'oblong' && spec.secondaryColor) {
    return (
      <div
        className="rounded-xl border-2 border-slate-300 dark:border-slate-500 shadow-inner overflow-hidden flex items-center justify-center font-mono font-black select-none shrink-0"
        style={{ width: w, height: h }}
      >
        <div
          className="w-1/2 h-full flex items-center justify-center text-slate-800"
          style={{ backgroundColor: spec.primaryColor, fontSize: large ? 11 : 7 }}
        >
          {spec.imprint}
        </div>
        <div
          className="w-1/2 h-full"
          style={{ backgroundColor: spec.secondaryColor }}
        />
      </div>
    );
  }

  if (spec.shape === 'syrup' || spec.shape === 'drops' || spec.shape === 'inhaler') {
    return (
      <div
        className="rounded-xl border-2 border-slate-300 dark:border-slate-500 shadow-inner flex items-center justify-center font-mono font-black text-white select-none shrink-0"
        style={{
          width: large ? 64 : 30,
          height: large ? 64 : 30,
          backgroundColor: spec.primaryColor,
          fontSize: large ? 13 : 8,
        }}
      >
        {spec.imprint}
      </div>
    );
  }

  return (
    <div
      className="rounded-full border-2 border-slate-300 dark:border-slate-500 shadow-inner flex items-center justify-center font-mono font-black text-slate-700 select-none shrink-0"
      style={{
        width: w,
        height: h,
        backgroundColor: spec.primaryColor,
        fontSize: large ? 12 : 8,
      }}
    >
      {spec.imprint}
    </div>
  );
};

export const ScheduleTimelineView: React.FC = () => {
  const {
    schedule,
    markDose,
    removeScheduleSlot,
    escalateMissedDose,
    caregivers,
    patientProfile,
    addNotification,
    requestNotificationPermission,
    elderlyMode,
    setAddMedicationModalOpen,
  } = useApp();

  const [activeTabPeriod, setActiveTabPeriod] = useState<string>('all');
  const [reminderSimulated, setReminderSimulated] = useState<boolean>(false);
  const [visualCheckSlot, setVisualCheckSlot] = useState<ScheduleSlot | null>(null);
  const [visuallyVerifiedIds, setVisuallyVerifiedIds] = useState<Record<string, boolean>>({});
  const [deviceNow, setDeviceNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setDeviceNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const nextDoseInfo = getNextScheduledDose(schedule, deviceNow);

  // Group by periods
  const periods = [
    { id: 'all', label: 'All Doses' },
    { id: 'morning', label: 'Morning (08:00 AM)' },
    { id: 'afternoon', label: 'Afternoon (01:00 PM)' },
    { id: 'night', label: 'Night (08:00 PM)' },
  ];

  const filteredSchedule = schedule.filter((s) => {
    if (activeTabPeriod === 'all') return true;
    return s.period === activeTabPeriod;
  });

  // Test Reminder Simulation (rings 3-strike bell + speaks "Take your medicine!")
  const handleTriggerSimulatedReminder = () => {
    const simTarget = schedule.find((s) => s.status !== 'taken' && s.status !== 'skipped') || schedule[0];
    ringMedicineBellAndSpeak(
      simTarget?.medicationName || 'Glimepiride',
      simTarget?.strength || '1 mg',
      simTarget?.dosage || '1 tablet',
      patientProfile.name,
      simTarget?.scheduledTime || '08:00 PM'
    );
    setReminderSimulated(true);
    addNotification(
      `🔔 Take Your Medicine: ${simTarget?.medicationName || 'Glimepiride'}`,
      `It is time to take ${simTarget?.dosage || '1 tablet'} (${simTarget?.strength || '1 mg'}).`,
      'reminder'
    );
    setTimeout(() => setReminderSimulated(false), 8000);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800">
        <div>
          <h1 className={`font-extrabold text-slate-900 dark:text-white tracking-tight ${elderlyMode ? 'text-3xl' : 'text-2xl'}`}>
            Today's Schedule
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track confirmed doses, snooze reminders, and dispatch caregiver alerts
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => setAddMedicationModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-semibold text-xs flex items-center space-x-1 transition active:scale-95 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Dose</span>
          </button>
          <button
            onClick={async () => {
              await requestNotificationPermission();
              handleTriggerSimulatedReminder();
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs flex items-center space-x-1.5 transition active:scale-95"
          >
            <BellRing className="w-3.5 h-3.5 text-sky-500" />
            <span>Test Reminder</span>
          </button>
        </div>
      </div>

      {/* SIMULATED REMINDER TOAST BANNER WITH VISUAL PILL IDENTIFICATION */}
      {reminderSimulated && (() => {
        const simTarget = schedule.find((s) => s.medicationName.includes('Glimepiride')) || schedule[0];
        const simVisual = simTarget ? getPillVisualSpec(simTarget.medicationName, simTarget.dosage) : null;
        return (
          <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-lg border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 animate-in slide-in-from-top-2">
            <div className="flex items-center space-x-3">
              {simVisual ? (
                <div className="p-2 rounded-xl bg-white/10 border border-white/15 shrink-0">
                  <PillGraphic spec={simVisual} />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5 text-sky-400 animate-pulse" />
                </div>
              )}
              <div>
                <div className="text-xs font-bold">🔔 Reminder: Time for {simTarget?.medicationName || 'Glimepiride'}</div>
                <p className="text-[11px] text-slate-300">
                  {simTarget?.dosage || '1 tablet'} ({simTarget?.strength || '1 mg'}) • Visual: <strong className="text-sky-300">{simVisual?.appearanceLabel}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              {simTarget && (
                <button
                  type="button"
                  onClick={() => setVisualCheckSlot(simTarget)}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-bold text-xs border border-sky-400/30 transition cursor-pointer"
                >
                  🔍 Visual ID
                </button>
              )}
              <button
                onClick={() => {
                  if (simTarget) markDose(simTarget.id, 'taken');
                  setReminderSimulated(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
              >
                ✓ Taken
              </button>
              <button
                onClick={() => {
                  if (simTarget) markDose(simTarget.id, 'snoozed');
                  setReminderSimulated(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-medium text-xs transition"
              >
                Remind Later
              </button>
            </div>
          </div>
        );
      })()}

      {/* LIVE DEVICE CLOCK & AUTOMATED REMINDER TIMER STATUS */}
      <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/60 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 text-sky-900 dark:text-cyan-200">
          <Clock className="w-4 h-4 text-sky-600 dark:text-cyan-400 shrink-0" />
          <span>
            <strong>Device Timer Active:</strong>{' '}
            {deviceNow.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {nextDoseInfo ? (
              <>
                {' '}• Next: <strong>{nextDoseInfo.slot.medicationName}</strong> at {nextDoseInfo.slot.scheduledTime} (
                {nextDoseInfo.minutesUntil > 0
                  ? `in ${nextDoseInfo.minutesUntil}m`
                  : nextDoseInfo.minutesUntil === 0
                  ? 'Due Now!'
                  : `${Math.abs(nextDoseInfo.minutesUntil)}m overdue`}
                )
              </>
            ) : (
              ' • All scheduled doses for today handled!'
            )}
          </span>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={() => requestNotificationPermission()}
            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] transition cursor-pointer"
          >
            🔔 Allow OS Notifications
          </button>
          <span className="text-[11px] font-semibold text-sky-700 dark:text-cyan-400">
            Repeats every 60s until Taken
          </span>
        </div>
      </div>

      {/* FILTER BUTTONS */}
      <div className="flex flex-wrap items-center gap-1.5">
        {periods.map((p) => (
          <button
            key={p.id}
            onClick={() => setActiveTabPeriod(p.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTabPeriod === p.id
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* TIMELINE SLOTS */}
      <div className="space-y-3">
        {filteredSchedule.map((slot) => {
          const isTaken = slot.status === 'taken';
          const isPending = slot.status === 'pending';
          const isUpcoming = slot.status === 'upcoming';
          const isSkipped = slot.status === 'skipped';
          const isSnoozed = slot.status === 'snoozed';

          return (
            <div
              key={slot.id}
              className={`rounded-2xl p-4 sm:p-5 border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                isTaken
                  ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800'
                  : isSkipped
                  ? 'bg-slate-50 dark:bg-slate-900 border-slate-200/40 dark:border-slate-800 opacity-60'
                  : isSnoozed
                  ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-800/60'
                  : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs'
              }`}
            >
              <div className="flex items-start space-x-3.5">
                {/* Time Indicator */}
                <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-center shrink-0">
                  <span className="text-[10px] font-semibold text-slate-400 block uppercase">Time</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block mt-0.5">
                    {slot.scheduledTime}
                  </span>
                </div>

                {/* Info + Visual Medicine Identification */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PillGraphic spec={getPillVisualSpec(slot.medicationName, slot.dosage)} />
                    <h2 className={`font-bold text-slate-900 dark:text-white ${elderlyMode ? 'text-xl' : 'text-base'}`}>
                      {slot.medicationName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setVisualCheckSlot(slot)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold inline-flex items-center space-x-1 border transition cursor-pointer ${
                        visuallyVerifiedIds[slot.id]
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                          : 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-cyan-300 hover:bg-sky-100'
                      }`}
                      title="Open Visual Medicine Identification Card"
                    >
                      <Eye className="w-3 h-3" />
                      <span>{visuallyVerifiedIds[slot.id] ? 'Visual Matched ✓' : 'Visual Pill ID'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{slot.strength}</span>
                    <span>•</span>
                    <span>{slot.dosage}</span>
                    <span>•</span>
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {getPillVisualSpec(slot.medicationName, slot.dosage).appearanceLabel}
                    </span>
                    {slot.notes && (
                      <>
                        <span>•</span>
                        <span className="italic">{slot.notes}</span>
                      </>
                    )}
                  </div>

                  {/* Overdue Warning Callout (Requirement #11) */}
                  {(isPending || isUpcoming) && (
                    <div className="pt-1 flex items-center space-x-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isUpcoming ? '⏳ Scheduled' : '⚠️ Unconfirmed'}
                      </span>
                      {slot.escalatedToCaregiver && (
                        <span className="text-[10px] font-semibold text-indigo-700 dark:text-cyan-300 bg-indigo-50 dark:bg-cyan-950/60 px-2 py-0.2 rounded-full flex items-center space-x-1">
                          <Send className="w-3 h-3 text-indigo-600 dark:text-cyan-400" />
                          <span>Caregiver Notified ({slot.escalatedAt})</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-end md:self-center">
                {isTaken ? (
                  <div className="px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold text-xs border border-emerald-200/60 dark:border-emerald-800 flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Taken at {slot.takenAt || '08:05 AM'}</span>
                  </div>
                ) : (
                  <>
                    {/* Mark Taken Button */}
                    <button
                      onClick={() => markDose(slot.id, 'taken')}
                      className={`font-semibold rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 shadow-2xs transition active:scale-95 flex items-center space-x-1.5 ${
                        elderlyMode ? 'px-4 py-2 text-sm' : 'px-3 py-1.5 text-xs'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Taken</span>
                    </button>

                    {/* Snooze / Remind Later */}
                    <button
                      onClick={() => markDose(slot.id, 'snoozed')}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs transition"
                    >
                      Snooze 15m
                    </button>

                    {/* Skip */}
                    <button
                      onClick={() => markDose(slot.id, 'skipped')}
                      className="px-2 py-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium text-xs transition"
                    >
                      Skip
                    </button>

                    {/* Escalate to Caregiver (SMS) */}
                    {!slot.escalatedToCaregiver && (
                      <button
                        onClick={() => escalateMissedDose(slot.id)}
                        title="Send Missed-Dose SMS Alert to Primary Caregiver"
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-cyan-950/60 hover:bg-indigo-100 dark:hover:bg-cyan-900/60 text-indigo-700 dark:text-cyan-300 font-medium text-xs flex items-center space-x-1 transition cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Notify Caregiver (SMS)</span>
                      </button>
                    )}
                  </>
                )}

                {/* Remove Dose */}
                <button
                  type="button"
                  onClick={() => removeScheduleSlot(slot.id)}
                  title="Remove this scheduled dose"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CAREGIVER ESCALATION INFO FOOTER */}
      <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 text-xs text-slate-600 dark:text-slate-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <UserCheck className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
          <span>
            Caregiver escalation active: <strong>{caregivers[0]?.name} ({caregivers[0]?.relation})</strong> will be notified if doses remain unconfirmed past 60 minutes.
          </span>
        </div>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          The system does not make automated diagnostic assumptions from missed doses.
        </span>
      </div>

      {/* VISUAL MEDICINE IDENTIFICATION MODAL */}
      {visualCheckSlot && (() => {
        const spec = getPillVisualSpec(visualCheckSlot.medicationName, visualCheckSlot.dosage);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 animate-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center space-x-2">
                  <Eye className="w-5 h-5 text-sky-600 dark:text-cyan-400" />
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                    Visual Medicine Identification
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setVisualCheckSlot(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex flex-col items-center text-center space-y-3">
                <PillGraphic spec={spec} large={true} />
                <div>
                  <div className="font-black text-lg text-slate-900 dark:text-white">
                    {visualCheckSlot.medicationName} ({visualCheckSlot.strength})
                  </div>
                  <div className="text-xs font-bold text-sky-700 dark:text-cyan-300 mt-0.5">
                    {spec.appearanceLabel} • Imprint: {spec.imprint}
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                  {spec.matchHint}
                </p>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3">
                Confirm the pill in your hand matches the <strong>shape, color, and imprint ({spec.imprint})</strong> shown above before taking.
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVisuallyVerifiedIds((prev) => ({ ...prev, [visualCheckSlot.id]: true }));
                    if (visualCheckSlot.status !== 'taken') {
                      markDose(visualCheckSlot.id, 'taken');
                    }
                    setVisualCheckSlot(null);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>✓ Matches Pill in Hand — Mark Taken</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisualCheckSlot(null)}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
