import cron from 'node-cron';
import { db, addNotification } from '../data/database';
import { WA } from './whatsapp';

export function startCronJobs() {
  // Reset daily medication taken status at midnight
  cron.schedule('0 0 * * *', () => {
    console.log('[CRON] Resetting daily medication taken status');
    db.medications.forEach(m => { m.taken = false; });
  });

  // Refill check every morning at 8am
  cron.schedule('0 8 * * *', () => {
    console.log('[CRON] Checking medication refills');
    db.medications.forEach(async m => {
      if (m.supply !== undefined && m.refillAt !== undefined && m.supply <= m.refillAt) {
        const user = db.users.find(u => u.id === m.patientId);
        if (user) {
          addNotification(m.patientId, 'refill', `⚠️ ${m.name} is running low — only ${m.supply} doses left. Please refill soon.`);
          if (user.phone) await WA.refill(user.phone, m.name, m.supply);
        }
      }
    });
  });

  // Weekly summary every Monday at 9am
  cron.schedule('0 9 * * 1', () => {
    console.log('[CRON] Sending weekly summaries');
    db.users.filter(u => u.role === 'patient').forEach(async patient => {
      const meds     = db.medications.filter(m => m.patientId === patient.id);
      const taken    = meds.filter(m => m.taken).length;
      const upcoming = db.appointments.filter(a => {
        const d = new Date(a.date); const now = new Date(); const week = new Date();
        week.setDate(week.getDate() + 7);
        return a.patientId === patient.id && d >= now && d <= week && a.status !== 'cancelled';
      }).length;
      addNotification(patient.id, 'system', `📊 Weekly: ${taken}/${meds.length} meds taken. ${upcoming} upcoming appointments.`);
      if (patient.phone) await WA.weeklySummary(patient.phone, patient.name.split(' ')[0], taken, meds.length, upcoming);
    });
  });

  // Appointment reminders — daily at 7am for tomorrow's appointments
  cron.schedule('0 7 * * *', () => {
    console.log('[CRON] Sending appointment reminders');
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    db.appointments.filter(a => a.date === tomorrowStr && a.status === 'confirmed').forEach(async appt => {
      const patient = db.users.find(u => u.id === appt.patientId);
      const doctor  = db.users.find(u => u.id === appt.doctorId);
      if (patient && doctor) {
        addNotification(appt.patientId, 'appt', `Reminder: Appointment tomorrow at ${appt.time} with ${doctor.name}`);
        if (patient.phone) await WA.appointmentReminder(patient.phone, doctor.name, appt.date, appt.time);
      }
    });
  });

  console.log('✅ Cron jobs started');
}
