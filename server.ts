import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { SEED_PATIENTS, SEED_AMBULANCES, SEED_HOSPITALS, SEED_NOTIFICATIONS, SEED_AUDIT_LOGS } from './src/data/seedData.js';
import { Patient, Ambulance, Hospital, AuditLog, Notification, RiskScore, Recommendation } from './src/types.js';

// Initialize Gemini Client
const geminiApiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (geminiApiKey && geminiApiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini Client successfully initialized.");
  } catch (err) {
    console.error("Error initializing Gemini client:", err);
  }
} else {
  console.log("No valid GEMINI_API_KEY found. Operating in clinical rules fallback mode.");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // In-Memory Simulation Database State
  let db = {
    patients: [...SEED_PATIENTS] as Patient[],
    ambulances: [...SEED_AMBULANCES] as Ambulance[],
    hospitals: [...SEED_HOSPITALS] as Hospital[],
    notifications: [...SEED_NOTIFICATIONS] as Notification[],
    auditLogs: [...SEED_AUDIT_LOGS] as AuditLog[]
  };

  // Helper: Create notification
  function addNotification(title: string, body: string, role: 'ASHA' | 'PHC' | 'Ambulance' | 'Hospital', severity: 'low' | 'medium' | 'high' | 'critical', patientId?: string) {
    const notif: Notification = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      title,
      body,
      role,
      read: false,
      patientId,
      severity
    };
    db.notifications.unshift(notif);
    // Keep notifications array to maximum 50 entries
    if (db.notifications.length > 50) {
      db.notifications.pop();
    }
  }

  // Helper: Create audit log
  function addAuditLog(action: string, userRole: 'ASHA' | 'PHC' | 'Ambulance' | 'Hospital' | 'System', details: string) {
    const log: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      action,
      userRole,
      details
    };
    db.auditLogs.unshift(log);
    if (db.auditLogs.length > 100) {
      db.auditLogs.pop();
    }
  }

  // Fallback Rules-Based Clinical Risk Triage Engine
  function performClinicalRulesTriage(vitals: Patient['vitals'], symptoms: Patient['symptoms'], patientMeta: Partial<Patient>): {
    riskScore: RiskScore;
    aiRecommendation: Recommendation;
    aiReason: string;
    clinicalSummary: string;
    actionTimeline: { title: string; time: string; details?: string; userRole?: string }[];
  } {
    let score: RiskScore = 'Low';
    let rec: Recommendation = 'Continue Monitoring';
    let reasons: string[] = [];
    const timeline: { title: string; time: string; details?: string; userRole?: string }[] = [];

    const bpSystolic = vitals.bpSystolic;
    const bpDiastolic = vitals.bpDiastolic;
    const hb = vitals.hemoglobin;
    const oxygen = vitals.oxygen;
    const bloodSugar = vitals.bloodSugar;

    // Severe risk factors (Emergency referral)
    if (bpSystolic >= 160 || bpDiastolic >= 110) {
      score = 'High';
      rec = 'Emergency Transfer';
      reasons.push(`Dangerously high severe blood pressure (${bpSystolic}/${bpDiastolic} mmHg) indicating potential severe preeclampsia/eclampsia risk.`);
    } else if (bpSystolic >= 140 || bpDiastolic >= 90) {
      score = 'High';
      rec = 'Immediate Referral';
      reasons.push(`Gestational hypertension detected (${bpSystolic}/${bpDiastolic} mmHg).`);
    }

    if (hb < 9.0) {
      score = 'High';
      reasons.push(`Severe Maternal Anemia (Hemoglobin: ${hb} g/dL). Normal ranges are > 11 g/dL.`);
      if (rec !== 'Emergency Transfer') rec = 'Immediate Referral';
    } else if (hb < 11.0) {
      if (score !== 'High') score = 'Medium';
      if (rec !== 'Immediate Referral') rec = 'Visit PHC';
      reasons.push(`Mild to moderate maternal anemia (Hemoglobin: ${hb} g/dL).`);
    }

    if (oxygen < 95) {
      score = 'High';
      rec = 'Emergency Transfer';
      reasons.push(`Maternal hypoxia warning (Oxygen: ${oxygen}%). Immediate supportive oxygen needed.`);
    }

    if (bloodSugar >= 140) {
      if (score !== 'High') score = 'Medium';
      if (rec !== 'Immediate Referral' && rec !== 'Emergency Transfer') rec = 'Visit PHC';
      reasons.push(`Elevated postprandial/random blood glucose (${bloodSugar} mg/dL) indicating gestational diabetes mellitus risk.`);
    }

    // Previous history checks
    if (patientMeta.prevCSection) {
      if (score === 'Low') score = 'Medium';
      reasons.push('History of previous Lower Segment Cesarean Section (LSCS); elevated risk of uterine rupture or complicated labor.');
    }
    if (patientMeta.prevMiscarriage) {
      if (score === 'Low') score = 'Medium';
      reasons.push('History of previous miscarriage; heightened risk of pregnancy complications.');
    }

    // Symptoms checks
    const activeSymptoms = Object.entries(symptoms)
      .filter(([_, active]) => active)
      .map(([name]) => name);

    if (activeSymptoms.length > 0) {
      activeSymptoms.forEach(sym => {
        const formattedName = sym.replace(/([A-Z])/g, ' $1').toLowerCase();
        reasons.push(`Active danger symptom reported: ${formattedName}.`);
      });

      // Specific dangerous symptoms
      if (symptoms.bleeding || symptoms.convulsions || symptoms.reducedFetalMovement || symptoms.breathlessness) {
        score = 'High';
        rec = 'Emergency Transfer';
      } else if (symptoms.headache || symptoms.blurredVision || symptoms.swelling) {
        if (score !== 'High') {
          score = 'Medium';
          rec = 'Visit PHC';
        }
      }
    }

    if (score === 'High') {
      timeline.push(
        { title: 'Triage Risk: HIGH DETECTED', time: 'Immediate', details: 'Notify the primary PHC and request emergency obstetric transport immediately.', userRole: 'System' },
        { title: 'Administer Initial Care', time: '+5 mins', details: 'Administer loading dose of Magnesium Sulfate (MgSO4) if preeclampsia with convulsions, and keep patient in left lateral position.', userRole: 'ASHA' },
        { title: 'Prepare for ER Ingress', time: 'In Transit', details: 'Ensure active IV lines, continuous SpO2 monitoring, and notify receiving gynecologist.', userRole: 'PHC' }
      );
    } else if (score === 'Medium') {
      timeline.push(
        { title: 'Triage Risk: MEDIUM DETECTED', time: 'Within 24 hrs', details: 'Schedule comprehensive checkup at the closest Primary Health Centre.', userRole: 'System' },
        { title: 'Dietary & Therapeutic Plan', time: 'Ongoing', details: 'Start iron-folic acid (IFA) supplementation, counsel on nutrition (high-protein, low-sodium), and monitor BP weekly.', userRole: 'ASHA' }
      );
    } else {
      timeline.push(
        { title: 'Triage Risk: LOW DETECTED', time: 'Routine', details: 'Continue monthly antenatal care (ANC) checks up to 36 weeks, then weekly.', userRole: 'System' },
        { title: 'Wellness Counseling', time: 'Routine', details: 'Advise on birth preparedness, danger signs checklist, and regular iron intake.', userRole: 'ASHA' }
      );
    }

    const aiReason = reasons.length > 0 
      ? `Identified risk factors include:\n- ${reasons.join('\n- ')}`
      : 'No active clinical risk markers found. Vitals and symptoms are currently normal.';

    const clinicalSummary = `Patient ${patientMeta.name || 'Anonymous'}, ${patientMeta.age}-year-old G${patientMeta.gravida} P${patientMeta.parity} at ${patientMeta.pregnancyWeek} weeks gestation. Vitals: BP ${bpSystolic}/${bpDiastolic}, Hb ${hb} g/dL, SpO2 ${oxygen}%. Symptoms: ${activeSymptoms.length > 0 ? activeSymptoms.join(', ') : 'None'}. Obstetric History: ${patientMeta.prevCSection ? 'Prev C-Section' : 'None'}, ${patientMeta.prevMiscarriage ? 'Prev Miscarriage' : 'None'}. Recommended management: ${rec}.`;

    return {
      riskScore: score,
      aiRecommendation: rec,
      aiReason,
      clinicalSummary,
      actionTimeline: timeline
    };
  }

  // ==========================================
  // API ROUTES
  // ==========================================

  // Reset simulation to seed defaults
  app.post('/api/reset', (req, res) => {
    db.patients = [...SEED_PATIENTS].map(p => ({...p}));
    db.ambulances = [...SEED_AMBULANCES].map(a => ({...a}));
    db.notifications = [...SEED_NOTIFICATIONS].map(n => ({...n}));
    db.auditLogs = [...SEED_AUDIT_LOGS].map(l => ({...l}));
    addAuditLog('Simulation Reset', 'System', 'Database states reset to default hackathon demonstration data.');
    res.json({ success: true, message: 'Simulation database reset successfully.' });
  });

  // Get current system statistics for PHCCommand dashboard
  app.get('/api/stats', (req, res) => {
    const counts = {
      total: db.patients.length,
      high: db.patients.filter(p => p.riskScore === 'High').length,
      medium: db.patients.filter(p => p.riskScore === 'Medium').length,
      low: db.patients.filter(p => p.riskScore === 'Low').length,
      pendingReferrals: db.patients.filter(p => p.status === 'Pending Referral').length,
      ambulancesAvailable: db.ambulances.filter(a => a.status === 'Available').length,
      alertsCount: db.notifications.filter(n => !n.read && n.severity === 'critical').length
    };
    res.json(counts);
  });

  // Get Hospitals list
  app.get('/api/hospitals', (req, res) => {
    res.json(db.hospitals);
  });

  // Get Ambulances list
  app.get('/api/ambulances', (req, res) => {
    res.json(db.ambulances);
  });

  // Get Audit Logs
  app.get('/api/audit-logs', (req, res) => {
    res.json(db.auditLogs);
  });

  // Get notifications
  app.get('/api/notifications', (req, res) => {
    res.json(db.notifications);
  });

  // Read notification
  app.post('/api/notifications/:id/read', (req, res) => {
    const notif = db.notifications.find(n => n.id === req.params.id);
    if (notif) {
      notif.read = true;
    }
    res.json({ success: true });
  });

  // Get patient lists
  app.get('/api/patients', (req, res) => {
    res.json(db.patients);
  });

  // Get single patient
  app.get('/api/patients/:id', (req, res) => {
    const patient = db.patients.find(p => p.id === req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.json(patient);
  });

  // Helper: Request Gemini for AI Triage
  async function performGeminiTriage(patient: Partial<Patient>): Promise<{
    riskScore: RiskScore;
    aiRecommendation: Recommendation;
    aiReason: string;
    clinicalSummary: string;
    actionTimeline: { title: string; time: string; details?: string; userRole?: string }[];
  } | null> {
    if (!ai) return null;

    const prompt = `
      You are the clinical core of "MaterGN7", a maternal triage and referral support coordinator for Community Health Workers (ASHA) in rural clinics.
      Analyze the following pregnant woman's vitals, symptoms, and obstetrics history to output an accurate emergency triage assessment.

      PATIENT DETAILS:
      Name: ${patient.name}
      Age: ${patient.age}
      Gestational Age: ${patient.pregnancyWeek} weeks
      Gravida: ${patient.gravida}, Parity: ${patient.parity}
      Previous C-Section: ${patient.prevCSection ? 'YES' : 'NO'}
      Previous Miscarriage: ${patient.prevMiscarriage ? 'YES' : 'NO'}

      CLINICAL VITALS:
      Blood Pressure: ${patient.vitals?.bpSystolic}/${patient.vitals?.bpDiastolic} mmHg
      Hemoglobin: ${patient.vitals?.hemoglobin} g/dL
      Weight: ${patient.vitals?.weight} kg
      Blood Sugar (postprandial/random): ${patient.vitals?.bloodSugar} mg/dL
      Temperature: ${patient.vitals?.temperature}°F
      Pulse Rate: ${patient.vitals?.pulse} bpm
      Oxygen Saturation (SpO2): ${patient.vitals?.oxygen}%

      SYMPTOMS INVENTORY CHECK:
      Headache: ${patient.symptoms?.headache ? 'YES' : 'NO'}
      Blurred Vision: ${patient.symptoms?.blurredVision ? 'YES' : 'NO'}
      Swelling (Pedal/facial edema): ${patient.symptoms?.swelling ? 'YES' : 'NO'}
      Active Bleeding: ${patient.symptoms?.bleeding ? 'YES' : 'NO'}
      Reduced Fetal Movement: ${patient.symptoms?.reducedFetalMovement ? 'YES' : 'NO'}
      Fever: ${patient.symptoms?.fever ? 'YES' : 'NO'}
      Vomiting: ${patient.symptoms?.vomiting ? 'YES' : 'NO'}
      Convulsions/Fits: ${patient.symptoms?.convulsions ? 'YES' : 'NO'}
      Breathlessness: ${patient.symptoms?.breathlessness ? 'YES' : 'NO'}

      CRITICAL CLINICAL DIRECTIVES:
      1. Triage the risk as 'Low', 'Medium', or 'High'. High risk are patients with severe hypertension (BP >= 140/90, and especially >= 160/110), severe anemia (Hb < 9), active bleeding, breathlessness, convulsions, or reduced fetal movement. Medium risk are mild-to-moderate abnormalities or previous complicated obstetrics history with mild symptoms. Low risk is normal.
      2. AI must assist, not diagnose. Do not state "the patient has preeclampsia", instead state "exhibits key risk markers for severe preeclampsia/eclampsia".
      3. Recommend one of these exact strings for 'aiRecommendation': 'Continue Monitoring', 'Visit PHC', 'Immediate Referral', 'Emergency Transfer'.
      4. Return your output in strict JSON format matching the schema requested below.

      Your response MUST be valid JSON only. Do not wrap it in markdown code blocks like \`\`\`json \`\`\`. Here is the schema:
      {
        "riskScore": "Low" | "Medium" | "High",
        "aiRecommendation": "Continue Monitoring" | "Visit PHC" | "Immediate Referral" | "Emergency Transfer",
        "aiReason": "A detailed bulleted analysis of why this score was assigned. Explicitly mention the abnormal vitals or danger symptoms.",
        "clinicalSummary": "A concise clinical case summary (2-3 sentences) detailing the gestation week, gravidity, primary abnormalities, and obstetric danger status to prepare the receiving medical staff.",
        "actionTimeline": [
          {
            "title": "Action label",
            "time": "Urgency time indicator (e.g. 'Immediate', '+10 mins', 'Weekly')",
            "details": "Action details",
            "userRole": "ASHA" | "PHC" | "Ambulance" | "Hospital" | "System"
          }
        ]
      }
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              riskScore: { type: Type.STRING, description: "Low, Medium, or High" },
              aiRecommendation: { type: Type.STRING, description: "Continue Monitoring, Visit PHC, Immediate Referral, or Emergency Transfer" },
              aiReason: { type: Type.STRING, description: "Why the triage was made" },
              clinicalSummary: { type: Type.STRING, description: "Clinical handover summary for doctors" },
              actionTimeline: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    time: { type: Type.STRING },
                    details: { type: Type.STRING },
                    userRole: { type: Type.STRING }
                  },
                  required: ["title", "time", "details", "userRole"]
                }
              }
            },
            required: ["riskScore", "aiRecommendation", "aiReason", "clinicalSummary", "actionTimeline"]
          }
        }
      });

      const text = response.text?.trim() || "";
      const parsed = JSON.parse(text);

      // Validate parsed structures to fit types
      return {
        riskScore: (parsed.riskScore === 'High' || parsed.riskScore === 'Medium' || parsed.riskScore === 'Low') ? parsed.riskScore : 'Low',
        aiRecommendation: parsed.aiRecommendation || 'Continue Monitoring',
        aiReason: parsed.aiReason || '',
        clinicalSummary: parsed.clinicalSummary || '',
        actionTimeline: parsed.actionTimeline || []
      };
    } catch (err) {
      console.error("Gemini content generation failed, falling back to clinical rules:", err);
      return null;
    }
  }

  // Register patient
  app.post('/api/patients', async (req, res) => {
    try {
      const patientData: Partial<Patient> = req.body;
      const id = `pat-${Date.now()}`;

      // Default rules-based assessment first (reliable, fast)
      const ruleResult = performClinicalRulesTriage(patientData.vitals!, patientData.symptoms!, patientData);

      const isHighOrMedium = ruleResult.riskScore === 'High' || ruleResult.riskScore === 'Medium';

      const newPatient: Patient = {
        id,
        name: patientData.name || 'Anonymous Patient',
        age: Number(patientData.age) || 25,
        mobile: patientData.mobile || '',
        address: patientData.address || '',
        village: patientData.village || '',
        aadhaar: patientData.aadhaar,
        emergencyContact: patientData.emergencyContact || '',
        pregnancyWeek: Number(patientData.pregnancyWeek) || 12,
        gravida: Number(patientData.gravida) || 1,
        parity: Number(patientData.parity) || 0,
        prevCSection: !!patientData.prevCSection,
        prevMiscarriage: !!patientData.prevMiscarriage,
        edd: patientData.edd || '',
        vitals: patientData.vitals!,
        symptoms: patientData.symptoms!,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        riskScore: ruleResult.riskScore,
        aiReason: ruleResult.aiReason + '\n\n*(Pre-evaluated by local clinical safety engine)*',
        aiRecommendation: ruleResult.aiRecommendation,
        clinicalSummary: ruleResult.clinicalSummary,
        timeline: [
          { title: 'Registered Patient', time: new Date().toISOString().replace('T', ' ').substring(0, 16), details: `Registered in village ${patientData.village} during home visit.`, userRole: 'ASHA' },
          ...ruleResult.actionTimeline
        ],
        status: isHighOrMedium ? 'Pending Referral' : 'Registered',
        synced: true
      };

      db.patients.unshift(newPatient);

      // Log & alert
      addAuditLog('Patient Registered', 'ASHA', `Registered ${newPatient.name} in ${newPatient.village}. Risk: ${newPatient.riskScore}`);
      
      if (newPatient.riskScore === 'High') {
        addNotification(
          `CRITICAL: High-Risk Alert (${newPatient.village})`,
          `${newPatient.name} exhibited high-risk indicators: BP ${newPatient.vitals.bpSystolic}/${newPatient.vitals.bpDiastolic}, Hb ${newPatient.vitals.hemoglobin}. Action required.`,
          'PHC',
          'critical',
          newPatient.id
        );
      } else if (newPatient.riskScore === 'Medium') {
        addNotification(
          `New Medium-Risk Referral (${newPatient.village})`,
          `${newPatient.name} requires PHC clinic evaluation. Status: Pending referral.`,
          'PHC',
          'medium',
          newPatient.id
        );
      }

      // If Gemini AI client is active, refine the assessment asynchronously (or synchronously for better UX)
      if (ai) {
        const geminiResult = await performGeminiTriage(newPatient);
        if (geminiResult) {
          newPatient.riskScore = geminiResult.riskScore;
          newPatient.aiRecommendation = geminiResult.aiRecommendation;
          newPatient.aiReason = geminiResult.aiReason + '\n\n*(Refined dynamically via Gemini Medical Reasoning)*';
          newPatient.clinicalSummary = geminiResult.clinicalSummary;
          // Merge timelines
          const origReg = newPatient.timeline[0];
          newPatient.timeline = [
            origReg,
            ...geminiResult.actionTimeline
          ];
          addAuditLog('AI Triage Refined', 'System', `Gemini AI updated risk profile for ${newPatient.name} to ${newPatient.riskScore}`);
        }
      }

      res.status(201).json(newPatient);
    } catch (error: any) {
      console.error("Error registering patient:", error);
      res.status(500).json({ error: error.message || 'Server error registering patient' });
    }
  });

  // Re-assess patient via Gemini
  app.post('/api/patients/:id/assess', async (req, res) => {
    const patient = db.patients.find(p => p.id === req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Support updating vitals/symptoms before re-assessing
    if (req.body.vitals) {
      patient.vitals = req.body.vitals;
    }
    if (req.body.symptoms) {
      patient.symptoms = req.body.symptoms;
    }

    addAuditLog('Patient Vitals Updated', 'ASHA', `Updated clinical vitals and symptoms for ${patient.name}`);

    if (ai) {
      const geminiResult = await performGeminiTriage(patient);
      if (geminiResult) {
        patient.riskScore = geminiResult.riskScore;
        patient.aiRecommendation = geminiResult.aiRecommendation;
        patient.aiReason = geminiResult.aiReason + '\n\n*(Triggered manually via user request - Gemini-3.5-Flash)*';
        patient.clinicalSummary = geminiResult.clinicalSummary;
        const origReg = patient.timeline[0];
        patient.timeline = [
          origReg,
          ...geminiResult.actionTimeline
        ];
        patient.updatedAt = new Date().toISOString();
        return res.json(patient);
      }
    }

    // Fallback if no AI or AI fails
    const ruleResult = performClinicalRulesTriage(patient.vitals, patient.symptoms, patient);
    patient.riskScore = ruleResult.riskScore;
    patient.aiRecommendation = ruleResult.aiRecommendation;
    patient.aiReason = ruleResult.aiReason + '\n\n*(Re-evaluated via local rule engine due to no active API key)*';
    patient.clinicalSummary = ruleResult.clinicalSummary;
    const origReg = patient.timeline[0];
    patient.timeline = [
      origReg,
      ...ruleResult.actionTimeline
    ];
    patient.updatedAt = new Date().toISOString();
    res.json(patient);
  });

  // PHC and Hospital Referral workflows
  app.post('/api/patients/:id/referral', (req, res) => {
    const { action, hospitalId, ambulanceId, comments } = req.body;
    const patient = db.patients.find(p => p.id === req.params.id);

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const timeStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

    if (action === 'ACCEPT_PHC') {
      patient.status = 'PHC Approved';
      patient.timeline.push({
        title: 'Referral Approved by PHC',
        time: timeStr,
        details: comments || 'Approved for secondary care. Preparing ambulance dispatch.',
        userRole: 'PHC'
      });
      addAuditLog('Referral Approved', 'PHC', `Referral approved for ${patient.name}.`);
      addNotification(
        `Referral Approved: ${patient.name}`,
        `PHC doctor approved referral. Dispatching ambulance immediately.`,
        'Ambulance',
        'high',
        patient.id
      );
    } else if (action === 'REJECT_PHC') {
      patient.status = 'Registered'; // reset status
      patient.timeline.push({
        title: 'Referral Declined by PHC',
        time: timeStr,
        details: comments || 'Returned to home monitoring with ASHA worker instructions.',
        userRole: 'PHC'
      });
      addAuditLog('Referral Declined', 'PHC', `Returned ${patient.name} to routine ASHA surveillance.`);
    } else if (action === 'ASSIGN_AMBULANCE') {
      const amb = db.ambulances.find(a => a.id === ambulanceId);
      const hosp = db.hospitals.find(h => h.id === hospitalId);

      if (!amb) return res.status(400).json({ error: 'Ambulance not found or unavailable' });
      if (!hosp) return res.status(400).json({ error: 'Hospital not found' });

      // Assign patient to ambulance
      amb.status = 'On Route';
      amb.currentPatientId = patient.id;
      amb.etaMinutes = 15; // Simulated ETA

      patient.status = 'Ambulance Assigned';
      patient.assignedAmbulanceId = ambulanceId;
      patient.targetHospitalId = hospitalId;

      patient.timeline.push({
        title: `Ambulance Dispatched (${amb.vehicleNo})`,
        time: timeStr,
        details: `Assigned driver ${amb.driverName}. Dispatching to ${patient.village} and transferring to ${hosp.name}.`,
        userRole: 'PHC'
      });

      addAuditLog('Ambulance Dispatched', 'PHC', `Ambulance ${amb.vehicleNo} assigned to ${patient.name}.`);
      
      // Notify ambulance driver
      addNotification(
        `EMERGENCY JOB ASSIGNED`,
        `Pick up ${patient.name} from ${patient.village}. Coordinate transfer to ${hosp.name}.`,
        'Ambulance',
        'critical',
        patient.id
      );

      // Notify hospital about incoming high-risk patient
      addNotification(
        `INCOMING EMERGENCY: ${patient.name}`,
        `Incoming patient from ${patient.village}. Est. Arrival: 25 mins. Vitals: BP ${patient.vitals.bpSystolic}/${patient.vitals.bpDiastolic}. Prep ER!`,
        'Hospital',
        patient.riskScore === 'High' ? 'critical' : 'high',
        patient.id
      );
    } else if (action === 'ADMIT_HOSPITAL') {
      patient.status = 'Admitted';
      patient.timeline.push({
        title: 'Patient Safely Admitted to Hospital',
        time: timeStr,
        details: comments || 'Maternal triage complete. Patient transferred to Emergency Obstetric Wing.',
        userRole: 'Hospital'
      });

      // Release ambulance
      if (patient.assignedAmbulanceId) {
        const amb = db.ambulances.find(a => a.id === patient.assignedAmbulanceId);
        if (amb) {
          amb.status = 'Available';
          amb.currentPatientId = undefined;
          amb.etaMinutes = undefined;
        }
      }

      addAuditLog('Patient Admitted', 'Hospital', `Admitted ${patient.name} into emergency obstetric care.`);
      addNotification(
        `Safe Handover: ${patient.name}`,
        `Patient successfully reached and admitted into the Obstetric care wing.`,
        'PHC',
        'low',
        patient.id
      );
    }

    patient.updatedAt = new Date().toISOString();
    res.json(patient);
  });

  // Update Ambulance status
  app.post('/api/ambulances/:id/status', (req, res) => {
    const { status, lat, lng, etaMinutes } = req.body;
    const ambulance = db.ambulances.find(a => a.id === req.params.id);

    if (!ambulance) {
      return res.status(404).json({ error: 'Ambulance not found' });
    }

    ambulance.status = status;
    if (lat) ambulance.lat = lat;
    if (lng) ambulance.lng = lng;
    if (etaMinutes !== undefined) ambulance.etaMinutes = etaMinutes;

    const timeStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

    // Sync with patient status
    if (ambulance.currentPatientId) {
      const patient = db.patients.find(p => p.id === ambulance.currentPatientId);
      if (patient) {
        if (status === 'Reached Patient') {
          patient.status = 'In Transit';
          patient.timeline.push({
            title: 'Ambulance Reached Patient',
            time: timeStr,
            details: `Paramedic Rajesh Kumar is initiating pre-hospital care (supportive oxygen & IV saline).`,
            userRole: 'Ambulance'
          });
          addAuditLog('Ambulance Reached Patient', 'Ambulance', `Driver is loading ${patient.name} in Sathanur.`);
          addNotification(
            `Ambulance Reached Patient: ${patient.name}`,
            `Driver राजेश is at location. Commencing transfer.`,
            'PHC',
            'high',
            patient.id
          );
        } else if (status === 'Patient Onboard') {
          patient.status = 'In Transit';
          patient.timeline.push({
            title: 'In Transit: Transferring to Hospital',
            time: timeStr,
            details: `En route to Ramanagara District Hospital. Vitals stable. ETA 15 minutes.`,
            userRole: 'Ambulance'
          });
          addAuditLog('Patient Onboard', 'Ambulance', `En route to District Hospital with ${patient.name}.`);
        } else if (status === 'Reached Hospital') {
          patient.status = 'Arrived';
          patient.timeline.push({
            title: 'Ambulance Reached Hospital',
            time: timeStr,
            details: `Vehicle arrived at Emergency Ward. Paramedics conducting clinical handover.`,
            userRole: 'Ambulance'
          });
          addAuditLog('Ambulance Arrived Hospital', 'Ambulance', `Delivered patient ${patient.name} to hospital entrance.`);
          addNotification(
            `Arrived at ER: ${patient.name}`,
            `Ambulance reached District Hospital Emergency entrance. Handover in progress.`,
            'Hospital',
            'critical',
            patient.id
          );
        }
      }
    }

    res.json(ambulance);
  });

  // Simulator step engine: triggers next step of simulation automatically!
  app.post('/api/simulate-step', (req, res) => {
    const { patientId } = req.body;
    const patient = db.patients.find(p => p.id === patientId);

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const timeStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

    if (patient.status === 'Registered') {
      // Step 2: High risk identified -> changes status to 'Pending Referral'
      patient.status = 'Pending Referral';
      patient.timeline.push({
        title: 'Referral Alert Raised',
        time: timeStr,
        details: 'Clinical anomalies triggered automated alert. Referral routed to PHC coordinator.',
        userRole: 'System'
      });
      addNotification(
        `PENDING REFERRAL: ${patient.name}`,
        `Referral request generated for village ${patient.village} (Risk: ${patient.riskScore}).`,
        'PHC',
        patient.riskScore === 'High' ? 'critical' : 'medium',
        patient.id
      );
      addAuditLog('Simulation Step', 'System', `Advanced ${patient.name} referral to Pending.`);
    } else if (patient.status === 'Pending Referral') {
      // Step 3: PHC approves referral
      patient.status = 'PHC Approved';
      patient.timeline.push({
        title: 'Referral Approved by PHC Command',
        time: timeStr,
        details: 'Approved for tertiary escalation. Requesting emergency response.',
        userRole: 'PHC'
      });
      addNotification(
        `Referral Approved: ${patient.name}`,
        `Escalated referral. Select Ambulance and Hospital.`,
        'PHC',
        'high',
        patient.id
      );
      addAuditLog('Simulation Step', 'System', `PHC approved referral for ${patient.name}.`);
    } else if (patient.status === 'PHC Approved') {
      // Step 4: Dispatch Ambulance
      const amb = db.ambulances.find(a => a.status === 'Available');
      const hosp = db.hospitals[1]; // Ramanagara District Hospital

      if (amb) {
        amb.status = 'On Route';
        amb.currentPatientId = patient.id;
        amb.etaMinutes = 12;

        patient.status = 'Ambulance Assigned';
        patient.assignedAmbulanceId = amb.id;
        patient.targetHospitalId = hosp.id;

        patient.timeline.push({
          title: `Ambulance Dispatched (${amb.vehicleNo})`,
          time: timeStr,
          details: `Assigned driver ${amb.driverName}. Location: ${patient.village}. Destination: ${hosp.name}.`,
          userRole: 'PHC'
        });

        addNotification(
          `ASSIGNED: Pick up ${patient.name}`,
          `Pick up ${patient.name} from ${patient.village}. Transfer to ${hosp.name}.`,
          'Ambulance',
          'critical',
          patient.id
        );
        addNotification(
          `INCOMING DISPATCH: ${patient.name}`,
          `Emergency transport in-transit from ${patient.village}. Preparing ER.`,
          'Hospital',
          'high',
          patient.id
        );
        addAuditLog('Simulation Step', 'System', `Assigned Ambulance ${amb.vehicleNo} to ${patient.name}.`);
      }
    } else if (patient.status === 'Ambulance Assigned') {
      // Step 5: Ambulance reaches patient
      if (patient.assignedAmbulanceId) {
        const amb = db.ambulances.find(a => a.id === patient.assignedAmbulanceId);
        if (amb) {
          amb.status = 'Reached Patient';
          amb.etaMinutes = 8;
          patient.status = 'In Transit';
          patient.timeline.push({
            title: 'Ambulance Reached Patient',
            time: timeStr,
            details: 'Paramedics conducting physical intake. Initializing high-flow oxygen.',
            userRole: 'Ambulance'
          });
          addNotification(
            `Patient Onboarded: ${patient.name}`,
            `Ambulance successfully loaded patient. Departing to Ramanagara District Hospital.`,
            'PHC',
            'high',
            patient.id
          );
          addAuditLog('Simulation Step', 'System', `Ambulance reached ${patient.name}.`);
        }
      }
    } else if (patient.status === 'In Transit') {
      // Step 6: Ambulance reaches Hospital
      if (patient.assignedAmbulanceId) {
        const amb = db.ambulances.find(a => a.id === patient.assignedAmbulanceId);
        if (amb) {
          amb.status = 'Reached Hospital';
          amb.etaMinutes = 0;
          patient.status = 'Arrived';
          patient.timeline.push({
            title: 'Ambulance Arrived at Hospital',
            time: timeStr,
            details: 'Delivered patient to ER trauma bay. Handing over clinical summary to OB/GYN.',
            userRole: 'Ambulance'
          });
          addNotification(
            `Emergency Arrived: ${patient.name}`,
            `Ambulance Rajesh Kumar has arrived at Emergency Room. Commence obstetric handover.`,
            'Hospital',
            'critical',
            patient.id
          );
          addAuditLog('Simulation Step', 'System', `Ambulance delivered ${patient.name} to ER.`);
        }
      }
    } else if (patient.status === 'Arrived') {
      // Step 7: Hospital admits patient
      patient.status = 'Admitted';
      patient.timeline.push({
        title: 'Obstetric Admission Finalized',
        time: timeStr,
        details: 'Admitted directly to pre-delivery surgery block. Safe outcome achieved.',
        userRole: 'Hospital'
      });

      // Free ambulance
      if (patient.assignedAmbulanceId) {
        const amb = db.ambulances.find(a => a.id === patient.assignedAmbulanceId);
        if (amb) {
          amb.status = 'Available';
          amb.currentPatientId = undefined;
          amb.etaMinutes = undefined;
        }
      }

      addNotification(
        `Admitted: ${patient.name}`,
        `Referral closed. Patient admitted into active clinical management.`,
        'PHC',
        'low',
        patient.id
      );
      addAuditLog('Simulation Step', 'System', `Referral workflow finalized for ${patient.name}.`);
    }

    patient.updatedAt = new Date().toISOString();
    res.json(patient);
  });

  // ==========================================
  // VITE DEV SERVER MIDDLEWARE Integration
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MaterGN7 full-stack backend running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start full-stack server:", err);
});
