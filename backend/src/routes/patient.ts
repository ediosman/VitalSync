import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db, addNotification, addAuditLog } from '../data/database';
import { authMiddleware, requireRole, AuthRequest } from '../middleware/auth';
import { WA } from '../services/whatsapp';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();
router.use(authMiddleware);
router.use(requireRole('patient'));

// ── Lab upload storage ────────────────────────────────────────────────────────
const labStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const d = './uploads/labs';
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    cb(null, d);
  },
  filename: (_req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname)),
});
const labUpload = multer({ storage: labStorage, limits: { fileSize: 10 * 1024 * 1024 } });

// ══════════════════════════════════════════════════════════════════════════════
// HEALTH RECORDS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/records
router.get('/records', (req: AuthRequest, res: Response) => {
  const record = db.healthRecords.find(r => r.patientId === req.user!.id);
  res.json(record || null);
});

// PUT /api/patient/records
router.put('/records', (req: AuthRequest, res: Response) => {
  const idx = db.healthRecords.findIndex(r => r.patientId === req.user!.id);
  const updated = {
    ...req.body,
    patientId: req.user!.id,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) db.healthRecords[idx] = updated;
  else db.healthRecords.push(updated);
  addAuditLog(req.user!.id, 'UPDATE_HEALTH_RECORD', 'health_record', 'Updated health record', req.ip || '');
  res.json(updated);
});

// ══════════════════════════════════════════════════════════════════════════════
// MEDICATIONS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/medications
router.get('/medications', (req: AuthRequest, res: Response) => {
  res.json(db.medications.filter(m => m.patientId === req.user!.id));
});

// POST /api/patient/medications
router.post('/medications', (req: AuthRequest, res: Response) => {
  const med = {
    id: uuidv4(),
    patientId: req.user!.id,
    taken: false,
    streak: 0,
    createdAt: new Date().toISOString(),
    ...req.body,
  };
  db.medications.push(med);
  res.status(201).json(med);
});

// PATCH /api/patient/medications/:id/toggle
router.patch('/medications/:id/toggle', (req: AuthRequest, res: Response) => {
  const idx = db.medications.findIndex(m => m.id === req.params.id && m.patientId === req.user!.id);
  if (idx < 0) return res.status(404).json({ error: 'Medication not found' });

  const med = db.medications[idx];
  med.taken = !med.taken;

  if (med.taken) {
    const todayStr = new Date().toISOString().split('T')[0];
    if (med.lastTakenDate !== todayStr) {
      med.streak = (med.streak || 0) + 1;
      med.lastTakenDate = todayStr;
    }
    // Decrease supply
    if (med.supply !== undefined) {
      med.supply = Math.max(0, med.supply - 1);
      // Trigger refill alert
      if (med.refillAt !== undefined && med.supply <= med.refillAt) {
        addNotification(req.user!.id, 'refill', `⚠️ ${med.name} is running low — only ${med.supply} doses left`);
        const user = db.users.find(u => u.id === req.user!.id);
        if (user?.phone) WA.refill(user.phone, med.name, med.supply);
      }
    }
  } else {
    // Un-toggle: reduce streak
    if (med.streak > 0) med.streak = med.streak - 1;
  }

  res.json(med);
});

// DELETE /api/patient/medications/:id
router.delete('/medications/:id', (req: AuthRequest, res: Response) => {
  const idx = db.medications.findIndex(m => m.id === req.params.id && m.patientId === req.user!.id);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  db.medications.splice(idx, 1);
  res.json({ message: 'Medication deleted' });
});

// POST /api/patient/medications/:id/whatsapp
router.post('/medications/:id/whatsapp', async (req: AuthRequest, res: Response) => {
  const med = db.medications.find(m => m.id === req.params.id && m.patientId === req.user!.id);
  if (!med) return res.status(404).json({ error: 'Not found' });
  const user = db.users.find(u => u.id === req.user!.id)!;
  const result = await WA.medication(user.phone, med.name, med.dosage);
  res.json(result);
});

