import nodemailer from 'nodemailer';

const isDemoMode = !process.env.EMAIL_USER || process.env.EMAIL_USER === 'your@gmail.com';

// Create transporter — supports Gmail, SendGrid, or any SMTP
const transporter = isDemoMode ? null : nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // Gmail: use App Password, not your real password
  },
});

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOtpEmail(to: string, otp: string, name: string): Promise<boolean> {
  if (isDemoMode) {
    console.log('\n📧 [Email OTP DEMO MODE]');
    console.log(`   To:   ${to}`);
    console.log(`   Name: ${name}`);
    console.log(`   OTP:  ${otp}  ← use this to log in`);
    console.log('   ℹ️  Set EMAIL_USER and EMAIL_PASS in .env for real emails\n');
    return true;
  }

  try {
    await transporter!.sendMail({
      from: `"VitalSync Health" <${process.env.EMAIL_USER}>`,
      to,
      subject: '🔐 VitalSync — Your Login Verification Code',
      html: `
        <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px;">
          <div style="background: linear-gradient(135deg, #0369A1, #0EA5E9); padding: 28px; border-radius: 16px; text-align: center; margin-bottom: 24px;">
            <p style="color: rgba(255,255,255,0.8); font-size: 14px; margin: 0 0 8px;">⚕️ VitalSync Health Platform</p>
            <h1 style="color: #fff; font-size: 26px; margin: 0;">Login Verification</h1>
          </div>

          <p style="color: #475569; font-size: 15px; line-height: 1.6;">Hello <strong style="color: #0F172A;">${name}</strong>,</p>
          <p style="color: #475569; font-size: 14px; line-height: 1.6;">Use the code below to complete your login. This code expires in <strong>10 minutes</strong>.</p>

          <div style="background: #EFF6FF; border: 2px solid #0EA5E9; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
            <p style="color: #64748B; font-size: 12px; margin: 0 0 8px; letter-spacing: 2px; text-transform: uppercase;">Your Verification Code</p>
            <p style="color: #0369A1; font-size: 40px; font-weight: 800; letter-spacing: 10px; margin: 0;">${otp}</p>
          </div>

          <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 12px 16px; border-radius: 4px; margin-bottom: 24px;">
            <p style="color: #991B1B; font-size: 13px; margin: 0;">⚠️ Never share this code. VitalSync will never ask for it.</p>
          </div>

          <p style="color: #94A3B8; font-size: 12px; text-align: center;">If you didn't request this, you can safely ignore this email.</p>
          <p style="color: #94A3B8; font-size: 12px; text-align: center;">— VitalSync Health Platform</p>
        </div>
      `,
    });
    return true;
  } catch (err: any) {
    console.error('Email send error:', err.message);
    return false;
  }
}

export async function sendVerificationStatusEmail(to: string, name: string, status: 'approved' | 'rejected', notes?: string): Promise<void> {
  if (isDemoMode) {
    console.log(`\n📧 [Email DEMO] Verification ${status} sent to ${to}\n`);
    return;
  }

  const isApproved = status === 'approved';
  await transporter!.sendMail({
    from: `"VitalSync Health" <${process.env.EMAIL_USER}>`,
    to,
    subject: `VitalSync — Doctor Account ${isApproved ? 'Approved ✅' : 'Requires Attention ⚠️'}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px;">
        <div style="background: linear-gradient(135deg, #0369A1, #0EA5E9); padding: 28px; border-radius: 16px; text-align: center; margin-bottom: 24px;">
          <h1 style="color: #fff; font-size: 22px; margin: 0;">VitalSync Health</h1>
        </div>
        <h2 style="color: ${isApproved ? '#059669' : '#DC2626'};">${isApproved ? '✅ Your account has been approved!' : '⚠️ Verification update'}</h2>
        <p style="color: #475569;">Hello Dr. ${name},</p>
        <p style="color: #475569;">${isApproved
          ? 'Your doctor account on VitalSync has been verified and approved. You now have full access to all doctor features.'
          : 'There was an issue with your doctor account verification.'
        }</p>
        ${notes ? `<div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px;"><p style="color: #475569; margin: 0;"><strong>Note:</strong> ${notes}</p></div>` : ''}
        <p style="color: #475569; margin-top: 20px;">Log in to VitalSync to ${isApproved ? 'get started' : 'contact support'}.</p>
        <p style="color: #94A3B8; font-size: 12px; margin-top: 24px;">— VitalSync Health Platform</p>
      </div>
    `,
  });
}
