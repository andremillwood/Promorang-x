const express = require('express');
const router = express.Router();

const { normalizeEmail } = require('../services/demoEmailRouting');
const { domainToASCII } = require('node:url');

// The shared template expects HTML, not plain text. Escape all caller-owned
// substitutions for their actual HTML/URL context at this public endpoint.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function singleLine(value) {
  return String(value || '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/gu, ' ').trim();
}

function safeMessage(value) {
  return String(value || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/gu, '').trim();
}

function encodeMailtoPart(value) {
  // Replace only malformed UTF-16 code points, not valid non-ASCII or emoji.
  return encodeURIComponent(value.replace(/[\uD800-\uDFFF]/gu, '\uFFFD'))
    .replace(/[!'()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
}

function contactMailbox(value) {
  if (typeof value !== 'string' || /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(value)) return null;
  const email = normalizeEmail(value);
  if (!email || email.length > 254) return null;
  const [local, domain] = email.split('@');
  // Accept a single bare dot-atom mailbox; preserve legitimate +, apostrophe
  // and other address punctuation, never a display name or address list.
  if (!local || local.length > 64 || !/^[\p{L}\p{M}\p{N}!#$%&'*+\-/=?^_`{|}~.]+$/u.test(local) ||
      local.startsWith('.') || local.endsWith('.') || local.includes('..')) return null;
  if (!domain || /[\s%/:?#\[\]\\<>"(),;@]/u.test(domain)) return null;
  const asciiDomain = domainToASCII(domain);
  if (!asciiDomain || asciiDomain.length > 253 ||
      !asciiDomain.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return null;
  return email;
}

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
  const firstName = singleLine(req.body?.first_name || req.body?.firstName);
  const lastName = singleLine(req.body?.last_name || req.body?.lastName);
  const email = contactMailbox(req.body?.email);
  const subject = singleLine(req.body?.subject);
  const message = safeMessage(req.body?.message);
  const topic = singleLine(req.body?.topic || 'general');

  if (!firstName || !email || !subject || !message) {
    return res.status(400).json({
      success: false,
      error: 'First name, valid email, subject, and message are required',
    });
  }

  // Shared Resend implements development-only mock delivery when unconfigured.
  // Public contact must never report that simulated result as a submission.
  if (!process.env.RESEND_API_KEY?.trim()) {
    return res.status(503).json({ success: false, error: 'Contact service is temporarily unavailable.' });
  }

  const recipient = process.env.SUPPORT_EMAIL || process.env.ADMIN_ALERT_EMAIL || 'andremillwood@gmail.com';
  const name = [firstName, lastName].filter(Boolean).join(' ');
  const [local, domain] = email.split('@');
  const replyLink = `mailto:${encodeMailtoPart(local)}@${encodeMailtoPart(domain)}?subject=${encodeMailtoPart(`Re: ${subject}`)}`;

  try {
    const { sendEmail, getBaseTemplate } = getResendService();
    const html = getBaseTemplate({
      title: 'New Contact Request',
      preheader: escapeHtml(`${name} contacted Promorang about ${subject}`),
      content: `
        <p><strong>${escapeHtml(name)}</strong> submitted a message from the public contact page.</p>
        <div class="info-card">
          <div class="info-card-row">
            <span class="info-card-label">Email</span>
            <span class="info-card-value">${escapeHtml(email)}</span>
          </div>
          <div class="info-card-row">
            <span class="info-card-label">Topic</span>
            <span class="info-card-value">${escapeHtml(topic)}</span>
          </div>
          <div class="info-card-row">
            <span class="info-card-label">Subject</span>
            <span class="info-card-value">${escapeHtml(subject)}</span>
          </div>
        </div>
        <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
      `,
      ctaUrl: escapeHtml(replyLink),
      ctaText: 'Reply by Email',
    });

    const result = await sendEmail({
      to: recipient,
      subject: `Contact: ${subject}`,
      html,
      text: `New contact request\n\nName: ${name}\nEmail: ${email}\nTopic: ${topic}\nSubject: ${subject}\n\n${message}`,
      replyTo: email,
      tags: [{ name: 'type', value: 'contact-request' }],
      // The common email_events writer spreads this metadata after subject.
      // Preserve the actual inbox subject, not in analytics metadata.
      metadata: { subject: 'Public contact request' },
      redactFailureDetails: true,
      requireProviderAcceptance: true,
    });

    if (result?.success !== true || typeof result.messageId !== 'string' ||
        !result.messageId.trim() || result.messageId.startsWith('mock-email-id-')) {
      return res.status(502).json({ success: false, error: 'Could not submit the contact request. Please try again.' });
    }
    // Provider acceptance is not proof of delivery to a recipient's inbox.
    return res.status(200).json({ success: true, result: { success: true, messageId: result.messageId } });
  } catch {
    console.error('[Email API] Contact request could not be submitted.');
    return res.status(500).json({ success: false, error: 'Could not submit the contact request. Please try again.' });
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
