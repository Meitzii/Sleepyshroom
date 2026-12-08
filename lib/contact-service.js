import crypto from 'node:crypto';
import {
  STORE_CONTACT_EMAIL,
  getEmailProviderConfig,
  sendContactNotificationEmail,
  sendAdminReplyEmail,
} from './email-service.js';
import {
  readLocalStoreRaw,
  writeLocalStoreRaw,
  isServerlessReadOnlyEnv,
} from './shop-data.js';

function stripQuotes(value) {
  const trimmed = String(value || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeUrl(raw) {
  if (!raw) return '';
  let clean = stripQuotes(raw).replace(/\/+$/, '');
  if (!clean || clean.includes('your-project-ref') || clean.startsWith('MY_')) return '';
  if (!clean.includes('://') && /^[a-z0-9.-]+\.supabase\.(co|in|net)$/i.test(clean)) {
    clean = `https://${clean}`;
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return clean;
  } catch {
    return '';
  }
  return '';
}

function isSecretKey(raw) {
  const clean = stripQuotes(raw);
  if (!clean || clean.includes('your-supabase-') || clean.startsWith('MY_')) return false;
  if (clean.startsWith('sb_secret_')) return true;
  const parts = clean.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      return payload?.role === 'service_role';
    } catch {
      return false;
    }
  }
  return false;
}

function normalizeAnonKey(raw) {
  const clean = stripQuotes(raw);
  if (!clean || clean.includes('your-supabase-') || clean.startsWith('MY_')) return '';
  if (isSecretKey(clean)) return '';
  return clean;
}

function normalizeServiceKey(raw) {
  const clean = stripQuotes(raw);
  if (!clean || clean.includes('your-supabase-') || clean.startsWith('MY_')) return '';
  return isSecretKey(clean) ? clean : '';
}

export function resolveSupabaseServerConfig() {
  const urlCandidates = [
    process.env.SUPABASE_URL,
    process.env.VITE_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ];
  const anonCandidates = [
    process.env.SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
  ];
  const serviceCandidates = [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
  ];

  let supabaseUrl = '';
  for (const val of urlCandidates) {
    const normalized = normalizeUrl(val);
    if (normalized) {
      supabaseUrl = normalized;
      break;
    }
  }

  let anonKey = '';
  for (const val of anonCandidates) {
    const normalized = normalizeAnonKey(val);
    if (normalized) {
      anonKey = normalized;
      break;
    }
  }

  let serviceRoleKey = '';
  for (const val of serviceCandidates) {
    const normalized = normalizeServiceKey(val);
    if (normalized) {
      serviceRoleKey = normalized;
      break;
    }
  }

  return {
    configured: Boolean(supabaseUrl && (anonKey || serviceRoleKey)),
    supabaseUrl,
    anonKey: anonKey || serviceRoleKey,
    serviceRoleKey,
  };
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return await new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export function extractBearerToken(req) {
  const auth = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof auth !== 'string') return '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function isValidUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || '')
  );
}

function isValidMessageId(value) {
  const clean = String(value || '').trim();
  return isValidUuid(clean) || /^[a-zA-Z0-9_-]{3,100}$/.test(clean);
}

function normalizeContactStatus(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'in_progress' || clean === 'read') return 'in_progress';
  if (clean === 'replied') return 'replied';
  return 'new';
}

function toLegacyStatusFallback(status) {
  if (status === 'in_progress') return 'read';
  if (status === 'replied') return 'replied';
  return 'unread';
}

