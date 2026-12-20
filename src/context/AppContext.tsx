import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  PatientProfile,
  Medication,
  ScheduleSlot,
  SafetyAlert,
  Caregiver,
  Prescription,
  AppNotification,
  AuditLog,
  DoseStatus,
  DoseHistoryEntry,
  CareMessage,
  AuthUser,
} from '../types';
import {
  initialPatientProfile,
  initialMedications,
  initialScheduleSlots,
  initialSafetyAlerts,
  initialCaregivers,
  initialPrescriptions,
  initialNotifications,
  initialAuditLogs,
} from '../data/mockData';
import { evaluateMedicationSafety } from '../services/safetyEngine';
import { ExtractedMedicationDraft, convertDraftsToMedications } from '../services/aiScanner';
import { playAlertChime, ringMedicineBellAndSpeak } from '../services/speechAssistant';
import { parseScheduledTimeToday, buildMissedDoseSms } from '../services/reminderScheduler';
import { openSmsSos } from '../services/locationService';
import confetti from 'canvas-confetti';

interface AppContextType {
  patientProfile: PatientProfile;
  setPatientProfile: React.Dispatch<React.SetStateAction<PatientProfile>>;
  medications: Medication[];
  schedule: ScheduleSlot[];
  safetyAlerts: SafetyAlert[];
  caregivers: Caregiver[];
  prescriptions: Prescription[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  elderlyMode: boolean;
  setElderlyMode: (val: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  panicModalOpen: boolean;
  setPanicModalOpen: (open: boolean) => void;
  demoWalkthroughStep: number | null;
  setDemoWalkthroughStep: (step: number | null) => void;
  nextDemoStep: () => void;
  prevDemoStep: () => void;
  
  // Actions
  markDose: (slotId: string, status: DoseStatus) => void;
  removeScheduleSlot: (slotId: string) => void;
  escalateMissedDose: (slotId: string, autoTriggered?: boolean) => void;
  activeReminderSlot: ScheduleSlot | null;
  dismissActiveReminder: () => void;
  missedDoseAlertSlot: ScheduleSlot | null;
  dismissMissedDoseAlert: () => void;
  sendMissedDoseSmsToCaregiver: (slot: ScheduleSlot) => void;
  confirmPrescriptionDrafts: (
    drafts: ExtractedMedicationDraft[],
    meta: { doctorName: string; doctorPhone?: string; clinic: string; prescriptionDate: string; rawNotes: string }
  ) => void;
  resetDemoData: () => void;
  addNotification: (title: string, message: string, type: AppNotification['type']) => void;
  markNotificationRead: (id: string) => void;
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  login: (user: AuthUser) => void;
  logout: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  addMedicationModalOpen: boolean;
  setAddMedicationModalOpen: (open: boolean) => void;
  addNewMedication: (med: Omit<Medication, 'id' | 'status' | 'source'>) => void;
  deleteMedication: (medicationId: string) => void;
  requestNotificationPermission: () => Promise<boolean>;
  triggerPanicAlert: () => void;
  addCaregiver: (caregiver: Omit<Caregiver, 'id' | 'status'>) => void;
  deleteCaregiver: (caregiverId: string) => void;
  setPrimaryPanicCaregiver: (caregiverId: string) => void;
  primaryCaregiverId: string;
  doseHistory: DoseHistoryEntry[];
  lastScheduleResetDate: string;
  usersList: PatientProfile[];
  addUserProfile: (profile: { name: string; age: number; gender: string; bloodGroup: string; allergies?: string[]; userConditions?: string[] }) => void;
  switchUserProfile: (userId: string) => void;
  deleteUserProfile: (userId: string) => void;
  careMessages: CareMessage[];
  addCareMessage: (senderRole: CareMessage['senderRole'], senderName: string, message: string) => void;
  updateDoctorContact: (doctorName: string, doctorPhone: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY = 'lifeline_ai_patient_state_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load state from localStorage or fallback to default mock data
  const loadSavedState = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Could not parse saved state', e);
    }
    return null;
  };

  const saved = loadSavedState();

  const defaultSecondaryProfile: PatientProfile = {
    ...initialPatientProfile,
    id: 'patient-kanta',
    name: 'Kanta Sharma',
    age: 64,
    gender: 'Female',
    bloodGroup: 'O+',
    heightCm: 160,
    weightKg: 62,
    abhaId: '91-1192-8821-4451',
    allergies: ['Aspirin / NSAIDs'],
    userConditions: ['Osteoarthritis', 'Mild Hypothyroidism'],
  };

  const [usersList, setUsersList] = useState<PatientProfile[]>(
    saved?.usersList && Array.isArray(saved.usersList) && saved.usersList.length > 0
      ? saved.usersList
      : [initialPatientProfile, defaultSecondaryProfile]
  );

  const [patientProfile, setPatientProfile] = useState<PatientProfile>(
    saved?.patientProfile || initialPatientProfile
  );
  const [medications, setMedications] = useState<Medication[]>(
    saved?.medications || initialMedications
  );
  const [schedule, setSchedule] = useState<ScheduleSlot[]>(
    saved?.schedule || initialScheduleSlots
  );
  const [safetyAlerts, setSafetyAlerts] = useState<SafetyAlert[]>(
    saved?.safetyAlerts || initialSafetyAlerts
  );
  const [caregivers, setCaregivers] = useState<Caregiver[]>(
    saved?.caregivers || initialCaregivers
  );
  const [primaryCaregiverId, setPrimaryCaregiverId] = useState<string>(
    saved?.primaryCaregiverId ||
      (saved?.caregivers?.[0]?.id) ||
      initialCaregivers[0]?.id ||
      'cg-1'
  );
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(
    saved?.prescriptions || initialPrescriptions
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(
    saved?.notifications || initialNotifications
  );
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(
    saved?.auditLogs || initialAuditLogs
  );

  const todayDateStr = new Date().toISOString().split('T')[0];
  const defaultDoseHistory: DoseHistoryEntry[] = [
    {
      id: 'dh-seed-1',
      date: todayDateStr,
      medicationName: 'Metformin Hydrochloride',
      strength: '500 mg',
      dosage: '1 tablet',
      scheduledTime: '08:00 AM',
      status: 'taken',
      recordedAt: '08:05 AM',
    },
    {
      id: 'dh-seed-2',
      date: todayDateStr,
      medicationName: 'Telmisartan (Telma 40)',
      strength: '40 mg',
      dosage: '1 tablet',
      scheduledTime: '08:00 AM',
      status: 'taken',
      recordedAt: '08:05 AM',
    },
  ];

  const [doseHistory, setDoseHistory] = useState<DoseHistoryEntry[]>(
    saved?.doseHistory && Array.isArray(saved.doseHistory) ? saved.doseHistory : defaultDoseHistory
  );
  const [lastScheduleResetDate, setLastScheduleResetDate] = useState<string>(
    saved?.lastScheduleResetDate || todayDateStr
  );

  const defaultCareMessages: CareMessage[] = [
    {
      id: 'cm-1',
      senderRole: 'doctor',
      senderName: initialPatientProfile.physicianName || 'Dr. Anita Desai, MD',
      message: 'Continue Metformin 500 mg & Telma 40 daily. Caregiver to monitor morning glucose.',
      timestamp: '09:15 AM',
    },
    {
      id: 'cm-2',
      senderRole: 'caregiver',
      senderName: 'Amit Sharma (Son)',
      message: 'Confirmed morning medicines taken on time. Refill stock is ready.',
      timestamp: '09:30 AM',
    },
  ];

  const [careMessages, setCareMessages] = useState<CareMessage[]>(
    saved?.careMessages && Array.isArray(saved.careMessages) ? saved.careMessages : defaultCareMessages
  );

  const [elderlyMode, setElderlyMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [panicModalOpen, setPanicModalOpen] = useState<boolean>(false);
  const [demoWalkthroughStep, setDemoWalkthroughStep] = useState<number | null>(null);

  const defaultDemoUser: AuthUser = {
    id: 'u-raj',
    name: 'Raj Sharma',
    role: 'patient',
    phone: '+91 98765 43210',
    email: 'raj.sharma@example.com',
  };

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(
    saved?.currentUser !== undefined ? saved.currentUser : defaultDemoUser
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    saved?.isAuthenticated !== undefined ? saved.isAuthenticated : true
  );

  const login = (user: AuthUser) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    addNotification(
      '👋 Welcome to LifeLine AI',
      `Signed in as ${user.name} (${user.role === 'patient' ? 'Patient' : 'Caregiver'}).`,
      'system'
    );
  };

  const logout = () => {
    setCurrentUser(null);
    setIsAuthenticated(false);
    addNotification('🔒 Signed Out', 'You have been securely signed out.', 'system');
  };

  const [darkMode, setDarkMode] = useState<boolean>(saved?.darkMode ?? false);
  const [addMedicationModalOpen, setAddMedicationModalOpen] = useState<boolean>(false);
  const [activeReminderSlot, setActiveReminderSlot] = useState<ScheduleSlot | null>(null);
  const [missedDoseAlertSlot, setMissedDoseAlertSlot] = useState<ScheduleSlot | null>(null);
  const lastRemindedAtRef = useRef<Record<string, number>>({});
  const snoozeUntilRef = useRef<Record<string, number>>({});

  const dismissActiveReminder = () => setActiveReminderSlot(null);
  const dismissMissedDoseAlert = () => setMissedDoseAlertSlot(null);

  // Sync dark mode class to html and body
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }
  }, [darkMode]);

  const addNewMedication = (medData: Omit<Medication, 'id' | 'status' | 'source'>) => {
    const medId = `med-${Date.now()}`;
    const newMed: Medication = {
      ...medData,
      id: medId,
      status: 'active',
      source: 'user_confirmed',
    };

    setMedications((prev) => [...prev, newMed]);

    // Generate schedule slots
    const newSlots: ScheduleSlot[] = [];
    const timings = newMed.timings.length > 0 ? newMed.timings : ['08:00 AM'];
    timings.forEach((t) => {
      let period: ScheduleSlot['period'] = 'morning';
      if (t.includes('PM')) {
        const hour = parseInt(t.split(':')[0], 10);
        if (hour >= 1 && hour < 5) period = 'afternoon';
        else if (hour >= 5 && hour < 8) period = 'evening';
        else period = 'night';
      }
      newSlots.push({
        id: `slot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        medicationId: newMed.id,
        medicationName: newMed.name,
        strength: newMed.strength,
        dosage: newMed.dosage,
        scheduledTime: t,
        period,
        status: 'upcoming',
        notes: newMed.instructions,
      });
    });

    setSchedule((prev) => [...prev, ...newSlots]);

    // Audit Log
    const log: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      action: 'Medication Added Manually',
      category: 'medication',
      details: `${patientProfile.name} manually added ${newMed.name} (${newMed.strength}) to active regimen.`,
      actor: 'patient',
    };
    setAuditLogs((prev) => [log, ...prev]);

    playAlertChime('success');
    addNotification(
      '💊 Medicine Added',
      `${newMed.name} (${newMed.strength}) added to profile and timetable. Safety screening active.`,
      'system'
    );
  };

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          usersList,
          patientProfile,
          medications,
          schedule,
          safetyAlerts,
          caregivers,
          primaryCaregiverId,
          prescriptions,
          notifications,
          auditLogs,
          doseHistory,
          lastScheduleResetDate,
          careMessages,
          currentUser,
          isAuthenticated,
          darkMode,
        })
      );
    } catch (e) {
      console.warn('Storage sync error', e);
    }
  }, [usersList, patientProfile, medications, schedule, safetyAlerts, caregivers, primaryCaregiverId, prescriptions, notifications, auditLogs, doseHistory, lastScheduleResetDate, careMessages, currentUser, isAuthenticated, darkMode]);

  // 24-Hour Daily Dose Reset: archives previous day's taken/skipped doses & resets daily slots
  useEffect(() => {
    const checkDailyReset = () => {
      const currentDay = new Date().toISOString().split('T')[0];
      if (lastScheduleResetDate !== currentDay) {
        setSchedule((prevSlots) => {
          const archived: DoseHistoryEntry[] = prevSlots
            .filter((s) => s.status === 'taken' || s.status === 'skipped')
            .map((s) => ({
              id: `dh-${lastScheduleResetDate}-${s.id}`,
              date: lastScheduleResetDate,
              medicationName: s.medicationName,
              strength: s.strength,
              dosage: s.dosage,
              scheduledTime: s.scheduledTime,
              status: s.status === 'taken' ? 'taken' : 'skipped',
              recordedAt: s.takenAt || s.scheduledTime,
            }));

          if (archived.length > 0) {
            setDoseHistory((prevHist) => {
              const existingIds = new Set(prevHist.map((h) => h.id));
              const fresh = archived.filter((a) => !existingIds.has(a.id));
              return [...fresh, ...prevHist].slice(0, 200);
            });
          }

          return prevSlots.map((s) => ({
            ...s,
            status: 'upcoming',
            takenAt: undefined,
            escalatedToCaregiver: false,
            escalatedAt: undefined,
          }));
        });
        setLastScheduleResetDate(currentDay);
        addNotification(
          '🌅 New Day Schedule Reset',
          '24-hour cycle complete. Previous doses archived to history and today’s slots are ready.',
          'system'
        );
      }
    };

    checkDailyReset();
    const interval = setInterval(checkDailyReset, 60000);
    return () => clearInterval(interval);
  }, [lastScheduleResetDate]);

  // Update body class on elder-mode change
  useEffect(() => {
    if (elderlyMode) {
      document.body.classList.add('elder-mode');
    } else {
      document.body.classList.remove('elder-mode');
    }
  }, [elderlyMode]);

  // Re-run safety evaluation whenever medications or allergies change
  useEffect(() => {
    const alerts = evaluateMedicationSafety(medications, patientProfile.allergies);
    setSafetyAlerts(alerts);
  }, [medications, patientProfile.allergies]);

  // Send Browser or In-App Notification
  const addNotification = (title: string, message: string, type: AppNotification['type']) => {
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      type,
      title,
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
    };

    setNotifications((prev) => [newNotif, ...prev]);

    // Browser / Service Worker Notification API (only for medicine reminders, escalations & panic)
    if (
      (type === 'reminder' || type === 'escalation' || type === 'panic') &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => {
            reg.showNotification(title, {
              body: message,
              icon: '/vite.svg',
              tag: `lifeline-${type}-${Date.now()}`,
              requireInteraction: type === 'reminder' || type === 'panic',
            });
          })
          .catch(() => {
            try {
              new Notification(title, { body: message, icon: '/vite.svg' });
            } catch {
              // ignore
            }
          });
      } else {
        try {
          new Notification(title, { body: message, icon: '/vite.svg' });
        } catch (e) {
          console.warn('Web notification dispatch error', e);
        }
      }
    }
  };

  const requestNotificationPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) return false;
    const res = await Notification.requestPermission();
    return res === 'granted';
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  // Mark Dose action (taken, skipped, snoozed)
  const markDose = (slotId: string, status: DoseStatus) => {
    const slot = schedule.find((s) => s.id === slotId);
    if (!slot) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setSchedule((prev) =>
      prev.map((s) => {
        if (s.id === slotId) {
          return {
            ...s,
            status,
            takenAt: status === 'taken' ? timeStr : undefined,
          };
        }
        return s;
      })
    );

    if (status === 'taken' || status === 'skipped') {
      if (activeReminderSlot?.id === slotId) setActiveReminderSlot(null);
      if (missedDoseAlertSlot?.id === slotId) setMissedDoseAlertSlot(null);
      delete snoozeUntilRef.current[slotId];

      const todayKey = new Date().toISOString().split('T')[0];
      const historyItem: DoseHistoryEntry = {
        id: `dh-${Date.now()}-${slot.id}`,
        date: todayKey,
        medicationName: slot.medicationName,
        strength: slot.strength,
        dosage: slot.dosage,
        scheduledTime: slot.scheduledTime,
        status,
        recordedAt: timeStr,
      };
      setDoseHistory((prev) => [historyItem, ...prev].slice(0, 200));
    }

    if (status === 'taken') {
      playAlertChime('success');
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.8 },
        });
      } catch (e) {}

      // Add audit log
      const newLog: AuditLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toLocaleString(),
        action: 'Dose Confirmed Taken',
        category: 'medication',
        details: `${patientProfile.name} marked ${slot.medicationName} (${slot.strength}) as Taken.`,
        actor: 'patient',
      };
      setAuditLogs((prev) => [newLog, ...prev]);
      lastRemindedAtRef.current[slotId] = Date.now();
    } else if (status === 'skipped') {
      const newLog: AuditLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toLocaleString(),
        action: 'Dose Skipped',
        category: 'medication',
        details: `${patientProfile.name} marked ${slot.medicationName} (${slot.strength}) as Skipped.`,
        actor: 'patient',
      };
      setAuditLogs((prev) => [newLog, ...prev]);
    } else if (status === 'snoozed') {
      if (activeReminderSlot?.id === slotId) setActiveReminderSlot(null);
      snoozeUntilRef.current[slotId] = Date.now() + 15 * 60 * 1000;
      playAlertChime('reminder');
      addNotification(
        '⏳ Reminder Snoozed',
        `We will remind you about ${slot.medicationName} in 15 minutes.`,
        'reminder'
      );
    }
  };

  const removeScheduleSlot = (slotId: string) => {
    const target = schedule.find((s) => s.id === slotId);
    setSchedule((prev) => prev.filter((s) => s.id !== slotId));
    if (target) {
      setMedications((prev) =>
        prev
          .map((m) =>
            m.id === target.medicationId
              ? { ...m, timings: m.timings.filter((t) => t !== target.scheduledTime) }
              : m
          )
          .filter((m) => m.timings.length > 0)
      );
    }
    if (activeReminderSlot?.id === slotId) setActiveReminderSlot(null);
    if (missedDoseAlertSlot?.id === slotId) setMissedDoseAlertSlot(null);
    delete snoozeUntilRef.current[slotId];
    delete lastRemindedAtRef.current[slotId];
    if (target) {
      addNotification(
        '🗑️ Dose Removed',
        `${target.medicationName} (${target.scheduledTime}) removed from schedule & My Medicines.`,
        'system'
      );
    }
  };

  const deleteMedication = (medicationId: string) => {
    const target = medications.find((m) => m.id === medicationId);
    setMedications((prev) => prev.filter((m) => m.id !== medicationId));
    setSchedule((prev) => prev.filter((s) => s.medicationId !== medicationId));
    if (activeReminderSlot?.medicationId === medicationId) setActiveReminderSlot(null);
    if (missedDoseAlertSlot?.medicationId === medicationId) setMissedDoseAlertSlot(null);
    if (target) {
      addNotification(
        '🗑️ Medicine Deleted',
        `${target.name} (${target.strength}) removed from My Medicines and Schedule.`,
        'system'
      );
    }
  };

  const getPrimaryCaregiverContact = () => {
    const cg =
      caregivers.find((c) => c.id === primaryCaregiverId) ||
      caregivers.find((c) => c.notifyOnMissed) ||
      caregivers[0];
    if (cg) return cg;
    const ec = patientProfile.emergencyContacts[0];
    return ec
      ? { id: ec.id, name: ec.name, relation: ec.relation, phone: ec.phone }
      : { id: 'cg-default', name: 'Amit Sharma', relation: 'Son', phone: '+91 98765 43210' };
  };

  const sendMissedDoseSmsToCaregiver = (slot: ScheduleSlot) => {
    const cg = getPrimaryCaregiverContact();
    const smsBody = buildMissedDoseSms({
      patientName: patientProfile.name,
      slot,
      caregiverName: cg.name,
      lat: patientProfile.lastKnownLocation?.lat,
      lng: patientProfile.lastKnownLocation?.lng,
    });
    addNotification(
      '📩 Caregiver SMS Opened',
      `Prepared missed-dose SMS for ${cg.name} (${cg.phone}) regarding ${slot.medicationName}.`,
      'escalation'
    );
    openSmsSos(cg.phone, smsBody, false);
  };

  // Escalate Missed Dose to Caregiver (sends SMS alert + logs audit)
  const escalateMissedDose = (slotId: string, autoTriggered = false) => {
    const slot = schedule.find((s) => s.id === slotId);
    if (!slot || slot.status === 'taken' || slot.status === 'skipped') return;

    setSchedule((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? {
              ...s,
              escalatedToCaregiver: true,
              escalatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
          : s
      )
    );

    const primaryCaregiver = getPrimaryCaregiverContact();
    const caregiverName = primaryCaregiver.name;
    const smsBody = buildMissedDoseSms({
      patientName: patientProfile.name,
      slot,
      caregiverName,
      lat: patientProfile.lastKnownLocation?.lat,
      lng: patientProfile.lastKnownLocation?.lng,
    });

    setMissedDoseAlertSlot(slot);

    const log: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      action: autoTriggered ? 'Auto Caregiver SMS Escalation' : 'Caregiver Escalation Sent',
      category: 'caregiver',
      details: `Missed-dose SMS alert prepared for ${caregiverName} (${primaryCaregiver.phone}) regarding ${slot.medicationName}.`,
      actor: autoTriggered ? 'system' : 'patient',
    };
    setAuditLogs((prev) => [log, ...prev]);

    addNotification(
      '👨‍👩‍👦 Caregiver Missed-Dose Alert',
      `SMS alert triggered for ${caregiverName} (${primaryCaregiver.phone}) for ${slot.medicationName}.`,
      'escalation'
    );

    // On direct user click, open SMS app immediately; on background timer, attempt anchor trigger
    openSmsSos(primaryCaregiver.phone, smsBody, autoTriggered);
  };

  // Sync upcoming schedule with Service Worker for background/closed-tab Notification Triggers
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const now = new Date();
    const items = schedule
      .filter((s) => s.status !== 'taken' && s.status !== 'skipped')
      .map((s) => {
        const dt = parseScheduledTimeToday(s.scheduledTime, now);
        return {
          id: s.id,
          medicationName: s.medicationName,
          strength: s.strength,
          dosage: s.dosage,
          scheduledTime: s.scheduledTime,
          triggerAtMs: dt ? dt.getTime() : 0,
        };
      })
      .filter((item) => item.triggerAtMs > Date.now());

    navigator.serviceWorker.ready
      .then((reg) => {
        reg.active?.postMessage({ type: 'SYNC_SCHEDULE', items });
      })
      .catch(() => {
        // ignore if SW not ready yet
      });
  }, [schedule]);

  // Real Device-Clock Automated Reminder (repeats every 60s until Taken) & Caregiver SMS Escalation
  useEffect(() => {
    const runDeviceClockCheck = () => {
      const now = new Date();
      const nowMs = now.getTime();
      const todayKey = now.toISOString().split('T')[0];

      for (const slot of schedule) {
        const alreadyTakenInHistory = doseHistory.some(
          (h) =>
            h.date === todayKey &&
            h.medicationName === slot.medicationName &&
            h.scheduledTime === slot.scheduledTime &&
            (h.status === 'taken' || h.status === 'skipped')
        );
        if (slot.status === 'taken' || slot.status === 'skipped' || alreadyTakenInHistory) {
          delete lastRemindedAtRef.current[slot.id];
          delete snoozeUntilRef.current[slot.id];
          continue;
        }

        // 1. Check real 15-minute snooze timer
        const snoozeDeadline = snoozeUntilRef.current[slot.id];
        if (slot.status === 'snoozed' && snoozeDeadline) {
          if (nowMs >= snoozeDeadline) {
            delete snoozeUntilRef.current[slot.id];
            lastRemindedAtRef.current[slot.id] = nowMs;
            ringMedicineBellAndSpeak(
              slot.medicationName,
              slot.strength,
              slot.dosage,
              patientProfile.name,
              slot.scheduledTime
            );
            setActiveReminderSlot(slot);
            addNotification(
              `🔔 Take Your Medicine: ${slot.medicationName}`,
              `Snooze ended — Take ${slot.medicationName} (${slot.strength}) — ${slot.dosage}.`,
              'reminder'
            );
          }
          continue;
        }

        const scheduledAt = parseScheduledTimeToday(slot.scheduledTime, now);
        if (!scheduledAt) continue;

        const diffMs = nowMs - scheduledAt.getTime();
        const lastReminded = lastRemindedAtRef.current[slot.id] || 0;

        // 2. Exact-Time Reminder: only notifies when it is actually time for the dose (0 to 2 min window)
        // and only once per scheduled slot (never for already-taken medicines)
        if (diffMs >= 0 && diffMs <= 2 * 60 * 1000 && nowMs - lastReminded >= 5 * 60 * 1000) {
          lastRemindedAtRef.current[slot.id] = nowMs;
          ringMedicineBellAndSpeak(
            slot.medicationName,
            slot.strength,
            slot.dosage,
            patientProfile.name,
            slot.scheduledTime
          );
          setActiveReminderSlot(slot);
          addNotification(
            `🔔 Take Your Medicine: ${slot.medicationName}`,
            `Scheduled for ${slot.scheduledTime}: Take ${slot.dosage} (${slot.strength}).`,
            'reminder'
          );
        }

        // 3. Automated Missed-Dose Escalation (15 to 45 minutes overdue and not yet escalated)
        if (diffMs > 15 * 60 * 1000 && diffMs <= 45 * 60 * 1000 && !slot.escalatedToCaregiver) {
          escalateMissedDose(slot.id, true);
        }
      }
    };

    runDeviceClockCheck();
    const timer = setInterval(runDeviceClockCheck, 15000);
    return () => clearInterval(timer);
  }, [schedule, caregivers, primaryCaregiverId, patientProfile.name]);

  // Confirm Prescriptions Drafts into active profile
  const confirmPrescriptionDrafts = (
    drafts: ExtractedMedicationDraft[],
    meta: { doctorName: string; doctorPhone?: string; clinic: string; prescriptionDate: string; rawNotes: string }
  ) => {
    const prescriptionId = `rx-${Date.now()}`;
    const newMeds = convertDraftsToMedications(drafts, prescriptionId, meta.prescriptionDate, meta.doctorName);

    // Update Medications
    setMedications((prev) => [...prev, ...newMeds]);

    // Create New Prescription Record
    const newRx: Prescription = {
      id: prescriptionId,
      title: `Prescription #${prescriptions.length + 1} - ${meta.clinic || 'Verified Clinic'}`,
      date: meta.prescriptionDate || new Date().toISOString().split('T')[0],
      doctorName: meta.doctorName || 'Prescribing Physician',
      doctorPhone: meta.doctorPhone?.trim() || undefined,
      clinic: meta.clinic || 'Medical Clinic',
      status: 'active',
      notes: meta.rawNotes,
      items: newMeds,
    };
    setPrescriptions((prev) => [newRx, ...prev]);

    // Generate Schedule Slots for confirmed medications
    const newSlots: ScheduleSlot[] = [];
    newMeds.forEach((m) => {
      m.timings.forEach((t) => {
        let period: ScheduleSlot['period'] = 'morning';
        if (t.includes('PM')) {
          const hour = parseInt(t.split(':')[0], 10);
          if (hour >= 1 && hour < 5) period = 'afternoon';
          else if (hour >= 5 && hour < 8) period = 'evening';
          else period = 'night';
        }
        newSlots.push({
          id: `slot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          medicationId: m.id,
          medicationName: m.name,
          strength: m.strength,
          dosage: m.dosage,
          scheduledTime: t,
          period,
          status: 'upcoming',
          notes: m.instructions,
        });
      });
    });

    setSchedule((prev) => [...prev, ...newSlots]);

    // Add Audit Log
    const log: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      action: 'Prescription Confirmed & Saved',
      category: 'prescription',
      details: `User explicitly verified and confirmed ${newMeds.length} new medications from ${meta.doctorName}.`,
      actor: 'patient',
    };
    setAuditLogs((prev) => [log, ...prev]);

    addNotification(
      '📋 Prescription Confirmed',
      `${newMeds.length} medications successfully added to your profile & schedule after verification.`,
      'system'
    );
  };

  // Trigger Panic Alert (Requirement: open PANIC Modal + call 112 & caregiver)
  const triggerPanicAlert = () => {
    setPanicModalOpen(true);
    try {
      playAlertChime('panic');
    } catch {
      // ignore audio context errors
    }

    const activeCaregiver =
      caregivers.find((c) => c.id === primaryCaregiverId) ||
      caregivers[0];
    const primaryContact = activeCaregiver
      ? { name: activeCaregiver.name, relation: activeCaregiver.relation, phone: activeCaregiver.phone }
      : patientProfile.emergencyContacts.find((c) => c.isPrimary) ||
        patientProfile.emergencyContacts[0] ||
        { name: 'Amit Sharma', relation: 'Son', phone: '+91 98765 43210' };

    const log: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      action: 'Emergency Dual-Call Triggered (112 & Caregiver)',
      category: 'panic',
      details: `${patientProfile.name} triggered PANIC. Primary Caregiver: ${primaryContact.name} (${primaryContact.phone}).`,
      actor: 'patient',
    };
    setAuditLogs((prev) => [log, ...prev]);

    addNotification(
      '🚨 EMERGENCY SOS OPENED',
      `Ready to call 112 & Caregiver ${primaryContact.name} (${primaryContact.phone}).`,
      'panic'
    );
  };

  const syncEmergencyContactsFromCaregivers = (nextCaregivers: Caregiver[], nextPrimaryId: string) => {
    setPatientProfile((prev) => ({
      ...prev,
      emergencyContacts: nextCaregivers.map((c) => ({
        id: c.id,
        name: c.name,
        relation: c.relation,
        phone: c.phone,
        isPrimary: c.id === nextPrimaryId,
      })),
    }));
  };

  const addCaregiver = (caregiverData: Omit<Caregiver, 'id' | 'status'>) => {
    const newCg: Caregiver = {
      ...caregiverData,
      id: `cg-${Date.now()}`,
      status: 'connected',
    };
    const nextCaregivers = [...caregivers, newCg];
    const nextPrimaryId = caregivers.length === 0 ? newCg.id : primaryCaregiverId;
    setCaregivers(nextCaregivers);
    setPrimaryCaregiverId(nextPrimaryId);
    syncEmergencyContactsFromCaregivers(nextCaregivers, nextPrimaryId);
    addNotification('👨‍👩‍👦 Safety Circle Updated', `${newCg.name} added to your caregiver circle & PANIC contacts.`, 'system');
  };

  const deleteCaregiver = (caregiverId: string) => {
    const target = caregivers.find((c) => c.id === caregiverId);
    const nextCaregivers = caregivers.filter((c) => c.id !== caregiverId);
    const nextPrimaryId =
      primaryCaregiverId === caregiverId ? nextCaregivers[0]?.id || '' : primaryCaregiverId;
    setCaregivers(nextCaregivers);
    setPrimaryCaregiverId(nextPrimaryId);
    syncEmergencyContactsFromCaregivers(nextCaregivers, nextPrimaryId);
    if (target) {
      addNotification('🗑️ Caregiver Removed', `${target.name} removed from your safety circle.`, 'system');
    }
  };

  const setPrimaryPanicCaregiver = (caregiverId: string) => {
    const chosen = caregivers.find((c) => c.id === caregiverId);
    if (!chosen) return;
    const nextCaregivers = caregivers.map((c) => ({
      ...c,
      notifyOnPanic: c.id === caregiverId,
    }));
    setCaregivers(nextCaregivers);
    setPrimaryCaregiverId(caregiverId);
    syncEmergencyContactsFromCaregivers(nextCaregivers, caregiverId);
    addNotification('🚨 PANIC Primary Updated', `${chosen.name} (${chosen.phone}) is now primary for PANIC calls.`, 'system');
  };

  // Reset entire website & all users to initial demo state
  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    lastRemindedAtRef.current = {};
    snoozeUntilRef.current = {};
    setUsersList([initialPatientProfile, defaultSecondaryProfile]);
    setPatientProfile(initialPatientProfile);
    setCurrentUser(defaultDemoUser);
    setIsAuthenticated(true);
    setMedications(initialMedications);
    setSchedule(initialScheduleSlots);
    setSafetyAlerts(initialSafetyAlerts);
    setCaregivers(initialCaregivers);
    setPrimaryCaregiverId(initialCaregivers[0]?.id || 'cg-1');
    setPrescriptions(initialPrescriptions);
    setNotifications(initialNotifications);
    setAuditLogs(initialAuditLogs);
    setDoseHistory(defaultDoseHistory);
    setLastScheduleResetDate(new Date().toISOString().split('T')[0]);
    setCareMessages(defaultCareMessages);
    setElderlyMode(false);
    setDarkMode(false);
    setPanicModalOpen(false);
    setAddMedicationModalOpen(false);
    setActiveReminderSlot(null);
    setMissedDoseAlertSlot(null);
    setDemoWalkthroughStep(null);
    setActiveTab('landing');
    addNotification('🔄 Website & Users Reset', 'All users, medicines, reminders, and settings restored to default.', 'system');
  };

  // Demo flow walkthrough progression (Steps 1 to 10)
  const nextDemoStep = () => {
    if (demoWalkthroughStep === null) {
      setDemoWalkthroughStep(1);
      setActiveTab('dashboard');
    } else if (demoWalkthroughStep < 10) {
      const next = demoWalkthroughStep + 1;
      setDemoWalkthroughStep(next);

      // Auto route to relevant tab for that step
      switch (next) {
        case 1:
          setActiveTab('dashboard');
          break;
        case 2:
        case 3:
          setActiveTab('scanner');
          break;
        case 4:
          setActiveTab('safety');
          break;
        case 5:
        case 6:
          setActiveTab('schedule');
          break;
        case 7:
          setActiveTab('compare');
          break;
        case 8:
          setPanicModalOpen(true);
          break;
        case 9:
        case 10:
          setActiveTab('emergency');
          setPanicModalOpen(false);
          break;
        default:
          break;
      }
    } else {
      setDemoWalkthroughStep(null);
    }
  };

  const prevDemoStep = () => {
    if (demoWalkthroughStep && demoWalkthroughStep > 1) {
      const prev = demoWalkthroughStep - 1;
      setDemoWalkthroughStep(prev);
    } else {
      setDemoWalkthroughStep(null);
    }
  };

  const addUserProfile = (newUser: {
    name: string;
    age: number;
    gender: string;
    bloodGroup: string;
    allergies?: string[];
    userConditions?: string[];
  }) => {
    const id = `patient-${Date.now()}`;
    const created: PatientProfile = {
      ...initialPatientProfile,
      id,
      name: newUser.name.trim(),
      age: Number(newUser.age) || 30,
      gender: newUser.gender || 'Other',
      bloodGroup: newUser.bloodGroup || 'O+',
      allergies: newUser.allergies || [],
      userConditions: newUser.userConditions || [],
      abhaId: `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
    };
    setUsersList((prev) => [...prev, created]);
    setPatientProfile(created);
    setCurrentUser({
      id: created.id,
      name: created.name,
      role: 'patient',
      phone: created.emergencyContacts[0]?.phone || '+91 98765 43210',
      email: `${created.name.toLowerCase().replace(/\s+/g, '.')}@lifeline.ai`,
    });
    addNotification('👤 New User Added', `Created and switched to profile: ${created.name}.`, 'system');
  };

  const switchUserProfile = (userId: string) => {
    const target = usersList.find((u) => u.id === userId);
    if (!target) return;
    setPatientProfile(target);
    setCurrentUser({
      id: target.id,
      name: target.name,
      role: 'patient',
      phone: target.emergencyContacts[0]?.phone || '+91 98765 43210',
      email: `${target.name.toLowerCase().replace(/\s+/g, '.')}@lifeline.ai`,
    });
    addNotification('🔄 Profile Switched', `Now viewing ${target.name} (${target.age}y).`, 'system');
  };

  const deleteUserProfile = (userId: string) => {
    if (usersList.length <= 1) return;
    const removed = usersList.find((u) => u.id === userId);
    const remaining = usersList.filter((u) => u.id !== userId);
    setUsersList(remaining);
    if (patientProfile.id === userId && remaining.length > 0) {
      const next = remaining[0];
      setPatientProfile(next);
      setCurrentUser({
        id: next.id,
        name: next.name,
        role: 'patient',
        phone: next.emergencyContacts[0]?.phone || '+91 98765 43210',
        email: `${next.name.toLowerCase().replace(/\s+/g, '.')}@lifeline.ai`,
      });
    }
    if (removed) {
      addNotification('🗑️ User Removed', `Deleted user profile: ${removed.name}.`, 'system');
    }
  };

  const addCareMessage = (
    senderRole: CareMessage['senderRole'],
    senderName: string,
    message: string
  ) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    const item: CareMessage = {
      id: `cm-${Date.now()}`,
      senderRole,
      senderName,
      message: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setCareMessages((prev) => [item, ...prev].slice(0, 50));
    addNotification(
      `💬 Care Update (${senderRole === 'doctor' ? 'Doctor' : senderRole === 'caregiver' ? 'Caregiver' : 'Patient'})`,
      `${senderName}: ${trimmed}`,
      'system'
    );
  };

  const updateDoctorContact = (doctorName: string, doctorPhone: string) => {
    setPatientProfile((prev) => ({
      ...prev,
      physicianName: doctorName.trim() || prev.physicianName,
      physicianPhone: doctorPhone.trim() || prev.physicianPhone,
    }));
    addNotification('🩺 Doctor Updated', `Connected doctor set to ${doctorName.trim()}.`, 'system');
  };

  return (
    <AppContext.Provider
      value={{
        patientProfile,
        setPatientProfile,
        usersList,
        addUserProfile,
        switchUserProfile,
        deleteUserProfile,
        careMessages,
        addCareMessage,
        updateDoctorContact,
        medications,
        schedule,
        safetyAlerts,
        caregivers,
        prescriptions,
        notifications,
        auditLogs,
        elderlyMode,
        setElderlyMode,
        activeTab,
        setActiveTab,
        panicModalOpen,
        setPanicModalOpen,
        demoWalkthroughStep,
        setDemoWalkthroughStep,
        nextDemoStep,
        prevDemoStep,
        markDose,
        removeScheduleSlot,
        escalateMissedDose,
        activeReminderSlot,
        dismissActiveReminder,
        missedDoseAlertSlot,
        dismissMissedDoseAlert,
        sendMissedDoseSmsToCaregiver,
        confirmPrescriptionDrafts,
        resetDemoData,
        addNotification,
        markNotificationRead,
        requestNotificationPermission,
        triggerPanicAlert,
        addCaregiver,
        deleteCaregiver,
        setPrimaryPanicCaregiver,
        primaryCaregiverId,
        doseHistory,
        lastScheduleResetDate,
        currentUser,
        isAuthenticated,
        login,
        logout,
        darkMode,
        setDarkMode,
        addMedicationModalOpen,
        setAddMedicationModalOpen,
        addNewMedication,
        deleteMedication,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
