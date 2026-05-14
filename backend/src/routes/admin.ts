import { Router, Response } from 'express';
import { db, addNotification } from '../data/database';
import { authMiddleware, requireRole, AuthRequest } from '../middleware/auth';
import { sendVerificationStatusEmail } from '../services/email';
import { WA } from '../services/whatsapp';

const router = Router();
router.use(authMiddleware);
router.use(requireRole('admin'));

// GET /api/admin/doctors/pending
router.get('/doctors/pending', (_req, res: Response) => {
  const pending = db.users
    .filter(u => u.role === 'doctor' && u.verificationStatus === 'pending')
    .map(u => {
      const { password: _pw, emailOtp: _o, emailOtpExpiry: _e, twoFactorSecret: _s, ...safe } = u;
      return safe;
    });
  res.json(pending);
});

// GET /api/admin/doctors/all
router.get('/doctors/all', (_req, res: Response) => {
  const doctors = db.users
    .filter(u => u.role === 'doctor')
    .map(u => {
      const { password: _pw, emailOtp: _o, emailOtpExpiry: _e, twoFactorSecret: _s, ...safe } = u;
      return safe;
    });
  res.json(doctors);
});

// GET /api/admin/stats
router.get('/stats', (_req, res: Response) => {
  res.json({
    totalPatients:          db.users.filter(u => u.role === 'patient').length,
    totalDoctors:           db.users.filter(u => u.role === 'doctor').length,
    verifiedDoctors:        db.users.filter(u => u.role === 'doctor' && u.isVerified).length,
    pendingVerification:    db.users.filter(u => u.role === 'doctor' && u.verificationStatus === 'pending').length,
    totalAppointments:      db.appointments.length,
    todayAppointments:      db.appointments.filter(a => a.date === new Date().toISOString().split('T')[0]).length,
    totalPrescriptions:     db.prescriptions.length,
  });
});

// POST /api/admin/doctors/:id/approve
router.post('/doctors/:id/approve', async (req: AuthRequest, res: Response) => {
  const user = db.users.find(u => u.id === req.params.id && u.role === 'doctor');
  if (!user) return res.status(404).json({ error: 'Doctor not found' });

  user.isVerified = true;
  user.verificationStatus = 'approved';
  user.verificationNotes = req.body.notes || '';

  addNotification(user.id, 'verification', '✅ Your doctor account has been approved! You can now log in.');

  // Send notifications
  await sendVerificationStatusEmail(user.email, user.name, 'approved', req.body.notes);
  if (user.phone) await WA.doctorVerified(user.phone, user.name);

  res.json({ message: `${user.name} approved successfully` });
});

// POST /api/admin/doctors/:id/reject
router.post('/doctors/:id/reject', async (req: AuthRequest, res: Response) => {
  const user = db.users.find(u => u.id === req.params.id && u.role === 'doctor');
  if (!user) return res.status(404).json({ error: 'Doctor not found' });

  user.isVerified = false;
  user.verificationStatus = 'rejected';
  user.verificationNotes = req.body.notes || '';

  addNotification(user.id, 'verification', '⚠️ Your doctor account verification was not approved. Check your email for details.');

  await sendVerificationStatusEmail(user.email, user.name, 'rejected', req.body.notes);
  if (user.phone) await WA.doctorRejected(user.phone, user.name);

  res.json({ message: `${user.name} rejected` });
});

// DELETE /api/admin/doctors/:id
router.delete('/doctors/:id', (req: AuthRequest, res: Response) => {
  const idx = db.users.findIndex(u => u.id === req.params.id && u.role === 'doctor');
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  db.users.splice(idx, 1);
  res.json({ message: 'Doctor account removed' });
});

// GET /api/admin/notifications
router.get('/notifications', (req: AuthRequest, res: Response) => {
  res.json(db.notifications.filter(n => n.userId === req.user!.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
});

router.patch('/notifications/read-all', (req: AuthRequest, res: Response) => {
  db.notifications.filter(n => n.userId === req.user!.id).forEach(n => { n.read = true; });
  res.json({ message: 'All read' });
});

export default router;
