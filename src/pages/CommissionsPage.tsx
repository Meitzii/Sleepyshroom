import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Clock,
  Send,
  AlertCircle,
  Loader2,
  Mail,
  FileText,
  Check,
  ImagePlus,
  X,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { ProtectedArtworkPreview } from '../components/common/ProtectedArtworkPreview.tsx';
import { parseJsonResponse } from '../utils/apiClient.ts';
import type { CommissionPackage, CommissionQueueEntry, CommissionAttachment } from '../types/index.ts';

function stageLabel(stage: string): { label: string; className: string } {
  switch (String(stage).toLowerCase()) {
    case 'completed':
      return { label: 'Completed', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    case 'coloring':
      return { label: 'Coloring & Shading', className: 'bg-purple-50 text-purple-800 border-purple-200' };
    case 'sketching':
      return { label: 'Sketching / Lineart', className: 'bg-amber-50 text-amber-900 border-amber-200' };
    case 'accepted':
      return { label: 'Accepted in Queue', className: 'bg-sky-50 text-sky-800 border-sky-200' };
    default:
      return { label: 'Pending Review', className: 'bg-[#F6F4F1] text-[#5A5450] border-[#EAE6E1]' };
  }
}

export const CommissionsPage: React.FC = () => {
  const {
    commissionPackages,
    commissionQueue,
    commissionSettings,
    viewParam,
    navigateTo,
    user,
    refreshData,
  } = useShop();

  const queueSectionRef = useRef<HTMLElement | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);

  const [packages, setPackages] = useState<CommissionPackage[]>(commissionPackages);
  const [queue, setQueue] = useState<CommissionQueueEntry[]>(commissionQueue);

  useEffect(() => {
    setPackages(commissionPackages);
  }, [commissionPackages]);

  useEffect(() => {
    setQueue(commissionQueue);
  }, [commissionQueue]);

  useEffect(() => {
    if (viewParam?.toLowerCase() === 'queue' && queueSectionRef.current) {
      queueSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [viewParam]);

  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    commissionPackages[0]?.id || 'comm-chibi-ych'
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [clientName, setClientName] = useState(user?.name || '');
  const [clientEmail, setClientEmail] = useState(user?.email || '');
  const [clientHandle, setClientHandle] = useState('');
  const [preferredContact, setPreferredContact] = useState<'email' | 'instagram' | 'discord' | 'twitter'>('email');
  const [characterBrief, setCharacterBrief] = useState('');
  const [referenceUrls, setReferenceUrls] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [attachments, setAttachments] = useState<CommissionAttachment[]>([]);
  const [attachmentProcessing, setAttachmentProcessing] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<{
    ticketNumber: string;
    estimatedTotal: number;
    packageTitle: string;
  } | null>(null);

  const compressReferenceImage = (file: File): Promise<CommissionAttachment> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read reference file.'));
      reader.onload = () => {
        const rawResult = String(reader.result || '');
        const img = new Image();
        img.onerror = () => reject(new Error('Unsupported image format. Please use PNG, JPG, or WebP.'));
        img.onload = () => {
          const maxDim = 1080;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Browser canvas unavailable.'));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          resolve({
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            url: compressed.length < rawResult.length ? compressed : rawResult,
            mimeType: 'image/jpeg',
          });
        };
        img.src = rawResult;
      };
      reader.readAsDataURL(file);
    });

  const handleAttachmentFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSubmitError(null);
    const remainingSlots = Math.max(0, 3 - attachments.length);
    if (remainingSlots === 0) {
      setSubmitError('You can attach up to 3 reference images (or add extra links above).');
      return;
    }
    setAttachmentProcessing(true);
    try {
      const nextItems: CommissionAttachment[] = [];
      for (const file of Array.from(files).slice(0, remainingSlots)) {
        if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
          setSubmitError('Reference attachments must be PNG, JPG, WebP, or GIF images.');
          continue;
        }
        const item = await compressReferenceImage(file);
        if (item.url.length > 900_000) {
          setSubmitError(`"${file.name}" is too large even after compression. Please use a link or smaller image.`);
          continue;
        }
        nextItems.push(item);
      }
      if (nextItems.length > 0) {
        setAttachments((prev) => [...prev, ...nextItems].slice(0, 3));
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to process attachment.');
    } finally {
      setAttachmentProcessing(false);
    }
  };

  const activePackage = useMemo(
    () => packages.find((p) => p.id === selectedPkgId) || packages[0],
    [packages, selectedPkgId]
  );

  useEffect(() => {
    if (!activePackage) return;
    const validIds = new Set((activePackage.addons || []).map((a) => a.id));
    setSelectedAddonIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [activePackage]);

  const estimatedTotal = useMemo(() => {
    if (!activePackage) return 0;
    const addonsSum = (activePackage.addons || [])
      .filter((a) => selectedAddonIds.includes(a.id))
      .reduce((sum, a) => sum + Number(a.price || 0), 0);
    return Number((Number(activePackage.basePrice || 0) + addonsSum).toFixed(2));
  }, [activePackage, selectedAddonIds]);

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    setSubmittedTicket(null);
    setSubmitError(null);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleSubmitCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!activePackage) return;
    if (!clientName.trim()) {
      setSubmitError('Please enter your name or nickname.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clientEmail.trim())) {
      setSubmitError('Please enter a valid email address for slot confirmation.');
      return;
    }
    if (characterBrief.trim().length < 15) {
      setSubmitError('Please describe your character, pose, colors, and expression details.');
      return;
    }
    if (!acceptedTerms) {
      setSubmitError('Please accept the Commission Terms of Service before submitting your request.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/commissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: activePackage.id,
          addonIds: selectedAddonIds,
          clientName: clientName.trim(),
          clientEmail: clientEmail.trim(),
          clientHandle: clientHandle.trim(),
          preferredContact,
          characterBrief: characterBrief.trim(),
          referenceUrls: referenceUrls.trim(),
          budget: budget.trim(),
          deadline: deadline.trim(),
          attachments,
          acceptedTerms: true,
        }),
      });
      const parsed = await parseJsonResponse<{
        success?: boolean;
        ticketNumber?: string;
        estimatedTotal?: number;
        request?: CommissionQueueEntry;
        error?: string;
      }>(res);

      if (!res.ok || !parsed.data?.success) {
        setSubmitError(
          parsed.data?.error || 'Could not submit your commission request right now. Please try again.'
        );
        return;
      }

      setSubmittedTicket({
        ticketNumber: parsed.data.ticketNumber || 'CHM-NEW',
        estimatedTotal: Number(parsed.data.estimatedTotal ?? estimatedTotal),
        packageTitle: activePackage.title,
      });

      const createdRequest = parsed.data?.request;
      if (createdRequest) {
        setQueue((prev) => [createdRequest, ...prev]);
      }
      setCharacterBrief('');
      setReferenceUrls('');
      setBudget('');
      setDeadline('');
      setAttachments([]);
      setSelectedAddonIds([]);
      setAcceptedTerms(false);
      void refreshData();
    } catch {
      setSubmitError('Network error while submitting your commission request.');
    } finally {
      setSubmitting(false);
    }
  };

  const availabilityLabel =
    commissionSettings.availabilityStatus === 'closed'
      ? {
          text: 'Commissions Closed',
          badge: 'bg-red-50 text-red-700 border-red-200',
          desc: 'All current slots are full while existing commissions are wrapped up.',
        }
      : commissionSettings.availabilityStatus === 'waitlist'
        ? {
            text: 'Waitlist Open',
            badge: 'bg-amber-50 text-amber-800 border-amber-200',
            desc: 'Active slots are filled, but waitlist inquiries are reviewed in order.',
          }
        : {
            text: `Open · ${commissionSettings.openSlots} of ${commissionSettings.maxSlots} Slots Available`,
            badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            desc: commissionSettings.turnaroundNotice,
          };

  return (
    <div className="bg-[#FFFDFB] min-h-screen">
      {/* Studio Commissions Header */}
      <section className="border-b border-[#EAE1DA] chm-paper-surface py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B04E45]">
                Cheumeitzii Custom Artwork Studio · Mei.tzii ♡
              </p>
              <SectionHeading as="h1" size="lg" align="left">
                Custom Art &amp; Roblox GFX Commissions
              </SectionHeading>
              <p className="text-sm sm:text-[15px] text-[#5C5350] leading-relaxed">
                Personalized commission platform, independent from the Digital Shop. Choose a tier
                below, customize optional add-ons, inspect the live queue, and submit your brief.
              </p>
            </div>

            <div className="bg-[#FFFFFF] rounded-2xl border border-[#EAE6E1] p-5 max-w-sm w-full space-y-3">
              <span
                className={`inline-block px-3 py-1 rounded-lg text-xs font-semibold border ${availabilityLabel.badge}`}
              >
                {availabilityLabel.text}
              </span>
              <p className="text-xs text-[#5A5450] leading-relaxed">
                {availabilityLabel.desc}
              </p>
              <div className="pt-2.5 border-t border-[#F2EFEA] flex flex-wrap items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() =>
                    queueSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="text-[#A64B3C] hover:underline cursor-pointer"
                >
                  View Queue
                </button>
                <span className="text-[#D4CCC3]">·</span>
                <button
                  type="button"
                  onClick={() => navigateTo('commission-terms')}
                  className="text-[#242120] hover:text-[#A64B3C] hover:underline cursor-pointer"
                >
                  Commission Terms
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* 4 Core Commission Categories */}
        <section className="space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A64B3C]">
              Commission Menu
            </span>
            <SectionHeading as="h2" size="md" align="left">
              Choose Your Custom Style
            </SectionHeading>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {packages.map((pkg, idx) => {
              const isSelected = activePackage?.id === pkg.id;
              return (
                <div
                  key={pkg.id}
                  className={`rounded-2xl border overflow-hidden transition-all flex flex-col justify-between bg-[#FFFFFF] ${
                    isSelected
                      ? 'border-[#A64B3C] ring-1 ring-[#A64B3C]/25 shadow-xs'
                      : 'border-[#EAE6E1] hover:border-[#D4CCC3]'
                  }`}
                >
                  <div>
                    <div className="grid grid-cols-1 sm:grid-cols-12">
                      <div className="sm:col-span-5 aspect-square bg-[#F7F5F2] overflow-hidden">
                        <ProtectedArtworkPreview
                          src={pkg.sampleImages[0]}
                          alt={pkg.title}
                          watermarkOpacity={0.16}
                          showWatermark={true}
                          containerClassName="relative w-full h-full select-none"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#6E6863] font-medium tabular-nums">
                              0{idx + 1} · {pkg.turnaroundDays}
                            </span>
                            <span className="text-base font-semibold text-[#A64B3C] tabular-nums">
                              {pkg.priceRange?.trim()
                                ? pkg.priceRange.trim()
                                : `From $${Number(pkg.basePrice).toFixed(2)}`}
                            </span>
                          </div>
                          <h3 className="font-heading font-semibold text-lg text-[#242120]">
                            {pkg.title}
                          </h3>
                          <p className="text-xs font-medium text-[#6E6863]">{pkg.subtitle}</p>
                          <p className="text-xs text-[#5A5450] leading-relaxed">
                            {pkg.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 pb-5 pt-4 border-t border-[#F2EFEA] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#242120]">Included</p>
                        <ul className="space-y-1 text-[#5A5450]">
                          {(pkg.includedItems || []).map((item, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <Check className="w-3.5 h-3.5 text-[#A64B3C] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#242120]">Optional Add-Ons</p>
                        <ul className="space-y-1 text-[#5A5450]">
                          {(pkg.addons || []).map((addon) => (
                            <li key={addon.id} className="flex items-center justify-between gap-2">
                              <span className="truncate">{addon.label}</span>
                              <span className="font-semibold text-[#A64B3C] shrink-0 tabular-nums">
                                +${Number(addon.price).toFixed(2)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-3.5 bg-[#FAF9F7] border-t border-[#EAE6E1] flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-[#6E6863]">
                      Est. {pkg.turnaroundDays}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectPackage(pkg.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#242120] text-[#FFFFFF]'
                          : 'bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFFFF]'
                      }`}
                    >
                      {isSelected ? 'Selected Tier' : `Select ${pkg.title}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Workflow & Commission Brief Form */}
        <section ref={formSectionRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#F7F5F2] border border-[#EAE6E1] p-6 sm:p-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A64B3C]">
                How Commissioning Works
              </p>
              <ol className="space-y-3.5 text-xs sm:text-sm text-[#5A5450]">
                {(commissionSettings.orderInstructions || []).map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold text-[#A64B3C] pt-0.5 shrink-0">
                      0{i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] border border-[#EAE6E1] p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#242120]">
                <Mail className="w-4 h-4 text-[#A64B3C]" />
                <span>Direct Artist Contact</span>
              </div>
              <p className="text-xs text-[#6E6863] leading-relaxed">
                {commissionSettings.commissionContactNote}
              </p>
              <button
                type="button"
                onClick={() => navigateTo('commission-terms')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A64B3C] hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Read Commission Terms of Service</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#FFFFFF] rounded-2xl border border-[#EAE6E1] p-6 sm:p-8 space-y-6">
            <div className="border-b border-[#F2EFEA] pb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading font-semibold text-xl text-[#242120]">
                  Submit Commission Request
                </h2>
                <p className="text-xs text-[#6E6863] mt-0.5">
                  Creates a queue ticket for artist review—no shop cart required.
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#6E6863] block">
                  Estimated Total
                </span>
                <span className="text-xl font-semibold text-[#A64B3C] tabular-nums">
                  ${estimatedTotal.toFixed(2)} USD
                </span>
              </div>
            </div>

            {submittedTicket ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-base">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Request Submitted · {submittedTicket.ticketNumber}</span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
                  Thank you! Your request for <strong>{submittedTicket.packageTitle}</strong> (est.{' '}
                  <strong className="tabular-nums">${submittedTicket.estimatedTotal.toFixed(2)} USD</strong>) is queued under ticket{' '}
                  <strong className="font-mono">{submittedTicket.ticketNumber}</strong>. Cheumeitzii will reach out once your slot is reviewed.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="px-4 py-2 rounded-xl bg-emerald-700 text-[#FFFFFF] text-xs font-semibold cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitCommission} className="space-y-4">
                {submitError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="comm-name" className="block text-xs font-semibold text-[#242120] mb-1.5">
                      Your Name / Nickname *
                    </label>
                    <input
                      id="comm-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g. Mei"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="comm-email" className="block text-xs font-semibold text-[#242120] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="comm-email"
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="comm-contact-pref" className="block text-xs font-semibold text-[#242120] mb-1.5">
                      Preferred WIP Update Channel
                    </label>
                    <select
                      id="comm-contact-pref"
                      value={preferredContact}
                      onChange={(e) => setPreferredContact(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                    >
                      <option value="email">Email</option>
                      <option value="instagram">Instagram DM</option>
                      <option value="discord">Discord</option>
                      <option value="twitter">Twitter / X</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="comm-handle" className="block text-xs font-semibold text-[#242120] mb-1.5">
                      Social / Discord Handle (masked on queue)
                    </label>
                    <input
                      id="comm-handle"
                      type="text"
                      value={clientHandle}
                      onChange={(e) => setClientHandle(e.target.value)}
                      placeholder="@yourhandle or discord#0000"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="comm-pkg" className="block text-xs font-semibold text-[#242120] mb-1.5">
                    Commission Category *
                  </label>
                  <select
                    id="comm-pkg"
                    value={activePackage?.id || ''}
                    onChange={(e) => setSelectedPkgId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#242120] bg-[#F7F5F2] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25"
                  >
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.title} (${Number(pkg.basePrice).toFixed(2)} base · {pkg.turnaroundDays})
                      </option>
                    ))}
                  </select>
                </div>

                {activePackage && activePackage.addons?.length > 0 && (
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[#242120]">
                      Available Add-Ons
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activePackage.addons.map((addon) => {
                        const checked = selectedAddonIds.includes(addon.id);
                        return (
                          <label
                            key={addon.id}
                            className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#F7F5F2] border-[#A64B3C] text-[#242120] font-semibold'
                                : 'bg-[#FAFAFA] border-[#EAE6E1] text-[#5A5450]'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAddon(addon.id)}
                                className="accent-[#A64B3C] rounded cursor-pointer shrink-0"
                              />
                              <span className="truncate">{addon.label}</span>
                            </span>
                            <span className="text-[#A64B3C] font-semibold shrink-0 tabular-nums">
                              +${Number(addon.price).toFixed(2)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="comm-budget" className="block text-xs font-semibold text-[#242120] mb-1.5">
                      Budget (optional)
                    </label>
                    <input
                      id="comm-budget"
                      type="text"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="e.g. $25–$40 USD"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="comm-deadline" className="block text-xs font-semibold text-[#242120] mb-1.5">
                      Target Deadline (optional)
                    </label>
                    <input
                      id="comm-deadline"
                      type="text"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      placeholder="e.g. Dec 24 or Flexible"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="comm-refs" className="block text-xs font-semibold text-[#242120] mb-1.5">
                    Reference Image / Roblox Avatar Links
                  </label>
                  <input
                    id="comm-refs"
                    type="text"
                    value={referenceUrls}
                    onChange={(e) => setReferenceUrls(e.target.value)}
                    placeholder="Google Drive, Toyhouse, Imgur, or Roblox profile link..."
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="comm-attachments" className="block text-xs font-semibold text-[#242120]">
                      Reference Image Attachments (optional, up to 3)
                    </label>
                    {attachmentProcessing && (
                      <span className="text-[11px] font-medium text-[#A64B3C] inline-flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Optimizing...
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="comm-attachments"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF9F7] hover:bg-[#F2ECE6] border border-[#EAE6E1] text-xs font-semibold text-[#242120] cursor-pointer transition-colors"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[#A64B3C]" />
                      <span>Upload Reference Image</span>
                      <input
                        id="comm-attachments"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        multiple
                        disabled={attachments.length >= 3 || attachmentProcessing}
                        onChange={(e) => {
                          void handleAttachmentFiles(e.target.files);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                    </label>
                    <span className="text-[11px] text-[#6E6863]">
                      {attachments.length}/3 attached
                    </span>
                  </div>

                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {attachments.map((att) => (
                        <div
                          key={att.id}
                          className="relative group w-20 h-20 rounded-xl overflow-hidden border border-[#EAE6E1] bg-[#FAF9F7]"
                        >
                          <img
                            src={att.url}
                            alt={att.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                            }
                            aria-label={`Remove ${att.name}`}
                            className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white hover:bg-[#A64B3C] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="comm-brief" className="block text-xs font-semibold text-[#242120] mb-1.5">
                    Character Description, Pose, Expression &amp; Details *
                  </label>
                  <textarea
                    id="comm-brief"
                    rows={4}
                    required
                    value={characterBrief}
                    onChange={(e) => setCharacterBrief(e.target.value)}
                    placeholder="Share hair/eye colors, outfit notes, expression, props, background mood, or YCH pose details..."
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-[#EAE6E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:bg-[#FFFFFF]"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F7F5F2] border border-[#EAE6E1] text-xs text-[#242120] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 accent-[#A64B3C] rounded cursor-pointer shrink-0"
                  />
                  <span className="leading-relaxed">
                    I have read and agree to Cheumeitzii&apos;s{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo('commission-terms');
                      }}
                      className="text-[#A64B3C] font-semibold hover:underline cursor-pointer"
                    >
                      Commission Terms of Service
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || commissionSettings.availabilityStatus === 'closed'}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#A64B3C] hover:bg-[#8E3E30] disabled:opacity-60 text-[#FFFFFF] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>
                    {commissionSettings.availabilityStatus === 'closed'
                      ? 'Commissions Currently Closed'
                      : submitting
                        ? 'Submitting Request...'
                        : `Submit Commission Request · Est. $${estimatedTotal.toFixed(2)} USD`}
                  </span>
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Live Commission Queue Tracker */}
        <section ref={queueSectionRef} id="commission-queue" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A64B3C]">
                Live Studio Progress
              </span>
              <SectionHeading as="h2" size="md" align="left">
                Commission Queue
              </SectionHeading>
            </div>
            <p className="text-xs text-[#6E6863] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#A64B3C]" />
              <span>Track active commission tickets and stages</span>
            </p>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl border border-[#EAE6E1] overflow-hidden">
            {queue.length > 0 ? (
              <div className="divide-y divide-[#F2EFEA]">
                {queue.map((entry) => {
                  const stageBadge = stageLabel(entry.stage);
                  return (
                    <div
                      key={entry.id}
                      className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                    >
                      <div className="md:col-span-3 space-y-0.5">
                        <span className="font-mono text-xs font-semibold text-[#A64B3C]">
                          {entry.ticketNumber}
                        </span>
                        <p className="font-heading font-semibold text-sm text-[#242120]">
                          {entry.clientLabel}
                        </p>
                      </div>

                      <div className="md:col-span-3">
                        <p className="text-xs font-semibold text-[#242120]">{entry.packageTitle}</p>
                        {entry.artistNotes && (
                          <p className="text-[11px] text-[#6E6863] mt-0.5">
                            {entry.artistNotes}
                          </p>
                        )}
                      </div>

                      <div className="md:col-span-4 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-medium">
                          <span className="text-[#6E6863]">Progress</span>
                          <span className="text-[#242120] font-semibold tabular-nums">
                            {entry.progressPercent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#F2EFEA] overflow-hidden">
                          <div
                            className="h-full bg-[#A64B3C] rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(0, entry.progressPercent))}%` }}
                          />
                        </div>
                      </div>

                      <div className="md:col-span-2 md:text-right">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${stageBadge.className}`}
                        >
                          {stageBadge.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-10 text-center text-xs text-[#6E6863]">
                Queue is currently clear—great time to request a slot!
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
