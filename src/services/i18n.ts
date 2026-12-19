import { Language } from '../types';

export interface AppStrings {
  nav: Record<string, string>;
  header: {
    dashboard: string;
    demoTour: string;
    addMed: string;
    notifications: string;
    langToggleTitle: string;
  };
  panic: {
    activeProtocol: string;
    heading: string;
    call112Title: string;
    redial112: string;
    callCaregiverLabel: string;
    sendSmsGps: string;
    sendAll: string;
    autoCallBoth: string;
    hospitals5km: string;
    parademicBrief: string;
    firstAid: string;
    close: string;
  };
  caregiver: {
    title: string;
    subtitle: string;
    addCaregiver: string;
    panicPrimary: string;
    setPanicPrimary: string;
    smsGps: string;
    call: string;
  };
}

const EN_STRINGS: AppStrings = {
  nav: {
    dashboard: 'Dashboard',
    scanner: 'Scan Prescription',
    medicines: 'Medicines',
    schedule: "Today's Schedule",
    safety: 'Safety Check',
    compare: 'Change Detector',
    history: 'History',
    caregiver: 'Caregiver Mode',
    emergency: 'Emergency Brief',
    firstaid: 'First-Aid',
    assistant: 'Voice Assistant',
    profile: 'Profile',
    settings: 'Settings',
  },
  header: {
    dashboard: 'Dashboard',
    demoTour: 'Demo Tour',
    addMed: 'Add Med',
    notifications: 'Notifications',
    langToggleTitle: 'Switch Language (English / हिंदी)',
  },
  panic: {
    activeProtocol: 'Active Emergency Protocol Initiated',
    heading: '🚨 PANIC: 112 & CAREGIVER DUAL CALL',
    call112Title: '🚑 112 Ambulance & Police',
    redial112: '📞 Redial 112 Now',
    callCaregiverLabel: '📞 Call',
    sendSmsGps: '✉️ Send SMS + Live GPS',
    sendAll: '🚨 SEND ALL: Call + SMS + Live GPS',
    autoCallBoth: '🚨 AUTO-CALL BOTH: 112 + CAREGIVER',
    hospitals5km: 'Hospitals within 5 km',
    parademicBrief: 'Paramedic Brief',
    firstAid: 'First-Aid (CPR)',
    close: 'Cancel / False Alarm • Close Window',
  },
  caregiver: {
    title: 'Caregiver Mode',
    subtitle: 'Keep trusted family members and caregivers synchronized with medication status and alerts',
    addCaregiver: 'Add Caregiver',
    panicPrimary: '🚨 PANIC Primary',
    setPanicPrimary: 'Set PANIC Primary',
    smsGps: 'SMS + GPS',
    call: 'Call',
  },
};

const HI_STRINGS: AppStrings = {
  nav: {
    dashboard: 'डैशबोर्ड',
    scanner: 'पर्चा स्कैन करें',
    medicines: 'दवाइयाँ',
    schedule: 'आज की समय-सारणी',
    safety: 'सुरक्षा जांच',
    compare: 'बदलाव जांच',
    history: 'इतिहास',
    caregiver: 'केयरगिवर मोड',
    emergency: 'आपातकालीन कार्ड',
    firstaid: 'प्राथमिक उपचार',
    assistant: 'वॉइस असिस्टेंट',
    profile: 'प्रोफ़ाइल',
    settings: 'सेटिंग्स',
  },
  header: {
    dashboard: 'डैशबोर्ड',
    demoTour: 'डेमो टूर',
    addMed: 'दवा जोड़ें',
    notifications: 'सूचनाएं',
    langToggleTitle: 'भाषा बदलें (English / हिंदी)',
  },
  panic: {
    activeProtocol: 'आपातकालीन प्रोटोकॉल शुरू हो गया है',
    heading: '🚨 पैनिक: 112 और केयरगिवर कॉल',
    call112Title: '🚑 112 एम्बुलेंस और पुलिस',
    redial112: '📞 अभी 112 पर कॉल करें',
    callCaregiverLabel: '📞 कॉल करें:',
    sendSmsGps: '✉️ SMS + लाइव लोकेशन भेजें',
    sendAll: '🚨 सब एक साथ भेजें: कॉल + SMS + लाइव GPS',
    autoCallBoth: '🚨 दोनों को कॉल करें: 112 + केयरगिवर',
    hospitals5km: '5 किमी के भीतर अस्पताल',
    parademicBrief: 'आपातकालीन हेल्थ कार्ड',
    firstAid: 'प्राथमिक उपचार (CPR)',
    close: 'रद्द करें / विंडो बंद करें',
  },
  caregiver: {
    title: 'केयरगिवर मोड (परिवार)',
    subtitle: 'परिवार और केयरगिवर को दवाइयों की स्थिति और आपातकालीन अलर्ट से जोड़ें',
    addCaregiver: 'केयरगिवर जोड़ें',
    panicPrimary: '🚨 पैनिक प्राइमरी',
    setPanicPrimary: 'पैनिक प्राइमरी चुनें',
    smsGps: 'SMS + लोकेशन',
    call: 'कॉल',
  },
};

export function getAppStrings(lang: Language): AppStrings {
  return lang === 'hi' ? HI_STRINGS : EN_STRINGS;
}
