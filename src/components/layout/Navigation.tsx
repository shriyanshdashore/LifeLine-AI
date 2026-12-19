import React from 'react';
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
} from 'lucide-react';

export const Navigation: React.FC = () => {
  const { activeTab, setActiveTab, elderlyMode } = useApp();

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

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#070f1d]/95 backdrop-blur-md border-t border-slate-200 dark:border-cyan-500/20 px-2 py-1.5 flex items-center justify-around shadow-lg">
        {[
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'scanner', label: 'Scan', icon: Camera },
          { id: 'schedule', label: 'Reminders', icon: Clock },
          { id: 'caregiver', label: 'Caregivers', icon: Users },
          { id: 'emergency', label: 'Emergency', icon: AlertOctagon, special: true },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center py-1 px-2 rounded-lg text-xs font-semibold relative transition ${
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
      </nav>
    </>
  );
};
