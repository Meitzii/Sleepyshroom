import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { readLocalStoreRaw, writeLocalStoreRaw, isServerlessReadOnlyEnv } from './shop-data.js';

export const STORE_CONTACT_EMAIL = 'shop.sleepyshroom@gmail.com';
export const CUSTOMER_SUPPORT_EMAIL = STORE_CONTACT_EMAIL;
export const DEFAULT_ADMIN_NOTIFICATION_EMAILS = [
  'shop.sleepyshroom@gmail.com',
  'angelmusniosida376@gmail.com',
];

function cleanEnv(value) {
  const trimmed = String(value || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmailAddress(raw) {
  const email = String(raw || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function addEmailsFromInput(targetSet, rawInput) {
  if (!rawInput) return;
  const list = Array.isArray(rawInput)
    ? rawInput
    : String(rawInput).split(/[,;\s]+/);
  for (const item of list) {
    const clean = String(item || '').trim().toLowerCase();
    if (isValidEmailAddress(clean)) {
      targetSet.add(clean);
    }
  }
}

export async function resolveAdminNotificationRecipients({
  settings = null,
  supaConfig = null,
} = {}) {
  const recipients = new Set();
  const localRaw = readLocalStoreRaw();
  const effectiveSettings =
    settings && typeof settings === 'object'
      ? settings
      : localRaw?.settings && typeof localRaw.settings === 'object'
        ? localRaw.settings
        : {};

  for (const baseEmail of DEFAULT_ADMIN_NOTIFICATION_EMAILS) {
    addEmailsFromInput(recipients, baseEmail);
  }
  addEmailsFromInput(recipients, effectiveSettings.contactEmail);
  addEmailsFromInput(recipients, effectiveSettings.adminNotificationEmails);
  addEmailsFromInput(recipients, process.env.ADMIN_NOTIFICATION_EMAILS);

  const localUsers = Array.isArray(localRaw?.users) ? localRaw.users : [];
  for (const user of localUsers) {
    if ((user?.isAdmin || user?.role === 'admin') && user?.email) {
      addEmailsFromInput(recipients, user.email);
    }
  }

  const supa =
    supaConfig && supaConfig.supabaseUrl && supaConfig.serviceRoleKey
      ? supaConfig
      : resolveSupabaseEmailLogConfig();

  if (supa.configured && supa.serviceRoleKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(
        `${supa.supabaseUrl}/rest/v1/profiles?role=eq.admin&select=email`,
        {
          headers: {
            apikey: supa.serviceRoleKey,
            Authorization: `Bearer ${supa.serviceRoleKey}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const rows = await res.json().catch(() => []);
        if (Array.isArray(rows)) {
          for (const row of rows) {
            addEmailsFromInput(recipients, row?.email);
          }
        }
      }
    } catch {
      // Ignore profile lookup failures; default & configured admin emails remain included
    }
  }

  return Array.from(recipients);
}

function resolveSupabaseEmailLogConfig() {
  const urlCandidates = [
    process.env.SUPABASE_URL,
    process.env.VITE_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ];
  const serviceCandidates = [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
  ];

  let supabaseUrl = '';
  for (const val of urlCandidates) {
    const clean = cleanEnv(val).replace(/\/+$/, '');
    if (clean && !clean.includes('your-project-ref') && !clean.startsWith('MY_')) {
      supabaseUrl = clean;
      break;
    }
  }

  let serviceRoleKey = '';
  for (const val of serviceCandidates) {
    const clean = cleanEnv(val);
    if (clean && !clean.includes('your-supabase-') && !clean.startsWith('MY_')) {
      serviceRoleKey = clean;
      break;
    }
  }

  return {
    configured: Boolean(supabaseUrl && serviceRoleKey),
    supabaseUrl,
    serviceRoleKey,
  };
}

export function getEmailProviderConfig() {
  const resendApiKey = cleanEnv(process.env.RESEND_API_KEY);
  const resendFrom = cleanEnv(process.env.RESEND_FROM_EMAIL) || cleanEnv(process.env.CONTACT_FROM_EMAIL);

  if (resendApiKey && !resendApiKey.includes('your-') && !resendApiKey.startsWith('MY_')) {
    return {
      configured: true,
      provider: 'resend',
      resendApiKey,
      fromEmail: resendFrom || 'Cheumeitzii Studio <onboarding@resend.dev>',
      usingSandboxSender: !resendFrom,
    };
  }

  const gmailPass = cleanEnv(process.env.GMAIL_APP_PASSWORD);
  const gmailUser = cleanEnv(process.env.GMAIL_USER) || STORE_CONTACT_EMAIL;

  const smtpHost = cleanEnv(process.env.SMTP_HOST) || (gmailPass ? 'smtp.gmail.com' : '');
  const smtpPortRaw = cleanEnv(process.env.SMTP_PORT) || (smtpHost === 'smtp.gmail.com' ? '465' : '587');
  const smtpPort = Number(smtpPortRaw) || 465;
  const smtpSecureRaw = cleanEnv(process.env.SMTP_SECURE);
  const smtpSecure = smtpSecureRaw ? smtpSecureRaw === 'true' : smtpPort === 465;
  const smtpUser = cleanEnv(process.env.SMTP_USER) || (gmailPass ? gmailUser : '');
  const smtpPass = cleanEnv(process.env.SMTP_PASS) || gmailPass;
  const smtpFrom =
    cleanEnv(process.env.SMTP_FROM_EMAIL) ||
    cleanEnv(process.env.CONTACT_FROM_EMAIL) ||
    (smtpUser ? `Cheumeitzii <${smtpUser}>` : '');

  if (smtpHost && smtpUser && smtpPass) {
    return {
      configured: true,
      provider: 'smtp',
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass,
      fromEmail: smtpFrom || smtpUser,
    };
  }

  return {
    configured: false,
    provider: null,
    fromEmail: '',
  };
}

export async function recordEmailLog(entry) {
  const logEntry = {
    id: crypto.randomUUID(),
    emailType: String(entry.emailType || 'transactional'),
    recipientEmail: String(entry.recipientEmail || ''),
    orderId: entry.orderId || null,
    orderNumber: entry.orderNumber || null,
    subject: String(entry.subject || ''),
    provider: String(entry.provider || 'unconfigured'),
    providerMessageId: entry.providerMessageId || null,
    status: entry.status === 'sent' || entry.status === 'skipped' ? entry.status : 'failed',
    errorMessage: entry.errorMessage ? String(entry.errorMessage).slice(0, 1000) : null,
    attemptedAt: entry.attemptedAt || new Date().toISOString(),
    deliveredAt: entry.status === 'sent' ? (entry.deliveredAt || new Date().toISOString()) : null,
  };

  if (!isServerlessReadOnlyEnv()) {
    try {
      const store = readLocalStoreRaw();
      if (store && typeof store === 'object') {
        if (!Array.isArray(store.emailLogs)) store.emailLogs = [];
        store.emailLogs.unshift(logEntry);
        if (store.emailLogs.length > 500) {
          store.emailLogs = store.emailLogs.slice(0, 500);
        }
        writeLocalStoreRaw(store);
      }
    } catch {
      // Ignore local file write failures
    }
  }

  const supa = resolveSupabaseEmailLogConfig();
  if (supa.configured) {
    try {
      await fetch(`${supa.supabaseUrl}/rest/v1/email_logs`, {
        method: 'POST',
        headers: {
          apikey: supa.serviceRoleKey,
          Authorization: `Bearer ${supa.serviceRoleKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          id: logEntry.id,
          email_type: logEntry.emailType,
          recipient_email: logEntry.recipientEmail,
          order_id: logEntry.orderId,
          order_number: logEntry.orderNumber,
          subject: logEntry.subject,
          provider: logEntry.provider,
          provider_message_id: logEntry.providerMessageId,
          status: logEntry.status,
          error_message: logEntry.errorMessage,
          attempted_at: logEntry.attemptedAt,
          delivered_at: logEntry.deliveredAt,
        }),
      });
    } catch {
      // Table may not exist yet before migration is run
    }
  }

  return logEntry;
}

export async function listEmailLogs({ limit = 100 } = {}) {
  const supa = resolveSupabaseEmailLogConfig();
  if (supa.configured) {
    try {
      const res = await fetch(
        `${supa.supabaseUrl}/rest/v1/email_logs?select=*&order=attempted_at.desc&limit=${Number(limit) || 100}`,
        {
          headers: {
            apikey: supa.serviceRoleKey,
            Authorization: `Bearer ${supa.serviceRoleKey}`,
            Accept: 'application/json',
          },
        }
      );
      if (res.ok) {
        const rows = await res.json().catch(() => []);
        if (Array.isArray(rows)) {
          return rows.map((r) => ({
            id: r.id,
            emailType: r.email_type,
            recipientEmail: r.recipient_email,
            orderId: r.order_id,
            orderNumber: r.order_number,
            subject: r.subject,
            provider: r.provider,
            providerMessageId: r.provider_message_id,
            status: r.status,
            errorMessage: r.error_message,
            attemptedAt: r.attempted_at,
            deliveredAt: r.delivered_at,
          }));
        }
      }
    } catch {
      // Fall back to local logs
    }
  }

  const store = readLocalStoreRaw();
  const localLogs = Array.isArray(store?.emailLogs) ? store.emailLogs : [];
  return localLogs.slice(0, limit);
}

export async function hasOrderConfirmationBeenSent(order) {
  if (!order) return false;
  if (order.confirmationEmailSentAt) return true;

  const store = readLocalStoreRaw();
  const localLogs = Array.isArray(store?.emailLogs) ? store.emailLogs : [];
  if (
    localLogs.some(
      (log) =>
        log.emailType === 'order_confirmation_customer' &&
        log.status === 'sent' &&
        ((order.id && log.orderId === order.id) ||
          (order.orderNumber && log.orderNumber === order.orderNumber))
    )
  ) {
    return true;
  }

  const supa = resolveSupabaseEmailLogConfig();
  if (supa.configured && order.id) {
    try {
      const res = await fetch(
        `${supa.supabaseUrl}/rest/v1/email_logs?order_id=eq.${encodeURIComponent(order.id)}&email_type=eq.order_confirmation_customer&status=eq.sent&select=id&limit=1`,
        {
          headers: {
            apikey: supa.serviceRoleKey,
            Authorization: `Bearer ${supa.serviceRoleKey}`,
            Accept: 'application/json',
          },
        }
      );
      if (res.ok) {
        const rows = await res.json().catch(() => []);
        if (Array.isArray(rows) && rows.length > 0) return true;
      }
    } catch {
      // Ignore if table not created yet
    }
  }

  return false;
}

export async function sendEmailViaProvider({ to, subject, text, html, replyTo }) {
  const cfg = getEmailProviderConfig();

  if (!cfg.configured) {
    return {
      delivered: false,
      provider: null,
      error:
        'Server email provider is not configured (set RESEND_API_KEY or GMAIL_APP_PASSWORD / SMTP credentials).',
    };
  }

  if (cfg.provider === 'resend') {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.fromEmail,
          to: Array.isArray(to) ? to : [to],
          reply_to: replyTo || undefined,
          subject,
          text,
          html,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.id) {
        const rawErr =
          payload?.message || payload?.error?.message || `Resend returned HTTP ${response.status}.`;
        const sandboxHint =
          cfg.usingSandboxSender &&
          (response.status === 403 || /domain|verify|testing emails|recipient/i.test(rawErr))
            ? ' Set RESEND_FROM_EMAIL to a verified domain sender in Resend to deliver to external recipients.'
            : '';
        return {
          delivered: false,
          provider: 'resend',
          error: `${rawErr}${sandboxHint}`,
        };
      }

      return {
        delivered: true,
        provider: 'resend',
        messageId: String(payload.id),
      };
    } catch (err) {
      return {
        delivered: false,
        provider: 'resend',
        error: err?.message || 'Network error calling Resend email API.',
      };
    }
  }

  // Nodemailer SMTP transport
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpSecure,
      auth: {
        user: cfg.smtpUser,
        pass: cfg.smtpPass,
      },
    });

    const info = await transporter.sendMail({
      from: cfg.fromEmail,
      to,
      replyTo: replyTo || undefined,
      subject,
      text,
      html,
    });

    const accepted = Array.isArray(info?.accepted) ? info.accepted.length > 0 : false;
    if (!accepted || !info?.messageId) {
      return {
        delivered: false,
        provider: 'smtp',
        error: 'SMTP server did not accept the message.',
      };
    }

    return {
      delivered: true,
      provider: 'smtp',
      messageId: String(info.messageId),
    };
  } catch (err) {
    return {
      delivered: false,
      provider: 'smtp',
      error: err?.message || 'SMTP delivery failed.',
    };
  }
}