function mapDbRowToContactMessage(row) {
  return {
    id: row.id,
    submissionId: row.submission_id,
    userId: row.user_id || null,
    fullName: row.full_name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    consent: Boolean(row.consent),
    status: normalizeContactStatus(row.status),
    emailSent: Boolean(row.email_sent),
    emailSentAt: row.email_sent_at || null,
    emailError: row.email_error || null,
    repliedAt: row.replied_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

function mapLocalMessageToContactMessage(row) {
  if (!row || typeof row !== 'object') return null;
  const id = String(row.id || '').trim();
  if (!id) return null;
  const createdAt = row.createdAt || row.created_at || new Date().toISOString();
  return {
    id,
    submissionId: String(row.submissionId || row.submission_id || id),
    userId: row.userId || row.user_id || null,
    fullName: String(row.fullName || row.full_name || ''),
    email: String(row.email || ''),
    subject: String(row.subject || ''),
    message: String(row.message || ''),
    consent: Boolean(row.consent ?? true),
    status: normalizeContactStatus(row.status),
    emailSent: Boolean(row.emailSent ?? row.email_sent),
    emailSentAt: row.emailSentAt || row.email_sent_at || null,
    emailError: row.emailError || row.email_error || null,
    repliedAt: row.repliedAt || row.replied_at || null,
    createdAt,
    updatedAt: row.updatedAt || row.updated_at || createdAt,
  };
}

function mergeContactMessages(supaList, localList) {
  const byKey = new Map();
  for (const item of localList) {
    if (!item) continue;
    const dedupeKey = String(item.submissionId || item.id);
    byKey.set(dedupeKey, item);
  }
  for (const item of supaList) {
    if (!item) continue;
    const dedupeKey = String(item.submissionId || item.id);
    const prev = byKey.get(dedupeKey);
    if (prev) {
      byKey.set(dedupeKey, {
        ...prev,
        ...item,
        emailSent: Boolean(item.emailSent || prev.emailSent),
        emailSentAt: item.emailSentAt || prev.emailSentAt || null,
        emailError: item.emailError || prev.emailError || null,
      });
    } else {
      byKey.set(dedupeKey, item);
    }
  }
  return Array.from(byKey.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}

async function loadEffectiveSiteSettings(cfg, localRaw) {
  const baseSettings =
    localRaw?.settings && typeof localRaw.settings === 'object' ? { ...localRaw.settings } : {};
  if (!cfg?.configured) return baseSettings;
  try {
    const key = cfg.serviceRoleKey || cfg.anonKey;
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/site_settings?id=eq.default&select=settings_json&limit=1`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) return baseSettings;
    const rows = await res.json().catch(() => []);
    const supaSettings = Array.isArray(rows) ? rows[0]?.settings_json : null;
    if (supaSettings && typeof supaSettings === 'object') {
      return { ...baseSettings, ...supaSettings };
    }
  } catch {
    // fallback to local settings
  }
  return baseSettings;
}

export async function fetchVerifiedSupabaseUser(cfg, bearerToken) {
  if (!bearerToken) return null;
  const response = await fetch(`${cfg.supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${bearerToken}`,
    },
  });
  if (!response.ok) return null;
  const user = await response.json().catch(() => null);
  return user?.id ? user : null;
}

export async function verifyAdminRequest(req) {
  const cfg = resolveSupabaseServerConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      error: 'Supabase configuration is missing on the server.',
    };
  }

  const token = extractBearerToken(req);
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Administrator sign-in is required.',
    };
  }

  const user = await fetchVerifiedSupabaseUser(cfg, token);
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired session. Please sign in again.',
    };
  }

  const restHeaders = {
    apikey: cfg.serviceRoleKey || cfg.anonKey,
    Authorization: `Bearer ${cfg.serviceRoleKey || token}`,
    Accept: 'application/json',
  };

  const profileRes = await fetch(
    `${cfg.supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,email,role&limit=1`,
    { headers: restHeaders }
  );

  if (!profileRes.ok) {
    return {
      ok: false,
      status: 403,
      error: 'Unable to verify administrator privileges.',
    };
  }

  const profiles = await profileRes.json().catch(() => []);
  const profile = Array.isArray(profiles) ? profiles[0] : null;
  const verifiedEmail = String(user.email || '').toLowerCase();
  const isAdminRole =
    String(profile?.role || '').toLowerCase() === 'admin' ||
    verifiedEmail === STORE_CONTACT_EMAIL.toLowerCase() ||
    verifiedEmail === 'angelmusniosida376@gmail.com';

  if (!isAdminRole) {
    return {
      ok: false,
      status: 403,
      error: 'Administrator access denied. This area is restricted to shop administrators.',
    };
  }

  return {
    ok: true,
    cfg,
    token,
    user,
    restAuthToken: cfg.serviceRoleKey || token,
    restApiKey: cfg.serviceRoleKey || cfg.anonKey,
  };
}

export async function handleContactSubmission(req) {
  const body = await readJsonBody(req);

  // Silent honeypot rejection for automated spam bots
  if (typeof body.website_url === 'string' && body.website_url.trim().length > 0) {
    return { status: 400, body: { success: false, error: 'Invalid submission.' } };
  }

  const fullName = String(body.fullName || '').trim();
  const email = String(body.email || '').trim();
  const subject = String(body.subject || '').trim();
  const message = String(body.message || '').trim();
  const consent = Boolean(body.consent);
  const submissionId = isValidUuid(body.submissionId) ? body.submissionId : crypto.randomUUID();

  if (!fullName || fullName.length > 120) {
    return { status: 400, body: { success: false, error: 'Please enter your full name (max 120 characters).' } };
  }
  if (!isValidEmail(email)) {
    return { status: 400, body: { success: false, error: 'Please enter a valid email address.' } };
  }
  if (!subject || subject.length > 200) {
    return { status: 400, body: { success: false, error: 'Please enter an inquiry subject (max 200 characters).' } };
  }
  if (!message || message.length > 5000) {
    return { status: 400, body: { success: false, error: 'Please enter your message (max 5000 characters).' } };
  }
  if (!consent) {
    return {
      status: 400,
      body: { success: false, error: 'Please agree to the privacy consent checkbox before submitting.' },
    };
  }

  const cfg = resolveSupabaseServerConfig();
  const localRaw = readLocalStoreRaw();
  const existingLocalMessages = Array.isArray(localRaw?.messages) ? localRaw.messages : [];

  // Guard against accidental duplicate rapid submits (matching Supabase 60s window)
  const nowMs = Date.now();
  const isLocalDuplicate = existingLocalMessages.some((m) => {
    if (!m || typeof m !== 'object') return false;
    if (String(m.submissionId || '') === submissionId) return true;
    const sameContent =
      String(m.email || '').trim().toLowerCase() === email.toLowerCase() &&
      String(m.subject || '').trim() === subject &&
      String(m.message || '').trim() === message;
    if (!sameContent) return false;
    const createdMs = new Date(m.createdAt || 0).getTime();
    return Number.isFinite(createdMs) && nowMs - createdMs <= 60_000;
  });

  if (isLocalDuplicate) {
    return {
      status: 409,
      body: {
        success: false,
        savedToDatabase: false,
        duplicate: true,
        error: 'This inquiry was already received just a moment ago. No duplicate message was sent.',
      },
    };
  }

  const bearer = extractBearerToken(req);
  let verifiedUserId = null;
  if (bearer && cfg.configured) {
    const authUser = await fetchVerifiedSupabaseUser(cfg, bearer);
    if (!authUser) {
      return {
        status: 401,
        body: {
          success: false,
          savedToDatabase: false,
          error: 'Your login session expired. Please refresh the page or sign out to submit as a guest.',
        },
      };
    }
    verifiedUserId = authUser.id;
  }

  const createdAt = new Date().toISOString();
  let persistedSupabase = false;
  let supaRowId = null;
  let supaErrStatus = 500;
  let supaErrCode = '';
  let supaErrMsg = '';

  if (cfg.configured) {
    const insertPayload = {
      submission_id: submissionId,
      user_id: verifiedUserId,
      full_name: fullName,
      email,
      subject,
      message,
      consent: true,
      status: 'new',
      email_sent: false,
    };

    const writeAuthToken = cfg.serviceRoleKey || bearer || cfg.anonKey;
    const writeApiKey = cfg.serviceRoleKey || cfg.anonKey;
    const preferHeader = cfg.serviceRoleKey ? 'return=representation' : 'return=minimal';

    const executeInsert = async (payloadToInsert) => {
      const res = await fetch(`${cfg.supabaseUrl}/rest/v1/contact_messages`, {
        method: 'POST',
        headers: {
          apikey: writeApiKey,
          Authorization: `Bearer ${writeAuthToken}`,
          'Content-Type': 'application/json',
          Prefer: preferHeader,
        },
        body: JSON.stringify(payloadToInsert),
      });
      if (res.ok && cfg.serviceRoleKey) {
        const rows = await res.json().catch(() => null);
        return { res, payload: rows };
      }
      const payload = res.ok ? null : await res.json().catch(() => ({}));
      return { res, payload };
    };

    try {
      let { res: insertRes, payload: resPayload } = await executeInsert(insertPayload);

      // Seamless fallback if DB still enforces pre-migration check/RLS (status = 'unread')
      if (!insertRes.ok) {
        const code = resPayload?.code || '';
        const msg = String(resPayload?.message || '');
        if (
          code === '23514' ||
          code === '42501' ||
          msg.includes('contact_messages_status_check') ||
          msg.includes('row-level security policy')
        ) {
          ({ res: insertRes, payload: resPayload } = await executeInsert({
            ...insertPayload,
            status: 'unread',
          }));
        }
      }

      if (insertRes.ok) {
        persistedSupabase = true;
        if (Array.isArray(resPayload) && resPayload[0]?.id) {
          supaRowId = String(resPayload[0].id);
        }
      } else {
        supaErrStatus = insertRes.status;
        supaErrCode = resPayload?.code || '';
        supaErrMsg = String(resPayload?.message || '');

        if (
          insertRes.status === 409 ||
          supaErrCode === '23505' ||
          supaErrMsg.includes('duplicate_contact_inquiry')
        ) {
          return {
            status: 409,
            body: {
              success: false,
              savedToDatabase: false,
              duplicate: true,
              error: 'This inquiry was already received just a moment ago. No duplicate message was sent.',
            },
          };
        }
      }
    } catch (err) {
      supaErrMsg = err?.message || 'Unable to connect to Supabase.';
    }
  }

  let persistedLocal = false;
  const localRecord = {
    id: supaRowId || submissionId,
    submissionId,
    userId: verifiedUserId,
    fullName,
    email,
    subject,
    message,
    consent: true,
    status: 'new',
    emailSent: false,
    emailSentAt: null,
    emailError: null,
    repliedAt: null,
    createdAt,
    updatedAt: createdAt,
  };

  if (!isServerlessReadOnlyEnv()) {
    const storeTarget = localRaw && typeof localRaw === 'object' ? { ...localRaw } : {};
    const prevMessages = Array.isArray(storeTarget.messages) ? storeTarget.messages : [];
    storeTarget.messages = [localRecord, ...prevMessages];
    persistedLocal = writeLocalStoreRaw(storeTarget);
  }

  if (!persistedSupabase && !persistedLocal) {
    if (supaErrCode === 'PGRST205' || supaErrStatus === 404 || !cfg.configured) {
      return {
        status: 503,
        body: {
          success: false,
          savedToDatabase: false,
          code: 'CONTACT_TABLE_MISSING',
          error:
            'The Supabase contact_messages table has not been created yet. Please run the SQL migration or email shop.sleepyshroom@gmail.com directly.',
        },
      };
    }
    return {
      status: 500,
      body: {
        success: false,
        savedToDatabase: false,
        error: supaErrMsg || 'Failed to save your message to the database.',
      },
    };
  }

  const effectiveSettings = await loadEffectiveSiteSettings(cfg, localRaw);

  // Notify ALL admin emails (non-blocking if provider isn't configured; still records logs)
  let emailResult = {
    delivered: false,
    provider: null,
    error: null,
    messageId: null,
    recipients: [],
    deliveredRecipients: [],
  };
  try {
    emailResult = await sendContactNotificationEmail({
      fullName,
      email,
      subject,
      message,
      createdAt,
      submissionId,
      userId: verifiedUserId,
      settings: effectiveSettings,
      supaConfig: cfg,
    });
  } catch (err) {
    emailResult.error = err?.message || 'Unable to send notification email.';
  }

  const emailSentAt = emailResult.delivered ? new Date().toISOString() : null;
  const emailErrorText = emailResult.delivered
    ? null
    : emailResult.error || 'Email delivery failed.';

  if (persistedSupabase && cfg.serviceRoleKey) {
    await fetch(
      `${cfg.supabaseUrl}/rest/v1/contact_messages?submission_id=eq.${encodeURIComponent(submissionId)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          email_sent: Boolean(emailResult.delivered),
          email_sent_at: emailSentAt,
          email_error: emailErrorText,
        }),
      }
    ).catch(() => {});
  }

  if (persistedLocal && !isServerlessReadOnlyEnv()) {
    const latestRaw = readLocalStoreRaw();
    if (latestRaw && Array.isArray(latestRaw.messages)) {
      latestRaw.messages = latestRaw.messages.map((m) =>
        m?.submissionId === submissionId || m?.id === localRecord.id
          ? {
              ...m,
              emailSent: Boolean(emailResult.delivered),
              emailSentAt,
              emailError: emailErrorText,
              updatedAt: new Date().toISOString(),
            }
          : m
      );
      writeLocalStoreRaw(latestRaw);
    }
  }

  return {
    status: 201,
    body: {
      success: true,
      savedToDatabase: true,
      persistedSupabase,
      persistedLocal,
      submissionId,
      recipientEmail: effectiveSettings?.contactEmail || STORE_CONTACT_EMAIL,
      notifiedAdminCount: Array.isArray(emailResult.recipients) ? emailResult.recipients.length : 0,
      deliveredAdminCount: Array.isArray(emailResult.deliveredRecipients)
        ? emailResult.deliveredRecipients.length
        : 0,
      emailDelivered: Boolean(emailResult.delivered),
      emailProvider: emailResult.provider || null,
      emailMessageId: emailResult.messageId || null,
      emailError: emailErrorText,
    },
  };
}

export async function handleAdminListMessages(req) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return { status: auth.status, body: { success: false, error: auth.error } };
  }

  const urlObj = new URL(req.url || '/api/admin/messages', 'http://localhost');
  const rawFilter = String(urlObj.searchParams.get('status') || '').trim().toLowerCase();
  const normalizedFilter =
    rawFilter === 'new' || rawFilter === 'unread'
      ? 'new'
      : rawFilter === 'in_progress' || rawFilter === 'read'
        ? 'in_progress'
        : rawFilter === 'replied'
          ? 'replied'
          : 'all';

  let filterQuery = '';
  if (normalizedFilter === 'new') {
    filterQuery = '&status=in.(new,unread)';
  } else if (normalizedFilter === 'in_progress') {
    filterQuery = '&status=in.(in_progress,read)';
  } else if (normalizedFilter === 'replied') {
    filterQuery = '&status=eq.replied';
  }

  const emailConfig = getEmailProviderConfig();
  const localRaw = readLocalStoreRaw();
  const localMessages = Array.isArray(localRaw?.messages)
    ? localRaw.messages.map(mapLocalMessageToContactMessage).filter(Boolean)
    : [];

  let supaMessages = [];
  let supaOk = false;
  let supaMissingTable = false;
  let supaError = '';
  let supaStatus = 500;

  try {
    const res = await fetch(
      `${auth.cfg.supabaseUrl}/rest/v1/contact_messages?select=*${filterQuery}&order=created_at.desc`,
      {
        headers: {
          apikey: auth.restApiKey,
          Authorization: `Bearer ${auth.restAuthToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (res.ok) {
      const rows = await res.json().catch(() => []);
      supaMessages = Array.isArray(rows) ? rows.map(mapDbRowToContactMessage) : [];
      supaOk = true;
    } else {
      supaStatus = res.status;
      const errPayload = await res.json().catch(() => ({}));
      supaMissingTable = errPayload?.code === 'PGRST205' || res.status === 404;
      supaError = errPayload?.message || 'Unable to load contact messages from Supabase.';
    }
  } catch (err) {
    supaError = err?.message || 'Unable to connect to Supabase.';
  }

  if (!supaOk && isServerlessReadOnlyEnv() && localMessages.length === 0) {
    if (supaMissingTable) {
      return {
        status: 503,
        body: {
          success: false,
          code: 'CONTACT_TABLE_MISSING',
          emailConfigured: emailConfig.configured,
          emailProvider: emailConfig.provider,
          emailUsingSandbox: Boolean(emailConfig.usingSandboxSender),
          error:
            'The contact_messages table does not exist in Supabase yet. Run the SQL migration to view inquiries.',
        },
      };
    }
    return {
      status: supaStatus,
      body: {
        success: false,
        emailConfigured: emailConfig.configured,
        emailProvider: emailConfig.provider,
        emailUsingSandbox: Boolean(emailConfig.usingSandboxSender),
        error: supaError,
      },
    };
  }

  const filteredLocal =
    normalizedFilter === 'all'
      ? localMessages
      : localMessages.filter((m) => m.status === normalizedFilter);

  const merged = mergeContactMessages(supaMessages, filteredLocal);

  return {
    status: 200,
    body: {
      success: true,
      messages: merged,
      emailConfigured: emailConfig.configured,
      emailProvider: emailConfig.provider,
      emailUsingSandbox: Boolean(emailConfig.usingSandboxSender),
    },
  };
}

export async function handleAdminUpdateMessageStatus(req, id) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return { status: auth.status, body: { success: false, error: auth.error } };
  }

  if (!isValidMessageId(id)) {
    return { status: 400, body: { success: false, error: 'Invalid message ID.' } };
  }

  const body = await readJsonBody(req);
  const rawStatus = String(body.status || '').trim().toLowerCase();
  if (!['new', 'in_progress', 'replied', 'unread', 'read'].includes(rawStatus)) {
    return {
      status: 400,
      body: { success: false, error: 'Status must be one of: new, in_progress, replied.' },
    };
  }

  const nextStatus = normalizeContactStatus(rawStatus);
  const nowIso = new Date().toISOString();
  const repliedAt = nextStatus === 'replied' ? nowIso : null;

  let supaUpdated = null;
  if (isValidUuid(id)) {
    const executePatch = async (statusValue) => {
      const res = await fetch(
        `${auth.cfg.supabaseUrl}/rest/v1/contact_messages?or=(id.eq.${encodeURIComponent(id)},submission_id.eq.${encodeURIComponent(id)})`,
        {
          method: 'PATCH',
          headers: {
            apikey: auth.restApiKey,
            Authorization: `Bearer ${auth.restAuthToken}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          },
          body: JSON.stringify({
            status: statusValue,
            replied_at: repliedAt,
          }),
        }
      );
      const payload = await res.json().catch(() => []);
      return { res, payload };
    };

    try {
      let { res, payload } = await executePatch(nextStatus);
      if (!res.ok) {
        const code = payload?.code || '';
        const msg = String(payload?.message || '');
        if (code === '23514' || msg.includes('contact_messages_status_check')) {
          ({ res, payload } = await executePatch(toLegacyStatusFallback(nextStatus)));
        }
      }
      if (res.ok && Array.isArray(payload) && payload[0]) {
        supaUpdated = mapDbRowToContactMessage(payload[0]);
      }
    } catch {
      // fall through to local update
    }
  }

  let localUpdated = null;
  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw();
    if (localRaw && Array.isArray(localRaw.messages)) {
      let matched = null;
      localRaw.messages = localRaw.messages.map((m) => {
        if (m?.id === id || m?.submissionId === id) {
          matched = {
            ...m,
            status: nextStatus,
            repliedAt,
            updatedAt: nowIso,
          };
          return matched;
        }
        return m;
      });
      if (matched) {
        writeLocalStoreRaw(localRaw);
        localUpdated = mapLocalMessageToContactMessage(matched);
      }
    }
  }

  const finalMessage = supaUpdated || localUpdated;
  if (!finalMessage) {
    return { status: 404, body: { success: false, error: 'Contact message not found.' } };
  }

  return {
    status: 200,
    body: { success: true, message: finalMessage },
  };
}

