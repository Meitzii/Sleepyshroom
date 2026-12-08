import crypto from 'node:crypto';
import {
  resolveSupabaseServerConfig,
  readJsonBody,
  verifyAdminRequest,
} from './contact-service.js';
import {
  readLocalStoreRaw,
  writeLocalStoreRaw,
  isServerlessReadOnlyEnv,
} from './shop-data.js';
import {
  DEFAULT_PORTFOLIO_ARTWORKS,
  DEFAULT_COMMISSION_PACKAGES,
  DEFAULT_COMMISSION_SETTINGS,
  DEFAULT_ANNOUNCEMENTS,
} from './portfolio-commissions-data.js';
import { fetchSupabaseSettings, mergeWithDefaultSettings } from './settings-service.js';
import {
  sendEmailViaProvider,
  sendEmailToAllAdmins,
  recordEmailLog,
  escapeHtml,
} from './email-service.js';

function stripRichTextMarkers(raw) {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/^\s*#{1,3}\s+/gm, '')
    .replace(/^\s*(?:[-•*]|\u2022)\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(^|[^\*])\*([^*\n]+)\*(?!\*)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

function maskClientHandle(rawHandle, rawName) {
  const handle = String(rawHandle || '').trim();
  if (handle) {
    if (handle.includes('***')) return handle;
    const clean = handle.replace(/^@+/, '');
    if (clean.length <= 2) return `@${clean[0] || 'c'}***`;
    return `@${clean.slice(0, 2)}***${clean.slice(-2)}`;
  }
  const name = String(rawName || '').trim();
  if (!name) return 'Collector';
  const parts = name.split(/\s+/);
  const first = parts[0] || 'Collector';
  const lastInitial = parts[1] ? ` ${parts[1][0].toUpperCase()}.` : '';
  return `${first}${lastInitial}`;
}

function stageProgressDefault(stage) {
  switch (String(stage || '').toLowerCase()) {
    case 'pending_review':
      return 10;
    case 'accepted':
      return 25;
    case 'sketching':
      return 50;
    case 'coloring':
      return 78;
    case 'completed':
      return 100;
    case 'declined':
    case 'cancelled':
      return 0;
    default:
      return 15;
  }
}

function sanitizeSafeWebUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/')) return val.slice(0, 1000);
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return val.slice(0, 1000);
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeAttachments(rawList) {
  if (!Array.isArray(rawList)) return [];
  const cleaned = [];
  for (const item of rawList.slice(0, 4)) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || 'Reference Image').trim().slice(0, 120) || 'Reference Image';
    const rawUrl = String(item.url || '').trim();
    if (!rawUrl) continue;

    const isSafeRasterDataUrl =
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(rawUrl) &&
      rawUrl.length <= 950_000;
    const safeWebUrl = sanitizeSafeWebUrl(rawUrl);

    if (isSafeRasterDataUrl || safeWebUrl) {
      cleaned.push({
        id: String(item.id || `att-${crypto.randomUUID().slice(0, 8)}`).slice(0, 60),
        name,
        url: isSafeRasterDataUrl ? rawUrl : safeWebUrl,
        mimeType: String(item.mimeType || '').slice(0, 60),
      });
    }
  }
  return cleaned;
}

function isMissingColumnError(status, errText) {
  if (status !== 400 && status !== 404) return false;
  const text = String(errText || '').toLowerCase();
  return (
    text.includes('pgrst204') ||
    text.includes('42703') ||
    text.includes('could not find the') ||
    text.includes('column')
  );
}

function mapArtworkRow(row) {
  if (!row || typeof row !== 'object') return null;
  return {
    id: String(row.id || ''),
    title: String(row.title || 'Untitled Artwork'),
    category: String(row.category || 'digital-illustration'),
    collectionName: String(row.collection_name ?? row.collectionName ?? ''),
    imageUrl: String(row.image_url ?? row.imageUrl ?? ''),
    caption: String(row.caption || ''),
    description: String(row.description || ''),
    yearLabel: String(row.year_label ?? row.yearLabel ?? '2026'),
    medium: String(row.medium || 'Digital Illustration'),
    featured: Boolean(row.featured),
    sortOrder: Number(row.sort_order ?? row.sortOrder ?? 1),
    status: row.status === 'draft' ? 'draft' : 'published',
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
  };
}

function mapPackageRow(row) {
  if (!row || typeof row !== 'object') return null;
  return {
    id: String(row.id || ''),
    slug: String(row.slug || row.id || ''),
    title: String(row.title || 'Commission'),
    subtitle: String(row.subtitle || ''),
    description: String(row.description || ''),
    basePrice: Number(row.base_price ?? row.basePrice ?? 0),
    priceRange: String(row.price_range ?? row.priceRange ?? ''),
    turnaroundDays: String(row.turnaround_days ?? row.turnaroundDays ?? '5–10 days'),
    sampleImages: Array.isArray(row.sample_images)
      ? row.sample_images
      : Array.isArray(row.sampleImages)
        ? row.sampleImages
        : [],
    includedItems: Array.isArray(row.included_items)
      ? row.included_items
      : Array.isArray(row.includedItems)
        ? row.includedItems
        : [],
    addons: Array.isArray(row.addons) ? row.addons : [],
    active: row.active !== false,
    sortOrder: Number(row.sort_order ?? row.sortOrder ?? 1),
  };
}