export async function sendEmailToAllAdmins({
  emailType = 'admin_notification',
  subject,
  text,
  html,
  replyTo,
  orderId = null,
  orderNumber = null,
  settings = null,
  supaConfig = null,
  recipients: explicitRecipients = null,
}) {
  const recipients =
    Array.isArray(explicitRecipients) && explicitRecipients.length > 0
      ? explicitRecipients
      : await resolveAdminNotificationRecipients({ settings, supaConfig });

  const deliveredRecipients = [];
  const failedRecipients = [];
  const errors = [];
  let firstMessageId = null;
  let lastProvider = null;

  for (const adminEmail of recipients) {
    let result;
    try {
      result = await sendEmailViaProvider({
        to: adminEmail,
        replyTo,
        subject,
        text,
        html,
      });
    } catch (err) {
      result = {
        delivered: false,
        provider: null,
        error: err?.message || 'Unexpected email delivery error.',
      };
    }

    if (result.provider) lastProvider = result.provider;
    if (result.delivered) {
      deliveredRecipients.push(adminEmail);
      if (!firstMessageId && result.messageId) {
        firstMessageId = result.messageId;
      }
    } else {
      failedRecipients.push({ email: adminEmail, error: result.error || 'Delivery failed.' });
      if (result.error) errors.push(`${adminEmail}: ${result.error}`);
    }

    await recordEmailLog({
      emailType,
      recipientEmail: adminEmail,
      orderId,
      orderNumber,
      subject,
      provider: result.provider || 'unconfigured',
      providerMessageId: result.messageId || null,
      status: result.delivered ? 'sent' : 'failed',
      errorMessage: result.error || null,
    });
  }

  return {
    delivered: deliveredRecipients.length > 0,
    allDelivered: recipients.length > 0 && deliveredRecipients.length === recipients.length,
    deliveredCount: deliveredRecipients.length,
    totalRecipients: recipients.length,
    recipients,
    deliveredRecipients,
    failedRecipients,
    provider: lastProvider || getEmailProviderConfig().provider || null,
    messageId: firstMessageId,
    error: errors.length > 0 ? errors.join(' | ') : null,
  };
}

