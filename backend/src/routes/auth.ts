import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db, addAuditLog, addNotification, DOCTOR_INVITE_CODES } from '../data/database';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { generateOtp, sendOtpEmail, sendVerificationStatusEmail } from '../services/email';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

// Profile photo upload
const photoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => { const d = './uploads/profiles'; if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); cb(null, d); },
  filename: (_req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname)),
});
// Doctor verification document upload
const docStorage = multer.diskStorage({
  destination: (_req, _file, cb) => { const d = './uploads/verification'; if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); cb(null, d); },
  filename: (_req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname)),
});
const uploadPhoto = multer({ storage: photoStorage, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadDoc   = multer({ storage: docStorage,   limits: { fileSize: 10 * 1024 * 1024 } });

// ── REGISTER ──────────────────────────────────────────────────────────────────
// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  const { name, email, password, role, phone, specialty, inviteCode } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Name, email, password and role are required' });
  }
  if (!['patient', 'doctor'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  if (db.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  // ── Doctor registration gate ──────────────────────────────────────────────
  if (role === 'doctor') {
    if (!inviteCode) {
      return res.status(403).json({ error: 'Doctor registration requires an invite code. Contact your administrator.' });
    }
    if (!DOCTOR_INVITE_CODES.includes(inviteCode.trim())) {
      return res.status(403).json({ error: 'Invalid invite code. Please check with your administrator.' });
    }
    if (!specialty) {
      return res.status(400).json({ error: 'Specialty is required for doctor registration' });
    }
  }

  const user = {
    id: uuidv4(),
    role: role as 'patient' | 'doctor',
    name, email, password,
    phone: phone || '',
    specialty: specialty || '',
    isVerified: role === 'patient', // Patients are auto-verified
    verificationStatus: role === 'patient' ? 'not_required' as const : 'pending' as const,
    twoFactorEnabled: role === 'doctor', // Doctors always have 2FA
    twoFactorSecret: undefined,
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);

  // Auto-create health record for patients
  if (role === 'patient') {
    db.healthRecords.push({ patientId: user.id, bloodType: '', weight: '', height: '', allergies: [], conditions: [], updatedAt: new Date().toISOString() });
  }

  addNotification(user.id, 'system', `Welcome to VitalSync, ${name}!`);
  addAuditLog(user.id, 'REGISTER', 'user', `New ${role} registered`, req.ip || '');

  if (role === 'doctor') {
    // Notify admins about new doctor pending verification
    const admins = db.users.filter(u => u.role === 'admin');
    admins.forEach(admin => {
      addNotification(admin.id, 'verification', `New doctor registration pending: ${name} (${specialty})`);
    });

    // Don't issue token yet — doctor must be verified first
    return res.status(201).json({
      message: 'Doctor account created successfully. Your account is pending admin verification. You will receive an email once approved.',
      requiresVerification: true,
    });
  }

  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '24h' });
  const { password: _pw, twoFactorSecret: _s, emailOtp: _o, emailOtpExpiry: _e, ...safe } = user as any;
  res.status(201).json({ token, user: safe });
});