export async function handleAdminDeleteMessage(req, id) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return { status: auth.status, body: { success: false, error: auth.error } };
  }

  if (!isValidMessageId(id)) {
    return { status: 400, body: { success: false, error: 'Invalid message ID.' } };
  }

  let deletedSupabase = false;
  if (isValidUuid(id)) {
    try {
      const res = await fetch(
        `${auth.cfg.supabaseUrl}/rest/v1/contact_messages?or=(id.eq.${encodeURIComponent(id)},submission_id.eq.${encodeURIComponent(id)})`,
        {
          method: 'DELETE',
          headers: {
            apikey: auth.restApiKey,
            Authorization: `Bearer ${auth.restAuthToken}`,
            Prefer: 'return=representation',
          },
        }
      );
      const payload = await res.json().catch(() => []);
      if (res.ok && Array.isArray(payload) && payload.length > 0) {
        deletedSupabase = true;
      }
    } catch {
      // ignore if stored only locally
    }
  }

  let deletedLocal = false;
  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw();
    if (localRaw && Array.isArray(localRaw.messages)) {
      const before = localRaw.messages.length;
      localRaw.messages = localRaw.messages.filter(
        (m) => m?.id !== id && m?.submissionId !== id
      );
      if (localRaw.messages.length < before) {
        writeLocalStoreRaw(localRaw);
        deletedLocal = true;
      }
    }
  }

  if (!deletedSupabase && !deletedLocal) {
    return { status: 404, body: { success: false, error: 'Contact message not found.' } };
  }

  return { status: 200, body: { success: true, deletedId: id } };
}

