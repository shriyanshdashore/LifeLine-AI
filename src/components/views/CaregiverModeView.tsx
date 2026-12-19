import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Users,
  ShieldCheck,
  UserPlus,
  Bell,
  PhoneCall,
  Mail,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  Trash2,
  MapPin,
  Stethoscope,
  Send,
  MessageSquare,
  Edit3,
} from 'lucide-react';
import { Caregiver, CareMessage } from '../../types';
import { fetchLiveLocation, buildCaregiverSosMessage, openSmsSos } from '../../services/locationService';
import { buildCareChatSummary } from '../../services/careChatAssistant';

export const CaregiverModeView: React.FC = () => {
  const {
    caregivers,
    addCaregiver,
    deleteCaregiver,
    setPrimaryPanicCaregiver,
    primaryCaregiverId,
    schedule,
    medications,
    safetyAlerts,
    patientProfile,
    setPatientProfile,
    careMessages,
    addCareMessage,
    updateDoctorContact,
    setActiveTab,
    elderlyMode,
    addNotification,
  } = useApp();

  const [showInlineSummary, setShowInlineSummary] = useState(false);

  const [editingDoctor, setEditingDoctor] = useState(false);
  const [docNameInput, setDocNameInput] = useState(patientProfile.physicianName || 'Dr. Anita Desai, MD');
  const [docPhoneInput, setDocPhoneInput] = useState(patientProfile.physicianPhone || '+91 98450 11223');
  const [msgRole, setMsgRole] = useState<CareMessage['senderRole']>('patient');
  const [msgText, setMsgText] = useState('');

  const doctorName = patientProfile.physicianName || 'Dr. Anita Desai, MD';
  const doctorPhone = patientProfile.physicianPhone || '+91 98450 11223';
  const primaryCg = caregivers.find((c) => c.id === primaryCaregiverId) || caregivers[0];

  const buildThreeWayReport = () => {
    const takenCount = schedule.filter((s) => s.status === 'taken').length;
    const medList = medications.map((m) => `${m.name} (${m.strength})`).join(', ');
    return [
      `🩺 LIFELINE AI 3-WAY CARE UPDATE`,
      `Patient: ${patientProfile.name} (${patientProfile.age}y, ${patientProfile.bloodGroup})`,
      `Today's Doses: ${takenCount}/${schedule.length} taken`,
      `Active Meds: ${medList || 'None'}`,
      `Doctor: ${doctorName} (${doctorPhone})`,
      primaryCg ? `Caregiver: ${primaryCg.name} (${primaryCg.phone})` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleSendReportToDoctor = () => {
    const report = buildThreeWayReport();
    addCareMessage('patient', patientProfile.name, `Sent health & dose update to ${doctorName}.`);
    openSmsSos(doctorPhone, report, false);
  };

  const handleSendReportToCaregiver = () => {
    if (!primaryCg) return;
    const report = buildThreeWayReport();
    addCareMessage('caregiver', primaryCg.name, `Synced patient & doctor update with ${primaryCg.name}.`);
    openSmsSos(primaryCg.phone, report, false);
  };

  const handlePostCareMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    const senderName =
      msgRole === 'doctor'
        ? doctorName
        : msgRole === 'caregiver'
          ? primaryCg?.name || 'Caregiver'
          : patientProfile.name;
    addCareMessage(msgRole, senderName, msgText);
    setMsgText('');
  };

  const handleShareLiveLocationToCaregiver = async (cg: Caregiver) => {
    const live = await fetchLiveLocation();
    const lat = live.ok ? live.lat : patientProfile.lastKnownLocation?.lat;
    const lng = live.ok ? live.lng : patientProfile.lastKnownLocation?.lng;
    const address = live.ok ? live.address : patientProfile.lastKnownLocation?.address;

    if (live.ok) {
      setPatientProfile((prev) => ({
        ...prev,
        lastKnownLocation: {
          address: live.address,
          lat: live.lat,
          lng: live.lng,
          timestamp: live.timestamp,
        },
      }));
    }

    const msg = buildCaregiverSosMessage({
      patientName: patientProfile.name,
      age: patientProfile.age,
      bloodGroup: patientProfile.bloodGroup,
      allergies: patientProfile.allergies,
      address,
      lat,
      lng,
      reason: `📍 Live Status & Location Update from ${patientProfile.name}`,
    });
    addNotification('📍 SMS + Live Location', `Opened SMS with live GPS pin for ${cg.name}.`, 'system');
    openSmsSos(cg.phone, msg);
  };

  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [newCgName, setNewCgName] = useState('');
  const [newCgRelation, setNewCgRelation] = useState('Daughter');
  const [newCgPhone, setNewCgPhone] = useState('');
  const [newCgEmail, setNewCgEmail] = useState('');

  // Patient Status Breakdown
  const morningDoses = schedule.filter((s) => s.period === 'morning');
  const afternoonDoses = schedule.filter((s) => s.period === 'afternoon');
  const nightDoses = schedule.filter((s) => s.period === 'night');

  const morningTaken = morningDoses.every((s) => s.status === 'taken');
  const afternoonTaken = afternoonDoses.length === 0 || afternoonDoses.every((s) => s.status === 'taken');
  const nightPending = nightDoses.some((s) => s.status === 'upcoming' || s.status === 'pending');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCgName || !newCgPhone) return;

    addCaregiver({
      name: newCgName,
      relation: newCgRelation,
      phone: newCgPhone,
      email: newCgEmail || `${newCgName.toLowerCase().replace(/\s+/g, '')}@example.com`,
      notifyOnMissed: true,
      notifyOnPanic: true,
      dailySummary: true,
    });

    setNewCgName('');
    setNewCgPhone('');
    setNewCgEmail('');
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <h1 className={`font-extrabold text-slate-900 dark:text-white tracking-tight ${elderlyMode ? 'text-3xl' : 'text-2xl sm:text-3xl'}`}>
            Caregiver Mode
          </h1>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs flex items-center space-x-1.5 shadow-xs transition active:scale-95 shrink-0 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Caregiver</span>
        </button>
      </div>

      {/* RAJ'S MEDICATION STATUS (Caregiver Perspective Dashboard) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Live Patient Telemetry
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {patientProfile.name}'s Medication Status
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
              Safety Alerts: ⚠️ {safetyAlerts.length}
            </span>
          </div>
        </div>

        {/* Status Blocks (Morning, Afternoon, Night) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Morning */}
          <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl p-3.5 border border-slate-200/60 dark:border-slate-700/60 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Morning Regimen</span>
            <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Taken</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Metformin 500mg, Telmisartan 40mg confirmed.
            </p>
          </div>

          {/* Afternoon */}
          <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl p-3.5 border border-slate-200/60 dark:border-slate-700/60 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Afternoon Regimen</span>
            <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>On Schedule</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              No midday doses missed or unconfirmed.
            </p>
          </div>

          {/* Night */}
          <div className="bg-slate-50/70 dark:bg-slate-800/40 rounded-xl p-3.5 border border-slate-200/60 dark:border-slate-700/60 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Night Regimen</span>
            <div className="flex items-center space-x-1.5 text-amber-600 dark:text-amber-400 font-bold text-sm">
              <Clock className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
              <span>Pending</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Glimepiride 1mg due with dinner (08:00 PM).
            </p>
          </div>
        </div>
      </div>

      {/* SAFETY CIRCLE MEMBERS */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Safety Circle Members
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configured family members receiving escalation alerts
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {caregivers.map((cg) => (
            <div
              key={cg.id}
              className="p-4 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-bold text-base flex items-center justify-center shrink-0">
                    {cg.relation.includes('Son') ? '👨' : cg.relation.includes('Daughter') ? '👩' : '🧑‍⚕️'}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {cg.name}
                    </h3>
                    <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.2 rounded-md">
                      {cg.relation}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                    Connected
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteCaregiver(cg.id)}
                    title={`Remove ${cg.name}`}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 pt-0.5">
                <div className="flex items-center space-x-2">
                  <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{cg.phone}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{cg.email}</span>
                </div>
              </div>

              {/* Preferences & Quick Call / PANIC Primary */}
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap gap-1.5">
                  <span className={`px-2 py-0.5 rounded-md ${cg.notifyOnMissed ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300' : 'bg-slate-100 dark:bg-slate-800'}`}>
                    Missed Alerts: {cg.notifyOnMissed ? 'Yes' : 'No'}
                  </span>
                  {cg.id === primaryCaregiverId ? (
                    <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 font-bold">
                      🚨 PANIC Primary
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPrimaryPanicCaregiver(cg.id)}
                      className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 font-semibold transition cursor-pointer"
                    >
                      Set PANIC Primary
                    </button>
                  )}
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    onClick={() => handleShareLiveLocationToCaregiver(cg)}
                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold inline-flex items-center space-x-1 transition cursor-pointer"
                    title="Send SMS with Live GPS Location"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>SMS + GPS</span>
                  </button>
                  <a
                    href={`tel:${cg.phone}`}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center space-x-1 transition"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>Call</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DOCTOR ↔ PATIENT ↔ CAREGIVER 3-WAY CONNECTION HUB */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Doctor ↔ Patient ↔ Caregiver Connect
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Keep attending doctor, patient, and caregiver aligned in one place
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingDoctor((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center space-x-1 self-start sm:self-auto cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editingDoctor ? 'Cancel' : 'Edit Doctor'}</span>
          </button>
        </div>

        {editingDoctor ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <input
              type="text"
              value={docNameInput}
              onChange={(e) => setDocNameInput(e.target.value)}
              placeholder="Doctor Name"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
            />
            <input
              type="tel"
              value={docPhoneInput}
              onChange={(e) => setDocPhoneInput(e.target.value)}
              placeholder="Doctor Phone (+91...)"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                updateDoctorContact(docNameInput, docPhoneInput);
                setEditingDoctor(false);
              }}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer"
            >
              Save Doctor
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-200/70 dark:border-sky-800/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-cyan-400">
                Attending Physician
              </div>
              <div className="font-bold text-sm text-slate-900 dark:text-white">{doctorName}</div>
              <div className="text-xs text-slate-600 dark:text-slate-300">{doctorPhone}</div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${doctorPhone}`}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center space-x-1 transition"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call Doctor</span>
              </a>
              <button
                type="button"
                onClick={handleSendReportToDoctor}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs inline-flex items-center space-x-1 transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>SMS Update to Doctor</span>
              </button>
              {primaryCg && (
                <button
                  type="button"
                  onClick={handleSendReportToCaregiver}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs inline-flex items-center space-x-1 transition cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Sync to {primaryCg.name.split(' ')[0]}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Shared 3-Way Care Chat */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <MessageSquare className="w-3.5 h-3.5 text-sky-500" />
              <span>3-Way Care Chat (Doctor • Patient • Caregiver)</span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setShowInlineSummary((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] cursor-pointer"
              >
                {showInlineSummary ? 'Hide Summary' : '📋 Quick Summary'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('assistant')}
                className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] inline-flex items-center space-x-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Ask AI Chatbot →</span>
              </button>
            </div>
          </div>

          {showInlineSummary && (
            <div className="p-3.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {buildCareChatSummary({
                careMessages,
                patientProfile,
                medications,
                schedule,
                safetyAlerts,
              })}
            </div>
          )}

          <form onSubmit={handlePostCareMessage} className="flex flex-col sm:flex-row gap-2">
            <select
              value={msgRole}
              onChange={(e) => setMsgRole(e.target.value as CareMessage['senderRole'])}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white"
            >
              <option value="patient">Patient</option>
              <option value="caregiver">Caregiver</option>
              <option value="doctor">Doctor Note</option>
            </select>
            <input
              type="text"
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Write a note or instruction for doctor / caregiver..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer shrink-0"
            >
              Post Note
            </button>
          </form>

          <div className="max-h-44 overflow-y-auto space-y-2 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {careMessages.map((cm) => (
              <div key={cm.id} className="pt-2 flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                        cm.senderRole === 'doctor'
                          ? 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-cyan-300'
                          : cm.senderRole === 'caregiver'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {cm.senderRole}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-white">{cm.senderName}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{cm.message}</p>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">{cm.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ADD CAREGIVER MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSubmit}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Add to Safety Circle</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 text-[11px]">Full Name</label>
                <input
                  type="text"
                  required
                  value={newCgName}
                  onChange={(e) => setNewCgName(e.target.value)}
                  placeholder="e.g. Sister Mary / Brother Rohit"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 text-[11px]">Relationship</label>
                <select
                  value={newCgRelation}
                  onChange={(e) => setNewCgRelation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value="Son">Son</option>
                  <option value="Daughter">Daughter</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Caregiver">Caregiver / Nurse</option>
                  <option value="Neighbor">Neighbor / Guardian</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 text-[11px]">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={newCgPhone}
                  onChange={(e) => setNewCgPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 text-[11px]">Email (Optional)</label>
                <input
                  type="email"
                  value={newCgEmail}
                  onChange={(e) => setNewCgEmail(e.target.value)}
                  placeholder="contact@example.com"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs shadow-xs"
              >
                Add to Circle
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
