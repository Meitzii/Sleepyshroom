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
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { ProtectedArtworkPreview } from '../components/common/ProtectedArtworkPreview.tsx';
import { FormattedText } from '../components/common/FormattedText.tsx';
import { stripRichFormatting } from '../utils/richText.ts';
import { parseJsonResponse } from '../utils/apiClient.ts';
import { formatPriceRangeFromUsd, formatUsd } from '../utils/currency.ts';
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
      return { label: 'Pending Review', className: 'bg-[#FCF3E2] text-[#5C5350] border-[#EADCC8]' };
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
    currency,
    formatPrice,
    settings,
  } = useShop();

  const phpExchangeRate = settings?.paymentProviders?.phpExchangeRate;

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

  const [selectedPkgId, setSelectedPkgId] = useState<string>('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [clientName, setClientName] = useState(user?.name || '');
  const [clientEmail, setClientEmail] = useState(user?.email || '');
  const [clientHandle, setClientHandle] = useState('');
  const [preferredContact, setPreferredContact] = useState<'discord' | 'email' | 'instagram'>('discord');
  const [characterBrief, setCharacterBrief] = useState('');
  const [referenceUrls, setReferenceUrls] = useState('');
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
    () => packages.find((p) => p.id === selectedPkgId) || null,
    [packages, selectedPkgId]
  );

  useEffect(() => {
    if (!activePackage) return;
    const validIds = new Set((activePackage.addons || []).map((a) => a.id));
    setSelectedAddonIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [activePackage]);

  const selectedAddonsList = useMemo(() => {
    if (!activePackage) return [];
    return (activePackage.addons || []).filter((a) => selectedAddonIds.includes(a.id));
  }, [activePackage, selectedAddonIds]);

  const estimatedTotal = useMemo(() => {
    if (!activePackage) return 0;
    const addonsSum = selectedAddonsList.reduce((sum, a) => sum + Number(a.price || 0), 0);
    return Number((Number(activePackage.basePrice || 0) + addonsSum).toFixed(2));
  }, [activePackage, selectedAddonsList]);

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId((prev) => (prev === pkgId ? '' : pkgId));
    setSubmittedTicket(null);
    setSubmitError(null);
  };

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleSubmitCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!activePackage) {
      setSubmitError('Please select a commission category first.');
      return;
    }
    if (!clientName.trim()) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clientEmail.trim())) {
      setSubmitError('Please enter a valid email address for slot confirmation.');
      return;
    }
    if (characterBrief.trim().length < 15) {
      setSubmitError('Please describe your character, pose, expression, and details.');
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
          dot: 'bg-red-500',
          badge: 'bg-red-50 text-red-700 border-red-200',
          desc: 'All current slots are full while existing commissions are wrapped up.',
        }
      : commissionSettings.availabilityStatus === 'waitlist'
        ? {
            text: 'Waitlist Open',
            dot: 'bg-amber-500',
            badge: 'bg-amber-50 text-amber-800 border-amber-200',
            desc: 'Active slots are filled, but waitlist inquiries are reviewed in order.',
          }
        : {
            text: `Open · ${commissionSettings.openSlots} of ${commissionSettings.maxSlots} Slots Available`,
            dot: 'bg-emerald-500',
            badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            desc: commissionSettings.turnaroundNotice,
          };

  return (
    <div className="bg-[#FFFFFF] min-h-screen">
      {/* Studio Commissions Header — inspired by Stationery Studio & Wallpaper Collections */}
      <section className="border-b border-[#EAE1DA] chm-paper-surface py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-2.5 text-center lg:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B04E45]">
                Art Studio · Mei ♡
              </p>
              <SectionHeading as="h1" size="lg" align="left" className="lg:text-left text-center">
                Commissions
              </SectionHeading>
              <p className="text-xs sm:text-sm font-semibold text-[#6E605B]">
                Cheumeitzii Custom Artwork Commissions · Mei.tzii ♡
              </p>
            </div>

            {/* Redesigned Commission Slots Container */}
            <div className="lg:col-span-5">
              <div className="bg-[#FCF3E2]/70 rounded-3xl border border-[#EADCC8] p-6 sm:p-7 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B66]">
                    Studio Slots
                  </span>
                  <span
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold border ${availabilityLabel.badge}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${availabilityLabel.dot}`} aria-hidden="true" />
                    <span>{availabilityLabel.text}</span>
                  </span>
                </div>

                <p className="text-xs sm:text-[13px] text-[#5C5350] font-medium leading-relaxed">
                  {availabilityLabel.desc}
                </p>

                <div className="pt-3 border-t border-[#EADCC8] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      queueSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    className="px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF5F0] border border-[#EADCC8] text-xs font-bold text-[#292929] hover:text-[#A64B3C] transition-colors cursor-pointer"
                  >
                    View Queue
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('policy', 'commission-terms')}
                    className="text-xs font-bold text-[#A64B3C] hover:underline cursor-pointer"
                  >
                    Commission Terms
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* Simple Commission Category Selector + Expandable Breakdown */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#A64B3C]">
              Select a Commission Below
            </span>
            <SectionHeading as="h2" size="md">
              Choose Your Custom Style
            </SectionHeading>
            <p className="text-xs text-[#7A6B66]">
              Click any category to view what&apos;s included and optional add-ons.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {packages.map((pkg) => {
              const isSelected = activePackage?.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => handleSelectPackage(pkg.id)}
                  aria-expanded={isSelected}
                  className={`group text-left rounded-3xl border overflow-hidden transition-all duration-200 flex flex-col bg-[#FFFFFF] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A64B3C] ${
                    isSelected
                      ? 'border-[#A64B3C] ring-2 ring-[#A64B3C]/15 shadow-sm'
                      : 'border-[#EAE1DA] hover:border-[#D4CCC3] hover:shadow-sm'
                  }`}
                >
                  <div className="aspect-square w-full bg-[#FAF5F0] overflow-hidden">
                    <ProtectedArtworkPreview
                      src={pkg.sampleImages[0]}
                      alt={stripRichFormatting(pkg.title)}
                      watermarkOpacity={0.16}
                      showWatermark={true}
                      containerClassName="relative w-full h-full select-none"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="p-4 sm:p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <h3 className="font-heading font-bold text-[15px] text-[#26201F] group-hover:text-[#A64B3C] transition-colors">
                        <FormattedText text={pkg.title} inline disableLinks />
                      </h3>
                      {pkg.subtitle && (
                        <div className="text-xs text-[#7A6B66] leading-relaxed">
                          <FormattedText text={pkg.subtitle} inline disableLinks />
                        </div>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-2 pt-1">
                      <span className="text-sm font-bold text-[#A64B3C] tabular-nums">
                        {formatPriceRangeFromUsd(pkg.priceRange, Number(pkg.basePrice), currency, phpExchangeRate)}
                      </span>
                      <span className="text-xs font-medium text-[#7A6B66] tabular-nums">
                        {pkg.turnaroundDays}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Breakdown Shown Only When a Category Is Selected */}
          {activePackage && (
            <div className="rounded-3xl bg-[#FAF5F0]/80 border border-[#EAE1DA] p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EAE1DA]">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#7A6B66]">
                    <span className="font-bold text-[#A64B3C] tabular-nums">
                      {formatPriceRangeFromUsd(
                        activePackage.priceRange,
                        Number(activePackage.basePrice),
                        currency,
                        phpExchangeRate
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{activePackage.turnaroundDays}</span>
                  </div>
                  <h3 className="font-section-serif italic font-semibold text-2xl sm:text-[26px] text-[#26201F]">
                    <FormattedText text={activePackage.title} inline />
                  </h3>
                  {activePackage.subtitle && (
                    <div className="text-xs sm:text-sm font-medium text-[#5C5350]">
                      <FormattedText text={activePackage.subtitle} inline />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 w-fit"
                >
                  <span>Request This Style</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {activePackage.description && (
                <div className="text-xs sm:text-sm text-[#5C5350] leading-relaxed">
                  <FormattedText text={activePackage.description} />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 text-xs sm:text-[13px]">
                <div className="space-y-2.5">
                  <p className="font-bold text-[#26201F]">Included</p>
                  <ul className="space-y-2 text-[#5C5350]">
                    {(activePackage.includedItems || []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#A64B3C] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <p className="font-bold text-[#26201F]">Optional Add-Ons</p>
                  {(activePackage.addons || []).length > 0 ? (
                    <ul className="space-y-2 text-[#5C5350]">
                      {(activePackage.addons || []).map((addon) => (
                        <li
                          key={addon.id}
                          className="flex items-center justify-between gap-3 py-1 border-b border-[#EAE1DA]/70 last:border-b-0"
                        >
                          <span>{addon.label}</span>
                          <span className="font-bold text-[#A64B3C] shrink-0 tabular-nums">
                            +{formatPrice(Number(addon.price))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#7A6B66]">No optional add-ons for this category.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Workflow & Commission Brief Form */}
        <section ref={formSectionRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Redesigned How Commissioning Works + Direct Artist Contact */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl bg-[#FCF3E2]/65 border border-[#EADCC8] p-6 sm:p-8 space-y-5">
              <div className="space-y-1 border-b border-[#EADCC8] pb-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#A64B3C]">
                  Studio Guide
                </p>
                <h2 className="font-section-serif italic font-semibold text-2xl text-[#26201F]">
                  How Commissioning Works
                </h2>
              </div>

              <ol className="space-y-4">
                {(commissionSettings.orderInstructions || []).map((step, i) => (
                  <li key={i} className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-xl bg-[#FFFFFF] border border-[#EADCC8] text-[#A64B3C] font-bold text-xs flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                      {i + 1}
                    </span>
                    <p className="text-xs sm:text-[13px] text-[#5C5350] font-medium leading-relaxed pt-0.5">
                      {step}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-3xl bg-[#FFFFFF] border border-neutral-200 p-6 sm:p-7 space-y-3 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[#292929]">
                <Mail className="w-4 h-4 text-[#A64B3C]" />
                <span>Direct Artist Contact</span>
              </div>
              <p className="text-xs text-[#6E605B] leading-relaxed font-medium">
                {commissionSettings.commissionContactNote}
              </p>
              <button
                type="button"
                onClick={() => navigateTo('policy', 'commission-terms')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A64B3C] hover:underline cursor-pointer pt-1"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Read Commission Terms of Service</span>
              </button>
            </div>
          </div>

          {/* Right Column: Simplified 10-Field Commission Request Form */}
          <div className="lg:col-span-7 bg-[#FFFFFF] rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="border-b border-[#EAE1DA] pb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-section-serif italic font-semibold text-2xl sm:text-[26px] text-[#26201F]">
                  Submit Commission Request
                </h2>
                <p className="text-xs text-[#6E605B] font-medium mt-1">
                  Creates a queue ticket for artist review—no shop cart required.
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-[#FCF3E2]/70 border border-[#EADCC8] text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A6B66] block">
                  Estimated Total
                </span>
                <span className="text-lg font-bold text-[#A64B3C] tabular-nums block">
                  {formatPrice(estimatedTotal, true)}
                </span>
                {currency !== 'USD' && estimatedTotal > 0 && (
                  <span className="text-[10px] font-medium text-[#7A6B66] tabular-nums block">
                    ≈ {formatUsd(estimatedTotal)}
                  </span>
                )}
              </div>
            </div>

            {submittedTicket ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-base">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Request Submitted · {submittedTicket.ticketNumber}</span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
                  Thank you! Your request for <strong>{submittedTicket.packageTitle}</strong> (est.{' '}
                  <strong className="tabular-nums">{formatPrice(submittedTicket.estimatedTotal, true)}</strong>) is queued under ticket{' '}
                  <strong className="font-mono">{submittedTicket.ticketNumber}</strong>. Mei will reach out once your slot is reviewed.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="px-4 py-2 rounded-xl bg-emerald-700 text-[#FFFFFF] text-xs font-bold cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitCommission} className="space-y-5">
                {submitError && (
                  <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Fields 1 & 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="comm-name" className="block text-xs font-bold text-[#292929] mb-1.5">
                      Your Name
                    </label>
                    <input
                      id="comm-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g. Mei"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF5F0]/60 border border-[#EAE1DA] rounded-xl text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="comm-email" className="block text-xs font-bold text-[#292929] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="comm-email"
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF5F0]/60 border border-[#EAE1DA] rounded-xl text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF]"
                    />
                  </div>
                </div>

                {/* Fields 3 & 4 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="comm-contact-pref" className="block text-xs font-bold text-[#292929] mb-1.5">
                      Preferred WIP Update Channel (Discord, Email, Instagram)
                    </label>
                    <select
                      id="comm-contact-pref"
                      value={preferredContact}
                      onChange={(e) => setPreferredContact(e.target.value as 'discord' | 'email' | 'instagram')}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF5F0]/60 border border-[#EAE1DA] rounded-xl text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF]"
                    >
                      <option value="discord">Discord</option>
                      <option value="email">Email</option>
                      <option value="instagram">Instagram</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="comm-handle" className="block text-xs font-bold text-[#292929] mb-1.5">
                      Social / Discord Handle (masked on queue)
                    </label>
                    <input
                      id="comm-handle"
                      type="text"
                      value={clientHandle}
                      onChange={(e) => setClientHandle(e.target.value)}
                      placeholder="@yourhandle or discord_user"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF5F0]/60 border border-[#EAE1DA] rounded-xl text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF]"
                    />
                  </div>
                </div>

                {/* Field 5: Commission Category * (automatic in selected category) */}
                <div>
                  <label htmlFor="comm-pkg" className="block text-xs font-bold text-[#292929] mb-1.5">
                    Commission Category * (automatic in selected category)
                  </label>
                  <select
                    id="comm-pkg"
                    value={activePackage?.id || ''}
                    onChange={(e) => setSelectedPkgId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#292929] bg-[#FCF3E2]/70 border border-[#EADCC8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C]"
                  >
                    <option value="">Select a commission category...</option>
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.title} ({formatPrice(Number(pkg.basePrice))} base · {pkg.turnaroundDays})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Field 6: Available Add-Ons (automatic in selected category) */}
                {activePackage && activePackage.addons?.length > 0 && (
                  <div className="space-y-2">
                    <span className="block text-xs font-bold text-[#292929]">
                      Available Add-Ons (automatic in selected category)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activePackage.addons.map((addon) => {
                        const checked = selectedAddonIds.includes(addon.id);
                        return (
                          <label
                            key={addon.id}
                            className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#FCF3E2] border-[#A64B3C] text-[#292929] font-bold'
                                : 'bg-[#FAF5F0]/60 border-[#EAE1DA] text-[#5C5350] hover:border-[#EADCC8]'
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
                            <span className="text-[#A64B3C] font-bold shrink-0 tabular-nums">
                              +{formatPrice(Number(addon.price))}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fields 7 & 8 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="comm-deadline" className="block text-xs font-bold text-[#292929] mb-1.5">
                      Target Deadline (with fees) (optional)
                    </label>
                    <input
                      id="comm-deadline"
                      type="text"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      placeholder="e.g. Rush date or Flexible"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF5F0]/60 border border-[#EAE1DA] rounded-xl text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="comm-refs" className="block text-xs font-bold text-[#292929] mb-1.5">
                      Reference Image / Roblox Avatar Links
                    </label>
                    <input
                      id="comm-refs"
                      type="text"
                      value={referenceUrls}
                      onChange={(e) => setReferenceUrls(e.target.value)}
                      placeholder="Google Drive, Toyhouse, Imgur, or Roblox link..."
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF5F0]/60 border border-[#EAE1DA] rounded-xl text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF]"
                    />
                  </div>
                </div>

                {/* Field 9: Reference Image Attachments (optional, up to 3) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="comm-attachments" className="block text-xs font-bold text-[#292929]">
                      Reference Image Attachments (optional, up to 3)
                    </label>
                    {attachmentProcessing && (
                      <span className="text-[11px] font-bold text-[#A64B3C] inline-flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Optimizing...
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="comm-attachments"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FCF3E2] hover:bg-[#EADCC8]/70 border border-[#EADCC8] text-xs font-bold text-[#292929] cursor-pointer transition-colors"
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
                    <span className="text-[11px] font-medium text-[#7A6B66]">
                      {attachments.length}/3 attached
                    </span>
                  </div>

                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {attachments.map((att) => (
                        <div
                          key={att.id}
                          className="relative group w-20 h-20 rounded-xl overflow-hidden border border-[#EADCC8] bg-[#FAF5F0]"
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

                {/* Field 10: Character Description, Pose, Expression & Details * */}
                <div>
                  <label htmlFor="comm-brief" className="block text-xs font-bold text-[#292929] mb-1.5">
                    Character Description, Pose, Expression &amp; Details *
                  </label>
                  <textarea
                    id="comm-brief"
                    rows={4}
                    required
                    value={characterBrief}
                    onChange={(e) => setCharacterBrief(e.target.value)}
                    placeholder="Share hair/eye colors, outfit notes, expression, props, background mood, or YCH pose details..."
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF5F0]/60 border border-[#EAE1DA] rounded-xl text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/25 focus:border-[#A64B3C] focus:bg-[#FFFFFF]"
                  />
                </div>

                {/* Review Summary Box for Easy Customer Verification */}
                {activePackage && (
                  <div className="rounded-2xl bg-[#FCF3E2]/55 border border-[#EADCC8] p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#292929] inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#A64B3C]" />
                        <span>Request Review Summary</span>
                      </span>
                      <span className="font-bold text-[#A64B3C] tabular-nums">
                        Est. {formatPrice(estimatedTotal, true)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#5C5350]">
                      <p>
                        <strong className="text-[#292929]">Category:</strong> {activePackage.title}
                      </p>
                      <p>
                        <strong className="text-[#292929]">WIP Channel:</strong>{' '}
                        <span className="capitalize">{preferredContact}</span>
                        {clientHandle.trim() ? ` (${clientHandle.trim()})` : ''}
                      </p>
                      <p>
                        <strong className="text-[#292929]">Add-Ons:</strong>{' '}
                        {selectedAddonsList.length > 0
                          ? selectedAddonsList.map((a) => a.label).join(', ')
                          : 'None selected'}
                      </p>
                      <p>
                        <strong className="text-[#292929]">Deadline / Attachments:</strong>{' '}
                        {deadline.trim() || 'Flexible'} · {attachments.length} file(s)
                      </p>
                    </div>
                  </div>
                )}

                <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FAF5F0] border border-[#EAE1DA] text-xs text-[#292929] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 accent-[#A64B3C] rounded cursor-pointer shrink-0"
                  />
                  <span className="leading-relaxed font-medium">
                    I have read and agree to Cheumeitzii&apos;s{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo('policy', 'commission-terms');
                      }}
                      className="text-[#A64B3C] font-bold hover:underline cursor-pointer"
                    >
                      Commission Terms of Service
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || commissionSettings.availabilityStatus === 'closed'}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#A64B3C] hover:bg-[#8E3E30] disabled:opacity-60 text-[#FFFCF7] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>
                    {commissionSettings.availabilityStatus === 'closed'
                      ? 'Commissions Currently Closed'
                      : submitting
                        ? 'Submitting Request...'
                        : `Submit Commission Request · Est. ${formatPrice(estimatedTotal, true)}`}
                  </span>
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Redesigned Studio Commission Queue Tracker */}
        <section ref={queueSectionRef} id="commission-queue" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#A64B3C]">
                Live Studio Progress
              </span>
              <SectionHeading as="h2" size="md" align="left">
                Commission Queue
              </SectionHeading>
            </div>
            <p className="text-xs font-medium text-[#6E605B] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#A64B3C]" />
              <span>Follow active studio slots &amp; artwork stages</span>
            </p>
          </div>

          {queue.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {queue.map((entry) => {
                const stageBadge = stageLabel(entry.stage);
                return (
                  <div
                    key={entry.id}
                    className="bg-[#FFFFFF] rounded-3xl border border-[#EAE1DA] p-5 sm:p-6 shadow-2xs space-y-4 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#FCF3E2] border border-[#EADCC8] font-mono text-[11px] font-bold text-[#A64B3C]">
                            {entry.ticketNumber}
                          </span>
                          <span className="font-heading font-bold text-sm text-[#292929] truncate">
                            {entry.clientLabel}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#5C5350]">{entry.packageTitle}</p>
                        {entry.artistNotes && (
                          <p className="text-xs text-[#7A6B66] leading-relaxed">
                            {entry.artistNotes}
                          </p>
                        )}
                      </div>

                      <span
                        className={`inline-flex px-2.5 py-1 rounded-xl text-[11px] font-bold border shrink-0 ${stageBadge.className}`}
                      >
                        {stageBadge.label}
                      </span>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-[#F2EFEA]">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-[#7A6B66]">Studio Progress</span>
                        <span className="text-[#A64B3C] tabular-nums">
                          {entry.progressPercent}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#FAF5F0] border border-[#EAE1DA] overflow-hidden">
                        <div
                          className="h-full bg-[#A64B3C] rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(0, entry.progressPercent))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-[#FCF3E2]/60 rounded-3xl p-10 text-center border border-[#EADCC8] text-xs font-bold text-[#5C5350]">
              Queue is currently clear—great time to request a slot!
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
