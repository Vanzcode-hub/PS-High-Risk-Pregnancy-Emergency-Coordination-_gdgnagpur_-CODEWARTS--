import { Patient, Ambulance, Hospital, AuditLog, Notification } from '../types';

export const SEED_HOSPITALS: Hospital[] = [
  {
    id: 'hosp-1',
    name: 'Kanakapura Community Health Centre (PHC)',
    type: 'PHC',
    facilities: ['Basic Obstetric Care', 'Normal Delivery Room', '24/7 Nurse', 'Primary Laboratory'],
    lat: 12.5432,
    lng: 77.4143
  },
  {
    id: 'hosp-2',
    name: 'Ramanagara District Maternal Hospital',
    type: 'District',
    facilities: ['Advanced Obstetric Care', 'NICU Level II', 'Blood Bank', 'Emergency C-Section', 'Gynecologist On-Duty'],
    lat: 12.7161,
    lng: 77.2912
  },
  {
    id: 'hosp-3',
    name: 'Vani Vilas State Tertiary Women Hospital',
    type: 'State Tertiary',
    facilities: ['High-Risk Obstetric ICU', 'NICU Level III', '24/7 Neonatal Surgery', 'Super-Specialist Obstetricians', 'Maternal Intensive Care'],
    lat: 12.9612,
    lng: 77.5739
  }
];

export const SEED_AMBULANCES: Ambulance[] = [
  {
    id: 'amb-1',
    driverName: 'Rajesh Kumar',
    vehicleNo: 'KA-42-G-1081',
    phone: '+91 98801 23456',
    status: 'Available',
    lat: 12.5450,
    lng: 77.4120
  },
  {
    id: 'amb-2',
    driverName: 'Manjunath Gowda',
    vehicleNo: 'KA-42-G-1082',
    phone: '+91 94480 98765',
    status: 'Available',
    lat: 12.5800,
    lng: 77.3800
  },
  {
    id: 'amb-3',
    driverName: 'Suresh Patil',
    vehicleNo: 'KA-05-EM-1108',
    phone: '+91 88776 54321',
    status: 'Offline',
    lat: 12.7200,
    lng: 77.3000
  }
];

