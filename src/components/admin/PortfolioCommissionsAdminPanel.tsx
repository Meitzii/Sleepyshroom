import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Brush,
  Plus,
  Trash2,
  Edit3,
  Save,
  Loader2,
  RefreshCw,
  Eye,
  EyeOff,
  Inbox,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Lock,
  Calendar,
  DollarSign,
  Sliders,
  FileText,
  Search,
  ChevronDown,
  ChevronUp,
  Mail,
} from 'lucide-react';
import { parseJsonResponse } from '../../utils/apiClient.ts';
import { stripRichFormatting } from '../../utils/richText.ts';
import { FormattedText } from '../common/FormattedText.tsx';
import { ImageUploadField } from './ImageUploadField.tsx';
import { RichTextField } from './RichTextField.tsx';
import type {
  CommissionPackage,
  CommissionAdminRequest,
  CommissionSettings,
  WebsiteSettings,
} from '../../types/index.ts';

interface PortfolioCommissionsAdminPanelProps {
  getToken: () => Promise<string | null>;
  settings: WebsiteSettings | null;
  onUpdateSettings: (next: WebsiteSettings) => void;
  onSaveSettings: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  onRefreshStorefront: () => Promise<void>;
  onPendingCountChange?: (count: number) => void;
}

type SubTabKey = 'listings' | 'requests' | 'active' | 'completed';

const ACTIVE_STAGES = new Set(['accepted', 'sketching', 'coloring']);

