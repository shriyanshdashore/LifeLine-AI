import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AlertTriangle,
  PhoneCall,
  FileText,
  HeartPulse,
  X,
  ShieldAlert,
  MapPin,
  ExternalLink,
  Volume2,
  VolumeX,
  CheckCircle2,
  Users,
  Radio,
  MessageSquare,
  Send,
  Hospital,
  Navigation,
} from 'lucide-react';
import { playAlertChime } from '../../services/speechAssistant';
import { getAppStrings } from '../../services/i18n';
import {
  fetchLiveLocation,
  buildGoogleMapsUrl,
  buildCaregiverSosMessage,
  openSmsSos,
} from '../../services/locationService';
import { fetchNearbyHospitals, NearbyHospital } from '../../services/hospitalService';

export const PanicModal: React.FC = () => {
  const {
    panicModalOpen,
    setPanicModalOpen,
    patientProfile,
    setPatientProfile,
    caregivers,
    primaryCaregiverId,
    setPrimaryPanicCaregiver,
    setActiveTab,
    addNotification,
  } = useApp();

  const [sirenPlaying, setSirenPlaying] = useState<boolean>(true);
  const [call112Status, setCall112Status] = useState<'dialing' | 'connected'>('dialing');
  const [caregiverStatus, setCaregiverStatus] = useState<'alerted' | 'calling'>('alerted');
  const [nearbyHospitals, setNearbyHospitals] = useState<NearbyHospital[]>([]);
  const t = getAppStrings(patientProfile.preferredLanguage);

  const matchedCaregiver =
    caregivers.find((c) => c.id === primaryCaregiverId) ||
    caregivers[0];

  const primaryContact = matchedCaregiver
    ? { name: matchedCaregiver.name, relation: matchedCaregiver.relation, phone: matchedCaregiver.phone }
    : patientProfile.emergencyContacts.find((c) => c.isPrimary) ||
      patientProfile.emergencyContacts[0] ||
      { name: 'Amit Sharma', relation: 'Son', phone: '+91 98765 43210' };

  // Loop siren audio, refresh live GPS & nearby hospitals while emergency modal is active
  useEffect(() => {
    if (!panicModalOpen) return;

    const fallbackLat = patientProfile.lastKnownLocation?.lat ?? 12.9279;
    const fallbackLng = patientProfile.lastKnownLocation?.lng ?? 77.6771;

    if (patientProfile.locationConsent) {
      fetchLiveLocation().then((res) => {
        if (res.ok) {
          setPatientProfile((prev) => ({
            ...prev,
            lastKnownLocation: {
              address: res.address,
              lat: res.lat,
              lng: res.lng,
              timestamp: res.timestamp,
            },
          }));
          fetchNearbyHospitals(res.lat, res.lng).then(setNearbyHospitals);
        } else {
          fetchNearbyHospitals(fallbackLat, fallbackLng).then(setNearbyHospitals);
        }
      });
    } else {
      fetchNearbyHospitals(fallbackLat, fallbackLng).then(setNearbyHospitals);
    }

    let sirenInterval: any = null;
    if (sirenPlaying) {
      playAlertChime('panic');
      sirenInterval = setInterval(() => {
        playAlertChime('panic');
      }, 2500);
    }

    return () => {
      if (sirenInterval) clearInterval(sirenInterval);
    };
  }, [panicModalOpen, sirenPlaying]);

  if (!panicModalOpen) return null;

  const handleDial112 = () => {
    setCall112Status('dialing');
    addNotification(
      '🚑 Dialing 112',
      `Manual redial requested for Emergency Services (${patientProfile.emergencyPhone || '112'}).`,
      'panic'
    );
    window.location.href = `tel:${patientProfile.emergencyPhone || '112'}`;
  };

  const handleDialCaregiver = () => {
    setCaregiverStatus('calling');
    addNotification(
      '👨‍👦 Calling Caregiver',
      `Direct call placed to ${primaryContact.name} (${primaryContact.phone}).`,
      'panic'
    );
    window.location.href = `tel:${primaryContact.phone}`;
  };

  const getCurrentSosMessage = () =>
    buildCaregiverSosMessage({
      patientName: patientProfile.name,
      age: patientProfile.age,
      bloodGroup: patientProfile.bloodGroup,
      allergies: patientProfile.allergies,
      address: patientProfile.lastKnownLocation?.address,
      lat: patientProfile.lastKnownLocation?.lat,
      lng: patientProfile.lastKnownLocation?.lng,
      reason: `🚨 PANIC SOS triggered! Needs immediate assistance.`,
    });

  const handleSosAllToCaregiver = () => {
    const msg = getCurrentSosMessage();
    try {
      navigator.clipboard?.writeText(msg);
    } catch {
      // ignore clipboard errors
    }
    setCaregiverStatus('calling');
    addNotification(
      '🚨 CALL + SMS + GPS TRIGGERED',
      `Dialing ${primaryContact.name} (${primaryContact.phone}) first, then opening SMS + Live GPS.`,
      'panic'
    );
    // Fire Phone Call FIRST synchronously so browser never blocks tel:
    window.location.href = `tel:${primaryContact.phone}`;
    // Trigger SMS + Live GPS right after dialer launches
    setTimeout(() => {
      openSmsSos(primaryContact.phone, msg, true);
    }, 1200);
  };

  const handleDualCallBoth = () => {
    playAlertChime('panic');
    addNotification(
      '🚨 Dual-Call Sequential Trigger',
      `Triggering National Emergency 112 and Caregiver ${primaryContact.name} simultaneously.`,
      'panic'
    );
    // Trigger 112 first then prompt caregiver call
    window.open(`tel:${patientProfile.emergencyPhone || '112'}`, '_self');
    setTimeout(() => {
      window.location.href = `tel:${primaryContact.phone}`;
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-red-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-4 border-red-500 overflow-hidden text-center my-4">
        {/* Header Ribbon */}
        <div className="bg-red-600 text-white p-5 sm:p-7 flex flex-col items-center relative">
          <button
            onClick={() => {
              setSirenPlaying(false);
              setPanicModalOpen(false);
            }}
            className="absolute top-4 right-4 p-2 rounded-full bg-red-700/70 hover:bg-red-800 text-white transition active:scale-95"
            aria-label="Close Emergency Window"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="w-16 h-16 rounded-full bg-white/20 border-2 border-white flex items-center justify-center mb-2 animate-bounce">
            <AlertTriangle className="w-10 h-10 text-white" />
          </div>

          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-red-700/80 text-red-100 text-xs font-black uppercase tracking-wider mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse text-white" />
            <span>{t.panic.activeProtocol}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {t.panic.heading}
          </h2>
          <p className="text-red-100 text-xs sm:text-sm mt-1 max-w-md font-medium">
            Emergency call to <strong>112</strong> has been placed and live SOS broadcast sent to <strong>{primaryContact.name} ({primaryContact.relation})</strong>.
          </p>
        </div>

        {/* Action Controls Body */}
        <div className="p-5 sm:p-7 space-y-4 text-left">
          {/* DUAL CALL CARDS: 112 & CAREGIVER */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* CALL 1: 112 Emergency Services */}
            <div className="bg-red-50 dark:bg-red-950/40 border-2 border-red-300 dark:border-red-800/80 rounded-2xl p-4.5 space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-red-700 dark:text-red-300 flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block mr-1"></span>
                    Call 1 • National Emergency
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-200 dark:bg-red-900/80 text-red-900 dark:text-red-200">
                    Dialed: 112
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {t.panic.call112Title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Government Emergency Response & Paramedic Dispatch line.
                </p>
              </div>

              <button
                onClick={handleDial112}
                className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-md active:scale-95 transition"
              >
                <PhoneCall className="w-4 h-4 animate-pulse" />
                <span>{t.panic.redial112}</span>
              </button>
            </div>

            {/* CALL 2: Primary Caregiver */}
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-800/80 rounded-2xl p-4.5 space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block mr-1"></span>
                    Call 2 • Caregiver Circle
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-200 dark:bg-emerald-900/80 text-emerald-900 dark:text-emerald-200">
                    SOS Sent
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  👨‍👦 {primaryContact.name} ({primaryContact.relation})
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  Phone: {primaryContact.phone}
                </p>
                {caregivers.length > 1 && (
                  <div className="flex flex-wrap gap-1 pt-1.5">
                    {caregivers.map((cg) => {
                      const active = cg.id === matchedCaregiver?.id;
                      return (
                        <button
                          key={cg.id}
                          type="button"
                          onClick={() => setPrimaryPanicCaregiver(cg.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          {cg.name.split(' ')[0]}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <button
                  onClick={handleDialCaregiver}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-md active:scale-95 transition cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>{t.panic.callCaregiverLabel} {primaryContact.name} ({primaryContact.phone})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const msg = getCurrentSosMessage();
                    addNotification(
                      '✉️ SMS SOS + Live Location',
                      `Opened SMS alert with live Google Maps pin for ${primaryContact.name}.`,
                      'panic'
                    );
                    openSmsSos(primaryContact.phone, msg);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-900/40 text-sky-800 dark:text-cyan-300 border border-sky-300 dark:border-cyan-700 font-bold text-xs flex items-center justify-center space-x-1.5 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t.panic.sendSmsGps}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSosAllToCaregiver}
                  className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-black text-[11px] flex items-center justify-center space-x-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>{t.panic.sendAll}</span>
                </button>
              </div>
            </div>
          </div>

          {/* MASTER ACTION: DUAL CALL BOTH SIMULTANEOUSLY */}
          <button
            onClick={handleDualCallBoth}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white font-black text-base sm:text-lg flex items-center justify-between shadow-xl shadow-red-600/30 active:scale-98 transition group"
          >
            <div className="flex items-center space-x-3 text-left">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <PhoneCall className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div>{t.panic.autoCallBoth}</div>
                <div className="text-xs text-red-100 font-normal">
                  Sequentially dials 112 & opens Caregiver {primaryContact.name}'s line
                </div>
              </div>
            </div>
            <ExternalLink className="w-5 h-5 opacity-80 group-hover:opacity-100" />
          </button>

          {/* NEAREST HOSPITALS & ER AVAILABILITY */}
          {nearbyHospitals.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-slate-800/80 border border-sky-200 dark:border-cyan-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-sky-900 dark:text-cyan-300 flex items-center space-x-1.5">
                  <Hospital className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
                  <span>{t.panic.hospitals5km} ({nearbyHospitals.length})</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {nearbyHospitals[0].bedsAvailable} Beds • {nearbyHospitals[0].icuBeds} ICU
                </span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {nearbyHospitals.map((h) => (
                  <div
                    key={h.id}
                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">{h.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sky-700 dark:text-cyan-400">{h.distanceKm} km</span>
                        <span>• {h.erStatus}</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          • {h.bedsAvailable} Beds ({h.icuBeds} ICU)
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1.5 shrink-0">
                      {h.phone && (
                        <a
                          href={`tel:${h.phone}`}
                          className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px]"
                        >
                          Call
                        </a>
                      )}
                      <a
                        href={h.directionsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] inline-flex items-center space-x-0.5"
                      >
                        <Navigation className="w-2.5 h-2.5" />
                        <span>Go</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SIREN AUDIO TOGGLE & GPS LOCATION */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Siren Alarm Toggle */}
            <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                {sirenPlaying ? (
                  <Volume2 className="w-5 h-5 text-red-600 dark:text-red-400 animate-pulse" />
                ) : (
                  <VolumeX className="w-5 h-5 text-slate-400" />
                )}
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Emergency Audio Siren
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {sirenPlaying ? 'Wailing alarm active' : 'Muted'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSirenPlaying(!sirenPlaying)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  sirenPlaying
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {sirenPlaying ? 'Mute' : 'Sound Siren'}
              </button>
            </div>

            {/* GPS Location Transmitted */}
            <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center space-x-2.5">
              <MapPin className="w-5 h-5 text-red-500 shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-slate-900 dark:text-white block">
                  Live GPS Broadcast Active
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
                  {patientProfile.lastKnownLocation?.address || 'Bengaluru, India (12.9716° N, 77.5946° E)'}
                </span>
                {patientProfile.lastKnownLocation && (
                  <a
                    href={buildGoogleMapsUrl(patientProfile.lastKnownLocation.lat, patientProfile.lastKnownLocation.lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center space-x-1 text-[10px] font-bold text-sky-600 dark:text-cyan-400 hover:underline mt-0.5"
                  >
                    <span>Open Live Map</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* SECONDARY EMERGENCY SHORTCUTS */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={() => {
                setSirenPlaying(false);
                setPanicModalOpen(false);
                setActiveTab('emergency');
              }}
              className="py-3 px-4 rounded-xl bg-sky-50 dark:bg-cyan-950/40 hover:bg-sky-100 text-sky-900 dark:text-cyan-300 font-bold text-xs border border-sky-300 dark:border-cyan-800 flex items-center justify-center space-x-1.5 transition"
            >
              <FileText className="w-4 h-4" />
              <span>Paramedic Brief</span>
            </button>

            <button
              onClick={() => {
                setSirenPlaying(false);
                setPanicModalOpen(false);
                setActiveTab('firstaid');
              }}
              className="py-3 px-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-900 dark:text-amber-300 font-bold text-xs border border-amber-300 dark:border-amber-800 flex items-center justify-center space-x-1.5 transition"
            >
              <HeartPulse className="w-4 h-4" />
              <span>First-Aid (CPR)</span>
            </button>
          </div>

          {/* CANCEL FALSE ALARM */}
          <div className="pt-2 text-center">
            <button
              onClick={() => {
                setSirenPlaying(false);
                setPanicModalOpen(false);
              }}
              className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:underline transition"
            >
              Cancel / False Alarm • Close Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
