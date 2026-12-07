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
  DEFAULT_COMMISSION_QUEUE,
  DEFAULT_ANNOUNCEMENTS,
} from './portfolio-commissions-data.js';
import { fetchSupabaseSettings, mergeWithDefaultSettings } from './settings-service.js';
import { sendEmailViaProvider, recordEmailLog, STORE_CONTACT_EMAIL } from './email-service.js';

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
    characterBrief: String(row.character_brief ?? row.characterBrief ?? ''),
    referenceUrls: String(row.reference_urls ?? row.referenceUrls ?? ''),
    stage,
    progressPercent: Number(row.progress_percent ?? row.progressPercent ?? stageProgressDefault(stage)),
    paymentStatus: String(row.payment_status ?? row.paymentStatus ?? 'unpaid'),
    acceptedTerms: Boolean(row.accepted_terms ?? row.acceptedTerms ?? true),
    artistNotes: String(row.artist_notes ?? row.artistNotes ?? ''),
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

async function fetchTableFromSupabase(cfg, table, orderQuery = '') {
  if (!cfg.configured) return null;
  const key = cfg.serviceRoleKey || cfg.anonKey;
  try {
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/${table}?select=*${orderQuery ? `&order=${orderQuery}` : ''}`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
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

export async function loadArtworksData({ includeDrafts = false } = {}) {
  const cfg = resolveSupabaseServerConfig();
  const supaRows = await fetchTableFromSupabase(cfg, 'portfolio_artworks', 'sort_order.asc,created_at.desc');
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

export async function loadCommissionPackagesData({ includeInactive = false } = {}) {
  const cfg = resolveSupabaseServerConfig();
  const supaRows = await fetchTableFromSupabase(cfg, 'commission_packages', 'sort_order.asc');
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

export async function loadCommissionRequestsData() {
  const cfg = resolveSupabaseServerConfig();
  if (cfg.configured && cfg.serviceRoleKey) {
    const supaRows = await fetchTableFromSupabase(cfg, 'commission_requests', 'created_at.desc');
    if (supaRows && supaRows.length > 0) {
      return supaRows.map(mapCommissionRow).filter(Boolean);
    }
  }
  const localRaw = readLocalStoreRaw();
  if (Array.isArray(localRaw?.commissionRequests) && localRaw.commissionRequests.length > 0) {
    return localRaw.commissionRequests.map(mapCommissionRow).filter(Boolean);
  }
  return DEFAULT_COMMISSION_QUEUE.map(mapCommissionRow);
}

export async function handleGetArtworks(req) {
  const includeDrafts = String(req.query?.includeDrafts || '').toLowerCase() === 'true';
  if (includeDrafts) {
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      return { status: admin.status || 403, body: { success: false, error: admin.error } };
    }
  }
  const artworks = await loadArtworksData({ includeDrafts });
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
  const characterBrief = String(body?.characterBrief || '').trim();
  const referenceUrls = String(body?.referenceUrls || '').trim();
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
    packageTitle: selectedPkg.title,
    clientName: clientName.slice(0, 120),
    clientHandle: clientHandle.slice(0, 80),
    clientEmail: clientEmail.slice(0, 180),
    preferredContact: ['email', 'instagram', 'discord', 'twitter'].includes(preferredContact)
      ? preferredContact
      : 'email',
    selectedAddons: matchedAddons,
    estimatedTotal,
    characterBrief: characterBrief.slice(0, 2500),
    referenceUrls: referenceUrls.slice(0, 1000),
    stage: 'pending_review',
    progressPercent: 10,
    paymentStatus: 'unpaid',
    acceptedTerms: true,
    artistNotes: 'Awaiting artist review & slot confirmation.',
    showInPublicQueue: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const cfg = resolveSupabaseServerConfig();
  let persistedSupabase = false;
  if (cfg.configured) {
    const apiKey = cfg.serviceRoleKey || cfg.anonKey;
    try {
      const supaRes = await fetch(`${cfg.supabaseUrl}/rest/v1/commission_requests`, {
        method: 'POST',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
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
        }),
      });
      if (supaRes.ok) {
        persistedSupabase = true;
      }
    } catch {
      // Fall back to local store below if table isn't migrated yet
    }
  }

  if (!isServerlessReadOnlyEnv() && localRaw && typeof localRaw === 'object') {
    const existingList = Array.isArray(localRaw.commissionRequests)
      ? localRaw.commissionRequests
      : [...DEFAULT_COMMISSION_QUEUE];
    localRaw.commissionRequests = [entry, ...existingList];
    writeLocalStoreRaw(localRaw);
  }

  // Non-blocking confirmation & artist notification emails
  try {
    const addonSummary =
      matchedAddons.length > 0
        ? matchedAddons.map((a) => `${a.label} (+$${Number(a.price).toFixed(2)})`).join(', ')
        : 'None';
    const customerEmailResult = await sendEmailViaProvider({
      to: entry.clientEmail,
      subject: `Cheumeitzii Commission Request Received · ${entry.ticketNumber}`,
      text: `Hi ${entry.clientName},\n\nThank you for requesting a ${entry.packageTitle} commission with Cheumeitzii!\n\nTicket: ${entry.ticketNumber}\nSelected Add-ons: ${addonSummary}\nEstimated Total: $${entry.estimatedTotal.toFixed(2)} USD\n\nI will review your references and reply via ${entry.preferredContact} (${entry.clientHandle || entry.clientEmail}) with slot confirmation and invoice details.\n\nWarmly,\nMei / Cheumeitzii`,
      html: `<p>Hi <strong>${entry.clientName}</strong>,</p><p>Thank you for submitting a custom <strong>${entry.packageTitle}</strong> commission request with Cheumeitzii!</p><p><strong>Queue Ticket:</strong> ${entry.ticketNumber}<br/><strong>Add-ons:</strong> ${addonSummary}<br/><strong>Estimated Total:</strong> $${entry.estimatedTotal.toFixed(2)} USD</p><p>I will review your brief and follow up via ${entry.preferredContact} (${entry.clientHandle || entry.clientEmail}) soon!</p><p>Warmly,<br/>Cheumeitzii</p>`,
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

    await sendEmailViaProvider({
      to: mergedSettings?.contactEmail || STORE_CONTACT_EMAIL,
      replyTo: entry.clientEmail,
      subject: `New Commission Inquiry (${entry.ticketNumber}): ${entry.packageTitle}`,
      text: `New Commission Request\nTicket: ${entry.ticketNumber}\nClient: ${entry.clientName} (${entry.clientEmail})\nHandle: ${entry.clientHandle || 'N/A'}\nTier: ${entry.packageTitle}\nAdd-ons: ${addonSummary}\nEstimated Total: $${entry.estimatedTotal.toFixed(2)} USD\nReferences: ${entry.referenceUrls || 'None'}\n\nBrief:\n${entry.characterBrief}`,
      html: `<h3>New Commission Inquiry (${entry.ticketNumber})</h3><p><strong>Client:</strong> ${entry.clientName} (${entry.clientEmail})<br/><strong>Handle:</strong> ${entry.clientHandle || 'N/A'} (${entry.preferredContact})<br/><strong>Tier:</strong> ${entry.packageTitle}<br/><strong>Add-ons:</strong> ${addonSummary}<br/><strong>Estimated Total:</strong> $${entry.estimatedTotal.toFixed(2)} USD<br/><strong>Reference Links:</strong> ${entry.referenceUrls || 'None'}</p><p><strong>Brief:</strong><br/>${entry.characterBrief}</p>`,
    });
  } catch {
    // Email failure should never block submission persistence
  }

  return {
    status: 201,
    body: {
      success: true,
      persistedSupabase,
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
    loadArtworksData({ includeDrafts: true }),
    loadCommissionPackagesData({ includeInactive: true }),
    loadCommissionRequestsData(),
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

  const artworks = await loadArtworksData({ includeDrafts: true });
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
  if (cfg.configured && cfg.serviceRoleKey) {
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/portfolio_artworks?on_conflict=id`, {
        method: 'POST',
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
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
  if (cfg.configured && cfg.serviceRoleKey) {
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/portfolio_artworks?id=eq.${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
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
  const requests = await loadCommissionRequestsData();
  const existing = requests.find((r) => r.id === cleanId);
  if (!existing) {
    return { status: 404, body: { success: false, error: 'Commission request not found.' } };
  }

  const nextStage = String(body?.stage || existing.stage);
  const updated = {
    ...existing,
    stage: nextStage,
    progressPercent:
      body?.progressPercent !== undefined
        ? Math.max(0, Math.min(100, Number(body.progressPercent)))
        : stageProgressDefault(nextStage),
    paymentStatus: String(body?.paymentStatus || existing.paymentStatus),
    artistNotes: body?.artistNotes !== undefined ? String(body.artistNotes) : existing.artistNotes,
    showInPublicQueue:
      body?.showInPublicQueue !== undefined ? Boolean(body.showInPublicQueue) : existing.showInPublicQueue,
    updatedAt: new Date().toISOString(),
  };

  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured && cfg.serviceRoleKey) {
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/commission_requests?id=eq.${encodeURIComponent(cleanId)}`, {
        method: 'PATCH',
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stage: updated.stage,
          progress_percent: updated.progressPercent,
          payment_status: updated.paymentStatus,
          artist_notes: updated.artistNotes,
          show_in_public_queue: updated.showInPublicQueue,
          updated_at: updated.updatedAt,
        }),
      });
    } catch {
      // Ignore if table hasn't been created yet
    }
  }

  if (!isServerlessReadOnlyEnv()) {
    const localRaw = readLocalStoreRaw() || {};
    const list = Array.isArray(localRaw.commissionRequests)
      ? [...localRaw.commissionRequests]
      : [...DEFAULT_COMMISSION_QUEUE];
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
  if (cfg.configured && cfg.serviceRoleKey) {
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/commission_requests?id=eq.${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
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
      : [...DEFAULT_COMMISSION_QUEUE];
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
  const packages = await loadCommissionPackagesData({ includeInactive: true });
  const targetId = id || String(body?.id || `comm-${Date.now()}`);
  const existing = packages.find((p) => p.id === targetId);
  const title = String(body?.title ?? existing?.title ?? '').trim();
  if (!title) {
    return { status: 400, body: { success: false, error: 'Commission package title is required.' } };
  }

  const pkg = {
    id: targetId,
    slug: String(body?.slug ?? existing?.slug ?? targetId),
    title,
    subtitle: String(body?.subtitle ?? existing?.subtitle ?? ''),
    description: String(body?.description ?? existing?.description ?? ''),
    basePrice: Number(body?.basePrice ?? existing?.basePrice ?? 15),
    turnaroundDays: String(body?.turnaroundDays ?? existing?.turnaroundDays ?? '5–10 days'),
    sampleImages: Array.isArray(body?.sampleImages)
      ? body.sampleImages
      : existing?.sampleImages || [],
    includedItems: Array.isArray(body?.includedItems)
      ? body.includedItems
      : existing?.includedItems || [],
    addons: Array.isArray(body?.addons) ? body.addons : existing?.addons || [],
    active: body?.active !== undefined ? Boolean(body.active) : existing?.active !== false,
    sortOrder: Number(body?.sortOrder ?? existing?.sortOrder ?? packages.length + 1),
  };

  const cfg = admin.cfg || resolveSupabaseServerConfig();
  if (cfg.configured && cfg.serviceRoleKey) {
    try {
      await fetch(`${cfg.supabaseUrl}/rest/v1/commission_packages?on_conflict=id`, {
        method: 'POST',
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify({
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
        }),
      });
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