export async function handleAdminReplyMessage(req, id) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return { status: auth.status, body: { success: false, error: auth.error } };
  }

  if (!isValidMessageId(id)) {
    return { status: 400, body: { success: false, error: 'Invalid message ID.' } };
  }

  const body = await readJsonBody(req);
  const replySubject = String(body.replySubject || '').trim();
  const replyBody = String(body.replyBody || '').trim();

  if (!replyBody) {
    return { status: 400, body: { success: false, error: 'Please write a reply message before sending.' } };
  }

  let supaTarget = null;
  if (isValidUuid(id)) {
    try {
      const fetchRes = await fetch(
        `${auth.cfg.supabaseUrl}/rest/v1/contact_messages?or=(id.eq.${encodeURIComponent(id)},submission_id.eq.${encodeURIComponent(id)})&select=*&limit=1`,
        {
          headers: {
            apikey: auth.restApiKey,
            Authorization: `Bearer ${auth.restAuthToken}`,
            Accept: 'application/json',
          },
        }
      );
      const rows = await fetchRes.json().catch(() => []);
      if (fetchRes.ok && Array.isArray(rows) && rows[0]) {
        supaTarget = mapDbRowToContactMessage(rows[0]);
      }
    } catch {
      // fall back to local store
    }
  }

  const localRaw = readLocalStoreRaw();
  const localMatch = Array.isArray(localRaw?.messages)
    ? localRaw.messages.find((m) => m?.id === id || m?.submissionId === id)
    : null;
  const localTarget = mapLocalMessageToContactMessage(localMatch);
  const target = supaTarget || localTarget;

  if (!target) {
    return { status: 404, body: { success: false, error: 'Contact message not found.' } };
  }

  const emailResult = await sendAdminReplyEmail({
    toEmail: target.email,
    toName: target.fullName,
    originalSubject: target.subject,
    originalMessage: target.message,
    originalCreatedAt: target.createdAt,
    replySubject: replySubject || `Re: ${target.subject}`,
    replyBody,
  });

  if (!emailResult.delivered) {
    return {
      status: 502,
      body: {
        success: false,
        emailDelivered: false,
        error: emailResult.error || 'Email delivery failed. Reply was not marked as sent.',
      },
    };
  }

  const nowIso = new Date().toISOString();
  let updated = {
    ...target,
    status: 'replied',
    repliedAt: nowIso,
    updatedAt: nowIso,
  };

  if (supaTarget && isValidUuid(id)) {
    try {
      const patchRes = await fetch(
        `${auth.cfg.supabaseUrl}/rest/v1/contact_messages?or=(id.eq.${encodeURIComponent(id)},submission_id.eq.${encodeURIComponent(id)})`,
        {
          method: 'PATCH',
          headers: {
            apikey: auth.restApiKey,
            Authorization: `Bearer ${auth.restAuthToken}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          },
          body: JSON.stringify({
            status: 'replied',
            replied_at: nowIso,
          }),
        }
      );
      const updatedRows = await patchRes.json().catch(() => []);
      if (patchRes.ok && Array.isArray(updatedRows) && updatedRows[0]) {
        updated = mapDbRowToContactMessage(updatedRows[0]);
      }
    } catch {
      // keep optimistic updated object
    }
  }

  if (!isServerlessReadOnlyEnv() && localRaw && Array.isArray(localRaw.messages)) {
    localRaw.messages = localRaw.messages.map((m) =>
      m?.id === id || m?.submissionId === id
        ? {
            ...m,
            status: 'replied',
            repliedAt: nowIso,
            updatedAt: nowIso,
          }
        : m
    );
    writeLocalStoreRaw(localRaw);
  }

  return {
    status: 200,
    body: {
      success: true,
      emailDelivered: true,
      emailProvider: emailResult.provider,
      emailMessageId: emailResult.messageId,
      message: updated,
    },
  };
}