export const SEED_PATIENTS: Patient[] = [
  {
    id: 'pat-1',
    name: 'Priyah Gowda',
    age: 26,
    mobile: '9845210045',
    address: 'Manti Layout, Near Temple',
    village: 'Hunasenahalli',
    aadhaar: '5432 8765 0912',
    emergencyContact: '9845210046 (Ramesh - Husband)',
    pregnancyWeek: 34,
    gravida: 2,
    parity: 1,
    prevCSection: false,
    prevMiscarriage: false,
    edd: '2026-08-15',
    vitals: {
      bpSystolic: 118,
      bpDiastolic: 76,
      hemoglobin: 11.5,
      weight: 62,
      bloodSugar: 98,
      temperature: 98.4,
      pulse: 78,
      oxygen: 99
    },
    symptoms: {
      headache: false,
      blurredVision: false,
      swelling: false,
      bleeding: false,
      reducedFetalMovement: false,
      fever: false,
      vomiting: false,
      convulsions: false,
      breathlessness: false
    },
    createdAt: '2026-07-03T10:15:00Z',
    updatedAt: '2026-07-03T10:15:00Z',
    riskScore: 'Low',
    aiReason: 'All clinical vitals are well within safe thresholds and no maternal danger symptoms are present.',
    aiRecommendation: 'Continue Monitoring',
    clinicalSummary: 'Priyah is a 26-year-old Gravida 2, Parity 1 patient at 34 weeks gestation. Her vitals are completely stable with an optimal blood pressure of 118/76 mmHg and hemoglobin at 11.5 g/dL. No symptoms of preeclampsia or gestational complications are noted.',
    timeline: [
      { title: 'Registered Patient', time: '2026-07-03 10:15', details: 'Registered during routine village survey by ASHA Worker Srimathi', userRole: 'ASHA' },
      { title: 'AI Risk Assessment Completed', time: '2026-07-03 10:15', details: 'Risk Score: LOW. Normal pregnancy markers.', userRole: 'System' }
    ],
    status: 'Registered',
    synced: true
  },
  {
    id: 'pat-2',
    name: 'Meenakshi Devi',
    age: 29,
    mobile: '9448102345',
    address: 'Post Office Street',
    village: 'Kallahalli',
    aadhaar: '3210 9876 5432',
    emergencyContact: '9448102340 (Sundaresh - Father)',
    pregnancyWeek: 28,
    gravida: 3,
    parity: 1,
    prevCSection: true,
    prevMiscarriage: true,
    edd: '2026-09-28',
    vitals: {
      bpSystolic: 135,
      bpDiastolic: 88,
      hemoglobin: 9.8,
      weight: 68,
      bloodSugar: 145,
      temperature: 99.0,
      pulse: 84,
      oxygen: 97
    },
    symptoms: {
      headache: true,
      blurredVision: false,
      swelling: true,
      bleeding: false,
      reducedFetalMovement: false,
      fever: false,
      vomiting: true,
      convulsions: false,
      breathlessness: false
    },
    createdAt: '2026-07-03T14:30:00Z',
    updatedAt: '2026-07-03T14:30:00Z',
    riskScore: 'Medium',
    aiReason: 'Mild hypertension (135/88 mmHg), low hemoglobin (9.8 g/dL - Mild Anemia), elevated blood sugar, history of C-section + miscarriage, and symptoms of headache and pedal swelling.',
    aiRecommendation: 'Visit PHC',
    clinicalSummary: 'Meenakshi is a 29-year-old G3 P1 with a complex obstetric history including previous C-section and a miscarriage. Vitals show mild gestational hypertension (135/88) and borderline gestational diabetes risk (blood sugar 145 mg/dL). She exhibits swelling in her feet and mild headaches.',
    timeline: [
      { title: 'Registered Patient', time: '2026-07-03 14:30', details: 'Registered by ASHA Worker Srimathi', userRole: 'ASHA' },
      { title: 'AI Risk Assessment Triggered', time: '2026-07-03 14:31', details: 'Risk Score: MEDIUM. Referral recommended to Ramanagara District Hospital.', userRole: 'System' }
    ],
    status: 'Pending Referral',
    synced: true
  },
  {
    id: 'pat-3',
    name: 'Kavitha Patil',
    age: 32,
    mobile: '9110298374',
    address: 'Ambedkar Colony, House #14',
    village: 'Sathanur',
    aadhaar: '8901 2345 6789',
    emergencyContact: '9110298300 (Basavaraj - Husband)',
    pregnancyWeek: 37,
    gravida: 1,
    parity: 0,
    prevCSection: false,
    prevMiscarriage: false,
    edd: '2026-07-24',
    vitals: {
      bpSystolic: 165,
      bpDiastolic: 112,
      hemoglobin: 8.5,
      weight: 74,
      bloodSugar: 110,
      temperature: 98.6,
      pulse: 98,
      oxygen: 94
    },
    symptoms: {
      headache: true,
      blurredVision: true,
      swelling: true,
      bleeding: true,
      reducedFetalMovement: true,
      fever: false,
      vomiting: false,
      convulsions: false,
      breathlessness: true
    },
    createdAt: '2026-07-03T21:40:00Z',
    updatedAt: '2026-07-03T21:40:00Z',
    riskScore: 'High',
    aiReason: 'Severe gestational hypertension (165/112 mmHg indicative of Imminent Preeclampsia), severe anemia (Hb 8.5 g/dL), hypoxia (Oxygen 94%), coupled with neurological symptoms (headache, blurred vision), bleeding, and decreased fetal movement.',
    aiRecommendation: 'Emergency Transfer',
    clinicalSummary: 'Kavitha is a 32-year-old primigravida at 37 weeks gestation presenting with critical warning signs. Her blood pressure is dangerously high at 165/112 mmHg. She is experiencing severe headaches, blurred vision, vaginal bleeding, breathlessness, and reduced fetal movement. This is a life-threatening obstetric emergency requiring immediate surgical capability.',
    timeline: [
      { title: 'Registered Patient', time: '2026-07-03 21:40', details: 'ASHA Worker flagged critical symptoms during night visit.', userRole: 'ASHA' },
      { title: 'AI Risk Engine - HIGH RISK CRITICAL', time: '2026-07-03 21:41', details: 'Severe preeclampsia symptoms detected. Immediate referral required.', userRole: 'System' }
    ],
    status: 'Pending Referral',
    synced: true
  }
];

export const SEED_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-1',
    timestamp: '2026-07-03T21:41:00Z',
    title: 'CRITICAL ALERT: Kavitha Patil',
    body: 'HIGH RISK patient detected in Sathanur village. BP 165/112, blurred vision, vaginal bleeding. Immediate action required!',
    role: 'PHC',
    read: false,
    patientId: 'pat-3',
    severity: 'critical'
  },
  {
    id: 'notif-2',
    timestamp: '2026-07-03T14:31:00Z',
    title: 'New Patient Assessment',
    body: 'Meenakshi Devi assessed as MEDIUM RISK in Kallahalli. Scheduled for PHC consultation.',
    role: 'PHC',
    read: false,
    patientId: 'pat-2',
    severity: 'medium'
  }
];

export const SEED_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-07-03T10:15:00Z',
    action: 'Patient Registration',
    userRole: 'ASHA',
    details: 'Registered Priyah Gowda, 34 Weeks, Hunasenahalli'
  },
  {
    id: 'log-2',
    timestamp: '2026-07-03T14:30:00Z',
    action: 'Patient Registration',
    userRole: 'ASHA',
    details: 'Registered Meenakshi Devi, 28 Weeks, Kallahalli'
  },
  {
    id: 'log-3',
    timestamp: '2026-07-03T21:40:00Z',
    action: 'Emergency Patient Registration',
    userRole: 'ASHA',
    details: 'Registered Kavitha Patil, 37 Weeks, Sathanur'
  }
];