export async function sendContactNotificationEmail({
  fullName,
  email,
  subject,
  message,
  createdAt,
  submissionId,
  userId,
  settings = null,
  supaConfig = null,
}) {
  const safeName = escapeHtml(fullName);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');
  const submittedLabel = new Date(createdAt || Date.now()).toUTCString();
  const accountType = userId ? `Signed-in customer (${userId})` : 'Guest visitor';

  const mailSubject = `[Cheumeitzii Support] ${subject} — from ${fullName}`;
  const text = [
    'New Support / Contact Inquiry — Cheumeitzii',
    '----------------------------------------',
    `From: ${fullName} <${email}>`,
    `Account Type: ${accountType}`,
    `Subject: ${subject}`,
    `Submitted: ${submittedLabel}`,
    `Reference ID: ${submissionId}`,
    '',
    'Message:',
    message,
    '',
    '----------------------------------------',
    'Reply directly to this email to respond to the customer, or manage in Admin Dashboard -> Messages.',
  ].join('\n');

  const html = `
  <div style="background:#FFFDFB;padding:24px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#26201F;">
    <div style="max-width:600px;margin:0 auto;background:#FAF5F0;border:1px solid #EAE1DA;border-radius:20px;padding:24px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#B04E45;">
        New Support Inquiry · Cheumeitzii
      </p>
      <h2 style="margin:0 0 16px;font-size:20px;color:#292929;">${safeSubject}</h2>
      <div style="background:#FFFCF7;border:1px solid #EADCC8;border-radius:14px;padding:16px;margin-bottom:16px;font-size:13px;line-height:1.6;">
        <p style="margin:0 0 6px;"><strong>Customer Name:</strong> ${safeName}</p>
        <p style="margin:0 0 6px;"><strong>Email:</strong> <a href="mailto:${safeEmail}" style="color:#A64B3C;">${safeEmail}</a></p>
        <p style="margin:0 0 6px;"><strong>Visitor Type:</strong> ${escapeHtml(accountType)}</p>
        <p style="margin:0;"><strong>Submitted:</strong> ${escapeHtml(submittedLabel)}</p>
      </div>
      <div style="background:#FFFFFF;border:1px solid #EADCC8;border-radius:14px;padding:16px;font-size:14px;line-height:1.65;color:#292929;">
        ${safeMessage}
      </div>
      <p style="margin:16px 0 0;font-size:11px;color:#777777;">
        Reference ID: ${escapeHtml(submissionId)} · Reply directly to respond to ${safeName}, or open Admin Dashboard → Messages.
      </p>
    </div>
  </div>`;

  return await sendEmailToAllAdmins({
    emailType: 'contact_notification',
    subject: mailSubject,
    text,
    html,
    replyTo: email,
    settings,
    supaConfig,
  });
}

