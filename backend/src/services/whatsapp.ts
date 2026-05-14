import twilio from 'twilio';

const sid   = process.env.TWILIO_ACCOUNT_SID || '';
const token = process.env.TWILIO_AUTH_TOKEN  || '';
const from  = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
const demo  = !sid.startsWith('AC') || sid.includes('xxx');
const client = demo ? null : twilio(sid, token);

// All messages are automated bot replies — no human chat
async function sendBot(to: string, body: string) {
  if (demo) {
    console.log(`\n🤖 [WhatsApp Bot DEMO]\n   To: whatsapp:${to}\n   ${body.replace(/\n/g, ' ').slice(0, 120)}...\n`);
    return { success: true, demo: true };
  }
  try {
    const msg = await client!.messages.create({ from, to: `whatsapp:${to}`, body });
    return { success: true, sid: msg.sid };
  } catch (e: any) {
    console.error('Twilio error:', e.message);
    return { success: false };
  }
}

export const WA = {
  // ── Appointment Notifications ─────────────────────────────────────────────
  appointment: (phone: string, docName: string, date: string, time: string) =>
    sendBot(phone, `🏥 *VitalSync Bot*\n\nAppointment confirmed with *${docName}*\n📅 ${date}  ⏰ ${time}\n\nArrive 10 mins early. Need to reschedule? Log in to VitalSync.\n\n_— VitalSync Automated Reminder_`),

  appointmentCancelled: (phone: string, docName: string, date: string) =>
    sendBot(phone, `📅 *VitalSync Bot*\n\nYour appointment with *${docName}* on *${date}* has been cancelled.\n\nPlease log in to VitalSync to book a new slot.\n\n_— VitalSync Automated Notification_`),

  appointmentReminder: (phone: string, docName: string, date: string, time: string) =>
    sendBot(phone, `⏰ *VitalSync Reminder Bot*\n\nFriendly reminder: You have an appointment *tomorrow*!\n\n👨‍⚕️ ${docName}\n📅 ${date}  🕐 ${time}\n\nSee you soon! Log in to VitalSync for details.\n\n_— VitalSync Automated Reminder_`),

  // ── Medication Notifications ──────────────────────────────────────────────
  medication: (phone: string, medName: string, dosage: string) =>
    sendBot(phone, `💊 *VitalSync Med Bot*\n\nTime to take your medication:\n*${medName} — ${dosage}*\n\nStay consistent — great health starts with great habits! ✅\n\n_— VitalSync Automated Reminder_`),

  refill: (phone: string, medName: string, supply: number) =>
    sendBot(phone, `⚠️ *VitalSync Refill Bot*\n\nYour supply of *${medName}* is running low.\n📦 Only *${supply} doses* remaining.\n\nContact your pharmacy or doctor soon to avoid missing doses.\n\n_— VitalSync Automated Alert_`),

  // ── Doctor Notifications ──────────────────────────────────────────────────
  visitNote: (phone: string, docName: string) =>
    sendBot(phone, `📋 *VitalSync Bot*\n\n*${docName}* has added a visit note to your health record.\n\nLog in to VitalSync to view your full health summary and recommendations.\n\n_— VitalSync Automated Notification_`),

  labAnnotated: (phone: string, docName: string, title: string) =>
    sendBot(phone, `🔬 *VitalSync Lab Bot*\n\n*${docName}* has reviewed and annotated your lab result:\n📄 "${title}"\n\nLog in to VitalSync to read the full annotation.\n\n_— VitalSync Automated Notification_`),

  // ── Weekly Summary ────────────────────────────────────────────────────────
  weeklySummary: (phone: string, name: string, taken: number, total: number, upcomingAppts: number) =>
    sendBot(phone, `📊 *VitalSync Weekly Bot*\n\nHello ${name}! Here's your weekly health summary:\n\n💊 Medications: ${taken}/${total} taken\n📅 Upcoming appointments: ${upcomingAppts}\n\n${taken === total ? '🌟 Perfect week — keep it up!' : '💪 Keep going — consistency is key!'}\n\n_— VitalSync Automated Weekly Report_`),

  // ── Account Notifications ─────────────────────────────────────────────────
  doctorVerified: (phone: string, name: string) =>
    sendBot(phone, `✅ *VitalSync Bot*\n\nCongratulations, *${name}*!\n\nYour doctor account has been verified and approved. You now have full access to VitalSync.\n\nLog in to get started.\n\n_— VitalSync Automated Notification_`),

  doctorRejected: (phone: string, name: string) =>
    sendBot(phone, `⚠️ *VitalSync Bot*\n\nHello *${name}*, there was an issue with your doctor account verification.\n\nPlease log in to VitalSync for more details or contact support.\n\n_— VitalSync Automated Notification_`),
};