function mapCommissionRow(row) {
  if (!row || typeof row !== 'object') return null;
  const stage = String(row.stage || 'pending_review');
  return {
    id: String(row.id || ''),
    ticketNumber: String(row.ticket_number ?? row.ticketNumber ?? ''),
    packageId: String(row.package_id ?? row.packageId ?? ''),
    packageTitle: String(row.package_title ?? row.packageTitle ?? ''),
    clientName: String(row.client_name ?? row.clientName ?? ''),
    clientHandle: String(row.client_handle ?? row.clientHandle ?? ''),
    clientEmail: String(row.client_email ?? row.clientEmail ?? ''),
    preferredContact: String(row.preferred_contact ?? row.preferredContact ?? 'email'),
    selectedAddons: Array.isArray(row.selected_addons)
      ? row.selected_addons
      : Array.isArray(row.selectedAddons)
        ? row.selectedAddons
        : [],
    estimatedTotal: Number(row.estimated_total ?? row.estimatedTotal ?? 0),
    budget: String(row.budget ?? ''),
    deadline: String(row.deadline ?? ''),
    characterBrief: String(row.character_brief ?? row.characterBrief ?? ''),
    referenceUrls: String(row.reference_urls ?? row.referenceUrls ?? ''),
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    stage,
    progressPercent: Number(row.progress_percent ?? row.progressPercent ?? stageProgressDefault(stage)),
    paymentStatus: String(row.payment_status ?? row.paymentStatus ?? 'unpaid'),
    acceptedTerms: Boolean(row.accepted_terms ?? row.acceptedTerms ?? true),
    artistNotes: String(row.artist_notes ?? row.artistNotes ?? ''),
    privateAdminNotes: String(row.private_admin_notes ?? row.privateAdminNotes ?? ''),
    completedWorkUrl: String(row.completed_work_url ?? row.completedWorkUrl ?? ''),
    completedNotes: String(row.completed_notes ?? row.completedNotes ?? ''),
    completedAt: row.completed_at ?? row.completedAt ?? null,
    showInPublicQueue:
      row.show_in_public_queue !== false && row.showInPublicQueue !== false,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    updatedAt: row.updated_at || row.updatedAt || row.created_at || new Date().toISOString(),
  };
}

function toPublicQueueRow(entry) {
  return {
    id: entry.id,
    ticketNumber: entry.ticketNumber,
    packageId: entry.packageId,
    packageTitle: entry.packageTitle,
    clientLabel: maskClientHandle(entry.clientHandle, entry.clientName),
    stage: entry.stage,
    progressPercent: entry.progressPercent,
    artistNotes: entry.artistNotes || '',
    updatedAt: entry.updatedAt || entry.createdAt,
  };
}

