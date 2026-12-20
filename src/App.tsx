import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/layout/Header';
import { Navigation } from './components/layout/Navigation';
import { PanicModal } from './components/panic/PanicModal';
import { DemoTourGuide } from './components/demo/DemoTourGuide';
import { DashboardView } from './components/views/DashboardView';
import { PrescriptionScannerView } from './components/views/PrescriptionScannerView';
import { MedicinesView } from './components/views/MedicinesView';
import { ScheduleTimelineView } from './components/views/ScheduleTimelineView';
import { SafetyEngineView } from './components/views/SafetyEngineView';
import { PrescriptionChangeDetectorView } from './components/views/PrescriptionChangeDetectorView';
import { HistoryAdherenceView } from './components/views/HistoryAdherenceView';
import { CaregiverModeView } from './components/views/CaregiverModeView';
import { EmergencyBriefView } from './components/views/EmergencyBriefView';
import { FirstAidView } from './components/views/FirstAidView';
import { VoiceAssistantView } from './components/views/VoiceAssistantView';
import { SettingsView } from './components/views/SettingsView';
import { ProfileControlView } from './components/views/ProfileControlView';
import { LandingPageView } from './components/views/LandingPageView';
import { LoginPage } from './components/auth/LoginPage';
import { AddMedicationModal } from './components/medications/AddMedicationModal';
import { CursorSpotlightGlow } from './components/common/CursorSpotlightGlow';
import { AntigravityParticleCanvas } from './components/common/AntigravityParticleCanvas';
import { Mic, BellRing, AlertTriangle, CheckCircle2, Send, X } from 'lucide-react';

const MainLayout: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isAuthenticated,
    darkMode,
    activeReminderSlot,
    dismissActiveReminder,
    missedDoseAlertSlot,
    dismissMissedDoseAlert,
    sendMissedDoseSmsToCaregiver,
    markDose,
  } = useApp();

  if (activeTab === 'landing') {
    return (
      <>
        <LandingPageView />
        <PanicModal />
      </>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderActiveView = () => {
    switch (activeTab) {
      case 'landing':
        return <LandingPageView />;
      case 'dashboard':
        return <DashboardView />;
      case 'scanner':
        return <PrescriptionScannerView />;
      case 'medicines':
        return <MedicinesView />;
      case 'schedule':
        return <ScheduleTimelineView />;
      case 'safety':
        return <SafetyEngineView />;
      case 'compare':
        return <PrescriptionChangeDetectorView />;
      case 'history':
        return <HistoryAdherenceView />;
      case 'caregiver':
        return <CaregiverModeView />;
      case 'emergency':
        return <EmergencyBriefView />;
      case 'firstaid':
        return <FirstAidView />;
      case 'assistant':
        return <VoiceAssistantView />;
      case 'profile':
        return <ProfileControlView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className={`min-h-screen min-h-[100dvh] flex flex-col transition-colors duration-150 relative overflow-x-hidden ${darkMode ? 'dark bg-[#080e18] text-slate-100' : 'bg-[#f8fafc] text-slate-900'}`}>
      {/* Subtle Cursor Spotlight Follower across inner pages */}
      <CursorSpotlightGlow darkMode={darkMode} subtle={true} />

      {/* Subtle Ambient Anti-Gravity Particle Field */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <AntigravityParticleCanvas darkMode={darkMode} subtle={true} />
      </div>

      {/* Top Header */}
      <div className="relative z-40">
        <Header />
      </div>

      {/* Global Automated Device-Clock Reminder & Missed-Dose Banners */}
      {(activeReminderSlot || missedDoseAlertSlot) && (
        <div className="w-full px-3 sm:px-6 lg:px-8 pt-3 space-y-2 relative z-30">
          {activeReminderSlot && (
            <div className="bg-slate-900 dark:bg-sky-950 text-white p-3.5 rounded-2xl shadow-lg border border-sky-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in slide-in-from-top-2">
              <div className="flex items-center space-x-3">
                <BellRing className="w-5 h-5 text-sky-400 animate-bounce shrink-0" />
                <div className="text-xs">
                  <div className="font-black">
                    ⏰ Medicine Time ({activeReminderSlot.scheduledTime}): {activeReminderSlot.medicationName}
                  </div>
                  <div className="text-slate-300">
                    Take {activeReminderSlot.dosage} ({activeReminderSlot.strength})
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => markDose(activeReminderSlot.id, 'taken')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center space-x-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>✓ Taken</span>
                </button>
                <button
                  type="button"
                  onClick={() => markDose(activeReminderSlot.id, 'snoozed')}
                  className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs cursor-pointer"
                >
                  Snooze 15m
                </button>
                <button
                  type="button"
                  onClick={dismissActiveReminder}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Dismiss reminder"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {missedDoseAlertSlot && (
            <div className="bg-amber-50 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 p-3.5 rounded-2xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in slide-in-from-top-2">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="text-xs">
                  <div className="font-black">
                    ⚠️ Missed Dose ({missedDoseAlertSlot.scheduledTime}): {missedDoseAlertSlot.medicationName}
                  </div>
                  <div className="text-amber-800 dark:text-amber-200/90">
                    Unconfirmed past 15-min grace period. Send SMS alert to your caregiver?
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => sendMissedDoseSmsToCaregiver(missedDoseAlertSlot)}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center space-x-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Caregiver SMS</span>
                </button>
                <button
                  type="button"
                  onClick={() => markDose(missedDoseAlertSlot.id, 'taken')}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                >
                  ✓ Taken
                </button>
                <button
                  type="button"
                  onClick={dismissMissedDoseAlert}
                  className="p-1 text-amber-700 dark:text-amber-300 hover:opacity-75 cursor-pointer"
                  aria-label="Dismiss missed dose alert"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Container (Full-Screen Responsive) */}
      <div className="flex-1 flex w-full pb-24 md:pb-6 relative z-10 min-w-0">
        {/* Navigation Sidebar */}
        <Navigation />

        {/* Viewport Content with smooth tab fade-in */}
        <main key={activeTab} className="flex-1 min-w-0 w-full p-3 sm:p-6 lg:p-8 overflow-y-auto animate-fade-in">
          {renderActiveView()}
        </main>
      </div>

      {/* Direct Add Medication Modal */}
      <AddMedicationModal />

      {/* Emergency Panic Modal */}
      <PanicModal />

      {/* Demo Tour Guide for Hackathon Judges */}
      <DemoTourGuide />

      {/* Floating Quick Voice Assistant Trigger */}
      {activeTab !== 'assistant' && (
        <button
          onClick={() => setActiveTab('assistant')}
          className="fixed bottom-20 md:bottom-6 right-5 md:right-24 z-30 p-3.5 rounded-full bg-gradient-to-tr from-sky-600 to-teal-500 text-white shadow-xl hover:scale-105 active:scale-95 transition flex items-center justify-center group"
          title="Open Voice Assistant"
        >
          <Mic className="w-5 h-5 group-hover:animate-bounce" />
        </button>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