// ══════════════════════════════════════════════════════════════════════════════
// VITALS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/vitals?type=blood_pressure&days=30
router.get('/vitals', (req: AuthRequest, res: Response) => {
  const { type, days = '30' } = req.query;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - parseInt(days as string));

  let vitals = db.vitals.filter(v =>
    v.patientId === req.user!.id && new Date(v.recordedAt) >= cutoff
  );
  if (type) vitals = vitals.filter(v => v.type === type);

  res.json(vitals.sort((a, b) =>
    new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  ));
});

// POST /api/patient/vitals
router.post('/vitals', (req: AuthRequest, res: Response) => {
  if (!req.body.type || !req.body.value) {
    return res.status(400).json({ error: 'type and value are required' });
  }
  const vital = {
    id: uuidv4(),
    patientId: req.user!.id,
    recordedAt: new Date().toISOString(),
    ...req.body,
  };
  db.vitals.push(vital);
  res.status(201).json(vital);
});

// DELETE /api/patient/vitals/:id
router.delete('/vitals/:id', (req: AuthRequest, res: Response) => {
  const idx = db.vitals.findIndex(v => v.id === req.params.id && v.patientId === req.user!.id);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  db.vitals.splice(idx, 1);
  res.json({ message: 'Deleted' });
});

// ══════════════════════════════════════════════════════════════════════════════
// APPOINTMENTS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/appointments
router.get('/appointments', (req: AuthRequest, res: Response) => {
  const appts = db.appointments
    .filter(a => a.patientId === req.user!.id)
    .map(a => {
      const doctor = db.users.find(u => u.id === a.doctorId);
      return {
        ...a,
        doctorName: doctor?.name,
        doctorSpecialty: doctor?.specialty,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  res.json(appts);
});

// POST /api/patient/appointments/book
router.post('/appointments/book', async (req: AuthRequest, res: Response) => {
  const { doctorId, date, time, reason, isRecurring, recurringWeeks } = req.body;

  if (!doctorId || !date || !time || !reason) {
    return res.status(400).json({ error: 'doctorId, date, time and reason are required' });
  }

  const doctor = db.users.find(u => u.id === doctorId && u.role === 'doctor' && u.isVerified);
  if (!doctor) return res.status(404).json({ error: 'Doctor not found or not verified' });

  // Check slot conflict
  const conflict = db.appointments.find(
    a => a.doctorId === doctorId && a.date === date && a.time === time && a.status !== 'cancelled'
  );
  if (conflict) return res.status(400).json({ error: 'This time slot is already booked' });

  const appt = {
    id: uuidv4(),
    patientId: req.user!.id,
    doctorId,
    date,
    time,
    status: 'pending' as const,
    reason,
    visitNote: '',
    isRecurring: !!isRecurring,
    recurringWeeks,
    createdAt: new Date().toISOString(),
  };
  db.appointments.push(appt);

  // Create recurring follow-ups (up to 3 more)
  if (isRecurring && recurringWeeks) {
    for (let i = 1; i <= 3; i++) {
      const d = new Date(date);
      d.setDate(d.getDate() + i * 7 * Number(recurringWeeks));
      const recurringDate = d.toISOString().split('T')[0];
      // Only add if slot not taken
      const taken = db.appointments.find(
        a => a.doctorId === doctorId && a.date === recurringDate && a.time === time && a.status !== 'cancelled'
      );
      if (!taken) {
        db.appointments.push({ ...appt, id: uuidv4(), date: recurringDate });
      }
    }
  }

  const patient = db.users.find(u => u.id === req.user!.id)!;
  addNotification(req.user!.id, 'appt', `Appointment requested with ${doctor.name} on ${date} at ${time}`);
  addNotification(doctorId, 'appt', `New appointment request from ${patient.name} on ${date} at ${time}`);
  addAuditLog(req.user!.id, 'BOOK_APPOINTMENT', 'appointment', `Booked with Dr. ${doctor.name} on ${date}`, req.ip || '');

  if (patient.phone) await WA.appointment(patient.phone, doctor.name, date, time);

  res.status(201).json(appt);
});

// PATCH /api/patient/appointments/:id/cancel
router.patch('/appointments/:id/cancel', async (req: AuthRequest, res: Response) => {
  const appt = db.appointments.find(a => a.id === req.params.id && a.patientId === req.user!.id);
  if (!appt) return res.status(404).json({ error: 'Not found' });
  if (appt.status === 'completed') return res.status(400).json({ error: 'Cannot cancel completed appointment' });

  appt.status = 'cancelled';

  const doctor = db.users.find(u => u.id === appt.doctorId);
  const patient = db.users.find(u => u.id === req.user!.id)!;
  addNotification(appt.doctorId, 'appt', `${patient.name} cancelled their appointment on ${appt.date} at ${appt.time}`);
  if (doctor?.phone) await WA.appointmentCancelled(doctor.phone, patient.name, appt.date);

  res.json(appt);
});

// POST /api/patient/appointments/:id/whatsapp
router.post('/appointments/:id/whatsapp', async (req: AuthRequest, res: Response) => {
  const appt = db.appointments.find(a => a.id === req.params.id && a.patientId === req.user!.id);
  if (!appt) return res.status(404).json({ error: 'Not found' });
  const user   = db.users.find(u => u.id === req.user!.id)!;
  const doctor = db.users.find(u => u.id === appt.doctorId)!;
  res.json(await WA.appointment(user.phone, doctor.name, appt.date, appt.time));
});

// ══════════════════════════════════════════════════════════════════════════════
// DOCTOR AVAILABILITY (for booking calendar)
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/doctors — only verified doctors
router.get('/doctors', (_req, res: Response) => {
  const doctors = db.users
    .filter(u => u.role === 'doctor' && u.isVerified && u.verificationStatus === 'approved')
    .map(d => {
      const { password: _pw, emailOtp: _o, emailOtpExpiry: _e, twoFactorSecret: _s, ...safe } = d as any;
      return safe;
    });
  res.json(doctors);
});

// GET /api/patient/doctors/:id/availability?date=YYYY-MM-DD
router.get('/doctors/:id/availability', (req, res: Response) => {
  const { date } = req.query;
  if (!date) return res.json([]);

  const avail = db.availability.filter(a => a.doctorId === req.params.id);
  if (!avail.length) return res.json([]);

  const d = new Date(date as string);
  const dow = d.getDay();
  const dayAvail = avail.find(a => a.dayOfWeek === dow);
  if (!dayAvail) return res.json([]);

  // Generate time slots
  const slots: string[] = [];
  const [sh, sm] = dayAvail.startTime.split(':').map(Number);
  const [eh, em] = dayAvail.endTime.split(':').map(Number);
  let cur = sh * 60 + sm;
  const end = eh * 60 + em;
  while (cur + dayAvail.slotDuration <= end) {
    const h = Math.floor(cur / 60).toString().padStart(2, '0');
    const m = (cur % 60).toString().padStart(2, '0');
    slots.push(`${h}:${m}`);
    cur += dayAvail.slotDuration;
  }

  // Remove already-booked slots
  const booked = db.appointments
    .filter(a => a.doctorId === req.params.id && a.date === date && a.status !== 'cancelled')
    .map(a => a.time);

  res.json(slots.filter(s => !booked.includes(s)));
});

// ══════════════════════════════════════════════════════════════════════════════
// PRESCRIPTIONS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/prescriptions
router.get('/prescriptions', (req: AuthRequest, res: Response) => {
  const prescriptions = db.prescriptions
    .filter(p => p.patientId === req.user!.id)
    .map(p => ({
      ...p,
      doctorName: db.users.find(u => u.id === p.doctorId)?.name,
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(prescriptions);
});

// ══════════════════════════════════════════════════════════════════════════════
// LAB RESULTS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/lab-results
router.get('/lab-results', (req: AuthRequest, res: Response) => {
  const results = db.labResults
    .filter(l => l.patientId === req.user!.id)
    .map(l => ({
      ...l,
      doctorName: db.users.find(u => u.id === l.doctorId)?.name,
    }))
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  res.json(results);
});

// POST /api/patient/lab-results/upload
router.post('/lab-results/upload', labUpload.single('file'), (req: AuthRequest, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const result = {
    id: uuidv4(),
    patientId: req.user!.id,
    doctorId: undefined,
    title: req.body.title || req.file.originalname,
    fileUrl: `/uploads/labs/${req.file.filename}`,
    fileType: req.file.mimetype,
    annotation: undefined,
    uploadedAt: new Date().toISOString(),
  };
  db.labResults.push(result);
  addAuditLog(req.user!.id, 'UPLOAD_LAB_RESULT', 'lab_result', `Uploaded: ${result.title}`, req.ip || '');
  res.status(201).json(result);
});

// ══════════════════════════════════════════════════════════════════════════════
// SYMPTOM CHECKER
// ══════════════════════════════════════════════════════════════════════════════

// POST /api/patient/symptoms/check
router.post('/symptoms/check', (req: AuthRequest, res: Response) => {
  const { symptoms, severity } = req.body;
  if (!symptoms?.length) return res.status(400).json({ error: 'At least one symptom is required' });

  const s = (symptoms as string[]).map(x => x.toLowerCase());

  const emergencyKeywords = ['chest pain', 'difficulty breathing', 'unconscious', 'severe bleeding', 'stroke', 'heart attack', 'cannot breathe'];
  const highKeywords      = ['high fever', 'severe headache', 'vomiting blood', 'confusion', 'abdominal pain', 'severe dizziness'];
  const mediumKeywords    = ['fever', 'persistent cough', 'shortness of breath', 'swelling', 'dizziness', 'nausea'];

  let urgency: 'low' | 'medium' | 'high' | 'emergency' = 'low';
  let analysis = '';

  if (s.some(sx => emergencyKeywords.some(e => sx.includes(e))) || severity === 'severe') {
    urgency  = 'emergency';
    analysis = '🚨 EMERGENCY: Your symptoms may indicate a life-threatening condition. Call emergency services (911) or go to the nearest emergency room IMMEDIATELY. Do not wait or drive yourself.';
  } else if (s.some(sx => highKeywords.some(h => sx.includes(h)))) {
    urgency  = 'high';
    analysis = '⚠️ HIGH PRIORITY: Your symptoms require prompt medical attention today. Contact your doctor immediately or visit an urgent care clinic within the next few hours. Do not ignore these symptoms.';
  } else if (s.some(sx => mediumKeywords.some(m => sx.includes(m))) || severity === 'moderate') {
    urgency  = 'medium';
    analysis = '📋 MODERATE: Your symptoms should be evaluated by a doctor within 24–48 hours. Book an appointment soon and monitor for any worsening. Avoid strenuous activity and stay hydrated.';
  } else {
    urgency  = 'low';
    analysis = '✅ LOW CONCERN: Your symptoms appear mild at this time. Rest, stay hydrated, and monitor your condition. If symptoms persist beyond 3 days or worsen at any point, consult your doctor promptly.';
  }

  const check = {
    id: uuidv4(),
    patientId: req.user!.id,
    symptoms,
    severity,
    aiAnalysis: analysis,
    urgencyLevel: urgency,
    checkedAt: new Date().toISOString(),
  };
  db.symptomChecks.push(check);

  if (urgency === 'emergency' || urgency === 'high') {
    addNotification(req.user!.id, 'system', `⚠️ Symptom check flagged ${urgency.toUpperCase()} urgency — please seek medical attention`);
  }

  res.json(check);
});

// GET /api/patient/symptoms/history
router.get('/symptoms/history', (req: AuthRequest, res: Response) => {
  res.json(
    db.symptomChecks
      .filter(s => s.patientId === req.user!.id)
      .sort((a, b) => new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime())
  );
});

// ══════════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/patient/notifications
router.get('/notifications', (req: AuthRequest, res: Response) => {
  res.json(
    db.notifications
      .filter(n => n.userId === req.user!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  );
});

// PATCH /api/patient/notifications/:id/read
router.patch('/notifications/:id/read', (req: AuthRequest, res: Response) => {
  const notif = db.notifications.find(n => n.id === req.params.id && n.userId === req.user!.id);
  if (!notif) return res.status(404).json({ error: 'Not found' });
  notif.read = true;
  res.json(notif);
});

// PATCH /api/patient/notifications/read-all
router.patch('/notifications/read-all', (req: AuthRequest, res: Response) => {
  db.notifications.filter(n => n.userId === req.user!.id).forEach(n => { n.read = true; });
  res.json({ message: 'All notifications marked as read' });
});

export default router;
