export type UserRole = 'patient' | 'doctor' | 'admin';
export type ApptStatus = 'confirmed' | 'pending' | 'cancelled' | 'completed';
export type NotifType = 'med' | 'appt' | 'note' | 'system' | 'lab' | 'refill' | 'verification';
export type VitalType = 'blood_pressure' | 'glucose' | 'weight' | 'heart_rate' | 'temperature' | 'oxygen';
export type UrgencyLevel = 'low' | 'medium' | 'high' | 'emergency';
export type VerificationStatus = 'not_required' | 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  specialty?: string;
  photoUrl?: string;
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  verificationDocUrl?: string;
  verificationNotes?: string;
  twoFactorEnabled: boolean;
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
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  status: ApptStatus;
  reason: string;
  visitNote: string;
  isRecurring: boolean;
  recurringWeeks?: number;
  doctorName?: string;
  doctorSpecialty?: string;
  patientName?: string;
  patientEmail?: string;
  record?: HealthRecord;
  medications?: Medication[];
}

export interface Vitals {
  id: string;
  patientId: string;
  type: VitalType;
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
  medications: {
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
  }[];
  diagnosis: string;
  notes: string;
  createdAt: string;
  doctorName?: string;
  patientName?: string;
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
  doctorName?: string;
}

export interface SymptomCheck {
  id: string;
  patientId: string;
  symptoms: string[];
  severity: string;
  aiAnalysis: string;
  urgencyLevel: UrgencyLevel;
  checkedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotifType;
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

export interface DoctorAvailability {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
}

export interface PatientFull extends User {
  record?: HealthRecord;
  medications: Medication[];
  appointments: Appointment[];
  labResults: LabResult[];
}

export interface DoctorAnalytics {
  totalPatients: number;
  totalAppointments: number;
  todayAppointments: number;
  completedAppointments: number;
  totalPrescriptions: number;
  byDayOfWeek: number[];
  byStatus: Record<string, number>;
  last30Days: { date: string; count: number }[];
}