async function fetchTableFromSupabase(cfg, table, orderQuery = '', authOverride = null) {
  if (!cfg.configured) return null;
  const apiKey = authOverride?.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
  const authToken = authOverride?.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;
  try {
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/${table}?select=*${orderQuery ? `&order=${orderQuery}` : ''}`,
      {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${authToken}`,
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json().catch(() => null);
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

export async function loadArtworksData({ includeDrafts = false, authOverride = null } = {}) {
  const cfg = resolveSupabaseServerConfig();
  const supaRows = await fetchTableFromSupabase(
    cfg,
    'portfolio_artworks',
    'sort_order.asc,created_at.desc',
    authOverride
  );
  const localRaw = readLocalStoreRaw();
  const localList = Array.isArray(localRaw?.portfolioArtworks)
    ? localRaw.portfolioArtworks.map(mapArtworkRow).filter(Boolean)
    : DEFAULT_PORTFOLIO_ARTWORKS.map(mapArtworkRow);

  const list =
    supaRows && supaRows.length > 0
      ? supaRows.map(mapArtworkRow).filter(Boolean)
      : localList;

  const filtered = includeDrafts ? list : list.filter((a) => a.status === 'published');
  return filtered.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
}

export async function loadCommissionPackagesData({ includeInactive = false, authOverride = null } = {}) {
  const cfg = resolveSupabaseServerConfig();
  const supaRows = await fetchTableFromSupabase(
    cfg,
    'commission_packages',
    'sort_order.asc',
    authOverride
  );
  const localRaw = readLocalStoreRaw();
  const localList = Array.isArray(localRaw?.commissionPackages)
    ? localRaw.commissionPackages.map(mapPackageRow).filter(Boolean)
    : DEFAULT_COMMISSION_PACKAGES.map(mapPackageRow);

  const list =
    supaRows && supaRows.length > 0
      ? supaRows.map(mapPackageRow).filter(Boolean)
      : localList;

  const filtered = includeInactive ? list : list.filter((p) => p.active !== false);
  return filtered.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
}

export async function loadCommissionRequestsData({ authOverride = null } = {}) {
  const cfg = resolveSupabaseServerConfig();
  const canReadSupabase = Boolean(cfg.configured && (cfg.serviceRoleKey || authOverride?.restAuthToken));
  let supaList = [];
  if (canReadSupabase) {
    const supaRows = await fetchTableFromSupabase(
      cfg,
      'commission_requests',
      'created_at.desc',
      authOverride
    );
    if (Array.isArray(supaRows)) {
      supaList = supaRows.map(mapCommissionRow).filter(Boolean);
    }
  }

  const localRaw = readLocalStoreRaw();
  const localList = Array.isArray(localRaw?.commissionRequests)
    ? localRaw.commissionRequests.map(mapCommissionRow).filter(Boolean)
    : [];

  if (supaList.length === 0) {
    return localList.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }
  if (localList.length === 0) {
    return supaList;
  }

  // Merge both sources deduplicated by id (or ticketNumber), keeping Supabase as canonical when present
  const mergedMap = new Map();
  for (const item of supaList) {
    if (item?.id) mergedMap.set(item.id, item);
  }
  for (const item of localList) {
    if (!item?.id) continue;
    if (!mergedMap.has(item.id)) {
      const sameTicket = Array.from(mergedMap.values()).some(
        (existing) => existing.ticketNumber && item.ticketNumber && existing.ticketNumber === item.ticketNumber
      );
      if (!sameTicket) {
        mergedMap.set(item.id, item);
      }
    }
  }

  return Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}

export async function handleGetArtworks(req) {
  const includeDrafts = String(req.query?.includeDrafts || '').toLowerCase() === 'true';
  let authOverride = null;
  if (includeDrafts) {
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      return { status: admin.status || 403, body: { success: false, error: admin.error } };
    }
    authOverride = admin;
  }
  const artworks = await loadArtworksData({ includeDrafts, authOverride });
  return { status: 200, body: artworks };
}

export async function handleGetCommissionsPublic() {
  const localRaw = readLocalStoreRaw();
  const supaSettings = await fetchSupabaseSettings();
  const mergedSettings = mergeWithDefaultSettings(supaSettings, localRaw?.settings);
  const availability = {
    ...DEFAULT_COMMISSION_SETTINGS,
    ...(mergedSettings?.commissionSettings || {}),
  };
  const announcements = Array.isArray(mergedSettings?.announcements) && mergedSettings.announcements.length > 0
    ? mergedSettings.announcements
    : DEFAULT_ANNOUNCEMENTS;

  const [packages, allRequests] = await Promise.all([
    loadCommissionPackagesData({ includeInactive: false }),
    loadCommissionRequestsData(),
  ]);

  const queue = allRequests
    .filter((entry) => entry.showInPublicQueue !== false && entry.stage !== 'declined' && entry.stage !== 'cancelled')
    .map(toPublicQueueRow);

  return {
    status: 200,
    body: {
      availability,
      packages,
      queue,
      announcements,
    },
  };
}

export async function handleSubmitCommissionRequest(req) {
  const body = await readJsonBody(req);
  const clientName = String(body?.clientName || '').trim();
  const clientHandle = String(body?.clientHandle || '').trim();
  const clientEmail = String(body?.clientEmail || '').trim().toLowerCase();
  const preferredContact = String(body?.preferredContact || 'email').trim().toLowerCase();
  const packageId = String(body?.packageId || '').trim();
  const budget = String(body?.budget || '').trim().slice(0, 80);
  const deadline = String(body?.deadline || '').trim().slice(0, 80);
  const characterBrief = String(body?.characterBrief || '').trim();
  const referenceUrls = String(body?.referenceUrls || '').trim();
  const attachments = sanitizeAttachments(body?.attachments);
  const acceptedTerms = Boolean(body?.acceptedTerms);
  const requestedAddonIds = Array.isArray(body?.addonIds) ? body.addonIds.map((x) => String(x)) : [];

  if (!clientName) {
    return { status: 400, body: { success: false, error: 'Please enter your name or nickname.' } };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clientEmail)) {
    return { status: 400, body: { success: false, error: 'Please provide a valid email address so we can reply.' } };
  }
  if (!packageId) {
    return { status: 400, body: { success: false, error: 'Please select a commission category.' } };
  }
  if (characterBrief.length < 15) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Please share at least a short description of your character, pose, and preferences.',
      },
    };
  }
  if (!acceptedTerms) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Please review and accept the Commission Terms of Service before submitting.',
      },
    };
  }

  const localRaw = readLocalStoreRaw();
  const supaSettings = await fetchSupabaseSettings();
  const mergedSettings = mergeWithDefaultSettings(supaSettings, localRaw?.settings);
  const commissionSettings = {
    ...DEFAULT_COMMISSION_SETTINGS,
    ...(mergedSettings?.commissionSettings || {}),
  };

  if (commissionSettings.availabilityStatus === 'closed') {
    return {
      status: 409,
      body: {
        success: false,
        error: 'Commissions are currently closed while active queue slots are being completed.',
      },
    };
  }

  const packages = await loadCommissionPackagesData({ includeInactive: false });
  const selectedPkg = packages.find((p) => p.id === packageId || p.slug === packageId);
  if (!selectedPkg) {
    return { status: 404, body: { success: false, error: 'Selected commission tier was not found.' } };
  }

  const matchedAddons = (selectedPkg.addons || []).filter((addon) =>
    requestedAddonIds.includes(String(addon.id))
  );
  const addonsTotal = matchedAddons.reduce((sum, a) => sum + Number(a.price || 0), 0);
  const estimatedTotal = Number((Number(selectedPkg.basePrice || 0) + addonsTotal).toFixed(2));

  const nowIso = new Date().toISOString();
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const ticketNumber = `CHM-${randomDigits}`;
  const entry = {
    id: `comm-${crypto.randomUUID().slice(0, 10)}`,
    ticketNumber,
    packageId: selectedPkg.id,
    packageTitle: stripRichTextMarkers(selectedPkg.title) || selectedPkg.title,
    clientName: clientName.slice(0, 120),
    clientHandle: clientHandle.slice(0, 80),
    clientEmail: clientEmail.slice(0, 180),
    preferredContact: ['email', 'instagram', 'discord', 'twitter'].includes(preferredContact)
      ? preferredContact
      : 'email',
    selectedAddons: matchedAddons,
    estimatedTotal,
    budget,
    deadline,
    characterBrief: characterBrief.slice(0, 2500),
    referenceUrls: referenceUrls.slice(0, 1000),
    attachments,
    stage: 'pending_review',
    progressPercent: 10,
    paymentStatus: 'unpaid',
    acceptedTerms: true,
    artistNotes: 'Awaiting artist review & slot confirmation.',
    privateAdminNotes: '',
    completedWorkUrl: '',
    completedNotes: '',
    completedAt: null,
    showInPublicQueue: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const cfg = resolveSupabaseServerConfig();
  let persistedSupabase = false;
  let supabaseErrorMsg = '';
  if (cfg.configured) {
    const apiKey = cfg.serviceRoleKey || cfg.anonKey;
    const preferHeader = cfg.serviceRoleKey ? 'return=representation' : 'return=minimal';

    const basePayload = {
      id: entry.id,
      ticket_number: entry.ticketNumber,
      package_id: entry.packageId,
      package_title: entry.packageTitle,
      client_name: entry.clientName,
      client_handle: entry.clientHandle,
      client_email: entry.clientEmail,
      preferred_contact: entry.preferredContact,
      selected_addons: entry.selectedAddons,
      estimated_total: entry.estimatedTotal,
      character_brief: entry.characterBrief,
      reference_urls: entry.referenceUrls,
      stage: entry.stage,
      progress_percent: entry.progressPercent,
      payment_status: entry.paymentStatus,
      accepted_terms: true,
      artist_notes: entry.artistNotes,
      show_in_public_queue: true,
      created_at: entry.createdAt,
      updated_at: entry.updatedAt,
    };

    const extendedPayload = {
      ...basePayload,
      budget: entry.budget,
      deadline: entry.deadline,
      attachments: entry.attachments,
      private_admin_notes: entry.privateAdminNotes,
      completed_work_url: entry.completedWorkUrl,
      completed_notes: entry.completedNotes,
      completed_at: entry.completedAt,
    };

    try {
      let supaRes = await fetch(`${cfg.supabaseUrl}/rest/v1/commission_requests`, {
        method: 'POST',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Prefer: preferHeader,
        },
        body: JSON.stringify(extendedPayload),
      });

      if (!supaRes.ok) {
        const errText = await supaRes.text().catch(() => '');
        if (isMissingColumnError(supaRes.status, errText)) {
          // Graceful fallback if 20261207 migration hasn't been executed in Supabase yet
          const fallbackMetaParts = [];
          if (entry.budget) fallbackMetaParts.push(`Budget: ${entry.budget}`);
          if (entry.deadline) fallbackMetaParts.push(`Deadline: ${entry.deadline}`);
          const fallbackRefUrls = fallbackMetaParts.length
            ? [entry.referenceUrls, fallbackMetaParts.join(' · ')].filter(Boolean).join('\n')
            : entry.referenceUrls;

          supaRes = await fetch(`${cfg.supabaseUrl}/rest/v1/commission_requests`, {
            method: 'POST',
            headers: {
              apikey: apiKey,
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
              Prefer: preferHeader,
            },
            body: JSON.stringify({
              ...basePayload,
              reference_urls: fallbackRefUrls.slice(0, 1000),
            }),
          });
        } else {
          supabaseErrorMsg = errText;
        }
      }

      if (supaRes.ok) {
        persistedSupabase = true;
      } else if (!supabaseErrorMsg) {
        supabaseErrorMsg = await supaRes.text().catch(() => `HTTP ${supaRes.status}`);
      }
    } catch (err) {
      supabaseErrorMsg = err?.message || 'Unable to connect to Supabase.';
    }
  }

  let persistedLocal = false;
  if (!isServerlessReadOnlyEnv()) {
    const storeTarget = localRaw && typeof localRaw === 'object' ? localRaw : {};
    const existingList = Array.isArray(storeTarget.commissionRequests)
      ? storeTarget.commissionRequests
      : [];
    storeTarget.commissionRequests = [entry, ...existingList];
    writeLocalStoreRaw(storeTarget);
    persistedLocal = true;
  }

  if (cfg.configured && !persistedSupabase && !persistedLocal) {
    console.error('Failed to persist commission request to Supabase:', supabaseErrorMsg);
    const lowerErr = String(supabaseErrorMsg || '').toLowerCase();
    const isMissingTable =
      lowerErr.includes('pgrst205') ||
      lowerErr.includes('42p01') ||
      lowerErr.includes('does not exist') ||
      lowerErr.includes('schema cache');
    return {
      status: 500,
      body: {
        success: false,
        error: isMissingTable
          ? 'The commission_requests table is not set up in Supabase yet. Please run supabase/migrations/20261207_commission_management_expansion.sql in your Supabase SQL Editor.'
          : 'Could not save your commission request to the database. Please ensure the commission_requests table and permissions are configured in Supabase.',
      },
    };
  }

  // Non-blocking confirmation & all-admin notification emails
  let adminEmailSummary = {
    delivered: false,
    recipients: [],
    deliveredRecipients: [],
    provider: null,
    error: null,
  };
  try {
    const addonSummary =
      matchedAddons.length > 0
        ? matchedAddons.map((a) => `${a.label} (+$${Number(a.price).toFixed(2)})`).join(', ')
        : 'None';

    const safeClientName = escapeHtml(entry.clientName);
    const safeClientEmail = escapeHtml(entry.clientEmail);
    const safeClientHandle = escapeHtml(entry.clientHandle || 'N/A');
    const safePreferredContact = escapeHtml(entry.preferredContact);
    const safePackageTitle = escapeHtml(entry.packageTitle);
    const safeTicketNumber = escapeHtml(entry.ticketNumber);
    const safeAddonSummary = escapeHtml(addonSummary);
    const safeBudget = escapeHtml(entry.budget || 'Not specified');
    const safeDeadline = escapeHtml(entry.deadline || 'Flexible');
    const safeRefs = escapeHtml(entry.referenceUrls || 'None');
    const safeBriefHtml = escapeHtml(entry.characterBrief).replace(/\n/g, '<br/>');

    const customerEmailResult = await sendEmailViaProvider({
      to: entry.clientEmail,
      subject: `Cheumeitzii Commission Request Received · ${entry.ticketNumber}`,
      text: `Hi ${entry.clientName},\n\nThank you for requesting a ${entry.packageTitle} commission with Cheumeitzii!\n\nTicket: ${entry.ticketNumber}\nSelected Add-ons: ${addonSummary}\nEstimated Total: $${entry.estimatedTotal.toFixed(2)} USD${entry.budget ? `\nBudget: ${entry.budget}` : ''}${entry.deadline ? `\nDeadline: ${entry.deadline}` : ''}\n\nI will review your references and reply via ${entry.preferredContact} (${entry.clientHandle || entry.clientEmail}) with slot confirmation and invoice details.\n\nWarmly,\nMei / Cheumeitzii`,
      html: `<div style="background:#FFFDFB;padding:24px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#26201F;"><div style="max-width:600px;margin:0 auto;background:#FAF5F0;border:1px solid #EAE1DA;border-radius:20px;padding:24px;"><p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#B04E45;">Commission Request Received · Cheumeitzii</p><p style="margin:0 0 12px;font-size:14px;">Hi <strong>${safeClientName}</strong>,</p><p style="margin:0 0 14px;font-size:14px;">Thank you for submitting a custom <strong>${safePackageTitle}</strong> commission request with Cheumeitzii!</p><div style="background:#FFFCF7;border:1px solid #EADCC8;border-radius:14px;padding:16px;font-size:13px;line-height:1.6;"><p style="margin:0 0 6px;"><strong>Queue Ticket:</strong> ${safeTicketNumber}</p><p style="margin:0 0 6px;"><strong>Add-ons:</strong> ${safeAddonSummary}</p><p style="margin:0 0 6px;"><strong>Estimated Total:</strong> $${entry.estimatedTotal.toFixed(2)} USD</p>${entry.budget ? `<p style="margin:0 0 6px;"><strong>Budget:</strong> ${safeBudget}</p>` : ''}${entry.deadline ? `<p style="margin:0;"><strong>Target Deadline:</strong> ${safeDeadline}</p>` : ''}</div><p style="margin:14px 0 0;font-size:13px;">I will review your brief and follow up via ${safePreferredContact} (${escapeHtml(entry.clientHandle || entry.clientEmail)}) soon!</p><p style="margin:14px 0 0;font-size:12px;color:#7A6B66;">Warmly,<br/><strong>Mei ♡ · Cheumeitzii Studio</strong></p></div></div>`,
    });

    await recordEmailLog({
      emailType: 'commission_confirmation',
      recipientEmail: entry.clientEmail,
      orderNumber: entry.ticketNumber,
      subject: `Cheumeitzii Commission Request Received · ${entry.ticketNumber}`,
      provider: customerEmailResult.provider || 'unconfigured',
      providerMessageId: customerEmailResult.messageId || null,
      status: customerEmailResult.delivered ? 'sent' : 'failed',
      errorMessage: customerEmailResult.error || null,
    });

    const adminSubject = `[Cheumeitzii Commission] ${entry.ticketNumber}: ${entry.packageTitle} from ${entry.clientName}`;
    const adminText = `New Commission Request\n\nTicket: ${entry.ticketNumber}\nClient: ${entry.clientName} (${entry.clientEmail})\nHandle: ${entry.clientHandle || 'N/A'}\nPreferred Contact: ${entry.preferredContact}\nTier: ${entry.packageTitle}\nAdd-ons: ${addonSummary}\nEstimated Total: $${entry.estimatedTotal.toFixed(2)} USD\nBudget: ${entry.budget || 'Not specified'}\nDeadline: ${entry.deadline || 'Flexible'}\nReference Links: ${entry.referenceUrls || 'None'}\nAttachments: ${entry.attachments.length} file(s)\n\nCharacter Brief:\n${entry.characterBrief}\n\nYou can review and accept this request in the Admin Dashboard under Commissions -> Commission Requests.`;
    const adminHtml = `<div style="background:#FFFDFB;padding:24px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#26201F;"><div style="max-width:600px;margin:0 auto;background:#FAF5F0;border:1px solid #EAE1DA;border-radius:20px;padding:24px;"><p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#B04E45;">New Commission Request · ${safeTicketNumber}</p><h2 style="margin:0 0 14px;font-size:20px;color:#292929;">${safePackageTitle} — ${safeClientName}</h2><div style="background:#FFFCF7;border:1px solid #EADCC8;border-radius:14px;padding:16px;margin-bottom:16px;font-size:13px;line-height:1.6;"><p style="margin:0 0 6px;"><strong>Client:</strong> ${safeClientName} (<a href="mailto:${safeClientEmail}" style="color:#A64B3C;">${safeClientEmail}</a>)</p><p style="margin:0 0 6px;"><strong>Handle:</strong> ${safeClientHandle} (via ${safePreferredContact})</p><p style="margin:0 0 6px;"><strong>Tier:</strong> ${safePackageTitle}</p><p style="margin:0 0 6px;"><strong>Add-ons:</strong> ${safeAddonSummary}</p><p style="margin:0 0 6px;"><strong>Estimated Total:</strong> $${entry.estimatedTotal.toFixed(2)} USD</p><p style="margin:0 0 6px;"><strong>Budget:</strong> ${safeBudget}</p><p style="margin:0 0 6px;"><strong>Deadline:</strong> ${safeDeadline}</p><p style="margin:0 0 6px;"><strong>Reference Links:</strong> ${safeRefs}</p><p style="margin:0;"><strong>Image Attachments:</strong> ${entry.attachments.length}</p></div><div style="background:#FFFFFF;border:1px solid #EADCC8;border-radius:14px;padding:16px;font-size:14px;line-height:1.65;color:#292929;">${safeBriefHtml}</div><p style="margin:16px 0 0;font-size:12px;color:#777777;">Manage this request in your Cheumeitzii Admin Dashboard under Commissions → Commission Requests.</p></div></div>`;

    adminEmailSummary = await sendEmailToAllAdmins({
      emailType: 'commission_admin_notification',
      orderNumber: entry.ticketNumber,
      subject: adminSubject,
      text: adminText,
      html: adminHtml,
      replyTo: entry.clientEmail,
      settings: mergedSettings,
      supaConfig: cfg,
    });
  } catch {
    // Email failure should never block submission persistence
  }

  return {
    status: 201,
    body: {
      success: true,
      persistedSupabase,
      persistedLocal,
      adminEmailDelivered: Boolean(adminEmailSummary.delivered),
      notifiedAdminCount: Array.isArray(adminEmailSummary.recipients)
        ? adminEmailSummary.recipients.length
        : 0,
      request: toPublicQueueRow(entry),
      ticketNumber: entry.ticketNumber,
      estimatedTotal: entry.estimatedTotal,
    },
  };
}

