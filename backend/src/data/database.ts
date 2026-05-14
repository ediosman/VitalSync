import { v4 as uuidv4 } from 'uuid';

export interface User {
  id: string;
  role: 'patient' | 'doctor' | 'admin';
  name: string;
  email: string;
  password: string;
  phone: string;
  specialty?: string;
  photoUrl?: string;
  // Doctor-specific
  isVerified: boolean;
  verificationStatus: 'not_required' | 'pending' | 'approved' | 'rejected';
  verificationDocUrl?: string;
  verificationNotes?: string;
  // 2FA (doctors only)
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  // Email OTP
  emailOtp?: string;
  emailOtpExpiry?: number;
  createdAt: string;
}

export interface HealthRecord {
  patientId: string;
  bloodType: string;
  weight: string;
  height: string;
  allergies: string[];
  conditions: string[];
  updatedAt: string;
}

export interface Medication {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  frequency: string;
  nextDose: string;
  taken: boolean;
  color: string;
  supply?: number;
  refillAt?: number;
  streak: number;
  lastTakenDate?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  status: 'confirmed' | 'pending' | 'cancelled' | 'completed';
  reason: string;
  visitNote: string;
  isRecurring: boolean;
  recurringWeeks?: number;
  createdAt: string;
}

export interface DoctorAvailability {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
}

export interface Vitals {
  id: string;
  patientId: string;
  type: 'blood_pressure' | 'glucose' | 'weight' | 'heart_rate' | 'temperature' | 'oxygen';
  value: string;
  unit: string;
  note?: string;
  recordedAt: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentId?: string;
  medications: { name: string; dosage: string; frequency: string; duration: string; instructions: string }[];
  diagnosis: string;
  notes: string;
  createdAt: string;
}

export interface LabResult {
  id: string;
  patientId: string;
  doctorId?: string;
  title: string;
  fileUrl: string;
  fileType: string;
  annotation?: string;
  uploadedAt: string;
}

export interface SymptomCheck {
  id: string;
  patientId: string;
  symptoms: string[];
  severity: string;
  aiAnalysis: string;
  urgencyLevel: 'low' | 'medium' | 'high' | 'emergency';
  checkedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'med' | 'appt' | 'note' | 'system' | 'lab' | 'refill' | 'verification';
  message: string;
  time: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  details: string;
  ip: string;
  createdAt: string;
}

// ── INVITE CODES ─────────────────────────────────────────────────────────────
// In production: store in DB, make single-use, time-limited
export const DOCTOR_INVITE_CODES = [
  'VITALSYNC-DOC-2024',
  'VS-MEDICAL-STAFF',
  'DOCTOR-ACCESS-9X7K',
];

// ── IN-MEMORY STORE ───────────────────────────────────────────────────────────
export const db = {
  users:         [] as User[],
  healthRecords: [] as HealthRecord[],
  medications:   [] as Medication[],
  appointments:  [] as Appointment[],
  availability:  [] as DoctorAvailability[],
  vitals:        [] as Vitals[],
  prescriptions: [] as Prescription[],
  labResults:    [] as LabResult[],
  symptomChecks: [] as SymptomCheck[],
  notifications: [] as Notification[],
  auditLogs:     [] as AuditLog[],
};

export function addNotification(userId: string, type: Notification['type'], message: string) {
  db.notifications.push({
    id: uuidv4(), userId, type, message,
    time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    read: false, createdAt: new Date().toISOString(),
  });
}

export function addAuditLog(userId: string, action: string, resource: string, details: string, ip = 'unknown') {
  db.auditLogs.push({ id: uuidv4(), userId, action, resource, details, ip, createdAt: new Date().toISOString() });
}