// ── LOGIN ─────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Flow:
//   Patient: email + password → token
//   Doctor:  email + password → sends OTP email → frontend enters OTP → token
router.post('/login', async (req: Request, res: Response) => {
  const { email, password, otp } = req.body;

  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const user = db.users.find(u => u.email === email);
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // ── Doctor checks ─────────────────────────────────────────────────────────
  if (user.role === 'doctor') {
    // Block unverified doctors
    if (!user.isVerified || user.verificationStatus !== 'approved') {
      return res.status(403).json({
        error: 'UNVERIFIED_DOCTOR',
        message: user.verificationStatus === 'rejected'
          ? 'Your account verification was rejected. Please contact support.'
          : 'Your doctor account is pending verification. You will be notified by email once approved.',
        verificationStatus: user.verificationStatus,
      });
    }

    // 2FA via email OTP
    if (!otp) {
      // First step — password correct, send OTP
      const code = generateOtp();
      const expiry = Date.now() + 10 * 60 * 1000; // 10 minutes
      user.emailOtp = code;
      user.emailOtpExpiry = expiry;

      const sent = await sendOtpEmail(user.email, code, user.name);
      if (!sent) return res.status(500).json({ error: 'Failed to send verification email. Please try again.' });

      addAuditLog(user.id, 'OTP_SENT', 'auth', 'Email OTP sent for 2FA', req.ip || '');
      return res.status(200).json({ requires2FA: true, message: 'Verification code sent to your email.' });
    }

    // Second step — verify OTP
    if (!user.emailOtp || !user.emailOtpExpiry) {
      return res.status(400).json({ error: 'No active OTP. Please start login again.' });
    }
    if (Date.now() > user.emailOtpExpiry) {
      user.emailOtp = undefined;
      user.emailOtpExpiry = undefined;
      return res.status(401).json({ error: 'Verification code expired. Please login again.' });
    }
    if (otp !== user.emailOtp) {
      return res.status(401).json({ error: 'Invalid verification code.' });
    }

    // Clear OTP after successful use
    user.emailOtp = undefined;
    user.emailOtpExpiry = undefined;
  }

  addAuditLog(user.id, 'LOGIN', 'auth', 'Successful login', req.ip || '');
  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '24h' });
  const { password: _pw, twoFactorSecret: _s, emailOtp: _o, emailOtpExpiry: _e, ...safe } = user;
  res.json({ token, user: safe });
});

// ── RESEND OTP ────────────────────────────────────────────────────────────────
router.post('/resend-otp', async (req: Request, res: Response) => {
  const { email } = req.body;
  const user = db.users.find(u => u.email === email && u.role === 'doctor');
  if (!user) return res.status(404).json({ error: 'Doctor not found' });

  const code = generateOtp();
  user.emailOtp = code;
  user.emailOtpExpiry = Date.now() + 10 * 60 * 1000;

  await sendOtpEmail(user.email, code, user.name);
  res.json({ message: 'New verification code sent.' });
});

// ── ME ────────────────────────────────────────────────────────────────────────
router.get('/me', authMiddleware, (req: AuthRequest, res: Response) => {
  const user = db.users.find(u => u.id === req.user!.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  const { password: _pw, twoFactorSecret: _s, emailOtp: _o, emailOtpExpiry: _e, ...safe } = user;
  res.json(safe);
});

// ── UPDATE PROFILE ────────────────────────────────────────────────────────────
router.put('/profile', authMiddleware, (req: AuthRequest, res: Response) => {
  const idx = db.users.findIndex(u => u.id === req.user!.id);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  const { name, phone, specialty } = req.body;
  if (name) db.users[idx].name = name;
  if (phone) db.users[idx].phone = phone;
  if (specialty && db.users[idx].role === 'doctor') db.users[idx].specialty = specialty;
  const { password: _pw, twoFactorSecret: _s, emailOtp: _o, emailOtpExpiry: _e, ...safe } = db.users[idx];
  res.json(safe);
});

// ── PROFILE PHOTO ─────────────────────────────────────────────────────────────
router.post('/profile/photo', authMiddleware, uploadPhoto.single('photo'), (req: AuthRequest, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const idx = db.users.findIndex(u => u.id === req.user!.id);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  db.users[idx].photoUrl = `/uploads/profiles/${req.file.filename}`;
  res.json({ photoUrl: db.users[idx].photoUrl });
});

// ── DOCTOR VERIFICATION DOC UPLOAD ────────────────────────────────────────────
// POST /api/auth/verification/upload
router.post('/verification/upload', authMiddleware, uploadDoc.single('document'), (req: AuthRequest, res: Response) => {
  const user = db.users.find(u => u.id === req.user!.id);
  if (!user || user.role !== 'doctor') return res.status(403).json({ error: 'Doctors only' });
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  user.verificationDocUrl = `/uploads/verification/${req.file.filename}`;
  user.verificationStatus = 'pending';
  addAuditLog(user.id, 'UPLOAD_VERIFICATION_DOC', 'verification', 'Doctor uploaded verification document', req.ip || '');
  res.json({ message: 'Document uploaded. Awaiting admin review.', verificationDocUrl: user.verificationDocUrl });
});

// ── AUDIT LOG ─────────────────────────────────────────────────────────────────
router.get('/audit-log', authMiddleware, (req: AuthRequest, res: Response) => {
  const logs = db.auditLogs.filter(l => l.userId === req.user!.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 50);
  res.json(logs);
});

export default router;