export async function handleAdminGetPortfolioAndCommissions(req) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status || 403, body: { success: false, error: admin.error } };
  }
  const [artworks, packages, requests] = await Promise.all([
    loadArtworksData({ includeDrafts: true, authOverride: admin }),
    loadCommissionPackagesData({ includeInactive: true, authOverride: admin }),
    loadCommissionRequestsData({ authOverride: admin }),
  ]);
  return {
    status: 200,
    body: {
      success: true,
      artworks,
      packages,
      requests,
    },
  };
}

/**
 * @param {any} req
 * @param {string | null} [id]
 */
export async function handleAdminSaveArtwork(req, id = null) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status || 403, body: { success: false, error: admin.error } };
  }
  const body = await readJsonBody(req);
  const title = String(body?.title || '').trim();
  const imageUrl = String(body?.imageUrl || '').trim();
  if (!title || !imageUrl) {
    return { status: 400, body: { success: false, error: 'Artwork title and preview image are required.' } };
  }

  const artworks = await loadArtworksData({ includeDrafts: true, authOverride: admin });
  const targetId = id || String(body?.id || `art-${Date.now()}`);
  const existing = artworks.find((a) => a.id === targetId);
  const nowIso = new Date().toISOString();

  const artwork = {
    id: targetId,
    title,
    category: String(body?.category || existing?.category || 'digital-illustration'),
    collectionName: String(body?.collectionName ?? existing?.collectionName ?? 'Cheumeitzii World'),
    imageUrl,
    caption: String(body?.caption ?? existing?.caption ?? ''),
    description: String(body?.description ?? existing?.description ?? ''),
    yearLabel: String(body?.yearLabel ?? existing?.yearLabel ?? '2026'),
    medium: String(body?.medium ?? existing?.medium ?? 'Digital Illustration'),
    featured: body?.featured !== undefined ? Boolean(body.featured) : Boolean(existing?.featured),
    sortOrder: Number(body?.sortOrder ?? existing?.sortOrder ?? artworks.length + 1),
    status: body?.status === 'draft' ? 'draft' : 'published',
    createdAt: existing?.createdAt || nowIso,
  };

  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured) {
    const apiKey = admin.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
    const authToken = admin.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/portfolio_artworks?on_conflict=id`, {
        method: 'POST',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify({
          id: artwork.id,
          title: artwork.title,
          category: artwork.category,
          collection_name: artwork.collectionName,
          image_url: artwork.imageUrl,
          caption: artwork.caption,
          description: artwork.description,
          year_label: artwork.yearLabel,
          medium: artwork.medium,
          featured: artwork.featured,
          sort_order: artwork.sortOrder,
          status: artwork.status,
          created_at: artwork.createdAt,
          updated_at: nowIso,
        }),
      });
    } catch {
      // Ignore if migration hasn't run yet
    }
  }

  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw() || {};
    const list = Array.isArray(localRaw.portfolioArtworks)
      ? [...localRaw.portfolioArtworks]
      : [...DEFAULT_PORTFOLIO_ARTWORKS];
    const idx = list.findIndex((a) => a.id === artwork.id);
    if (idx >= 0) list[idx] = artwork;
    else list.unshift(artwork);
    localRaw.portfolioArtworks = list;
    writeLocalStoreRaw(localRaw);
  }

  return { status: 200, body: { success: true, artwork } };
}

export async function handleAdminDeleteArtwork(req, id) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status || 403, body: { success: false, error: admin.error } };
  }
  const cleanId = String(id || '').trim();
  if (!cleanId) {
    return { status: 400, body: { success: false, error: 'Missing artwork ID.' } };
  }

  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured) {
    const apiKey = admin.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
    const authToken = admin.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/portfolio_artworks?id=eq.${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${authToken}`,
        },
      });
    } catch {
      // Ignore
    }
  }

  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw() || {};
    const list = Array.isArray(localRaw.portfolioArtworks)
      ? localRaw.portfolioArtworks
      : [...DEFAULT_PORTFOLIO_ARTWORKS];
    localRaw.portfolioArtworks = list.filter((a) => a.id !== cleanId);
    writeLocalStoreRaw(localRaw);
  }

  return { status: 200, body: { success: true } };
}

