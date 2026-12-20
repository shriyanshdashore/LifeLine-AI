import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Home,
  LayoutDashboard,
  Camera,
  Pill,
  Clock,
  History,
  Users,
  AlertOctagon,
  HeartPulse,
  MessageSquare,
  Settings,
  User,
  Menu,
  X,
} from 'lucide-react';

export const Navigation: React.FC = () => {
  const { activeTab, setActiveTab, elderlyMode } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: string; label: string; icon: React.ComponentType<{ className?: string }>; special?: boolean; badge?: number }[] = [
    { id: 'landing', label: 'Home', icon: Home },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scanner', label: 'Scan Rx', icon: Camera },
    { id: 'medicines', label: 'Medicines', icon: Pill },
    { id: 'schedule', label: 'Reminders', icon: Clock },
    { id: 'history', label: 'History', icon: History },
    { id: 'caregiver', label: 'Caregivers', icon: Users },
    { id: 'emergency', label: 'Emergency', icon: AlertOctagon, special: true },
    { id: 'firstaid', label: 'First Aid', icon: HeartPulse },
    { id: 'assistant', label: 'Voice Help', icon: MessageSquare },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Desktop & Tablet Sidebar */}
      <aside className="hidden md:flex flex-col w-56 lg:w-60 bg-white/70 dark:bg-[#080e18]/70 border-r border-slate-200/60 dark:border-slate-800/80 shrink-0 p-3.5 transition-colors">
        <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-left transition ${
                    elderlyMode ? 'text-base py-2.5' : ''
                  } ${
                    isActive
                      ? item.special
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? item.special
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
      </aside>

      {/* Mobile More Drawer Sheet */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          <div className="bg-white dark:bg-[#080e18] border-t border-slate-200 dark:border-slate-800 rounded-t-3xl p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-bold text-slate-900 dark:text-white">All Sections</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl text-xs font-semibold transition active:scale-95 ${
                      isActive
                        ? item.special
                          ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                          : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-800'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-1" />
                    <span className="truncate max-w-full">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#070f1d]/95 backdrop-blur-md border-t border-slate-200 dark:border-cyan-500/20 px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-lg">
        {[
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'scanner', label: 'Scan', icon: Camera },
          { id: 'medicines', label: 'Meds', icon: Pill },
          { id: 'schedule', label: 'Reminders', icon: Clock },
          { id: 'emergency', label: 'SOS', icon: AlertOctagon, special: true },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex flex-col items-center py-1 px-2 rounded-lg text-[11px] font-semibold relative transition active:scale-95 ${
                isActive
                  ? item.special
                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                    : 'text-sky-600 dark:text-cyan-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className={`flex flex-col items-center py-1 px-2 rounded-lg text-[11px] font-semibold transition active:scale-95 ${
            mobileMenuOpen ? 'text-sky-600 dark:text-cyan-400 font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>
    </>
  );
};
