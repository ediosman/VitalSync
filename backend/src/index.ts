import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { seedDatabase } from './data/database';
import { startCronJobs } from './services/cron';
import authRoutes    from './routes/auth';
import patientRoutes from './routes/patient';
import doctorRoutes  from './routes/doctor';
import adminRoutes   from './routes/admin';

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 8080;

app.use(cors({ origin: /^http:\/\/localhost:\d+$/, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

app.use('/api/auth',    authRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/doctor',  doctorRoutes);
app.use('/api/admin',   adminRoutes);
app.get('/api/health',  (_req, res) => res.json({ status: 'ok', service: 'VitalSync v3', time: new Date().toISOString() }));
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

seedDatabase();
startCronJobs();

app.listen(PORT, () => {
  console.log('\n🏥 VitalSync v3 Backend');
  console.log(`   ➜  http://localhost:${PORT}`);
  console.log('\n📋 Demo Accounts (password: pass)');
  console.log('   elena@vitalsync.health    — Patient');
  console.log('   marcus@vitalsync.health   — Patient');
  console.log('   doctor@vitalsync.health   — Doctor (verified, 2FA on)');
  console.log('   doctor2@vitalsync.health  — Doctor (verified, no 2FA)');
  console.log('   pending@vitalsync.health  — Doctor (pending verification)');
  console.log('   admin@vitalsync.health    — Admin (password: admin123)');
  console.log('\n🔑 Doctor Invite Codes:');
  console.log('   VITALSYNC-DOC-2024');
  console.log('   VS-MEDICAL-STAFF');
  console.log('   DOCTOR-ACCESS-9X7K\n');
});