export async function handleAdminUpdateCommissionRequest(req, id) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status || 403, body: { success: false, error: admin.error } };
  }
  const cleanId = String(id || '').trim();
  const body = await readJsonBody(req);
  const requests = await loadCommissionRequestsData({ authOverride: admin });
  const existing = requests.find((r) => r.id === cleanId);
  if (!existing) {
    return { status: 404, body: { success: false, error: 'Commission request not found.' } };
  }

  const nextStage = String(body?.stage || existing.stage);
  const nowIso = new Date().toISOString();
  const nextCompletedAt =
    body?.completedAt !== undefined
      ? body.completedAt
      : nextStage === 'completed'
        ? existing.completedAt || nowIso
        : existing.completedAt || null;

  const updated = {
    ...existing,
    stage: nextStage,
    progressPercent:
      body?.progressPercent !== undefined
        ? Math.max(0, Math.min(100, Number(body.progressPercent)))
        : stageProgressDefault(nextStage),
    paymentStatus: String(body?.paymentStatus ?? existing.paymentStatus),
    budget: body?.budget !== undefined ? String(body.budget).slice(0, 80) : existing.budget || '',
    deadline: body?.deadline !== undefined ? String(body.deadline).slice(0, 80) : existing.deadline || '',
    artistNotes: body?.artistNotes !== undefined ? String(body.artistNotes) : existing.artistNotes,
    privateAdminNotes:
      body?.privateAdminNotes !== undefined
        ? String(body.privateAdminNotes)
        : existing.privateAdminNotes || '',
    completedWorkUrl:
      body?.completedWorkUrl !== undefined
        ? sanitizeSafeWebUrl(body.completedWorkUrl)
        : existing.completedWorkUrl || '',
    completedNotes:
      body?.completedNotes !== undefined
        ? String(body.completedNotes)
        : existing.completedNotes || '',
    completedAt: nextCompletedAt,
    showInPublicQueue:
      body?.showInPublicQueue !== undefined ? Boolean(body.showInPublicQueue) : existing.showInPublicQueue,
    updatedAt: nowIso,
  };

  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured) {
    const apiKey = admin.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
    const authToken = admin.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;
    const basePatch = {
      stage: updated.stage,
      progress_percent: updated.progressPercent,
      payment_status: updated.paymentStatus,
      artist_notes: updated.artistNotes,
      show_in_public_queue: updated.showInPublicQueue,
      updated_at: updated.updatedAt,
    };
    const extendedPatch = {
      ...basePatch,
      budget: updated.budget,
      deadline: updated.deadline,
      private_admin_notes: updated.privateAdminNotes,
      completed_work_url: updated.completedWorkUrl,
      completed_notes: updated.completedNotes,
      completed_at: updated.completedAt,
    };

    try {
      let supaRes = await fetch(
        `${cfg.supabaseUrl}/rest/v1/commission_requests?id=eq.${encodeURIComponent(cleanId)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: apiKey,
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(extendedPatch),
        }
      );

      if (!supaRes.ok) {
        const errText = await supaRes.text().catch(() => '');
        if (isMissingColumnError(supaRes.status, errText)) {
          supaRes = await fetch(
            `${cfg.supabaseUrl}/rest/v1/commission_requests?id=eq.${encodeURIComponent(cleanId)}`,
            {
              method: 'PATCH',
              headers: {
                apikey: apiKey,
                Authorization: `Bearer ${authToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(basePatch),
            }
          );
        }
      }
    } catch {
      // Ignore if table hasn't been created yet
    }
  }

  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw() || {};
    const list = Array.isArray(localRaw.commissionRequests)
      ? [...localRaw.commissionRequests]
      : [];
    const idx = list.findIndex((r) => r.id === cleanId);
    if (idx >= 0) list[idx] = updated;
    else list.unshift(updated);
    localRaw.commissionRequests = list;
    writeLocalStoreRaw(localRaw);
  }

  return { status: 200, body: { success: true, request: updated } };
}