export async function sendAdminReplyEmail({
  toEmail,
  toName,
  originalSubject,
  originalMessage,
  originalCreatedAt,
  replySubject,
  replyBody,
}) {
  const safeName = escapeHtml(toName || 'Friend');
  const safeBody = escapeHtml(replyBody).replace(/\n/g, '<br />');
  const subjectLine = replySubject?.trim() || `Re: ${originalSubject}`;
  const quotedDate = originalCreatedAt ? new Date(originalCreatedAt).toUTCString() : null;
  const safeOriginal = originalMessage ? escapeHtml(originalMessage).replace(/\n/g, '<br />') : '';

  const textParts = [
    `Hi ${toName || 'there'},`,
    '',
    replyBody,
    '',
    'With cozy wishes,',
    'Mei ♡ · Cheumeitzii Studio',
    CUSTOMER_SUPPORT_EMAIL,
  ];
  if (originalMessage) {
    textParts.push(
      '',
      '----------------------------------------',
      `Original inquiry${quotedDate ? ` (${quotedDate})` : ''}:`,
      originalSubject ? `Subject: ${originalSubject}` : '',
      originalMessage
    );
  }
  const text = textParts.filter((line, idx) => line !== '' || idx < 6 || idx === 7).join('\n');

  const quotedHtml = safeOriginal
    ? `
      <div style="margin-top:18px;padding-top:14px;border-top:1px solid #EAE1DA;font-size:12px;color:#7A6B66;line-height:1.55;">
        <p style="margin:0 0 6px;font-weight:700;color:#26201F;">
          Original message${quotedDate ? ` (${escapeHtml(quotedDate)})` : ''}:
        </p>
        <blockquote style="margin:0;padding-left:12px;border-left:2px solid #EAE1DA;color:#6E605B;">
          ${safeOriginal}
        </blockquote>
      </div>`
    : '';

  const html = `
  <div style="background:#FFFDFB;padding:24px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#26201F;">
    <div style="max-width:600px;margin:0 auto;background:#FAF5F0;border:1px solid #EAE1DA;border-radius:20px;padding:24px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#B04E45;">
        Cheumeitzii Support
      </p>
      <p style="margin:0 0 14px;font-size:14px;">Hi ${safeName},</p>
      <div style="background:#FFFDFB;border:1px solid #EAE1DA;border-radius:14px;padding:16px;font-size:14px;line-height:1.65;color:#26201F;">
        ${safeBody}
      </div>
      ${quotedHtml}
      <p style="margin:16px 0 0;font-size:12px;color:#7A6B66;">
        With cozy wishes,<br />
        <strong style="color:#26201F;">Mei ♡ · Cheumeitzii Studio</strong> · ${escapeHtml(CUSTOMER_SUPPORT_EMAIL)}
      </p>
    </div>
  </div>`;

  const result = await sendEmailViaProvider({
    to: toEmail,
    replyTo: CUSTOMER_SUPPORT_EMAIL,
    subject: subjectLine,
    text,
    html,
  });

  await recordEmailLog({
    emailType: 'contact_reply',
    recipientEmail: toEmail,
    subject: subjectLine,
    provider: result.provider || 'unconfigured',
    providerMessageId: result.messageId || null,
    status: result.delivered ? 'sent' : 'failed',
    errorMessage: result.error || null,
  });

  return result;
}

