export type RiskScore = 'Low' | 'Medium' | 'High';

export type Recommendation = 'Continue Monitoring' | 'Visit PHC' | 'Immediate Referral' | 'Emergency Transfer';

export interface Vitals {
  bpSystolic: number;
  bpDiastolic: number;
  hemoglobin: number;
  weight: number;
  bloodSugar: number;
  temperature: number;
  pulse: number;
  oxygen: number;
}

export interface Symptoms {
  headache: boolean;
  blurredVision: boolean;
  swelling: boolean;
  bleeding: boolean;
  reducedFetalMovement: boolean;
  fever: boolean;
  vomiting: boolean;
  convulsions: boolean;
  breathlessness: boolean;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  mobile: string;
  address: string;
  village: string;
  aadhaar?: string;
  emergencyContact: string;

  // Pregnancy Info
  pregnancyWeek: number;
  gravida: number;
  parity: number;
  prevCSection: boolean;
  prevMiscarriage: boolean;
  edd: string;

  // Clinical Vitals
  vitals: Vitals;
  symptoms: Symptoms;

  // Metadata & Assessment
  createdAt: string;
  updatedAt: string;
  riskScore: RiskScore;
  aiReason: string;
  aiRecommendation: Recommendation;
  clinicalSummary?: string;
  timeline: { title: string; time: string; details?: string; userRole?: string }[];

  // Referral State
  status: 'Registered' | 'Pending Referral' | 'PHC Approved' | 'Ambulance Assigned' | 'In Transit' | 'Arrived' | 'Admitted';
  assignedAmbulanceId?: string;
  targetHospitalId?: string;
  synced?: boolean; // For local storage sync simulation
}

export interface Ambulance {
  id: string;
  driverName: string;
  vehicleNo: string;
  phone: string;
  status: 'Available' | 'On Route' | 'Reached Patient' | 'Patient Onboard' | 'Reached Hospital' | 'Offline';
  lat: number;
  lng: number;
  currentPatientId?: string;
  etaMinutes?: number;
}

export interface Hospital {
  id: string;
  name: string;
  type: 'PHC' | 'District' | 'State Tertiary' | 'Maternity Specialized';
  facilities: string[];
  lat: number;
  lng: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  userRole: 'ASHA' | 'PHC' | 'Ambulance' | 'Hospital' | 'System';
  details: string;
}

export interface Notification {
  id: string;
  timestamp: string;
  title: string;
  body: string;
  role: 'ASHA' | 'PHC' | 'Ambulance' | 'Hospital';
  read: boolean;
  patientId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}