function isSafeHttpOrRelativeUrl(raw: string | undefined | null): boolean {
  const val = String(raw || '').trim();
  if (!val) return false;
  if (val.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)) return true;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractSafeUrlsFromText(text: string | undefined): string[] {
  if (!text) return [];
  const matches = text.match(/https?:\/\/[^\s<>"']+/gi) || [];
  return Array.from(new Set(matches)).filter((u) => isSafeHttpOrRelativeUrl(u));
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function buildCommissionGmailUrl(reqItem: CommissionAdminRequest): string {
  const subject = `Cheumeitzii Commission (${reqItem.ticketNumber}) — ${reqItem.packageTitle}`;
  const body = [
    `Hi ${reqItem.clientName || 'there'},`,
    '',
    `Thank you for submitting your ${reqItem.packageTitle} commission request (${reqItem.ticketNumber})!`,
    '',
    'With cozy wishes,',
    'Mei ♡ · Cheumeitzii Studio',
  ].join('\n');
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: reqItem.clientEmail || '',
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

function stageBadge(stage: string): { label: string; className: string } {
  switch (String(stage).toLowerCase()) {
    case 'pending_review':
      return { label: 'Pending Review', className: 'bg-amber-100 text-amber-950 border-amber-300' };
    case 'accepted':
      return { label: 'Accepted', className: 'bg-sky-100 text-sky-900 border-sky-300' };
    case 'sketching':
      return { label: 'Sketching / WIP', className: 'bg-indigo-100 text-indigo-900 border-indigo-300' };
    case 'coloring':
      return { label: 'Coloring & Shading', className: 'bg-purple-100 text-purple-900 border-purple-300' };
    case 'completed':
      return { label: 'Completed', className: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
    case 'declined':
      return { label: 'Declined', className: 'bg-red-50 text-red-700 border-red-200' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'bg-stone-100 text-stone-700 border-stone-300' };
    default:
      return { label: stage, className: 'bg-stone-100 text-stone-800 border-stone-200' };
  }
}

function paymentBadge(status: string): { label: string; className: string } {
  switch (String(status).toLowerCase()) {
    case 'paid':
      return { label: 'Fully Paid', className: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
    case 'partial':
      return { label: 'Deposit Paid (50%)', className: 'bg-amber-100 text-amber-900 border-amber-300' };
    default:
      return { label: 'Unpaid', className: 'bg-stone-100 text-stone-700 border-stone-300' };
  }
}

export const PortfolioCommissionsAdminPanel: React.FC<PortfolioCommissionsAdminPanelProps> = ({
  getToken,
  settings,
  onUpdateSettings,
  onSaveSettings,
  onNotify,
  onError,
  onRefreshStorefront,
  onPendingCountChange,
}) => {
  const [subTab, setSubTab] = useState<SubTabKey>('listings');
  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<CommissionPackage[]>([]);
  const [requests, setRequests] = useState<CommissionAdminRequest[]>([]);

  // Commission listings modal & slots accordion
  const [editingPkg, setEditingPkg] = useState<CommissionPackage | null>(null);
  const [isNewPkg, setIsNewPkg] = useState(false);
  const [savingPkg, setSavingPkg] = useState(false);
  const [slotsOpen, setSlotsOpen] = useState(true);
  const [newExampleUrl, setNewExampleUrl] = useState('');

  // Requests inbox filtering & per-card drafts
  const [requestsFilter, setRequestsFilter] = useState<'pending' | 'declined' | 'all'>('pending');
  const [requestSearch, setRequestSearch] = useState('');
  const [savingRequestId, setSavingRequestId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, { artistNotes: string; privateAdminNotes: string; deadline: string }>>({});

  // Complete commission modal & completed order details modal
  const [completingRequest, setCompletingRequest] = useState<CommissionAdminRequest | null>(null);
  const [completeWorkUrlInput, setCompleteWorkUrlInput] = useState('');
  const [completeNotesInput, setCompleteNotesInput] = useState('');
  const [viewingCompletedRequest, setViewingCompletedRequest] = useState<CommissionAdminRequest | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const res = await fetch(`/api/admin/commissions?t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const parsed = await parseJsonResponse<{
        success?: boolean;
        packages?: CommissionPackage[];
        requests?: CommissionAdminRequest[];
        error?: string;
      }>(res);
      if (parsed.ok && parsed.data) {
        const nextPackages = Array.isArray(parsed.data.packages) ? parsed.data.packages : [];
        const nextRequests = Array.isArray(parsed.data.requests) ? parsed.data.requests : [];
        setPackages(nextPackages);
        setRequests(nextRequests);
        onPendingCountChange?.(nextRequests.filter((r) => r.stage === 'pending_review').length);
      } else {
        onError(parsed.data?.error || 'Could not load commission records.');
      }
    } catch {
      onError('Network error loading commissions.');
    } finally {
      setLoading(false);
    }
  }, [getToken, onError, onPendingCountChange]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    onPendingCountChange?.(requests.filter((r) => r.stage === 'pending_review').length);
  }, [requests, onPendingCountChange]);

  const getDraft = (r: CommissionAdminRequest) =>
    noteDrafts[r.id] || {
      artistNotes: r.artistNotes || '',
      privateAdminNotes: r.privateAdminNotes || '',
      deadline: r.deadline || '',
    };

  const setDraftField = (
    r: CommissionAdminRequest,
    field: 'artistNotes' | 'privateAdminNotes' | 'deadline',
    val: string
  ) => {
    const base = getDraft(r);
    setNoteDrafts((prev) => ({
      ...prev,
      [r.id]: { ...base, [field]: val },
    }));
  };

  // Sub-bucket computations
  const pendingRequests = useMemo(
    () => requests.filter((r) => r.stage === 'pending_review'),
    [requests]
  );
  const declinedRequests = useMemo(
    () => requests.filter((r) => r.stage === 'declined' || r.stage === 'cancelled'),
    [requests]
  );
  const activeCommissions = useMemo(
    () => requests.filter((r) => ACTIVE_STAGES.has(String(r.stage).toLowerCase())),
    [requests]
  );
  const completedCommissions = useMemo(
    () => requests.filter((r) => String(r.stage).toLowerCase() === 'completed'),
    [requests]
  );

  const filteredRequestsInbox = useMemo(() => {
    const q = requestSearch.trim().toLowerCase();
    const base =
      requestsFilter === 'pending'
        ? pendingRequests
        : requestsFilter === 'declined'
          ? declinedRequests
          : requests.filter((r) => !ACTIVE_STAGES.has(r.stage) && r.stage !== 'completed');

    const source = requestsFilter === 'all' ? requests : base;
    if (!q) return source;
    return source.filter((r) =>
      [r.ticketNumber, r.clientName, r.clientEmail, r.clientHandle, r.packageTitle, r.characterBrief]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [requests, pendingRequests, declinedRequests, requestsFilter, requestSearch]);

  // --- Commission Listings Handlers ---
  const handleSavePackage = async (overridePkg?: CommissionPackage, createdNew = false) => {
    const target = overridePkg || editingPkg;
    if (!target) return;
    if (!target.title.trim()) {
      onError('Commission listing title is required.');
      return;
    }
    setSavingPkg(true);
    try {
      const token = await getToken();
      const useCreate = createdNew || (isNewPkg && !overridePkg);
      const url = useCreate
        ? '/api/admin/commission-packages'
        : `/api/admin/commission-packages/${encodeURIComponent(target.id)}`;
      const res = await fetch(url, {
        method: useCreate ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(target),
      });
      const parsed = await parseJsonResponse<{ success?: boolean; package?: CommissionPackage; error?: string }>(res);
      if (parsed.ok && parsed.data?.package) {
        const savedPkg = parsed.data.package;
        setPackages((prev) => {
          const exists = prev.some((p) => p.id === savedPkg.id);
          return exists
            ? prev.map((p) => (p.id === savedPkg.id ? savedPkg : p))
            : [...prev, savedPkg];
        });
        if (!overridePkg) {
          setEditingPkg(null);
          setIsNewPkg(false);
        }
        onNotify(`Saved commission listing "${stripRichFormatting(savedPkg.title)}"!`);
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not save commission listing.');
      }
    } catch {
      onError('Error saving commission listing.');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePackage = async (pkg: CommissionPackage) => {
    const cleanTitle = stripRichFormatting(pkg.title);
    if (!confirm(`Delete commission listing "${cleanTitle}"? Existing requests remain in your records.`)) return;
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/commission-packages/${encodeURIComponent(pkg.id)}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const parsed = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
      if (parsed.ok && parsed.data?.success) {
        setPackages((prev) => prev.filter((p) => p.id !== pkg.id));
        onNotify(`Deleted commission listing "${cleanTitle}".`);
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not delete commission listing.');
      }
    } catch {
      onError('Error deleting commission listing.');
    }
  };

  // --- Commission Request / Active / Completed Handlers ---
  const handleUpdateRequest = async (
    reqItem: CommissionAdminRequest,
    patch: Partial<CommissionAdminRequest>,
    successMsg?: string
  ) => {
    setSavingRequestId(reqItem.id);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/commissions/${encodeURIComponent(reqItem.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(patch),
      });
      const parsed = await parseJsonResponse<{ success?: boolean; request?: CommissionAdminRequest; error?: string }>(res);
      if (parsed.ok && parsed.data?.request) {
        const updatedReq = parsed.data.request;
        setRequests((prev) => prev.map((r) => (r.id === reqItem.id ? updatedReq : r)));
        if (viewingCompletedRequest?.id === reqItem.id) {
          setViewingCompletedRequest(updatedReq);
        }
        onNotify(successMsg || `Updated ${reqItem.ticketNumber}.`);
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not update commission record.');
      }
    } catch {
      onError('Error updating commission record.');
    } finally {
      setSavingRequestId(null);
    }
  };

  const handleDeleteRequest = async (reqItem: CommissionAdminRequest) => {
    if (!confirm(`Delete commission record ${reqItem.ticketNumber} (${reqItem.clientName})?`)) return;
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/commissions/${encodeURIComponent(reqItem.id)}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const parsed = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
      if (parsed.ok && parsed.data?.success) {
        setRequests((prev) => prev.filter((r) => r.id !== reqItem.id));
        if (viewingCompletedRequest?.id === reqItem.id) {
          setViewingCompletedRequest(null);
        }
        onNotify(`Deleted commission ${reqItem.ticketNumber}.`);
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not delete commission record.');
      }
    } catch {
      onError('Error deleting commission record.');
    }
  };

  const openCompletionModal = (reqItem: CommissionAdminRequest) => {
    setCompletingRequest(reqItem);
    setCompleteWorkUrlInput(reqItem.completedWorkUrl || '');
    setCompleteNotesInput(reqItem.completedNotes || '');
  };

  const handleConfirmComplete = async () => {
    if (!completingRequest) return;
    await handleUpdateRequest(
      completingRequest,
      {
        stage: 'completed',
        progressPercent: 100,
        completedWorkUrl: completeWorkUrlInput.trim(),
        completedNotes: completeNotesInput.trim(),
        completedAt: completingRequest.completedAt || new Date().toISOString(),
        artistNotes: completingRequest.artistNotes?.trim() || 'Completed & delivered!',
      },
      `Marked ${completingRequest.ticketNumber} as Completed!`
    );
    setCompletingRequest(null);
  };

  const commissionSettings: CommissionSettings = settings?.commissionSettings || {
    availabilityStatus: 'open',
    openSlots: 4,
    maxSlots: 6,
    turnaroundNotice: 'Estimated turnaround is 3–14 days depending on tier & queue position.',
    orderInstructions: [],
    commissionContactNote: '',
  };

  const renderClientBriefAndRefs = (reqItem: CommissionAdminRequest) => {
    const parsedLinks = extractSafeUrlsFromText(reqItem.referenceUrls);
    const attList = Array.isArray(reqItem.attachments) ? reqItem.attachments : [];

    return (
      <div className="space-y-2.5 bg-white p-3.5 rounded-2xl border border-[#E8C9C1]/70">
        {Array.isArray(reqItem.selectedAddons) && reqItem.selectedAddons.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pb-1">
            {reqItem.selectedAddons.map((addon, idx) => (
              <span
                key={`${addon.id || idx}`}
                className="px-2.5 py-0.5 rounded-full bg-[#FCF3E2] border border-[#EADCC8] text-[11px] font-bold text-[#A64B3C]"
              >
                + {addon.label} (${Number(addon.price || 0).toFixed(2)})
              </span>
            ))}
          </div>
        )}

        <p className="text-[#292929] whitespace-pre-line leading-relaxed">
          {reqItem.characterBrief}
        </p>

        {reqItem.referenceUrls && (
          <div className="pt-2 border-t border-[#E8C9C1]/50 space-y-1">
            <span className="text-[11px] font-bold text-[#45313D] block">Reference Links:</span>
            {parsedLinks.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {parsedLinks.map((link) => (
                  <a
                    key={link}
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F9F6F0] hover:bg-[#FCF3E2] border border-[#E8C9C1] text-[11px] font-bold text-[#A64B3C] break-all"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[260px]">{link}</span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#45313D] whitespace-pre-line">{reqItem.referenceUrls}</p>
            )}
          </div>
        )}

        {attList.length > 0 && (
          <div className="pt-2 border-t border-[#E8C9C1]/50 space-y-1.5">
            <span className="text-[11px] font-bold text-[#45313D] block">
              Customer Reference Attachments ({attList.length}):
            </span>
            <div className="flex flex-wrap gap-2">
              {attList.map((att) =>
                isSafeHttpOrRelativeUrl(att.url) ? (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => setLightboxImage({ url: att.url, name: att.name })}
                    className="group relative w-16 h-16 rounded-xl overflow-hidden border border-[#E8C9C1] bg-[#F9F6F0] cursor-pointer"
                    title={`View ${att.name}`}
                  >
                    <img src={att.url} alt={att.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </button>
                ) : null
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar: 4 clean subsections */}
      <div className="bg-[#F9F6F0] p-4 rounded-3xl border border-[#E8C9C1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'listings' as SubTabKey, label: `Commission Listings (${packages.length})` },
            {
              id: 'requests' as SubTabKey,
              label: `Commission Requests (${pendingRequests.length})`,
              highlight: pendingRequests.length > 0,
            },
            { id: 'active' as SubTabKey, label: `Active Commissions (${activeCommissions.length})` },
            { id: 'completed' as SubTabKey, label: `Completed Commissions (${completedCommissions.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                subTab === tab.id
                  ? 'bg-[#A64B3C] text-[#FFFCF7]'
                  : 'bg-white text-[#292929] border border-[#E8C9C1] hover:bg-[#FCF3E2]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.highlight && subTab !== tab.id && (
                <span className="w-2 h-2 rounded-full bg-[#A64B3C]" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="px-3 py-1.5 bg-white hover:bg-[#FCF3E2] text-[#292929] border border-[#E8C9C1] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {pendingRequests.length > 0 && subTab !== 'requests' && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-950 font-medium">
            <Inbox className="w-4 h-4 text-[#A64B3C] shrink-0" />
            <span>
              You have <strong>{pendingRequests.length}</strong> pending commission request
              {pendingRequests.length === 1 ? '' : 's'} awaiting review.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className="px-3.5 py-1.5 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl font-bold cursor-pointer transition-colors"
          >
            View Commission Requests ({pendingRequests.length})
          </button>
        </div>
      )}

      {loading && packages.length === 0 ? (
        <div className="bg-[#F9F6F0] p-10 rounded-3xl border border-[#E8C9C1] text-center space-y-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#A64B3C] mx-auto" />
          <p className="text-xs font-bold text-[#1E1419]">Loading commission records...</p>
        </div>
      ) : null}

      {/* ============================================================
          SUBSECTION 1: COMMISSION LISTINGS & SLOTS
      ============================================================ */}
      {subTab === 'listings' && (
        <div className="space-y-6">
          {/* Commission Slots & Availability Control */}
          {settings && (
            <div className="bg-[#F9F6F0] rounded-3xl p-5 sm:p-6 border border-[#E8C9C1] space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSlotsOpen((v) => !v)}
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-[#A64B3C]" />
                  <div>
                    <h3 className="font-heading font-bold text-base text-[#1E1419] flex items-center gap-2">
                      <span>Commission Slots &amp; Studio Availability</span>
                      {slotsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </h3>
                    <p className="text-[#45313D]">
                      Status: <strong className="capitalize">{commissionSettings.availabilityStatus}</strong> ·{' '}
                      {commissionSettings.openSlots} of {commissionSettings.maxSlots} slots open
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void onSaveSettings()}
                  className="px-4 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Commission Slots</span>
                </button>
              </div>

              {slotsOpen && (
                <div className="space-y-4 pt-3 border-t border-[#E8C9C1]/60">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold text-[#1E1419] mb-1">Availability Status</label>
                      <select
                        value={commissionSettings.availabilityStatus}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            commissionSettings: {
                              ...commissionSettings,
                              availabilityStatus: e.target.value as 'open' | 'waitlist' | 'closed',
                            },
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                      >
                        <option value="open">Open for Commissions</option>
                        <option value="waitlist">Waitlist Only</option>
                        <option value="closed">Temporarily Closed</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-[#1E1419] mb-1">Open Slots</label>
                      <input
                        type="number"
                        min={0}
                        value={commissionSettings.openSlots}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            commissionSettings: {
                              ...commissionSettings,
                              openSlots: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#1E1419] mb-1">Max Batch Slots</label>
                      <input
                        type="number"
                        min={1}
                        value={commissionSettings.maxSlots}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            commissionSettings: {
                              ...commissionSettings,
                              maxSlots: Number(e.target.value) || 1,
                            },
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-[#1E1419] mb-1">Turnaround Notice</label>
                      <input
                        type="text"
                        value={commissionSettings.turnaroundNotice}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            commissionSettings: {
                              ...commissionSettings,
                              turnaroundNotice: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#1E1419] mb-1">Direct Contact Note</label>
                      <input
                        type="text"
                        value={commissionSettings.commissionContactNote || ''}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            commissionSettings: {
                              ...commissionSettings,
                              commissionContactNote: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-[#1E1419] mb-1">
                      How to Order Instructions (one step per line)
                    </label>
                    <textarea
                      rows={3}
                      value={(commissionSettings.orderInstructions || []).join('\n')}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          commissionSettings: {
                            ...commissionSettings,
                            orderInstructions: e.target.value.split('\n'),
                          },
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Commission Listings Header & Cards */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading font-bold text-lg text-[#1E1419] flex items-center gap-2">
                <Brush className="w-5 h-5 text-[#A64B3C]" />
                <span>Commission Types &amp; Pricing Menu</span>
              </h2>
              <p className="text-xs text-[#45313D]">
                Edit names, descriptions, prices, price ranges, sample examples, add-ons, and listing availability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsNewPkg(true);
                setNewExampleUrl('');
                setEditingPkg({
                  id: `comm-${Date.now()}`,
                  slug: '',
                  title: '',
                  subtitle: '',
                  description: '',
                  basePrice: 15,
                  priceRange: '',
                  turnaroundDays: '5–10 days',
                  sampleImages: ['/src/assets/images/commission_chibi_ych_1796613191819.jpg'],
                  includedItems: ['High-resolution PNG delivery', 'Sketch approval checkpoint'],
                  addons: [{ id: `addon-${Date.now()}`, label: 'Commercial Rights License', price: 15 }],
                  active: true,
                  sortOrder: packages.length + 1,
                });
              }}
              className="px-4 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Commission Type</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-[#F9F6F0] rounded-3xl p-5 border border-[#E8C9C1] flex flex-col justify-between space-y-3 text-xs"
              >
                <div className="flex gap-4 items-start">
                  <img
                    src={pkg.sampleImages?.[0] || '/src/assets/images/commission_chibi_ych_1796613191819.jpg'}
                    alt={stripRichFormatting(pkg.title)}
                    className="w-20 h-20 rounded-2xl object-cover border border-[#E8C9C1] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-heading font-bold text-base text-[#1E1419]">
                          <FormattedText text={pkg.title} inline disableLinks />
                        </h4>
                        <div className="text-[#45313D] font-medium mt-0.5">
                          <FormattedText text={pkg.subtitle} inline disableLinks />
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-sm text-[#A64B3C] block">
                          ${Number(pkg.basePrice).toFixed(2)}
                        </span>
                        {pkg.priceRange && (
                          <span className="text-[10px] font-bold text-[#45313D]">{pkg.priceRange}</span>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#777777] mt-1">
                      Turnaround: {pkg.turnaroundDays} · {pkg.sampleImages?.length || 0} example(s) ·{' '}
                      {pkg.addons?.length || 0} add-on(s)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8C9C1]/60">
                  <button
                    type="button"
                    onClick={() => void handleSavePackage({ ...pkg, active: !pkg.active }, false)}
                    className={`px-2.5 py-1.5 rounded-xl font-bold text-[11px] border inline-flex items-center gap-1 cursor-pointer ${
                      pkg.active !== false
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-stone-100 text-stone-600 border-stone-300'
                    }`}
                  >
                    {pkg.active !== false ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Available</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Paused / Hidden</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewPkg(false);
                        setNewExampleUrl('');
                        setEditingPkg({
                          ...pkg,
                          sampleImages: [...(pkg.sampleImages || [])],
                          includedItems: [...(pkg.includedItems || [])],
                          addons: (pkg.addons || []).map((a) => ({ ...a })),
                        });
                      }}
                      className="px-3.5 py-1.5 bg-white hover:bg-[#FCF3E2] border border-[#E8C9C1] rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Listing</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePackage(pkg)}
                      className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl cursor-pointer"
                      aria-label={`Delete ${stripRichFormatting(pkg.title)}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================
          SUBSECTION 3: COMMISSION REQUESTS (INBOX)
      ============================================================ */}
      {subTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading font-bold text-lg text-[#1E1419] flex items-center gap-2">
                <Inbox className="w-5 h-5 text-[#A64B3C]" />
                <span>Commission Requests Inbox</span>
              </h2>
              <p className="text-xs text-[#45313D]">
                Review submitted request forms, accept slots into Active Commissions, or record private admin notes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  placeholder="Search client or ticket..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E8C9C1] rounded-xl"
                />
              </div>
              <div className="flex bg-[#F9F6F0] p-1 rounded-xl border border-[#E8C9C1] text-[11px] font-bold">
                {[
                  { id: 'pending' as const, label: `Pending (${pendingRequests.length})` },
                  { id: 'declined' as const, label: `Declined (${declinedRequests.length})` },
                  { id: 'all' as const, label: `All (${requests.length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRequestsFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      requestsFilter === f.id ? 'bg-[#A64B3C] text-white' : 'text-[#45313D] hover:bg-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredRequestsInbox.length === 0 ? (
            <div className="bg-[#F9F6F0] rounded-3xl p-10 border border-[#E8C9C1] text-center space-y-2 text-xs">
              <Inbox className="w-8 h-8 text-[#A64B3C]/60 mx-auto" />
              <p className="font-heading font-bold text-sm text-[#1E1419]">
                No {requestsFilter === 'pending' ? 'pending' : ''} commission requests found
              </p>
              <p className="text-[#45313D]">
                Every submission from the public Commissions page automatically appears here for your review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequestsInbox.map((reqItem) => {
                const badge = stageBadge(reqItem.stage);
                const draft = getDraft(reqItem);
                const isBusy = savingRequestId === reqItem.id;

                return (
                  <div
                    key={reqItem.id}
                    className="bg-[#F9F6F0] rounded-3xl p-5 border border-[#E8C9C1] space-y-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8C9C1]/60 pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#A64B3C]">{reqItem.ticketNumber}</span>
                          <span className="font-heading font-bold text-sm text-[#1E1419]">
                            {reqItem.packageTitle}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}>
                            {badge.label}
                          </span>
                          <span className="font-bold text-[#1E1419] tabular-nums">
                            Est. ${Number(reqItem.estimatedTotal || 0).toFixed(2)}
                          </span>
                        </div>
                        <p className="text-[#45313D] font-medium">
                          Client: <strong>{reqItem.clientName}</strong> ({reqItem.clientEmail})
                          {reqItem.clientHandle ? ` · ${reqItem.preferredContact}: ${reqItem.clientHandle}` : ` · via ${reqItem.preferredContact}`}
                          {' · '}Submitted {formatShortDate(reqItem.createdAt)}
                        </p>
                        {(reqItem.budget || reqItem.deadline) && (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                            {reqItem.budget && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#E8C9C1] font-semibold text-[#1E1419]">
                                <DollarSign className="w-3 h-3 text-[#A64B3C]" />
                                Budget: {reqItem.budget}
                              </span>
                            )}
                            {reqItem.deadline && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#E8C9C1] font-semibold text-[#1E1419]">
                                <Calendar className="w-3 h-3 text-[#A64B3C]" />
                                Deadline: {reqItem.deadline}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {reqItem.stage !== 'accepted' && !ACTIVE_STAGES.has(reqItem.stage) && reqItem.stage !== 'completed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleUpdateRequest(
                                reqItem,
                                {
                                  stage: 'accepted',
                                  progressPercent: 25,
                                  artistNotes: draft.artistNotes || 'Slot accepted! Invoice & sketch ETA sent.',
                                },
                                `Accepted ${reqItem.ticketNumber} into Active Commissions!`
                              )
                            }
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept Slot</span>
                          </button>
                        )}
                        {reqItem.stage === 'pending_review' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleUpdateRequest(
                                reqItem,
                                { stage: 'declined', progressPercent: 0, showInPublicQueue: false },
                                `Declined ${reqItem.ticketNumber}.`
                              )
                            }
                            className="px-3 py-1.5 bg-white hover:bg-red-50 text-red-700 border border-red-200 rounded-xl font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        )}
                        <a
                          href={buildCommissionGmailUrl(reqItem)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-white hover:bg-[#FCF3E2] text-[#292929] border border-[#E8C9C1] rounded-xl font-bold inline-flex items-center gap-1"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#A64B3C]" />
                          <span>Email Client</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRequest(reqItem)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl cursor-pointer"
                          aria-label={`Delete ${reqItem.ticketNumber}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {renderClientBriefAndRefs(reqItem)}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">Request Status</label>
                        <select
                          value={reqItem.stage}
                          disabled={isBusy}
                          onChange={(e) => void handleUpdateRequest(reqItem, { stage: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                        >
                          <option value="pending_review">Pending Review</option>
                          <option value="accepted">Accepted (Move to Active)</option>
                          <option value="sketching">Sketching / WIP</option>
                          <option value="coloring">Coloring &amp; Rendering</option>
                          <option value="completed">Completed</option>
                          <option value="declined">Declined</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">Deadline</label>
                        <input
                          type="text"
                          value={draft.deadline}
                          onChange={(e) => setDraftField(reqItem, 'deadline', e.target.value)}
                          placeholder="e.g. Dec 20, 2026"
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">Public Queue Status Note</label>
                        <input
                          type="text"
                          value={draft.artistNotes}
                          onChange={(e) => setDraftField(reqItem, 'artistNotes', e.target.value)}
                          placeholder="Visible on public queue"
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateRequest(reqItem, {
                              showInPublicQueue: !reqItem.showInPublicQueue,
                            })
                          }
                          className="px-2.5 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {reqItem.showInPublicQueue ? (
                            <>
                              <Eye className="w-3.5 h-3.5 text-emerald-700" />
                              <span>Public</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-stone-500" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleUpdateRequest(reqItem, {
                              deadline: draft.deadline,
                              artistNotes: draft.artistNotes,
                              privateAdminNotes: draft.privateAdminNotes,
                            })
                          }
                          className="flex-1 px-3 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-white rounded-xl font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Notes</span>
                        </button>
                      </div>
                    </div>

                    <div className="bg-white/80 rounded-2xl p-3 border border-[#E8C9C1]/80 space-y-1">
                      <label className="flex items-center gap-1.5 font-bold text-[#1E1419] text-[11px]">
                        <Lock className="w-3 h-3 text-[#A64B3C]" />
                        <span>Private Admin Notes (internal only — never visible on public queue)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={draft.privateAdminNotes}
                        onChange={(e) => setDraftField(reqItem, 'privateAdminNotes', e.target.value)}
                        placeholder="Record pricing breakdown, invoice status, client preferences, or review notes..."
                        className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          SUBSECTION 4: ACTIVE COMMISSIONS
      ============================================================ */}
      {subTab === 'active' && (
        <div className="space-y-4">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#1E1419] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#A64B3C]" />
              <span>Active Commissions ({activeCommissions.length})</span>
            </h2>
            <p className="text-xs text-[#45313D]">
              Track WIP stages, completion percentages, payments, deadlines, and client contact details for accepted commissions.
            </p>
          </div>

          {activeCommissions.length === 0 ? (
            <div className="bg-[#F9F6F0] rounded-3xl p-10 border border-[#E8C9C1] text-center space-y-2 text-xs">
              <Clock className="w-8 h-8 text-[#A64B3C]/60 mx-auto" />
              <p className="font-heading font-bold text-sm text-[#1E1419]">No active commissions in progress</p>
              <p className="text-[#45313D]">
                Accept a submitted request inside <strong>Commission Requests</strong> to track it here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeCommissions.map((reqItem) => {
                const badge = stageBadge(reqItem.stage);
                const pay = paymentBadge(reqItem.paymentStatus);
                const draft = getDraft(reqItem);
                const isBusy = savingRequestId === reqItem.id;

                return (
                  <div
                    key={reqItem.id}
                    className="bg-[#F9F6F0] rounded-3xl p-5 border border-[#E8C9C1] space-y-4 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8C9C1]/60 pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#A64B3C]">{reqItem.ticketNumber}</span>
                          <span className="font-heading font-bold text-sm text-[#1E1419]">
                            {reqItem.packageTitle}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}>
                            {badge.label} ({reqItem.progressPercent}%)
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pay.className}`}>
                            {pay.label}
                          </span>
                          <span className="font-bold text-[#1E1419] tabular-nums">
                            ${Number(reqItem.estimatedTotal || 0).toFixed(2)} USD
                          </span>
                        </div>
                        <p className="text-[#45313D] font-medium">
                          Client: <strong>{reqItem.clientName}</strong> ({reqItem.clientEmail})
                          {reqItem.clientHandle ? ` · ${reqItem.preferredContact}: ${reqItem.clientHandle}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={buildCommissionGmailUrl(reqItem)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-white hover:bg-[#FCF3E2] text-[#292929] border border-[#E8C9C1] rounded-xl font-bold inline-flex items-center gap-1"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#A64B3C]" />
                          <span>Email Client</span>
                        </a>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openCompletionModal(reqItem)}
                          className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Complete &amp; Deliver</span>
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#45313D]">
                        <span>Progress Tracker</span>
                        <span className="tabular-nums text-[#1E1419]">{reqItem.progressPercent}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white border border-[#E8C9C1]/60 overflow-hidden">
                        <div
                          className="h-full bg-[#A64B3C] rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(0, reqItem.progressPercent))}%` }}
                        />
                      </div>
                    </div>

                    {renderClientBriefAndRefs(reqItem)}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">WIP Stage</label>
                        <select
                          value={reqItem.stage}
                          disabled={isBusy}
                          onChange={(e) => void handleUpdateRequest(reqItem, { stage: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                        >
                          <option value="accepted">Accepted (25%)</option>
                          <option value="sketching">Sketching / WIP (50%)</option>
                          <option value="coloring">Coloring &amp; Rendering (78%)</option>
                          <option value="completed">Completed (100%)</option>
                          <option value="pending_review">Move Back to Pending</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">
                          Progress ({reqItem.progressPercent}%)
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={reqItem.progressPercent}
                          onChange={(e) =>
                            void handleUpdateRequest(reqItem, { progressPercent: Number(e.target.value) })
                          }
                          className="w-full accent-[#A64B3C] cursor-pointer"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">Payment Status</label>
                        <select
                          value={reqItem.paymentStatus}
                          disabled={isBusy}
                          onChange={(e) => void handleUpdateRequest(reqItem, { paymentStatus: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                        >
                          <option value="unpaid">Unpaid / Awaiting Invoice</option>
                          <option value="partial">Deposit Paid (50%)</option>
                          <option value="paid">Fully Paid</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">Deadline</label>
                        <input
                          type="text"
                          value={draft.deadline}
                          onChange={(e) => setDraftField(reqItem, 'deadline', e.target.value)}
                          placeholder="Target completion date"
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-[#1E1419] mb-1">Public Queue Note</label>
                        <input
                          type="text"
                          value={draft.artistNotes}
                          onChange={(e) => setDraftField(reqItem, 'artistNotes', e.target.value)}
                          placeholder="e.g. Sketch approved — starting clean lineart!"
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="flex items-center gap-1 font-bold text-[#1E1419] mb-1">
                          <Lock className="w-3 h-3 text-[#A64B3C]" />
                          <span>Private Admin Notes</span>
                        </label>
                        <input
                          type="text"
                          value={draft.privateAdminNotes}
                          onChange={(e) => setDraftField(reqItem, 'privateAdminNotes', e.target.value)}
                          placeholder="Private notes (never shown publicly)"
                          className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdateRequest(reqItem, {
                            showInPublicQueue: !reqItem.showInPublicQueue,
                          })
                        }
                        className="px-3 py-1.5 bg-white border border-[#E8C9C1] rounded-xl font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {reqItem.showInPublicQueue ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Visible on Public Queue</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-stone-500" />
                            <span>Hidden from Public Queue</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleUpdateRequest(reqItem, {
                            deadline: draft.deadline,
                            artistNotes: draft.artistNotes,
                            privateAdminNotes: draft.privateAdminNotes,
                          })
                        }
                        className="px-4 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Progress &amp; Notes</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          SUBSECTION 5: COMPLETED COMMISSIONS
      ============================================================ */}
      {subTab === 'completed' && (
        <div className="space-y-4">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#1E1419] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <span>Completed Commissions Archive ({completedCommissions.length})</span>
            </h2>
            <p className="text-xs text-[#45313D]">
              Records of finished commissions, completed artwork previews/links, and full order details.
            </p>
          </div>

          {completedCommissions.length === 0 ? (
            <div className="bg-[#F9F6F0] rounded-3xl p-10 border border-[#E8C9C1] text-center space-y-2 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-700/60 mx-auto" />
              <p className="font-heading font-bold text-sm text-[#1E1419]">No completed commissions yet</p>
              <p className="text-[#45313D]">
                Finished works from <strong>Active Commissions</strong> will appear here with delivery details.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedCommissions.map((reqItem) => {
                const pay = paymentBadge(reqItem.paymentStatus);
                const hasWorkImage =
                  reqItem.completedWorkUrl &&
                  /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(reqItem.completedWorkUrl);

                return (
                  <div
                    key={reqItem.id}
                    className="bg-[#F9F6F0] rounded-3xl p-5 border border-[#E8C9C1] flex flex-col justify-between space-y-3 text-xs"
                  >
                    <div className="flex gap-4 items-start">
                      {hasWorkImage && isSafeHttpOrRelativeUrl(reqItem.completedWorkUrl) ? (
                        <img
                          src={reqItem.completedWorkUrl}
                          alt={`${reqItem.ticketNumber} completed artwork`}
                          className="w-20 h-20 rounded-2xl object-cover border border-[#E8C9C1] shrink-0"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 text-emerald-700">
                          <CheckCircle2 className="w-7 h-7" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#A64B3C]">{reqItem.ticketNumber}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pay.className}`}>
                            {pay.label}
                          </span>
                        </div>
                        <h4 className="font-heading font-bold text-sm text-[#1E1419] truncate">
                          {reqItem.packageTitle}
                        </h4>
                        <p className="text-[#45313D] font-medium truncate">
                          {reqItem.clientName} ({reqItem.clientEmail})
                        </p>
                        <p className="text-[11px] text-[#777777]">
                          Completed: {formatShortDate(reqItem.completedAt || reqItem.updatedAt)} · Total: $
                          {Number(reqItem.estimatedTotal || 0).toFixed(2)} USD
                        </p>
                      </div>
                    </div>

                    {reqItem.completedNotes && (
                      <p className="bg-white p-2.5 rounded-xl border border-[#E8C9C1]/70 text-[11px] text-[#292929]">
                        <strong>Delivery Note:</strong> {reqItem.completedNotes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8C9C1]/60">
                      <button
                        type="button"
                        onClick={() => setViewingCompletedRequest(reqItem)}
                        className="px-3.5 py-1.5 bg-[#A64B3C] hover:bg-[#8E3E30] text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Work &amp; Order Details</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        {reqItem.completedWorkUrl && isSafeHttpOrRelativeUrl(reqItem.completedWorkUrl) && (
                          <a
                            href={reqItem.completedWorkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-white hover:bg-[#FCF3E2] border border-[#E8C9C1] rounded-xl font-bold inline-flex items-center gap-1 text-[#A64B3C]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open File</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteRequest(reqItem)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl cursor-pointer"
                          aria-label={`Delete ${reqItem.ticketNumber}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          MODAL: CREATE / EDIT COMMISSION LISTING
      ============================================================ */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[#F7F3E9] rounded-3xl max-w-2xl w-full p-6 border border-[#E8C9C1] shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8C9C1] pb-3">
              <h3 className="font-heading font-bold text-base text-[#1E1419]">
                {isNewPkg ? 'Add Commission Listing' : `Edit Commission Listing · ${stripRichFormatting(editingPkg.title)}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingPkg(null);
                  setIsNewPkg(false);
                }}
                className="font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
              <div className="sm:col-span-2">
                <RichTextField
                  label="Commission Name"
                  required
                  rows={1}
                  value={editingPkg.title}
                  onChange={(val) => setEditingPkg({ ...editingPkg, title: val })}
                  placeholder="e.g. Chibi Icon YCH"
                  helperText="Supports bold, italic, underline, bullets, links, and line breaks."
                  previewInline
                />
              </div>
              <div>
                <label className="block font-bold mb-1.5">Availability</label>
                <select
                  value={editingPkg.active ? 'active' : 'paused'}
                  onChange={(e) => setEditingPkg({ ...editingPkg, active: e.target.value === 'active' })}
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                >
                  <option value="active">Available</option>
                  <option value="paused">Paused / Hidden</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold mb-1">Base Price ($ USD)</label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  value={editingPkg.basePrice}
                  onChange={(e) => setEditingPkg({ ...editingPkg, basePrice: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Price Range Label (optional)</label>
                <input
                  type="text"
                  value={editingPkg.priceRange || ''}
                  onChange={(e) => setEditingPkg({ ...editingPkg, priceRange: e.target.value })}
                  placeholder="e.g. $12 – $25 USD"
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Turnaround Time</label>
                <input
                  type="text"
                  value={editingPkg.turnaroundDays}
                  onChange={(e) => setEditingPkg({ ...editingPkg, turnaroundDays: e.target.value })}
                  placeholder="e.g. 5–10 days"
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                />
              </div>
            </div>

            <RichTextField
              label="Short Subtitle"
              rows={2}
              value={editingPkg.subtitle}
              onChange={(val) => setEditingPkg({ ...editingPkg, subtitle: val })}
              placeholder="e.g. **Pastel chibi headshot** · Great for icons & badges"
              previewInline
            />

            <RichTextField
              label="Description"
              rows={4}
              value={editingPkg.description}
              onChange={(val) => setEditingPkg({ ...editingPkg, description: val })}
              placeholder="Describe style details, canvas size, what works best, or bullet highlights..."
            />

            <ImageUploadField
              label="Primary Sample Preview Image"
              value={editingPkg.sampleImages?.[0] || ''}
              onChange={(url) =>
                setEditingPkg({
                  ...editingPkg,
                  sampleImages: [url, ...(editingPkg.sampleImages || []).slice(1)].filter(Boolean),
                })
              }
              getToken={getToken}
              folder="commissions"
              imageFit="cover"
            />

            {/* Additional Example Previews */}
            <div className="bg-white/70 p-3 rounded-2xl border border-[#E8C9C1] space-y-2">
              <label className="block font-bold text-[#1E1419]">
                Additional Example Image URLs ({Math.max(0, (editingPkg.sampleImages?.length || 0) - 1)})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newExampleUrl}
                  onChange={(e) => setNewExampleUrl(e.target.value)}
                  placeholder="Paste image URL to add another example..."
                  className="flex-1 px-3 py-1.5 bg-white border border-[#E8C9C1] rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newExampleUrl.trim();
                    if (!clean) return;
                    setEditingPkg({
                      ...editingPkg,
                      sampleImages: [...(editingPkg.sampleImages || []), clean],
                    });
                    setNewExampleUrl('');
                  }}
                  className="px-3 py-1.5 bg-[#A64B3C] text-white rounded-xl font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
              {editingPkg.sampleImages && editingPkg.sampleImages.length > 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {editingPkg.sampleImages.slice(1).map((imgUrl, idx) => (
                    <div key={`${imgUrl}-${idx}`} className="relative w-14 h-14 rounded-xl overflow-hidden border border-[#E8C9C1]">
                      <img src={imgUrl} alt="Example" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPkg({
                            ...editingPkg,
                            sampleImages: editingPkg.sampleImages.filter((_, i) => i !== idx + 1),
                          })
                        }
                        className="absolute top-0.5 right-0.5 px-1 rounded-full bg-black/75 text-white text-[10px] cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold mb-1">What&apos;s Included (one item per line)</label>
              <textarea
                rows={3}
                value={(editingPkg.includedItems || []).join('\n')}
                onChange={(e) =>
                  setEditingPkg({
                    ...editingPkg,
                    includedItems: e.target.value.split('\n'),
                  })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
            </div>

            {/* Optional Add-ons editor */}
            <div className="bg-white/70 p-3 rounded-2xl border border-[#E8C9C1] space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-[#1E1419]">Optional Add-ons</label>
                <button
                  type="button"
                  onClick={() =>
                    setEditingPkg({
                      ...editingPkg,
                      addons: [
                        ...(editingPkg.addons || []),
                        { id: `addon-${Date.now()}`, label: 'New Add-on', price: 5 },
                      ],
                    })
                  }
                  className="px-2.5 py-1 bg-white border border-[#E8C9C1] rounded-lg font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Option</span>
                </button>
              </div>
              <div className="space-y-2">
                {(editingPkg.addons || []).map((addon, idx) => (
                  <div key={addon.id || idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={addon.label}
                      onChange={(e) => {
                        const next = [...editingPkg.addons];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setEditingPkg({ ...editingPkg, addons: next });
                      }}
                      placeholder="Add-on name"
                      className="flex-1 px-2.5 py-1.5 bg-white border border-[#E8C9C1] rounded-xl"
                    />
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={addon.price}
                      onChange={(e) => {
                        const next = [...editingPkg.addons];
                        next[idx] = { ...next[idx], price: Number(e.target.value) || 0 };
                        setEditingPkg({ ...editingPkg, addons: next });
                      }}
                      className="w-20 px-2.5 py-1.5 bg-white border border-[#E8C9C1] rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPkg({
                          ...editingPkg,
                          addons: editingPkg.addons.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1.5 bg-red-50 text-red-700 border border-red-200 rounded-xl cursor-pointer"
                      aria-label="Remove add-on"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditingPkg(null);
                  setIsNewPkg(false);
                }}
                className="px-4 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingPkg}
                onClick={() => void handleSavePackage()}
                className="px-4 py-2 bg-[#A64B3C] text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {savingPkg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Listing</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: COMPLETE & DELIVER COMMISSION
      ============================================================ */}
      {completingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[#F7F3E9] rounded-3xl max-w-lg w-full p-6 border border-[#E8C9C1] shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#E8C9C1] pb-3">
              <h3 className="font-heading font-bold text-base text-[#1E1419]">
                Complete Commission · {completingRequest.ticketNumber}
              </h3>
              <button type="button" onClick={() => setCompletingRequest(null)} className="font-bold cursor-pointer">
                ✕
              </button>
            </div>

            <p className="text-[#45313D]">
              Mark <strong>{completingRequest.packageTitle}</strong> for{' '}
              <strong>{completingRequest.clientName}</strong> as completed and archive it in{' '}
              <strong>Completed Commissions</strong>.
            </p>

            <ImageUploadField
              label="Completed Artwork Preview / Delivery URL (optional)"
              value={completeWorkUrlInput}
              onChange={(url) => setCompleteWorkUrlInput(url)}
              getToken={getToken}
              folder="commissions-completed"
              imageFit="cover"
            />

            <div>
              <label className="block font-bold text-[#1E1419] mb-1">Final Delivery Notes</label>
              <textarea
                rows={3}
                value={completeNotesInput}
                onChange={(e) => setCompleteNotesInput(e.target.value)}
                placeholder="e.g. Sent transparent PNG + 300 DPI print file via Google Drive / email."
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCompletingRequest(null)}
                className="px-4 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingRequestId === completingRequest.id}
                onClick={() => void handleConfirmComplete()}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark as Completed</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: VIEW COMPLETED COMMISSION WORK & ORDER DETAILS
      ============================================================ */}
      {viewingCompletedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[#F7F3E9] rounded-3xl max-w-2xl w-full p-6 border border-[#E8C9C1] shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8C9C1] pb-3">
              <div>
                <span className="font-mono font-bold text-[#A64B3C]">{viewingCompletedRequest.ticketNumber}</span>
                <h3 className="font-heading font-bold text-base text-[#1E1419]">
                  {viewingCompletedRequest.packageTitle} · Completed Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingCompletedRequest(null)}
                className="font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {viewingCompletedRequest.completedWorkUrl && isSafeHttpOrRelativeUrl(viewingCompletedRequest.completedWorkUrl) && (
              <div className="bg-white rounded-2xl p-3 border border-[#E8C9C1] space-y-2">
                <span className="font-bold text-[#1E1419] block">Completed Artwork / Delivery File</span>
                {/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(viewingCompletedRequest.completedWorkUrl) ? (
                  <img
                    src={viewingCompletedRequest.completedWorkUrl}
                    alt="Completed commission artwork"
                    className="w-full max-h-72 object-contain rounded-xl bg-[#F9F6F0]"
                  />
                ) : null}
                <a
                  href={viewingCompletedRequest.completedWorkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#A64B3C] font-bold hover:underline break-all"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{viewingCompletedRequest.completedWorkUrl}</span>
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-[#E8C9C1]">
              <div>
                <span className="text-[11px] font-bold text-[#777777] block">Client</span>
                <p className="font-bold text-[#1E1419]">{viewingCompletedRequest.clientName}</p>
                <p className="text-[#45313D]">{viewingCompletedRequest.clientEmail}</p>
                {viewingCompletedRequest.clientHandle && (
                  <p className="text-[#45313D]">
                    {viewingCompletedRequest.preferredContact}: {viewingCompletedRequest.clientHandle}
                  </p>
                )}
              </div>
              <div>
                <span className="text-[11px] font-bold text-[#777777] block">Order Summary</span>
                <p className="font-bold text-[#1E1419]">
                  Total: ${Number(viewingCompletedRequest.estimatedTotal || 0).toFixed(2)} USD
                </p>
                <p className="text-[#45313D]">
                  Payment: {paymentBadge(viewingCompletedRequest.paymentStatus).label}
                </p>
                <p className="text-[#45313D]">
                  Completed: {formatShortDate(viewingCompletedRequest.completedAt || viewingCompletedRequest.updatedAt)}
                </p>
              </div>
            </div>

            {renderClientBriefAndRefs(viewingCompletedRequest)}

            {viewingCompletedRequest.completedNotes && (
              <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl text-emerald-950">
                <strong className="block mb-1">Delivery Notes</strong>
                <p className="whitespace-pre-line">{viewingCompletedRequest.completedNotes}</p>
              </div>
            )}

            {viewingCompletedRequest.privateAdminNotes && (
              <div className="bg-white border border-[#E8C9C1] p-3.5 rounded-2xl">
                <strong className="flex items-center gap-1 mb-1 text-[#1E1419]">
                  <Lock className="w-3 h-3 text-[#A64B3C]" />
                  <span>Private Admin Notes</span>
                </strong>
                <p className="whitespace-pre-line text-[#45313D]">
                  {viewingCompletedRequest.privateAdminNotes}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = viewingCompletedRequest;
                  setViewingCompletedRequest(null);
                  openCompletionModal(target);
                }}
                className="px-4 py-2 bg-white hover:bg-[#FCF3E2] border border-[#E8C9C1] rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Delivery / Notes</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingCompletedRequest(null)}
                className="px-4 py-2 bg-[#A64B3C] text-white rounded-xl font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          LIGHTBOX FOR REFERENCE ATTACHMENT IMAGE
      ============================================================ */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-[#F7F3E9] rounded-3xl max-w-2xl w-full p-4 border border-[#E8C9C1] shadow-2xl space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1E1419] truncate">{lightboxImage.name}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="px-2.5 py-1 bg-white border border-[#E8C9C1] rounded-lg font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.name}
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