export async function sendOrderConfirmationEmails({ order, receiptOrigin = '', forceResend = false }) {
  if (!order || !order.customerEmail) {
    return { customerDelivered: false, storeDelivered: false, skippedDuplicate: false };
  }

  const paidStatus = String(order.paymentStatus || '').toLowerCase();
  if (paidStatus !== 'paid' && paidStatus !== 'completed') {
    return {
      customerDelivered: false,
      storeDelivered: false,
      skippedUnpaid: true,
      errors: ['Order payment is not verified as paid yet.'],
    };
  }

  if (!forceResend) {
    const alreadySent = await hasOrderConfirmationBeenSent(order);
    if (alreadySent) {
      return {
        customerDelivered: false,
        storeDelivered: false,
        skippedDuplicate: true,
      };
    }
  }

  const cleanOrigin = String(receiptOrigin || '').replace(/\/+$/, '');
  const receiptLink = cleanOrigin
    ? `${cleanOrigin}/#confirmation/${encodeURIComponent(order.downloadToken)}`
    : `#confirmation/${encodeURIComponent(order.downloadToken)}`;
  const itemsList = Array.isArray(order.items) ? order.items : [];
  const orderCurrency = String(order.currency || 'USD').toUpperCase();
  const totalLabel =
    orderCurrency === 'PHP'
      ? `₱${Number(order.total || 0).toFixed(2)} PHP`
      : `$${Number(order.total || 0).toFixed(2)} USD`;
  const purchaseDateLabel = new Date(order.paidAt || order.createdAt || Date.now()).toUTCString();
  const paymentRef =
    order.paypalCaptureId || order.paypalOrderId || order.transactionId || order.paymentReference || 'n/a';
  const providerKey = String(order.paymentProvider || 'paypal').toLowerCase();
  const isFreeOrder = providerKey === 'free_promo' || Number(order.total || 0) === 0;
  const providerDisplay = isFreeOrder
    ? 'Complimentary / Promo Order'
    : providerKey === 'gcash'
      ? 'GCash QR'
      : providerKey === 'maya'
        ? 'Maya QR'
        : providerKey === 'google_pay'
          ? 'Google Pay'
          : 'PayPal';
  const paymentStatusLabel = isFreeOrder
    ? `CONFIRMED ($0.00 ${order.discountCode ? `Promo ${order.discountCode}` : 'Complimentary Gift'})`
    : `PAID (Verified via ${providerDisplay})`;

  const customerSubject = `Your Cheumeitzii Order ${order.orderNumber} Downloads & Confirmation`;

  // Expand items + bundle sub-items so EVERY purchased item gets an individual download link
  const storeRaw = readLocalStoreRaw();
  const storeProducts = Array.isArray(storeRaw?.products) ? storeRaw.products : [];
  const storeBundles = Array.isArray(storeRaw?.bundles) ? storeRaw.bundles : [];
  const cleanItemLinks = [];
  const seenItemIds = new Set();

  for (const it of itemsList) {
    if (!it?.productId) continue;
    if (!seenItemIds.has(it.productId)) {
      seenItemIds.add(it.productId);
      const rawTitle = it.title || 'Digital Wallpaper';
      const plainTitle = String(rawTitle).replace(/[*_#`[\]]/g, '').trim();
      const directLink = cleanOrigin
        ? `${cleanOrigin}/api/downloads/${encodeURIComponent(order.downloadToken)}?productId=${encodeURIComponent(it.productId)}`
        : `/api/downloads/${encodeURIComponent(order.downloadToken)}?productId=${encodeURIComponent(it.productId)}`;
      cleanItemLinks.push({
        title: plainTitle,
        quantity: it.quantity || 1,
        isBundle: Boolean(it.isBundle),
        isBundleChild: false,
        productId: it.productId,
        directLink,
      });
    }

    const catProd = storeProducts.find((p) => p.id === it.productId);
    const matchingBundle = storeBundles.find(
      (b) => b.id === it.productId || b.slug === it.slug || catProd?.slug === b.slug
    );
    const childIds =
      Array.isArray(it.bundleProductIds) && it.bundleProductIds.length > 0
        ? it.bundleProductIds
        : Array.isArray(catProd?.bundleProductIds) && catProd.bundleProductIds.length > 0
          ? catProd.bundleProductIds
          : Array.isArray(matchingBundle?.productIds)
            ? matchingBundle.productIds
            : [];

    for (const cid of childIds) {
      if (!cid || seenItemIds.has(cid)) continue;
      const childProd = storeProducts.find((p) => p.id === cid);
      if (childProd) {
        seenItemIds.add(cid);
        const childTitle = String(childProd.title || 'Bundle Item').replace(/[*_#`[\]]/g, '').trim();
        const childDirectLink = cleanOrigin
          ? `${cleanOrigin}/api/downloads/${encodeURIComponent(order.downloadToken)}?productId=${encodeURIComponent(childProd.id)}`
          : `/api/downloads/${encodeURIComponent(order.downloadToken)}?productId=${encodeURIComponent(childProd.id)}`;
        cleanItemLinks.push({
          title: childTitle,
          quantity: 1,
          isBundle: false,
          isBundleChild: true,
          parentBundleTitle: String(it.title || 'Bundle').replace(/[*_#`[\]]/g, '').trim(),
          productId: childProd.id,
          directLink: childDirectLink,
        });
      }
    }
  }

  const customerText = [
    `Hi ${order.customerName || 'Cozy Friend'},`,
    '',
    `Thank you for your order! ${isFreeOrder ? `Your complimentary digital files for Cheumeitzii Order ${order.orderNumber} are ready.` : `Your payment for Cheumeitzii Order ${order.orderNumber} has been successfully verified.`}`,
    '',
    '=== ORDER SUMMARY ===',
    `Order Number: ${order.orderNumber}`,
    `Purchase Date: ${purchaseDateLabel}`,
    `Total: ${totalLabel}`,
    `Order Status: ${paymentStatusLabel}`,
    `Payment Method: ${order.paymentMethod || providerDisplay}`,
    `Payment Reference: ${paymentRef}`,
    '',
    '=== YOUR DIGITAL DOWNLOADS (INDIVIDUAL LINKS) ===',
    'Click any link below to instantly download your high-resolution files (300 DPI):',
    '',
    ...cleanItemLinks.map(
      (it) =>
        `- ${it.isBundleChild ? '  ↳ ' : ''}${it.title}${it.isBundle ? ' [Full Bundle Archive]' : it.isBundleChild ? ` [Included in ${it.parentBundleTitle}]` : ''} (Qty ${it.quantity})\n  Direct Download: ${it.directLink}`
    ),
    '',
    '=== ON-SITE DOWNLOAD PORTAL (BACKUP ACCESS) ===',
    `You can also access your secure downloads and official receipt anytime on our website:`,
    `${receiptLink}`,
    '',
    '=== NEED HELP OR DID NOT RECEIVE YOUR FILES? ===',
    `If you have trouble downloading, lost your link, or need file assistance, reply directly to this email or contact support at ${CUSTOMER_SUPPORT_EMAIL} with your Order Number (${order.orderNumber}).`,
    '',
    'With cozy wishes,',
    'Mei ♡ · Cheumeitzii Studio',
  ].join('\n');

  const safeName = escapeHtml(order.customerName || 'Friend');
  const safeOrderNum = escapeHtml(order.orderNumber);
  const safeRef = escapeHtml(paymentRef);
  const itemsHtml = cleanItemLinks
    .map(
      (it) => `
      <div style="background:${it.isBundleChild ? '#FFFDFB' : '#FFFFFF'};border:1px solid #EAE1DA;border-radius:14px;padding:${it.isBundleChild ? '11px 14px' : '14px 16px'};margin-bottom:${it.isBundleChild ? '8px' : '12px'};${it.isBundleChild ? 'margin-left:14px;' : ''}box-shadow:0 1px 2px rgba(0,0,0,0.03);">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td valign="middle" style="padding-right:12px;">
              <div style="font-size:${it.isBundleChild ? '13px' : '14px'};font-weight:700;color:#26201F;">
                ${it.isBundleChild ? '<span style="color:#B04E45;margin-right:4px;">↳</span>' : ''}${escapeHtml(it.title)}
                ${it.isBundle ? '<span style="display:inline-block;background:#FDF1EE;color:#B04E45;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid #EAE1DA;margin-left:6px;vertical-align:middle;">BUNDLE</span>' : ''}
              </div>
              <div style="font-size:11px;color:#7A6F6B;margin-top:3px;">
                ${it.isBundleChild ? `Included in ${escapeHtml(it.parentBundleTitle)} · 300 DPI` : 'Lossless High-Resolution 300 DPI · Personal License'}
              </div>
            </td>
            <td align="right" valign="middle" style="white-space:nowrap;">
              <a href="${escapeHtml(it.directLink)}" style="display:inline-block;background:#B04E45;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:12px;padding:9px 16px;border-radius:10px;box-shadow:0 1px 3px rgba(176,78,69,0.25);">
                ⬇ Download File
              </a>
            </td>
          </tr>
        </table>
      </div>`
    )
    .join('');

  const customerHtml = `
  <div style="background:#FFFDFB;padding:24px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#26201F;">
    <div style="max-width:620px;margin:0 auto;background:#FAF5F0;border:1px solid #EAE1DA;border-radius:22px;padding:26px;">
      <div style="display:inline-block;background:#E8F5E9;color:#2E7D32;border:1px solid #C8E6C9;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:12px;">
        ${isFreeOrder ? 'Complimentary Order Confirmed · Downloads Ready' : 'Payment Verified · Downloads Ready'}
      </div>
      <h2 style="margin:0 0 10px;font-size:22px;color:#26201F;letter-spacing:-0.01em;">
        Thank you for your order, ${safeName}!
      </h2>
      <p style="margin:0 0 18px;font-size:14px;color:#6B5F5A;line-height:1.5;">
        Your high-resolution digital creations are unlocked. You can download individual files directly below, or open your on-site download portal anytime as a backup.
      </p>

      <!-- Official Order & Payment Summary -->
      <div style="background:#FFFFFF;border:1px solid #EAE1DA;border-radius:16px;padding:16px;margin-bottom:20px;font-size:13px;line-height:1.65;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="padding:4px 0;color:#7A6F6B;">Order Number:</td>
            <td align="right" style="padding:4px 0;font-weight:700;color:#26201F;">${safeOrderNum}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#7A6F6B;">Purchase Date:</td>
            <td align="right" style="padding:4px 0;font-weight:600;color:#26201F;">${escapeHtml(purchaseDateLabel)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#7A6F6B;">${isFreeOrder ? 'Order Total:' : 'Total Paid:'}</td>
            <td align="right" style="padding:4px 0;font-weight:700;color:#B04E45;font-size:14px;">${escapeHtml(totalLabel)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#7A6F6B;">Payment Method:</td>
            <td align="right" style="padding:4px 0;font-weight:600;color:#26201F;">${escapeHtml(order.paymentMethod || providerDisplay)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#7A6F6B;">Payment Reference:</td>
            <td align="right" style="padding:4px 0;font-family:monospace;font-size:11px;color:#26201F;">${safeRef}</td>
          </tr>
        </table>
      </div>

      <!-- Individual Item Downloads -->
      <div style="margin-bottom:20px;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#B04E45;margin-bottom:10px;">
          Individual Digital Downloads
        </div>
        ${itemsHtml}
      </div>

      <!-- On-Site Download Page Backup Button -->
      <div style="text-align:center;padding:18px 0 10px;">
        <a href="${escapeHtml(receiptLink)}" style="display:inline-block;background:#26201F;color:#FFFDFB;text-decoration:none;padding:13px 26px;border-radius:14px;font-size:13px;font-weight:700;box-shadow:0 2px 6px rgba(38,32,31,0.2);">
          Open On-Site Download Portal &amp; Receipt
        </a>
        <div style="font-size:11px;color:#7A6F6B;margin-top:8px;">
          Save this link as a backup to access or re-download your files anytime.
        </div>
      </div>

      <!-- Support Notice -->
      <div style="margin-top:22px;padding:14px 16px;background:#FDF1EE;border:1px solid #F5D3CC;border-radius:14px;font-size:12px;color:#6B5F5A;line-height:1.5;">
        <strong style="color:#B04E45;">Didn't receive your files or need download help?</strong><br />
        Please reply directly to this email or reach us at <a href="mailto:${escapeHtml(CUSTOMER_SUPPORT_EMAIL)}" style="color:#B04E45;font-weight:700;text-decoration:underline;">${escapeHtml(CUSTOMER_SUPPORT_EMAIL)}</a> with your Order Number (<strong>${safeOrderNum}</strong>). We'll promptly make sure you get all your high-resolution files!
      </div>
    </div>
  </div>`;

  const storeSubject = isFreeOrder
    ? `[Cheumeitzii Free/Promo Order] ${order.orderNumber} — ${totalLabel}`
    : `[Cheumeitzii Paid Order] ${order.orderNumber} — ${totalLabel}`;
  const storeText = [
    `${isFreeOrder ? 'Free / Promo Order Received' : 'Paid Order Received'}: ${order.orderNumber}`,
    `Purchase Date: ${purchaseDateLabel}`,
    `Customer: ${order.customerName} <${order.customerEmail}>`,
    `Total: ${totalLabel}`,
    `Method: ${order.paymentMethod || providerDisplay}`,
    `Reference: ${paymentRef}`,
    `PayPal Order ID: ${order.paypalOrderId || 'n/a'}`,
    `PayPal Capture ID: ${order.paypalCaptureId || 'n/a'}`,
    `Items: ${itemsList.map((i) => i.title).join(', ')}`,
  ].join('\n');

  const [customerRes, storeRes] = await Promise.all([
    sendEmailViaProvider({
      to: order.customerEmail,
      replyTo: CUSTOMER_SUPPORT_EMAIL,
      subject: customerSubject,
      text: customerText,
      html: customerHtml,
    }),
    sendEmailViaProvider({
      to: STORE_CONTACT_EMAIL,
      replyTo: order.customerEmail,
      subject: storeSubject,
      text: storeText,
      html: `<pre style="font-family:monospace;font-size:13px;padding:16px;background:#FFFCF7;border:1px solid #EADCC8;border-radius:12px;">${escapeHtml(storeText)}</pre>`,
    }),
  ]);

  await Promise.all([
    recordEmailLog({
      emailType: 'order_confirmation_customer',
      recipientEmail: order.customerEmail,
      orderId: order.id || null,
      orderNumber: order.orderNumber || null,
      subject: customerSubject,
      provider: customerRes?.provider || 'unconfigured',
      providerMessageId: customerRes?.messageId || null,
      status: customerRes?.delivered ? 'sent' : 'failed',
      errorMessage: customerRes?.error || null,
    }),
    recordEmailLog({
      emailType: 'order_confirmation_store',
      recipientEmail: STORE_CONTACT_EMAIL,
      orderId: order.id || null,
      orderNumber: order.orderNumber || null,
      subject: storeSubject,
      provider: storeRes?.provider || 'unconfigured',
      providerMessageId: storeRes?.messageId || null,
      status: storeRes?.delivered ? 'sent' : 'failed',
      errorMessage: storeRes?.error || null,
    }),
  ]);

  // Send a separate dedicated Payment Confirmation Receipt email when payment > 0 (initial settlement)
  let paymentReceiptDelivered = false;
  if (!forceResend && Number(order.total || 0) > 0) {
    await new Promise((r) => setTimeout(r, 650));
    const receiptSubject = `Payment Confirmation Receipt — Cheumeitzii Order ${order.orderNumber}`;
    const receiptText = [
      `Hi ${order.customerName || 'Cozy Friend'},`,
      '',
      `This email confirms your successful payment of ${totalLabel} for Cheumeitzii Order ${order.orderNumber}.`,
      '',
      `Order Number: ${order.orderNumber}`,
      `Payment Date: ${purchaseDateLabel}`,
      `Amount Paid: ${totalLabel}`,
      `Payment Method: ${order.paymentMethod || providerDisplay}`,
      `Payment Status: ${paymentStatusLabel}`,
      `Transaction / Reference ID: ${paymentRef}`,
      '',
      'Your separate Digital Downloads Delivery email contains all your individual download links.',
      `You can also access your files anytime at your on-site portal: ${receiptLink}`,
      '',
      `Need billing or download assistance? Email ${CUSTOMER_SUPPORT_EMAIL} with Order #${order.orderNumber}.`,
      '',
      'Thank you for supporting Cheumeitzii Studio!',
    ].join('\n');

    const receiptHtml = `
    <div style="background:#FFFDFB;padding:24px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#26201F;">
      <div style="max-width:600px;margin:0 auto;background:#FAF5F0;border:1px solid #EAE1DA;border-radius:20px;padding:24px;">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#2E7D32;">
          Official Payment Receipt · Cheumeitzii
        </p>
        <h2 style="margin:0 0 10px;font-size:20px;color:#26201F;">
          Payment Confirmed: ${escapeHtml(totalLabel)}
        </h2>
        <p style="margin:0 0 16px;font-size:13px;color:#6B5F5A;line-height:1.5;">
          Hi ${safeName}, we've confirmed your payment for Order <strong>${safeOrderNum}</strong>. Your digital download links have been delivered in your order confirmation email and unlocked on-site.
        </p>
        <div style="background:#FFFFFF;border:1px solid #EAE1DA;border-radius:14px;padding:16px;margin-bottom:18px;font-size:13px;line-height:1.65;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td style="padding:3px 0;color:#7A6F6B;">Order Number:</td><td align="right" style="font-weight:700;">${safeOrderNum}</td></tr>
            <tr><td style="padding:3px 0;color:#7A6F6B;">Payment Date:</td><td align="right">${escapeHtml(purchaseDateLabel)}</td></tr>
            <tr><td style="padding:3px 0;color:#7A6F6B;">Amount Paid:</td><td align="right" style="font-weight:700;color:#B04E45;">${escapeHtml(totalLabel)}</td></tr>
            <tr><td style="padding:3px 0;color:#7A6F6B;">Payment Method:</td><td align="right">${escapeHtml(order.paymentMethod || providerDisplay)}</td></tr>
            <tr><td style="padding:3px 0;color:#7A6F6B;">Reference ID:</td><td align="right" style="font-family:monospace;font-size:11px;">${safeRef}</td></tr>
          </table>
        </div>
        <div style="text-align:center;">
          <a href="${escapeHtml(receiptLink)}" style="display:inline-block;background:#B04E45;color:#FFFFFF;text-decoration:none;padding:11px 22px;border-radius:12px;font-size:12px;font-weight:700;">
            Open On-Site Order &amp; Download Portal
          </a>
        </div>
        <p style="margin:16px 0 0;font-size:11px;color:#7A6B66;text-align:center;">
          Questions? Email <a href="mailto:${escapeHtml(CUSTOMER_SUPPORT_EMAIL)}" style="color:#B04E45;font-weight:700;">${escapeHtml(CUSTOMER_SUPPORT_EMAIL)}</a>
        </p>
      </div>
    </div>`;

    const receiptRes = await sendEmailViaProvider({
      to: order.customerEmail,
      replyTo: CUSTOMER_SUPPORT_EMAIL,
      subject: receiptSubject,
      text: receiptText,
      html: receiptHtml,
    }).catch((err) => ({ delivered: false, error: err?.message || 'Receipt email error' }));

    paymentReceiptDelivered = Boolean(receiptRes?.delivered);
    await recordEmailLog({
      emailType: 'payment_confirmation_customer',
      recipientEmail: order.customerEmail,
      orderId: order.id || null,
      orderNumber: order.orderNumber || null,
      subject: receiptSubject,
      provider: receiptRes?.provider || 'unconfigured',
      providerMessageId: receiptRes?.messageId || null,
      status: receiptRes?.delivered ? 'sent' : 'failed',
      errorMessage: receiptRes?.error || null,
    });
  }

  return {
    customerDelivered: Boolean(customerRes?.delivered),
    storeDelivered: Boolean(storeRes?.delivered),
    paymentReceiptDelivered,
    customerMessageId: customerRes?.messageId || null,
    errors: [customerRes?.error, storeRes?.error].filter(Boolean),
  };
}
