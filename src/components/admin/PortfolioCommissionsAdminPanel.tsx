import React, { useState, useEffect, useCallback } from 'react';
import {
  Palette,
  Brush,
  Plus,
  Trash2,
  Edit3,
  Save,
  Loader2,
  RefreshCw,
  Check,
  Eye,
  EyeOff,
} from 'lucide-react';
import { parseJsonResponse } from '../../utils/apiClient.ts';
import { ImageUploadField } from './ImageUploadField.tsx';
import type {
  PortfolioArtwork,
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
}

export const PortfolioCommissionsAdminPanel: React.FC<PortfolioCommissionsAdminPanelProps> = ({
  getToken,
  settings,
  onUpdateSettings,
  onSaveSettings,
  onNotify,
  onError,
  onRefreshStorefront,
}) => {
  const [subTab, setSubTab] = useState<'artworks' | 'requests' | 'packages' | 'availability'>('artworks');
  const [loading, setLoading] = useState(true);
  const [artworks, setArtworks] = useState<PortfolioArtwork[]>([]);
  const [packages, setPackages] = useState<CommissionPackage[]>([]);
  const [requests, setRequests] = useState<CommissionAdminRequest[]>([]);

  // Artwork editor modal state
  const [editingArtwork, setEditingArtwork] = useState<PortfolioArtwork | null>(null);
  const [savingArtwork, setSavingArtwork] = useState(false);

  // Commission package inline editor
  const [editingPkg, setEditingPkg] = useState<CommissionPackage | null>(null);
  const [savingPkg, setSavingPkg] = useState(false);

  // Request quick save indicator
  const [savingRequestId, setSavingRequestId] = useState<string | null>(null);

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
        artworks?: PortfolioArtwork[];
        packages?: CommissionPackage[];
        requests?: CommissionAdminRequest[];
        error?: string;
      }>(res);
      if (parsed.ok && parsed.data) {
        setArtworks(Array.isArray(parsed.data.artworks) ? parsed.data.artworks : []);
        setPackages(Array.isArray(parsed.data.packages) ? parsed.data.packages : []);
        setRequests(Array.isArray(parsed.data.requests) ? parsed.data.requests : []);
      } else {
        onError(parsed.data?.error || 'Could not load portfolio & commission records.');
      }
    } catch {
      onError('Network error loading portfolio & commissions.');
    } finally {
      setLoading(false);
    }
  }, [getToken, onError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveArtwork = async () => {
    if (!editingArtwork) return;
    if (!editingArtwork.title.trim() || !editingArtwork.imageUrl.trim()) {
      onError('Artwork title and preview image are required.');
      return;
    }
    setSavingArtwork(true);
    try {
      const token = await getToken();
      const isExisting = artworks.some((a) => a.id === editingArtwork.id);
      const url = isExisting
        ? `/api/admin/artworks/${encodeURIComponent(editingArtwork.id)}`
        : '/api/admin/artworks';
      const res = await fetch(url, {
        method: isExisting ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(editingArtwork),
      });
      const parsed = await parseJsonResponse<{ success?: boolean; artwork?: PortfolioArtwork; error?: string }>(res);
      if (parsed.ok && parsed.data?.success) {
        setEditingArtwork(null);
        onNotify(`Artwork "${editingArtwork.title}" saved!`);
        await loadData();
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not save artwork.');
      }
    } catch {
      onError('Error saving artwork.');
    } finally {
      setSavingArtwork(false);
    }
  };

  const handleDeleteArtwork = async (art: PortfolioArtwork) => {
    if (!confirm(`Delete artwork "${art.title}" from Explore gallery?`)) return;
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/artworks/${encodeURIComponent(art.id)}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const parsed = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
      if (parsed.ok && parsed.data?.success) {
        onNotify(`Removed "${art.title}" from portfolio.`);
        await loadData();
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not delete artwork.');
      }
    } catch {
      onError('Error deleting artwork.');
    }
  };

  const handleUpdateRequest = async (reqItem: CommissionAdminRequest, patch: Partial<CommissionAdminRequest>) => {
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
        setRequests((prev) => prev.map((r) => (r.id === reqItem.id ? parsed.data!.request! : r)));
        onNotify(`Updated ticket ${reqItem.ticketNumber}.`);
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not update commission request.');
      }
    } catch {
      onError('Error updating commission request.');
    } finally {
      setSavingRequestId(null);
    }
  };

  const handleDeleteRequest = async (reqItem: CommissionAdminRequest) => {
    if (!confirm(`Delete commission request ${reqItem.ticketNumber} (${reqItem.clientName})?`)) return;
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/commissions/${encodeURIComponent(reqItem.id)}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const parsed = await parseJsonResponse<{ success?: boolean; error?: string }>(res);
      if (parsed.ok && parsed.data?.success) {
        setRequests((prev) => prev.filter((r) => r.id !== reqItem.id));
        onNotify(`Deleted commission ${reqItem.ticketNumber}.`);
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not delete commission request.');
      }
    } catch {
      onError('Error deleting commission request.');
    }
  };

  const handleSavePackage = async () => {
    if (!editingPkg) return;
    setSavingPkg(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/commission-packages/${encodeURIComponent(editingPkg.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(editingPkg),
      });
      const parsed = await parseJsonResponse<{ success?: boolean; package?: CommissionPackage; error?: string }>(res);
      if (parsed.ok && parsed.data?.package) {
        setPackages((prev) => prev.map((p) => (p.id === editingPkg.id ? parsed.data!.package! : p)));
        setEditingPkg(null);
        onNotify(`Saved commission tier "${editingPkg.title}"!`);
        await onRefreshStorefront();
      } else {
        onError(parsed.data?.error || 'Could not save commission package.');
      }
    } catch {
      onError('Error saving commission package.');
    } finally {
      setSavingPkg(false);
    }
  };

  const commissionSettings: CommissionSettings = settings?.commissionSettings || {
    availabilityStatus: 'open',
    openSlots: 4,
    maxSlots: 5,
    turnaroundNotice: 'Estimated turnaround is 5–14 days depending on complexity.',
    orderInstructions: [],
    commissionContactNote: '',
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="bg-[#F9F6F0] p-4 rounded-3xl border border-[#E8C9C1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'artworks', label: `Explore Artworks (${artworks.length})` },
            { id: 'requests', label: `Commission Queue & Inquiries (${requests.length})` },
            { id: 'packages', label: `Commission Menu (${packages.length})` },
            { id: 'availability', label: 'Availability & Instructions' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[#A64B3C] text-[#FFFCF7]'
                  : 'bg-white text-[#292929] border border-[#E8C9C1] hover:bg-[#FCF3E2]'
              }`}
            >
              {tab.label}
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

      {loading && artworks.length === 0 ? (
        <div className="bg-[#F9F6F0] p-10 rounded-3xl border border-[#E8C9C1] text-center space-y-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#A64B3C] mx-auto" />
          <p className="text-xs font-bold text-[#1E1419]">Loading portfolio artworks &amp; commission queue...</p>
        </div>
      ) : null}

      {/* SUBTAB 1: EXPLORE PORTFOLIO ARTWORKS */}
      {subTab === 'artworks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-bold text-lg text-[#1E1419] flex items-center gap-2">
                <Palette className="w-5 h-5 text-[#A64B3C]" />
                <span>Explore Portfolio Gallery</span>
              </h2>
              <p className="text-xs text-[#45313D]">
                Showcase illustrations, character artwork, chibis, and themed series on your Explore page.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingArtwork({
                  id: `art-${Date.now()}`,
                  title: '',
                  category: 'digital-illustration',
                  collectionName: 'Cheumeitzii Originals',
                  imageUrl: '/src/assets/images/portfolio_character_meadow_1796613191770.jpg',
                  caption: '',
                  description: '',
                  yearLabel: '2026',
                  medium: 'Digital Illustration',
                  featured: true,
                  sortOrder: artworks.length + 1,
                  status: 'published',
                })
              }
              className="px-4 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Artwork</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {artworks.map((art) => (
              <div
                key={art.id}
                className="bg-[#F9F6F0] rounded-3xl border border-[#E8C9C1] overflow-hidden flex flex-col justify-between"
              >
                <div className="aspect-4/3 bg-white overflow-hidden relative">
                  <img src={art.imageUrl} alt={art.title} className="w-full h-full object-cover" />
                  <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                    {art.featured && (
                      <span className="px-2 py-0.5 rounded-full bg-[#A64B3C] text-white text-[10px] font-bold">
                        Featured
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-white/95 text-[#292929] text-[10px] font-bold border border-[#E8C9C1]">
                      {art.status}
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#8B6F7A]">
                      {art.category} · {art.yearLabel}
                    </p>
                    <h4 className="font-heading font-bold text-sm text-[#1E1419]">{art.title}</h4>
                    <p className="text-xs text-[#45313D] line-clamp-2 mt-1">{art.caption}</p>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8C9C1]/60">
                    <button
                      type="button"
                      onClick={() => setEditingArtwork(art)}
                      className="px-3 py-1.5 bg-white hover:bg-[#FCF3E2] text-[#292929] border border-[#E8C9C1] rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteArtwork(art)}
                      className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: COMMISSION REQUESTS & QUEUE */}
      {subTab === 'requests' && (
        <div className="space-y-4">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#1E1419] flex items-center gap-2">
              <Brush className="w-5 h-5 text-[#A64B3C]" />
              <span>Incoming Commission Inquiries &amp; Live Queue</span>
            </h2>
            <p className="text-xs text-[#45313D]">
              Update queue progress stages, payment tracking, artist notes, and public visibility.
            </p>
          </div>

          <div className="space-y-3">
            {requests.map((reqItem) => (
              <div
                key={reqItem.id}
                className="bg-[#F9F6F0] rounded-3xl p-5 border border-[#E8C9C1] space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8C9C1]/60 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#A64B3C]">{reqItem.ticketNumber}</span>
                      <span className="font-heading font-bold text-sm text-[#1E1419]">
                        {reqItem.packageTitle}
                      </span>
                      <span className="font-bold text-[#1E1419]">
                        · Est. ${Number(reqItem.estimatedTotal || 0).toFixed(2)}
                      </span>
                    </div>
                    <p className="text-[#45313D] font-medium mt-0.5">
                      Client: <strong>{reqItem.clientName}</strong> ({reqItem.clientEmail})
                      {reqItem.clientHandle ? ` · ${reqItem.preferredContact}: ${reqItem.clientHandle}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateRequest(reqItem, {
                          showInPublicQueue: !reqItem.showInPublicQueue,
                        })
                      }
                      className="px-2.5 py-1.5 bg-white border border-[#E8C9C1] rounded-xl font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {reqItem.showInPublicQueue ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Public Queue</span>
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
                      onClick={() => void handleDeleteRequest(reqItem)}
                      className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl cursor-pointer"
                      aria-label="Delete request"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-[#292929] bg-white p-3 rounded-2xl border border-[#E8C9C1]/70 whitespace-pre-line">
                  {reqItem.characterBrief}
                  {reqItem.referenceUrls ? `\n\nRefs: ${reqItem.referenceUrls}` : ''}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block font-bold text-[#1E1419] mb-1">Stage</label>
                    <select
                      value={reqItem.stage}
                      disabled={savingRequestId === reqItem.id}
                      onChange={(e) => void handleUpdateRequest(reqItem, { stage: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                    >
                      <option value="pending_review">Pending Review (10%)</option>
                      <option value="accepted">Accepted in Queue (25%)</option>
                      <option value="sketching">Sketching / WIP (50%)</option>
                      <option value="coloring">Coloring &amp; Rendering (78%)</option>
                      <option value="completed">Completed (100%)</option>
                      <option value="declined">Declined</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-[#1E1419] mb-1">Payment Status</label>
                    <select
                      value={reqItem.paymentStatus}
                      disabled={savingRequestId === reqItem.id}
                      onChange={(e) => void handleUpdateRequest(reqItem, { paymentStatus: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold"
                    >
                      <option value="unpaid">Unpaid / Awaiting Invoice</option>
                      <option value="partial">Deposit Paid (50%)</option>
                      <option value="paid">Fully Paid</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-[#1E1419] mb-1">Artist Public Queue Note</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        defaultValue={reqItem.artistNotes || ''}
                        onBlur={(e) => {
                          if (e.target.value !== (reqItem.artistNotes || '')) {
                            void handleUpdateRequest(reqItem, { artistNotes: e.target.value });
                          }
                        }}
                        placeholder="e.g. Rough sketch sent for feedback!"
                        className="flex-1 px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: COMMISSION MENU PACKAGES */}
      {subTab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-[#F9F6F0] rounded-3xl p-5 border border-[#E8C9C1] flex flex-col justify-between space-y-3 text-xs"
            >
              <div className="flex gap-4 items-start">
                <img
                  src={pkg.sampleImages?.[0] || '/src/assets/images/commission_chibi_ych_1796613191819.jpg'}
                  alt={pkg.title}
                  className="w-20 h-20 rounded-2xl object-cover border border-[#E8C9C1] shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-heading font-bold text-base text-[#1E1419]">{pkg.title}</h4>
                    <span className="font-extrabold text-sm text-[#A64B3C]">${pkg.basePrice}</span>
                  </div>
                  <p className="text-[#45313D] font-medium mt-0.5">{pkg.subtitle}</p>
                  <p className="text-[11px] text-[#777777] mt-1">Turnaround: {pkg.turnaroundDays}</p>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-[#E8C9C1]/60">
                <button
                  type="button"
                  onClick={() => setEditingPkg({ ...pkg })}
                  className="px-3.5 py-1.5 bg-white hover:bg-[#FCF3E2] border border-[#E8C9C1] rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Tier &amp; Pricing</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 4: COMMISSION AVAILABILITY & INSTRUCTIONS */}
      {subTab === 'availability' && settings && (
        <div className="bg-[#F9F6F0] rounded-3xl p-6 border border-[#E8C9C1] space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8C9C1]/60 pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-[#1E1419]">
                Commission Slots &amp; Studio Availability
              </h3>
              <p className="text-[#45313D]">
                Control live availability shown on the Homepage, Commissions menu, and Request Form.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onSaveSettings()}
              className="px-4 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Availability Settings</span>
            </button>
          </div>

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
            <label className="block font-bold text-[#1E1419] mb-1">
              How to Order Instructions (one step per line)
            </label>
            <textarea
              rows={4}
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

      {/* MODAL: ADD / EDIT ARTWORK */}
      {editingArtwork && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[#F7F3E9] rounded-3xl max-w-xl w-full p-6 border border-[#E8C9C1] shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8C9C1] pb-3">
              <h3 className="font-heading font-bold text-base text-[#1E1419]">
                {artworks.some((a) => a.id === editingArtwork.id) ? 'Edit Artwork' : 'Add Portfolio Artwork'}
              </h3>
              <button type="button" onClick={() => setEditingArtwork(null)} className="font-bold cursor-pointer">
                ✕
              </button>
            </div>

            <div>
              <label className="block font-bold mb-1">Artwork Title *</label>
              <input
                type="text"
                value={editingArtwork.title}
                onChange={(e) => setEditingArtwork({ ...editingArtwork, title: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Portfolio Category</label>
                <select
                  value={editingArtwork.category}
                  onChange={(e) => setEditingArtwork({ ...editingArtwork, category: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                >
                  <option value="featured">Featured Artwork</option>
                  <option value="digital-illustration">Digital Illustrations</option>
                  <option value="character-illustration">Character Illustrations</option>
                  <option value="chibi">Chibi Artwork</option>
                  <option value="themed-gallery">Themed Galleries</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Medium &amp; Year</label>
                <input
                  type="text"
                  value={editingArtwork.yearLabel}
                  onChange={(e) => setEditingArtwork({ ...editingArtwork, yearLabel: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Short Caption</label>
              <input
                type="text"
                value={editingArtwork.caption}
                onChange={(e) => setEditingArtwork({ ...editingArtwork, caption: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold mb-1">Story / Artwork Notes</label>
              <textarea
                rows={3}
                value={editingArtwork.description}
                onChange={(e) => setEditingArtwork({ ...editingArtwork, description: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
            </div>

            <ImageUploadField
              label="Artwork Image *"
              value={editingArtwork.imageUrl}
              onChange={(url) => setEditingArtwork({ ...editingArtwork, imageUrl: url })}
              getToken={getToken}
              folder="portfolio"
              imageFit="cover"
            />

            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingArtwork.featured}
                  onChange={(e) => setEditingArtwork({ ...editingArtwork, featured: e.target.checked })}
                  className="accent-[#A64B3C]"
                />
                <span>Feature on Homepage &amp; Explore</span>
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingArtwork(null)}
                  className="px-4 py-2 bg-white border border-[#E8C9C1] rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingArtwork}
                  onClick={() => void handleSaveArtwork()}
                  className="px-4 py-2 bg-[#A64B3C] text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {savingArtwork ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save Artwork</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT COMMISSION PACKAGE */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[#F7F3E9] rounded-3xl max-w-lg w-full p-6 border border-[#E8C9C1] shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#E8C9C1] pb-3">
              <h3 className="font-heading font-bold text-base text-[#1E1419]">
                Edit Commission Tier
              </h3>
              <button type="button" onClick={() => setEditingPkg(null)} className="font-bold cursor-pointer">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Tier Title</label>
                <input
                  type="text"
                  value={editingPkg.title}
                  onChange={(e) => setEditingPkg({ ...editingPkg, title: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                />
              </div>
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
            </div>

            <div>
              <label className="block font-bold mb-1">Subtitle &amp; Turnaround</label>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={editingPkg.subtitle}
                  onChange={(e) => setEditingPkg({ ...editingPkg, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                />
                <input
                  type="text"
                  value={editingPkg.turnaroundDays}
                  onChange={(e) => setEditingPkg({ ...editingPkg, turnaroundDays: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Description</label>
              <textarea
                rows={3}
                value={editingPkg.description}
                onChange={(e) => setEditingPkg({ ...editingPkg, description: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
            </div>

            <ImageUploadField
              label="Sample Preview Image"
              value={editingPkg.sampleImages?.[0] || ''}
              onChange={(url) =>
                setEditingPkg({
                  ...editingPkg,
                  sampleImages: [url, ...(editingPkg.sampleImages || []).slice(1)],
                })
              }
              getToken={getToken}
              folder="commissions"
              imageFit="cover"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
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
                <span>Save Tier</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