export function seedDatabase() {
  const pass = 'pass';
  const today = new Date().toISOString().split('T')[0];
  const nextMonth = new Date(); nextMonth.setMonth(nextMonth.getMonth() + 1);
  const nm = nextMonth.toISOString().split('T')[0];
  const nextWeek = new Date(); nextWeek.setDate(nextWeek.getDate() + 7);
  const nw = nextWeek.toISOString().split('T')[0];

  const p1 = 'p1', p2 = 'p2', d1 = 'd1', d2 = 'd2', adm = 'admin1';

  db.users = [
    // Admin
    { id: adm, role: 'admin', name: 'Admin', email: 'admin@vitalsync.health', password: 'admin123', phone: '', isVerified: true, verificationStatus: 'not_required', twoFactorEnabled: false, createdAt: new Date().toISOString() },
    // Patients — no verification required
    { id: p1, role: 'patient', name: 'Elena Vasquez',     email: 'elena@vitalsync.health',   password: pass, phone: '+1234567890', isVerified: true,  verificationStatus: 'not_required', twoFactorEnabled: false, createdAt: new Date().toISOString() },
    { id: p2, role: 'patient', name: 'Marcus Chen',       email: 'marcus@vitalsync.health',  password: pass, phone: '+1234567891', isVerified: true,  verificationStatus: 'not_required', twoFactorEnabled: false, createdAt: new Date().toISOString() },
    // Doctors — verified, 2FA enabled
    { id: d1, role: 'doctor',  name: 'Dr. Sarah Okonkwo', email: 'doctor@vitalsync.health',  password: pass, phone: '+1987654321', specialty: 'Cardiologist',         isVerified: true,  verificationStatus: 'approved', twoFactorEnabled: true,  createdAt: new Date().toISOString() },
    { id: d2, role: 'doctor',  name: 'Dr. James Mercer',  email: 'doctor2@vitalsync.health', password: pass, phone: '+1987654322', specialty: 'General Practitioner', isVerified: true,  verificationStatus: 'approved', twoFactorEnabled: false, createdAt: new Date().toISOString() },
    // Pending doctor (for demo)
    { id: 'dp1', role: 'doctor', name: 'Dr. Pending Demo', email: 'pending@vitalsync.health', password: pass, phone: '+1111111111', specialty: 'Dermatologist', isVerified: false, verificationStatus: 'pending', twoFactorEnabled: false, createdAt: new Date().toISOString() },
  ];

  db.healthRecords = [
    { patientId: p1, bloodType: 'A+', weight: '68 kg', height: '165 cm', allergies: ['Penicillin', 'Pollen'], conditions: ['Hypertension'],   updatedAt: new Date().toISOString() },
    { patientId: p2, bloodType: 'O-', weight: '82 kg', height: '178 cm', allergies: ['Aspirin'],              conditions: ['Type 2 Diabetes'], updatedAt: new Date().toISOString() },
  ];

  db.medications = [
    { id: 'm1', patientId: p1, name: 'Lisinopril', dosage: '10mg', frequency: 'Once daily',        nextDose: '08:00', taken: false, color: '#0077B6', supply: 28, refillAt: 7,  streak: 5,  createdAt: new Date().toISOString() },
    { id: 'm2', patientId: p1, name: 'Amlodipine', dosage: '5mg',  frequency: 'Twice daily',       nextDose: '14:00', taken: false, color: '#00B4D8', supply: 14, refillAt: 5,  streak: 3,  createdAt: new Date().toISOString() },
    { id: 'm3', patientId: p1, name: 'Metoprolol', dosage: '25mg', frequency: 'Once daily',        nextDose: '20:00', taken: true,  color: '#48CAE4', supply: 30, refillAt: 7,  streak: 12, createdAt: new Date().toISOString() },
    { id: 'm4', patientId: p2, name: 'Metformin',  dosage: '500mg',frequency: 'Three times daily', nextDose: '12:00', taken: false, color: '#0077B6', supply: 6,  refillAt: 10, streak: 8,  createdAt: new Date().toISOString() },
    { id: 'm5', patientId: p2, name: 'Glipizide',  dosage: '5mg',  frequency: 'Once daily',        nextDose: '07:00', taken: true,  color: '#00B4D8', supply: 20, refillAt: 7,  streak: 15, createdAt: new Date().toISOString() },
  ];

  db.appointments = [
    { id: 'a1', patientId: p1, doctorId: d1, date: today, time: '09:30', status: 'confirmed', reason: 'Blood pressure follow-up', visitNote: 'Patient improving. BP 128/82. Maintain medication.', isRecurring: false, createdAt: new Date().toISOString() },
    { id: 'a2', patientId: p1, doctorId: d1, date: nw,   time: '11:00', status: 'pending',   reason: 'Routine check-up', visitNote: '', isRecurring: true, recurringWeeks: 4, createdAt: new Date().toISOString() },
    { id: 'a3', patientId: p2, doctorId: d2, date: today, time: '14:00', status: 'confirmed', reason: 'Diabetes management', visitNote: '', isRecurring: false, createdAt: new Date().toISOString() },
    { id: 'a4', patientId: p2, doctorId: d1, date: nm,   time: '10:00', status: 'pending',   reason: 'Cardiac screening', visitNote: '', isRecurring: false, createdAt: new Date().toISOString() },
  ];

  db.availability = [
    { id: uuidv4(), doctorId: d1, dayOfWeek: 1, startTime: '09:00', endTime: '17:00', slotDuration: 30 },
    { id: uuidv4(), doctorId: d1, dayOfWeek: 3, startTime: '09:00', endTime: '17:00', slotDuration: 30 },
    { id: uuidv4(), doctorId: d1, dayOfWeek: 5, startTime: '09:00', endTime: '13:00', slotDuration: 30 },
    { id: uuidv4(), doctorId: d2, dayOfWeek: 2, startTime: '08:00', endTime: '16:00', slotDuration: 30 },
    { id: uuidv4(), doctorId: d2, dayOfWeek: 4, startTime: '08:00', endTime: '16:00', slotDuration: 30 },
  ];

  for (let i = 30; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString();
    db.vitals.push(
      { id: uuidv4(), patientId: p1, type: 'blood_pressure', value: `${120 + Math.floor(Math.random() * 20)}/${75 + Math.floor(Math.random() * 15)}`, unit: 'mmHg', recordedAt: ds },
      { id: uuidv4(), patientId: p1, type: 'heart_rate',     value: String(65 + Math.floor(Math.random() * 20)), unit: 'bpm', recordedAt: ds },
      { id: uuidv4(), patientId: p2, type: 'glucose',        value: String(90 + Math.floor(Math.random() * 60)),  unit: 'mg/dL', recordedAt: ds },
    );
  }

  db.prescriptions = [{
    id: uuidv4(), patientId: p1, doctorId: d1,
    medications: [{ name: 'Lisinopril', dosage: '10mg', frequency: 'Once daily', duration: '3 months', instructions: 'Take in the morning' }],
    diagnosis: 'Stage 1 Hypertension', notes: 'Monitor BP weekly.',
    createdAt: new Date().toISOString(),
  }];

  db.notifications = [
    { id: uuidv4(), userId: p1, type: 'med',   message: 'Time to take Lisinopril 10mg',                      time: '08:00', read: false, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId: p1, type: 'appt',  message: 'Appointment today at 09:30 with Dr. Sarah Okonkwo', time: 'Today', read: false, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId: p2, type: 'refill', message: 'Metformin supply critically low — 6 doses left',   time: 'Today', read: false, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId: d1, type: 'appt',  message: 'Elena Vasquez — 09:30 appointment today',           time: 'Today', read: false, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId: d2, type: 'appt',  message: 'Marcus Chen — 14:00 appointment today',             time: 'Today', read: false, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId: adm, type: 'verification', message: 'Dr. Pending Demo is awaiting verification', time: 'Today', read: false, createdAt: new Date().toISOString() },
  ];

  console.log('✅ VitalSync v3 database seeded');
  console.log('🔑 Doctor Invite Codes:', DOCTOR_INVITE_CODES.join(', '));
}
