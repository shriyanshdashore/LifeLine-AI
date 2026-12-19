import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  analyzePrescriptionImage,
  DEMO_PRESCRIPTIONS,
  ExtractedMedicationDraft,
  DemoPrescriptionSample,
  KNOWN_MEDICINE_DATABASE,
  getConfiguredGeminiKey,
} from '../../services/aiScanner';
import {
  Upload,
  Camera,
  FileCheck,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  Info,
  Clock,
  Eye,
  Loader2,
  Key,
  X,
  RefreshCw,
} from 'lucide-react';

export const PrescriptionScannerView: React.FC = () => {
  const { confirmPrescriptionDrafts, setActiveTab, elderlyMode } = useApp();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDemoId, setSelectedDemoId] = useState<string>('demo-sample-1');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<{
    doctorName: string;
    doctorPhone?: string;
    clinic: string;
    prescriptionDate: string;
    rawNotes: string;
    medications: ExtractedMedicationDraft[];
    scanQuality: 'high' | 'medium' | 'low';
    rawOcrText?: string;
    autoSaved?: boolean;
  } | null>(null);

  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);
  const [showKeyBox, setShowKeyBox] = useState<boolean>(false);
  const [geminiKeyInput, setGeminiKeyInput] = useState<string>(() => getConfiguredGeminiKey());
  const hasGeminiKey = Boolean(geminiKeyInput.trim());

  // Live Webcam / Camera Capture State
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const openLiveCamera = async (mode: 'environment' | 'user' = facingMode) => {
    stopCameraStream();
    setCameraError(null);
    setCameraOpen(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is not supported in this browser. Please use Browse Files instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraError('Camera access denied or no webcam found. Please allow camera permission and try again.');
    }
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
    setCameraError(null);
  };

  const handleSwitchCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    openLiveCamera(nextMode);
  };

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-prescription-${Date.now()}.jpg`, { type: 'image/jpeg' });
        handleCloseCamera();
        setSelectedFile(file);
        handleStartScan(file);
      },
      'image/jpeg',
      0.92
    );
  };

  useEffect(() => {
    if (cameraOpen && streamRef.current && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => stopCameraStream();
  }, []);

  const handleSaveInlineKey = () => {
    const trimmed = geminiKeyInput.trim();
    if (trimmed) {
      localStorage.setItem('lifeline_gemini_api_key', trimmed);
    } else {
      localStorage.removeItem('lifeline_gemini_api_key');
    }
    setShowKeyBox(false);
  };

  // Trigger Scan & auto-save all detected medicines into My Medicines + Schedule
  const handleStartScan = async (source: string | File) => {
    setIsScanning(true);
    setScanResult(null);
    try {
      const result = await analyzePrescriptionImage(source, getConfiguredGeminiKey());
      const validDetected = result.medications.filter((m) => m.name.trim().length > 0);
      let wasAutoSaved = false;

      if (validDetected.length > 0) {
        confirmPrescriptionDrafts(validDetected, {
          doctorName: result.doctorName,
          clinic: result.clinic,
          prescriptionDate: result.prescriptionDate,
          rawNotes: result.rawNotes,
        });
        wasAutoSaved = true;
      }

      setScanResult({
        doctorName: result.doctorName,
        clinic: result.clinic,
        prescriptionDate: result.prescriptionDate,
        rawNotes: result.rawNotes,
        medications: result.medications,
        scanQuality: result.scanQuality,
        rawOcrText: result.rawOcrText,
        autoSaved: wasAutoSaved,
      });
    } catch (err) {
      console.error('Scan error', err);
    } finally {
      setIsScanning(false);
    }
  };

  // Field edit handler for draft cards
  const updateDraft = (id: string, field: keyof ExtractedMedicationDraft, value: any) => {
    if (!scanResult) return;
    setScanResult({
      ...scanResult,
      medications: scanResult.medications.map((m) =>
        m.id === id ? { ...m, [field]: value } : m
      ),
    });
  };

  // Quick apply template to draft if medicine name matches known medicine
  const applyMedicineTemplate = (draftId: string, templateName: string) => {
    const tmpl = KNOWN_MEDICINE_DATABASE.find(
      (m) =>
        m.name.toLowerCase() === templateName.toLowerCase() ||
        m.aliases.some((a) => a.toLowerCase() === templateName.toLowerCase())
    );
    if (!tmpl || !scanResult) return;

    setScanResult({
      ...scanResult,
      medications: scanResult.medications.map((m) =>
        m.id === draftId
          ? {
              ...m,
              name: tmpl.name,
              strength: tmpl.defaultStrength,
              dosage: tmpl.dosage,
              frequency: tmpl.frequency,
              timings: tmpl.timings,
              durationDays: tmpl.durationDays,
              instructions: tmpl.instructions,
              confidence: 0.98,
              needsVerification: false,
              notes: tmpl.notes,
            }
          : m
      ),
    });
  };

  // Quick pick directly adds or populates a real medicine
  const handleQuickPick = (template: typeof KNOWN_MEDICINE_DATABASE[0]) => {
    if (!scanResult) {
      setScanResult({
        doctorName: 'Dr. R. K. Sen, MBBS, MD',
        clinic: 'Apollo Medical Center',
        prescriptionDate: new Date().toISOString().split('T')[0],
        rawNotes: `Selected prescribed medicine: ${template.name}`,
        scanQuality: 'high',
        medications: [
          {
            id: `quick-${Date.now()}`,
            name: template.name,
            strength: template.defaultStrength,
            dosage: template.dosage,
            frequency: template.frequency,
            timings: template.timings,
            durationDays: template.durationDays,
            instructions: template.instructions,
            prescribedBy: 'Dr. R. K. Sen, MD',
            confidence: 0.98,
            needsVerification: false,
            notes: template.notes,
          },
        ],
      });
      return;
    }

    const emptyIndex = scanResult.medications.findIndex((m) => !m.name.trim());
    if (emptyIndex >= 0) {
      const targetId = scanResult.medications[emptyIndex].id;
      applyMedicineTemplate(targetId, template.name);
    } else {
      const newDraft: ExtractedMedicationDraft = {
        id: `quick-${Date.now()}`,
        name: template.name,
        strength: template.defaultStrength,
        dosage: template.dosage,
        frequency: template.frequency,
        timings: template.timings,
        durationDays: template.durationDays,
        instructions: template.instructions,
        prescribedBy: scanResult.doctorName,
        confidence: 0.98,
        needsVerification: false,
        notes: template.notes,
      };
      setScanResult({
        ...scanResult,
        medications: [...scanResult.medications, newDraft],
      });
    }
  };

  // Remove draft item
  const removeDraft = (id: string) => {
    if (!scanResult) return;
    setScanResult({
      ...scanResult,
      medications: scanResult.medications.filter((m) => m.id !== id),
    });
  };

  // Add blank manual draft item
  const addBlankDraft = () => {
    if (!scanResult) return;
    const newDraft: ExtractedMedicationDraft = {
      id: `manual-${Date.now()}`,
      name: '',
      strength: '500 mg',
      dosage: '1 tablet',
      frequency: 'Once daily',
      timings: ['08:00 AM'],
      durationDays: 30,
      instructions: '',
      confidence: 1.0,
      needsVerification: false,
    };
    setScanResult({
      ...scanResult,
      medications: [...scanResult.medications, newDraft],
    });
  };

  // Final confirmation action (for manual edits/additions)
  const handleFinalConfirm = () => {
    if (!scanResult || scanResult.medications.length === 0) return;
    const validMeds = scanResult.medications.filter((m) => m.name.trim().length > 0);
    if (!scanResult.autoSaved && validMeds.length > 0) {
      confirmPrescriptionDrafts(validMeds, {
        doctorName: scanResult.doctorName,
        doctorPhone: scanResult.doctorPhone,
        clinic: scanResult.clinic,
        prescriptionDate: scanResult.prescriptionDate,
        rawNotes: scanResult.rawNotes,
      });
    }
    setConfirmModalOpen(false);
    setActiveTab('medicines');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <h1 className={`font-extrabold text-slate-900 dark:text-white tracking-tight ${elderlyMode ? 'text-3xl' : 'text-2xl sm:text-3xl'}`}>
            Scan Prescription
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Scan or upload to extract medicines
          </p>
        </div>

        {/* Verification Guardrail Pill */}
        <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex items-center space-x-1.5 self-start sm:self-auto">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Review before saving</span>
        </div>
      </div>

      {/* 2. Ready-to-Test Demo Prescriptions Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="font-bold text-slate-900 dark:text-white text-sm">
              Demo Prescriptions
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {DEMO_PRESCRIPTIONS.map((sample) => {
            const isSelected = selectedDemoId === sample.id;
            return (
              <div
                key={sample.id}
                onClick={() => {
                  setSelectedDemoId(sample.id);
                  handleStartScan(sample.id);
                }}
                className={`p-4 rounded-xl border cursor-pointer transition text-left flex flex-col justify-between ${
                  isSelected
                    ? 'bg-sky-50/60 dark:bg-sky-950/30 border-sky-500/80 dark:border-sky-500 shadow-2xs ring-1 ring-sky-500/20'
                    : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {sample.doctor}
                    </span>
                    <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                      {sample.scenario}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                    {sample.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {sample.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px]">Select sample</span>
                  <span className="font-bold text-sky-600 dark:text-sky-400">Scan →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2.5 Gemini Vision Status / Quick Key Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              hasGeminiKey
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400'
            }`}>
              <Key className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                  {hasGeminiKey ? 'Gemini AI Vision Active' : 'Browser OCR Mode'}
                </h3>
                {hasGeminiKey && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                    Active
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {hasGeminiKey
                  ? 'Reads handwritten prescriptions'
                  : 'Add Gemini key for handwriting'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs transition self-start sm:self-auto shrink-0 cursor-pointer"
          >
            {showKeyBox ? 'Close' : hasGeminiKey ? 'Change API Key' : '+ Add Gemini Key'}
          </button>
        </div>

        {showKeyBox && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <input
              type="password"
              value={geminiKeyInput}
              onChange={(e) => setGeminiKeyInput(e.target.value)}
              placeholder="Paste Gemini API Key (AIzaSy...)"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
            <button
              type="button"
              onClick={handleSaveInlineKey}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition cursor-pointer"
            >
              Save Key
            </button>
          </div>
        )}
      </div>

      {/* 3. Drag & Drop / Camera Capture Zone */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* File Upload Box */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-400 text-center flex flex-col items-center justify-center space-y-3 transition">
          <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <Upload className="w-6 h-6" />
          </div>

          <div className="space-y-0.5">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
              Upload Prescription or Bottle Label
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
              JPG, PNG, or PDF format supported
            </p>
          </div>

          <label className="cursor-pointer px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs shadow-xs transition active:scale-95">
            <span>Browse Files</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  const file = e.target.files[0];
                  setSelectedFile(file);
                  handleStartScan(file);
                }
              }}
            />
          </label>
        </div>

        {/* Camera Capture Box */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 text-center flex flex-col items-center justify-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <Camera className="w-6 h-6" />
          </div>

          <div className="space-y-0.5">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
              Camera Snapshot
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
              Capture label directly using camera
            </p>
          </div>

          <button
            type="button"
            onClick={() => openLiveCamera(facingMode)}
            className="cursor-pointer px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-xs transition active:scale-95 inline-flex items-center space-x-1.5"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Open Camera / Snap</span>
          </button>
        </div>
      </div>

      {/* 3.5 Quick Select Real Medicines Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 space-y-2 shadow-xs">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <h3 className="font-bold text-xs text-slate-900 dark:text-white">
            Quick-Pick Medicines
          </h3>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {KNOWN_MEDICINE_DATABASE.slice(0, 10).map((tmpl) => (
            <button
              key={tmpl.name}
              type="button"
              onClick={() => handleQuickPick(tmpl)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-teal-50 dark:bg-slate-800 dark:hover:bg-teal-950/40 border border-slate-200/70 dark:border-slate-700 hover:border-teal-400 dark:hover:border-teal-600 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1.5 transition active:scale-95 cursor-pointer"
            >
              <span>💊</span>
              <span>{tmpl.name.split(' (')[0]}</span>
              <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">({tmpl.defaultStrength})</span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Scanning Loader */}
      {isScanning && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
          <Loader2 className="w-8 h-8 text-sky-600 dark:text-sky-400 animate-spin mx-auto" />
          <div className="space-y-0.5">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              AI Vision Model Extracting Medications...
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Detecting drug entities, dosage strengths, administration frequency, and clinical timings.
            </p>
          </div>
        </div>
      )}

      {/* 5. Extracted Results & Review Cards */}
      {scanResult && !isScanning && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 animate-in slide-in-from-bottom-2">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  Extracted Medications ({scanResult.medications.length})
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Prescribed by <strong>{scanResult.doctorName}</strong> ({scanResult.clinic}) • Date: {scanResult.prescriptionDate}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={scanResult.doctorName}
                  onChange={(e) => setScanResult({ ...scanResult, doctorName: e.target.value })}
                  placeholder="Doctor Name"
                  className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <input
                  type="tel"
                  value={scanResult.doctorPhone || ''}
                  onChange={(e) => setScanResult({ ...scanResult, doctorPhone: e.target.value })}
                  placeholder="Doctor Phone (+91...)"
                  className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <button
              onClick={addBlankDraft}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Medicine</span>
            </button>
          </div>

          {/* Auto-Saved Confirmation Banner */}
          {scanResult.autoSaved && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2 text-emerald-900 dark:text-emerald-200 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  All {scanResult.medications.filter((m) => m.name.trim()).length} detected medicine(s) automatically added to My Medicines & Reminders!
                </span>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('medicines')}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                >
                  View My Medicines →
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-bold text-[11px] cursor-pointer"
                >
                  View Reminders
                </button>
              </div>
            </div>
          )}

          {/* Quality & Handwriting Guidance Banner */}
          {(scanResult.scanQuality === 'low' || scanResult.medications.some((m) => !m.name.trim())) && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-200 text-xs space-y-2.5">
              <div className="flex items-center space-x-2 font-bold text-sm text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>Doctor Cursive Handwriting Detected (हैंडराइटिंग प्रिस्क्रिप्शन)</span>
              </div>
              <p className="leading-relaxed text-amber-800/90 dark:text-amber-200/90 text-xs">
                Doctor ki handwritten cursive writing optical scanner dwara 100% read nahi ho paati. Kripya niche diye gaye <strong>Quick Pick</strong> button par tap karein ya medicine ka naam likhein:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {KNOWN_MEDICINE_DATABASE.slice(0, 10).map((m) => (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => {
                      const emptyIdx = scanResult.medications.findIndex((med) => !med.name.trim());
                      if (emptyIdx >= 0) {
                        applyMedicineTemplate(scanResult.medications[emptyIdx].id, m.name);
                      } else if (scanResult.medications.length > 0) {
                        applyMedicineTemplate(scanResult.medications[0].id, m.name);
                      } else {
                        handleQuickPick(m);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-amber-900/60 border border-amber-300/80 dark:border-amber-700 font-semibold text-[11px] text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-800 transition active:scale-95 shadow-2xs"
                  >
                    💊 {m.name.split(' (')[0]} <span className="text-[10px] opacity-75">({m.defaultStrength})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Cards List */}
          <div className="space-y-3">
            {scanResult.medications.map((draft, idx) => {
              return (
                <div
                  key={draft.id}
                  className={`p-4 rounded-xl border transition ${
                    draft.needsVerification
                      ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                      : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-700/60 mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-400 dark:text-slate-500 text-xs">#{idx + 1}</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">Medicine Card</span>
                      {draft.needsVerification ? (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 flex items-center space-x-1">
                          <AlertTriangle className="w-3 h-3 text-amber-700 dark:text-amber-400" />
                          <span>Needs verification</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Confidence: {(draft.confidence * 100).toFixed(0)}%</span>
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => removeDraft(draft.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Form fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Medicine Name
                      </label>
                      <input
                        type="text"
                        list="known-medicines-list"
                        value={draft.name}
                        onChange={(e) => {
                          updateDraft(draft.id, 'name', e.target.value);
                          applyMedicineTemplate(draft.id, e.target.value);
                        }}
                        placeholder="e.g. Dolo 650, Augmentin, Pan 40..."
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Strength
                      </label>
                      <input
                        type="text"
                        value={draft.strength}
                        onChange={(e) => updateDraft(draft.id, 'strength', e.target.value)}
                        placeholder="e.g. 500 mg"
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Frequency
                      </label>
                      <input
                        type="text"
                        value={draft.frequency}
                        onChange={(e) => updateDraft(draft.id, 'frequency', e.target.value)}
                        placeholder="e.g. Twice daily"
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        value={draft.durationDays}
                        onChange={(e) => updateDraft(draft.id, 'durationDays', parseInt(e.target.value, 10) || 30)}
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Instructions / Food Advice
                      </label>
                      <input
                        type="text"
                        value={draft.instructions}
                        onChange={(e) => updateDraft(draft.id, 'instructions', e.target.value)}
                        placeholder="e.g. Take with food"
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Daily Timing
                      </label>
                      <input
                        type="text"
                        value={draft.timings.join(', ')}
                        onChange={(e) =>
                          updateDraft(
                            draft.id,
                            'timings',
                            e.target.value.split(',').map((s) => s.trim())
                          )
                        }
                        placeholder="08:00 AM, 08:00 PM"
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>

                    {!draft.name.trim() && (
                      <div className="sm:col-span-2 lg:col-span-4 p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 text-xs space-y-1.5">
                        <span className="font-bold text-sky-800 dark:text-sky-300 text-[11px] flex items-center space-x-1">
                          <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          <span>Tap your prescribed medicine to auto-fill details:</span>
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {['Evion 400', 'Dolo 650', 'Pan-D', 'Augmentin 625', 'Azithral 500', 'Montair-LC', 'Cetzine 10', 'Telma 40', 'Shelcal 500'].map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => applyMedicineTemplate(draft.id, sug)}
                              className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-sky-200 dark:border-sky-700 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition active:scale-95"
                            >
                              + {sug}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Prescription Notes & Clinical Details */}
          {scanResult.rawNotes && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 text-xs space-y-2">
              <div className="flex items-center space-x-1.5 font-bold text-slate-700 dark:text-slate-300">
                <Info className="w-3.5 h-3.5 text-sky-500" />
                <span>Prescription Notes & Clinical Details:</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                {scanResult.rawNotes}
              </p>

              {/* Collapsible raw diagnostics log - hidden from regular users so no gibberish shows */}
              {scanResult.rawOcrText && (
                <details className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <summary className="cursor-pointer font-medium hover:text-slate-700 dark:hover:text-slate-300 select-none">
                    🔍 View Optical Scanner Log (Raw Debug)
                  </summary>
                  <div className="mt-2 p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 font-mono text-[10px] whitespace-pre-wrap text-slate-600 dark:text-slate-400">
                    {scanResult.rawOcrText}
                  </div>
                </details>
              )}
            </div>
          )}

          {/* Confirm Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Review medications above before saving to timetable
            </div>

            <button
              onClick={() => setConfirmModalOpen(true)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition active:scale-95 flex items-center justify-center space-x-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>Confirm Medicines ({scanResult.medications.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModalOpen && scanResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center space-x-2.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                Confirm Verified Medicines
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              Add <strong>{scanResult.medications.length} medication(s)</strong> to medical profile and timetable.
            </p>

            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-200/80 dark:border-slate-700 max-h-36 overflow-y-auto space-y-1 text-xs">
              {scanResult.medications.map((m) => (
                <div key={m.id} className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50 last:border-0">
                  <span className="font-bold text-slate-800 dark:text-slate-200">{m.name}</span>
                  <span className="text-slate-500 dark:text-slate-400">{m.strength} • {m.frequency}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setConfirmModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleFinalConfirm}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
              >
                Yes, Save to Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Datalist for Medicine Autocomplete */}
      <datalist id="known-medicines-list">
        {KNOWN_MEDICINE_DATABASE.map((m) => (
          <option key={m.name} value={m.name}>
            {m.category} • {m.defaultStrength}
          </option>
        ))}
      </datalist>

      {/* Live Camera Viewfinder Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2 text-teal-600 dark:text-teal-400">
                <Camera className="w-5 h-5" />
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Live Prescription Camera
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseCamera}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Close Camera"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cameraError ? (
              <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center space-y-3">
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{cameraError}</p>
                <button
                  type="button"
                  onClick={() => openLiveCamera(facingMode)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                >
                  Retry Camera
                </button>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-slate-200 dark:border-slate-700">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-semibold">
                  Align prescription clearly inside frame
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs inline-flex items-center space-x-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Switch Camera</span>
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleCloseCamera}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                {!cameraError && (
                  <button
                    type="button"
                    onClick={handleCaptureSnapshot}
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm inline-flex items-center space-x-1.5 active:scale-95 transition cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture & Scan</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