export async function handleAdminDeleteCommissionRequest(req, id) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status || 403, body: { success: false, error: admin.error } };
  }
  const cleanId = String(id || '').trim();
  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured) {
    const apiKey = admin.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
    const authToken = admin.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/commission_requests?id=eq.${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${authToken}`,
        },
      });
    } catch {
      // Ignore
    }
  }

  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw() || {};
    const list = Array.isArray(localRaw.commissionRequests)
      ? localRaw.commissionRequests
      : [];
    localRaw.commissionRequests = list.filter((r) => r.id !== cleanId);
    writeLocalStoreRaw(localRaw);
  }

  return { status: 200, body: { success: true } };
}

/**
 * @param {any} req
 * @param {string | null} [id]
 */
export async function handleAdminSaveCommissionPackage(req, id = null) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status || 403, body: { success: false, error: admin.error } };
  }
  const body = await readJsonBody(req);
  const packages = await loadCommissionPackagesData({ includeInactive: true, authOverride: admin });
  const targetId = id || String(body?.id || `comm-${Date.now()}`);
  const existing = packages.find((p) => p.id === targetId);
  const title = String(body?.title ?? existing?.title ?? '').trim();
  if (!title) {
    return { status: 400, body: { success: false, error: 'Commission package title is required.' } };
  }

  const slugBase = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || targetId;

  const pkg = {
    id: targetId,
    slug: String(body?.slug || existing?.slug || slugBase),
    title,
    subtitle: String(body?.subtitle ?? existing?.subtitle ?? ''),
    description: String(body?.description ?? existing?.description ?? ''),
    basePrice: Number(body?.basePrice ?? existing?.basePrice ?? 15),
    priceRange: String(body?.priceRange ?? existing?.priceRange ?? ''),
    turnaroundDays: String(body?.turnaroundDays ?? existing?.turnaroundDays ?? '5–10 days'),
    sampleImages: Array.isArray(body?.sampleImages)
      ? body.sampleImages.map((u) => String(u).trim()).filter(Boolean)
      : existing?.sampleImages || [],
    includedItems: Array.isArray(body?.includedItems)
      ? body.includedItems.map((i) => String(i).trim()).filter(Boolean)
      : existing?.includedItems || [],
    addons: Array.isArray(body?.addons)
      ? body.addons
          .filter((a) => a && String(a.label || '').trim())
          .map((a) => ({
            id: String(a.id || `addon-${crypto.randomUUID().slice(0, 6)}`),
            label: String(a.label).trim(),
            price: Number(a.price || 0),
          }))
      : existing?.addons || [],
    active: body?.active !== undefined ? Boolean(body.active) : existing?.active !== false,
    sortOrder: Number(body?.sortOrder ?? existing?.sortOrder ?? packages.length + 1),
  };

  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured) {
    const apiKey = admin.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
    const authToken = admin.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;
    const basePkgPayload = {
      id: pkg.id,
      slug: pkg.slug,
      title: pkg.title,
      subtitle: pkg.subtitle,
      description: pkg.description,
      base_price: pkg.basePrice,
      turnaround_days: pkg.turnaroundDays,
      sample_images: pkg.sampleImages,
      included_items: pkg.includedItems,
      addons: pkg.addons,
      active: pkg.active,
      sort_order: pkg.sortOrder,
      updated_at: new Date().toISOString(),
    };

    try {
      let supaRes = await fetch(`${cfg.supabaseUrl}/rest/v1/commission_packages?on_conflict=id`, {
        method: 'POST',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify({
          ...basePkgPayload,
          price_range: pkg.priceRange,
        }),
      });

      if (!supaRes.ok) {
        const errText = await supaRes.text().catch(() => '');
        if (isMissingColumnError(supaRes.status, errText)) {
          await fetch(`${cfg.supabaseUrl}/rest/v1/commission_packages?on_conflict=id`, {
            method: 'POST',
            headers: {
              apikey: apiKey,
              Authorization: `Bearer ${authToken}`,
              'Content-Type': 'application/json',
              Prefer: 'resolution=merge-duplicates,return=representation',
            },
            body: JSON.stringify(basePkgPayload),
          });
        }
      }
    } catch {
      // Ignore if migration hasn't run yet
    }
  }

  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw() || {};
    const list = Array.isArray(localRaw.commissionPackages)
      ? [...localRaw.commissionPackages]
      : [...DEFAULT_COMMISSION_PACKAGES];
    const idx = list.findIndex((p) => p.id === pkg.id);
    if (idx >= 0) list[idx] = pkg;
    else list.push(pkg);
    localRaw.commissionPackages = list;
    writeLocalStoreRaw(localRaw);
  }

  return { status: 200, body: { success: true, package: pkg } };
}

export async function handleAdminDeleteCommissionPackage(req, id) {
  const admin = await verifyAdminRequest(req);
  if (!admin.ok) {
    return { status: admin.status || 403, body: { success: false, error: admin.error } };
  }
  const cleanId = String(id || '').trim();
  if (!cleanId) {
    return { status: 400, body: { success: false, error: 'Missing commission package ID.' } };
  }

  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured) {
    const apiKey = admin.restApiKey || cfg.serviceRoleKey || cfg.anonKey;
    const authToken = admin.restAuthToken || cfg.serviceRoleKey || cfg.anonKey;
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/commission_packages?id=eq.${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${authToken}`,
        },
      });
    } catch {
      // Ignore
    }
  }

  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw() || {};
    const list = Array.isArray(localRaw.commissionPackages)
      ? localRaw.commissionPackages
      : [...DEFAULT_COMMISSION_PACKAGES];
    localRaw.commissionPackages = list.filter((p) => p.id !== cleanId);
    writeLocalStoreRaw(localRaw);
  }

  return { status: 200, body: { success: true } };
}
