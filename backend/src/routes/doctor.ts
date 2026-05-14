import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import PDFDocument from 'pdfkit';
import { db, addNotification, addAuditLog } from '../data/database';
import { authMiddleware, requireRole, requireVerified, AuthRequest } from '../middleware/auth';
import { WA } from '../services/whatsapp';

const router = Router();
router.use(authMiddleware);
router.use(requireRole('doctor'));
router.use(requireVerified); // Block unverified doctors from ALL doctor routes

const todayStr = () => new Date().toISOString().split('T')[0];

// ══════════════════════════════════════════════════════════════════════════════
// APPOINTMENTS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/doctor/appointments — all appointments
router.get('/appointments', (req: AuthRequest, res: Response) => {
  const appts = db.appointments
    .filter(a => a.doctorId === req.user!.id)
    .map(a => {
      const patient = db.users.find(u => u.id === a.patientId);
      const record  = db.healthRecords.find(r => r.patientId === a.patientId);
      return {
        ...a,
        patientName:  patient?.name,
        patientEmail: patient?.email,
        record,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  res.json(appts);
});

// GET /api/doctor/appointments/today
router.get('/appointments/today', (req: AuthRequest, res: Response) => {
  const appts = db.appointments
    .filter(a => a.doctorId === req.user!.id && a.date === todayStr())
    .map(a => {
      const patient = db.users.find(u => u.id === a.patientId);
      const record  = db.healthRecords.find(r => r.patientId === a.patientId);
      const meds    = db.medications.filter(m => m.patientId === a.patientId);
      return {
        ...a,
        patientName:  patient?.name,
        patientEmail: patient?.email,
        record,
        medications: meds,
      };
    })
    .sort((a, b) => a.time.localeCompare(b.time));
  res.json(appts);
});

// PATCH /api/doctor/appointments/:id/status
router.patch('/appointments/:id/status', async (req: AuthRequest, res: Response) => {
  const appt = db.appointments.find(a => a.id === req.params.id && a.doctorId === req.user!.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });

  const { status } = req.body;
  if (!['confirmed', 'cancelled', 'completed', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  appt.status = status;

  const patient = db.users.find(u => u.id === appt.patientId);
  const doctor  = db.users.find(u => u.id === req.user!.id);

  addNotification(appt.patientId, 'appt', `Your appointment on ${appt.date} at ${appt.time} has been ${status} by ${doctor?.name}`);

  if (status === 'confirmed' && patient?.phone) {
    await WA.appointment(patient.phone, doctor?.name || 'your doctor', appt.date, appt.time);
  }
  if (status === 'cancelled' && patient?.phone) {
    await WA.appointmentCancelled(patient.phone, doctor?.name || 'your doctor', appt.date);
  }

  res.json(appt);
});

// PUT /api/doctor/appointments/:id/note
router.put('/appointments/:id/note', async (req: AuthRequest, res: Response) => {
  const appt = db.appointments.find(a => a.id === req.params.id && a.doctorId === req.user!.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });

  const { visitNote } = req.body;
  if (visitNote === undefined) return res.status(400).json({ error: 'visitNote is required' });

  appt.visitNote = visitNote;
  appt.status    = 'completed';

  const patient = db.users.find(u => u.id === appt.patientId)!;
  const doctor  = db.users.find(u => u.id === req.user!.id)!;

  addNotification(appt.patientId, 'note', `${doctor.name} added a visit note to your record`);
  addAuditLog(req.user!.id, 'ADD_VISIT_NOTE', 'appointment', `Visit note for patient ${patient.name}`, req.ip || '');

  let waResult = null;
  if (patient.phone) {
    waResult = await WA.visitNote(patient.phone, doctor.name);
  }

  res.json({ appointment: appt, whatsapp: waResult });
});

// POST /api/doctor/appointments/:id/whatsapp
router.post('/appointments/:id/whatsapp', async (req: AuthRequest, res: Response) => {
  const appt = db.appointments.find(a => a.id === req.params.id && a.doctorId === req.user!.id);
  if (!appt) return res.status(404).json({ error: 'Not found' });
  const patient = db.users.find(u => u.id === appt.patientId)!;
  const doctor  = db.users.find(u => u.id === req.user!.id)!;
  if (!patient.phone) return res.status(400).json({ error: 'Patient has no phone number' });
  res.json(await WA.appointment(patient.phone, doctor.name, appt.date, appt.time));
});

// ══════════════════════════════════════════════════════════════════════════════
// PATIENTS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/doctor/patients — only patients who have an appointment with this doctor
router.get('/patients', (req: AuthRequest, res: Response) => {
  const patientIds = [
    ...new Set(
      db.appointments
        .filter(a => a.doctorId === req.user!.id)
        .map(a => a.patientId)
    ),
  ];

  const patients = patientIds.map(pid => {
    const user = db.users.find(u => u.id === pid);
    if (!user) return null;
    const { password: _pw, emailOtp: _o, emailOtpExpiry: _e, twoFactorSecret: _s, ...safe } = user as any;
    return {
      ...safe,
      record:       db.healthRecords.find(r => r.patientId === pid) || null,
      medications:  db.medications.filter(m => m.patientId === pid),
      appointments: db.appointments.filter(a => a.patientId === pid && a.doctorId === req.user!.id),
      labResults:   db.labResults.filter(l => l.patientId === pid),
    };
  }).filter(Boolean);

  res.json(patients);
});

// ══════════════════════════════════════════════════════════════════════════════
// PRESCRIPTIONS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/doctor/prescriptions
router.get('/prescriptions', (req: AuthRequest, res: Response) => {
  const prescriptions = db.prescriptions
    .filter(p => p.doctorId === req.user!.id)
    .map(p => ({
      ...p,
      patientName: db.users.find(u => u.id === p.patientId)?.name,
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(prescriptions);
});

// POST /api/doctor/prescriptions
router.post('/prescriptions', async (req: AuthRequest, res: Response) => {
  const { patientId, medications, diagnosis, notes, appointmentId } = req.body;

  if (!patientId || !medications?.length || !diagnosis) {
    return res.status(400).json({ error: 'patientId, medications and diagnosis are required' });
  }

  // Doctor can only prescribe for patients they have an appointment with
  const hasAppointment = db.appointments.some(
    a => a.patientId === patientId && a.doctorId === req.user!.id
  );
  if (!hasAppointment) {
    return res.status(403).json({ error: 'You can only prescribe for patients with an appointment' });
  }

  const prescription = {
    id: uuidv4(),
    patientId,
    doctorId:  req.user!.id,
    appointmentId: appointmentId || undefined,
    medications,
    diagnosis,
    notes: notes || '',
    createdAt: new Date().toISOString(),
  };
  db.prescriptions.push(prescription);

  const patient = db.users.find(u => u.id === patientId)!;
  const doctor  = db.users.find(u => u.id === req.user!.id)!;

  addNotification(patientId, 'system', `New prescription from ${doctor.name} for ${diagnosis}`);
  addAuditLog(req.user!.id, 'CREATE_PRESCRIPTION', 'prescription', `For patient ${patient.name} — ${diagnosis}`, req.ip || '');

  res.status(201).json(prescription);
});

// GET /api/doctor/prescriptions/:id/pdf
router.get('/prescriptions/:id/pdf', (req: AuthRequest, res: Response) => {
  const rx = db.prescriptions.find(p => p.id === req.params.id && p.doctorId === req.user!.id);
  if (!rx) return res.status(404).json({ error: 'Prescription not found' });

  const patient = db.users.find(u => u.id === rx.patientId);
  const doctor  = db.users.find(u => u.id === rx.doctorId);
  const record  = db.healthRecords.find(r => r.patientId === rx.patientId);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=prescription-${rx.id.slice(0, 8)}.pdf`);

  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  doc.pipe(res);

  // Header bar
  doc.rect(0, 0, doc.page.width, 90).fill('#0369A1');
  doc.fillColor('#ffffff')
    .font('Helvetica-Bold').fontSize(22).text('VitalSync Health', 50, 22)
    .font('Helvetica').fontSize(11).text('Official Medical Prescription', 50, 50)
    .text(new Date(rx.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), 50, 66);

  // Doctor & patient info
  doc.fillColor('#0F172A').moveDown(1);
  doc.y = 110;

  doc.fontSize(9).fillColor('#64748B').font('Helvetica-Bold').text('PRESCRIBING PHYSICIAN', 50, doc.y);
  doc.fillColor('#0F172A').fontSize(14).font('Helvetica-Bold').text(doctor?.name || '', 50, doc.y + 14);
  doc.fontSize(10).font('Helvetica').fillColor('#475569').text(doctor?.specialty || '', 50, doc.y + 14);

  doc.fontSize(9).fillColor('#64748B').font('Helvetica-Bold').text('PATIENT', 300, 110);
  doc.fillColor('#0F172A').fontSize(14).font('Helvetica-Bold').text(patient?.name || '', 300, 124);
  doc.fontSize(10).font('Helvetica').fillColor('#475569')
    .text(`Blood Type: ${record?.bloodType || '—'}`, 300, 140)
    .text(`Allergies: ${record?.allergies?.join(', ') || 'None'}`, 300, 153);

  // Divider
  doc.moveTo(50, 175).lineTo(doc.page.width - 50, 175).lineWidth(1).stroke('#E2E8F0');

  // Diagnosis banner
  doc.y = 185;
  doc.rect(50, doc.y, doc.page.width - 100, 32).fill('#EFF6FF');
  doc.fillColor('#0369A1').fontSize(9).font('Helvetica-Bold').text('DIAGNOSIS', 65, doc.y + 5);
  doc.fillColor('#0F172A').fontSize(12).font('Helvetica-Bold').text(rx.diagnosis, 65, doc.y + 16);
  doc.y += 50;

  // Medications
  doc.fillColor('#0369A1').fontSize(11).font('Helvetica-Bold').text('PRESCRIBED MEDICATIONS', 50);
  doc.moveDown(0.4);

  rx.medications.forEach((med, i) => {
    const rowY = doc.y;
    doc.rect(50, rowY, doc.page.width - 100, 64).fill(i % 2 === 0 ? '#F8FAFC' : '#ffffff').stroke('#E2E8F0');
    doc.fillColor('#0F172A').fontSize(13).font('Helvetica-Bold')
      .text(`${i + 1}.  ${med.name}  —  ${med.dosage}`, 65, rowY + 8);
    doc.fontSize(10).font('Helvetica').fillColor('#475569')
      .text(`Frequency: ${med.frequency}`, 65, rowY + 26)
      .text(`Duration: ${med.duration}`, 200, rowY + 26)
      .text(`Instructions: ${med.instructions}`, 65, rowY + 41);
    doc.y = rowY + 72;
  });

  // Notes
  if (rx.notes) {
    doc.moveDown(0.5)
      .fillColor('#475569').fontSize(10).font('Helvetica-Bold').text('ADDITIONAL NOTES:')
      .font('Helvetica').text(rx.notes, { lineGap: 3 });
  }

  // Footer
  const footerY = doc.page.height - 60;
  doc.moveTo(50, footerY).lineTo(doc.page.width - 50, footerY).stroke('#E2E8F0');
  doc.fontSize(8).fillColor('#94A3B8')
    .text('This prescription was digitally generated by VitalSync Health Platform.', 50, footerY + 10, { align: 'center' })
    .text('Valid for 30 days from the date of issue. Prescription ID: ' + rx.id, 50, footerY + 22, { align: 'center' });

  doc.end();
});

// ══════════════════════════════════════════════════════════════════════════════
// LAB RESULTS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/doctor/lab-results/:patientId
router.get('/lab-results/:patientId', (req: AuthRequest, res: Response) => {
  // Only allow access if doctor has an appointment with this patient
  const hasAppointment = db.appointments.some(
    a => a.patientId === req.params.patientId && a.doctorId === req.user!.id
  );
  if (!hasAppointment) return res.status(403).json({ error: 'Access denied — no appointment with this patient' });

  res.json(
    db.labResults
      .filter(l => l.patientId === req.params.patientId)
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
  );
});

// PUT /api/doctor/lab-results/:id/annotate
router.put('/lab-results/:id/annotate', async (req: AuthRequest, res: Response) => {
  const lab = db.labResults.find(l => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: 'Lab result not found' });

  // Access check
  const hasAppointment = db.appointments.some(
    a => a.patientId === lab.patientId && a.doctorId === req.user!.id
  );
  if (!hasAppointment) return res.status(403).json({ error: 'Access denied' });

  const { annotation } = req.body;
  if (!annotation) return res.status(400).json({ error: 'annotation is required' });

  lab.annotation = annotation;
  lab.doctorId   = req.user!.id;

  const patient = db.users.find(u => u.id === lab.patientId)!;
  const doctor  = db.users.find(u => u.id === req.user!.id)!;

  addNotification(lab.patientId, 'lab', `${doctor.name} reviewed and annotated your lab result: ${lab.title}`);
  addAuditLog(req.user!.id, 'ANNOTATE_LAB_RESULT', 'lab_result', `Annotated: ${lab.title}`, req.ip || '');

  if (patient.phone) await WA.labAnnotated(patient.phone, doctor.name, lab.title);

  res.json(lab);
});

// ══════════════════════════════════════════════════════════════════════════════
// AVAILABILITY
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/doctor/availability
router.get('/availability', (req: AuthRequest, res: Response) => {
  res.json(db.availability.filter(a => a.doctorId === req.user!.id));
});

// POST /api/doctor/availability
router.post('/availability', (req: AuthRequest, res: Response) => {
  const { dayOfWeek, startTime, endTime, slotDuration } = req.body;

  if (dayOfWeek === undefined || !startTime || !endTime) {
    return res.status(400).json({ error: 'dayOfWeek, startTime and endTime are required' });
  }

  const entry = {
    id: uuidv4(),
    doctorId: req.user!.id,
    dayOfWeek: Number(dayOfWeek),
    startTime,
    endTime,
    slotDuration: slotDuration || 30,
  };

  // Replace existing entry for same day
  const existingIdx = db.availability.findIndex(
    a => a.doctorId === req.user!.id && a.dayOfWeek === entry.dayOfWeek
  );
  if (existingIdx >= 0) db.availability[existingIdx] = entry;
  else db.availability.push(entry);

  res.json(entry);
});

// DELETE /api/doctor/availability/:id
router.delete('/availability/:id', (req: AuthRequest, res: Response) => {
  const idx = db.availability.findIndex(a => a.id === req.params.id && a.doctorId === req.user!.id);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  db.availability.splice(idx, 1);
  res.json({ message: 'Availability removed' });
});

// ══════════════════════════════════════════════════════════════════════════════
// ANALYTICS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/doctor/analytics
router.get('/analytics', (req: AuthRequest, res: Response) => {
  const myAppts   = db.appointments.filter(a => a.doctorId === req.user!.id);
  const patientIds = [...new Set(myAppts.map(a => a.patientId))];

  // Appointments by day-of-week
  const byDow = Array(7).fill(0);
  myAppts.forEach(a => { byDow[new Date(a.date).getDay()]++; });

  // Appointments by status
  const byStatus: Record<string, number> = { confirmed: 0, pending: 0, cancelled: 0, completed: 0 };
  myAppts.forEach(a => { byStatus[a.status] = (byStatus[a.status] || 0) + 1; });

  // Last 30 days — daily count
  const last30: { date: string; count: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    last30.push({ date: ds, count: myAppts.filter(a => a.date === ds).length });
  }

  res.json({
    totalPatients:          patientIds.length,
    totalAppointments:      myAppts.length,
    todayAppointments:      myAppts.filter(a => a.date === todayStr()).length,
    completedAppointments:  myAppts.filter(a => a.status === 'completed').length,
    totalPrescriptions:     db.prescriptions.filter(p => p.doctorId === req.user!.id).length,
    byDayOfWeek:            byDow,
    byStatus,
    last30Days:             last30,
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/doctor/notifications
router.get('/notifications', (req: AuthRequest, res: Response) => {
  res.json(
    db.notifications
      .filter(n => n.userId === req.user!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  );
});

// PATCH /api/doctor/notifications/:id/read
router.patch('/notifications/:id/read', (req: AuthRequest, res: Response) => {
  const notif = db.notifications.find(n => n.id === req.params.id && n.userId === req.user!.id);
  if (!notif) return res.status(404).json({ error: 'Not found' });
  notif.read = true;
  res.json(notif);
});

// PATCH /api/doctor/notifications/read-all
router.patch('/notifications/read-all', (req: AuthRequest, res: Response) => {
  db.notifications.filter(n => n.userId === req.user!.id).forEach(n => { n.read = true; });
  res.json({ message: 'All notifications marked as read' });
});

export default router;
