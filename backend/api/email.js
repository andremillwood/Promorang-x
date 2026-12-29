const express = require('express');
const router = express.Router();

const { normalizeEmail } = require('../services/demoEmailRouting');

function getResendService() {
  return require('../services/resendService');
}

// Legacy client-triggered welcome sends cannot establish confirmed account ownership.
// Hold only this entry point until a server-owned, idempotent lifecycle delivery is verified.
router.post('/welcome', (_req, res) => res.status(503).json({
  success: false,
  code: 'LEGACY_WELCOME_EMAIL_HOLD',
  error: 'Welcome email is temporarily unavailable.',
}));

router.post('/contact', async (req, res) => {
  const firstName = String(req.body?.first_name || req.body?.firstName || '').trim();
  const lastName = String(req.body?.last_name || req.body?.lastName || '').trim();
  const email = normalizeEmail(req.body?.email);
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();
  const topic = String(req.body?.topic || 'general').trim();

  if (!firstName || !email || !subject || !message) {
    return res.status(400).json({
      success: false,
      error: 'First name, valid email, subject, and message are required',
    });
  }

  const recipient = process.env.SUPPORT_EMAIL || process.env.ADMIN_ALERT_EMAIL || 'andremillwood@gmail.com';
  const name = [firstName, lastName].filter(Boolean).join(' ');

  try {
    const { sendEmail, getBaseTemplate } = getResendService();
    const html = getBaseTemplate({
      title: 'New Contact Request',
      preheader: `${name} contacted Promorang about ${subject}`,
      content: `
        <p><strong>${name}</strong> submitted a message from the public contact page.</p>
        <div class="info-card">
          <div class="info-card-row">
            <span class="info-card-label">Email</span>
            <span class="info-card-value">${email}</span>
          </div>
          <div class="info-card-row">
            <span class="info-card-label">Topic</span>
            <span class="info-card-value">${topic}</span>
          </div>
          <div class="info-card-row">
            <span class="info-card-label">Subject</span>
            <span class="info-card-value">${subject}</span>
          </div>
        </div>
        <p style="white-space: pre-wrap;">${message}</p>
      `,
      ctaUrl: `mailto:${email}?subject=Re:%20${encodeURIComponent(subject)}`,
      ctaText: 'Reply by Email',
    });

    const result = await sendEmail({
      to: recipient,
      subject: `Contact: ${subject}`,
      html,
      text: `New contact request\n\nName: ${name}\nEmail: ${email}\nTopic: ${topic}\nSubject: ${subject}\n\n${message}`,
      replyTo: email,
      tags: [{ name: 'type', value: 'contact-request' }],
    });

    return res.status(result.success ? 200 : 500).json({
      success: result.success,
      result,
    });
  } catch (error) {
    console.error('[Email API] Failed to send contact request:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// GET previews are inert so a mailbox link scanner cannot unsubscribe a member.
router.get('/music/unsubscribe/:token', (_req,res) => {
  res.set('Cache-Control','no-store').set('Referrer-Policy','no-referrer').type('html')
    .send('<meta name="viewport" content="width=device-width"><h1>PROMORANG Music</h1><form method="post"><button>Stop Music emails / Cancelar correos / Cancelar emails</button></form>');
});
router.post('/music/unsubscribe/:token',async (req,res) => {
  res.set('Cache-Control','no-store');
  try {
    if(await require('../services/musicMail').stop(require('../lib/supabase').supabase,req.params.token))
      return res.type('text').send('Music emails stopped. / Correos cancelados. / Emails cancelados.');
  } catch { /* Never log opt-out tokens. */ }
  return res.status(503).type('text').send('Could not update preferences. Please try again.');
});

module.exports = router;
