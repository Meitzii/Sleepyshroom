import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Lock,
  FileCheck,
  Scale,
  Sparkles,
  CheckCircle2,
  Mail,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import {
  initialCommissionTerms,
  initialDigitalShopTerms,
} from '../data/initialData.ts';

export type PolicyTab = 'refund' | 'privacy' | 'shop-terms' | 'commission-terms';

interface TabButtonConfig {
  id: PolicyTab;
  paramKey: string;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  tag: string;
  title: string;
}

const POLICY_BUTTONS: TabButtonConfig[] = [
  {
    id: 'refund',
    paramKey: 'refund',
    label: 'Return & Refund Policy',
    shortLabel: 'Return & Refund',
    icon: ShieldAlert,
    tag: 'Digital Goods Guarantee',
    title: 'Digital Goods Return & Refund Policy',
  },
  {
    id: 'privacy',
    paramKey: 'privacy-policy',
    label: 'Privacy Policy',
    shortLabel: 'Privacy Policy',
    icon: Lock,
    tag: 'RA 10173 Compliance',
    title: 'Customer Privacy & Data Protection Policy',
  },
  {
    id: 'shop-terms',
    paramKey: 'digital-shop-terms',
    label: 'Terms & Conditions',
    shortLabel: 'Terms & Conditions',
    icon: FileCheck,
    tag: 'Digital Shop License',
    title: 'Digital Shop Terms & Conditions',
  },
  {
    id: 'commission-terms',
    paramKey: 'commission-terms',
    label: 'Commission Terms',
    shortLabel: 'Commission Terms',
    icon: Scale,
    tag: 'Custom Art Agreement',
    title: 'Commission Terms of Service',
  },
];

export function resolvePolicyTab(param: string | null | undefined): PolicyTab {
  const clean = String(param || '')
    .trim()
    .toLowerCase()
    .replace(/^#+/, '');

  if (
    clean === 'terms' ||
    clean === 'shop-terms' ||
    clean === 'digital-shop-terms' ||
    clean === 'terms-and-conditions' ||
    clean === 'terms-of-service'
  ) {
    return 'shop-terms';
  }
  if (
    clean === 'commission' ||
    clean === 'commission-terms' ||
    clean === 'commissions' ||
    clean === 'commission-tos'
  ) {
    return 'commission-terms';
  }
  if (clean === 'privacy' || clean === 'privacy-policy') {
    return 'privacy';
  }
  return 'refund';
}

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <span key={i} className="font-medium text-[#26201F]">
          {part.slice(2, -2)}
        </span>
      );
    }
    return part;
  });
}

function renderPolicyMarkdown(markdown: string) {
  return markdown.split(/\n\n+/).map((block, idx) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
      return (
        <h3
          key={idx}
          className="font-heading font-semibold text-base sm:text-lg text-[#26201F] pt-4 first:pt-0 border-t border-[#EAE1DA] first:border-t-0"
        >
          {trimmed.replace(/^###?\s+/, '')}
        </h3>
      );
    }
    const lines = trimmed.split('\n');
    if (lines.every((l) => l.trim().startsWith('- '))) {
      return (
        <ul
          key={idx}
          className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed"
        >
          {lines.map((l, li) => {
            const clean = l.replace(/^-\s+/, '');
            return (
              <li key={li} className="font-normal">
                {renderInlineMarkdown(clean)}
              </li>
            );
          })}
        </ul>
      );
    }
    return (
      <p
        key={idx}
        className="text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed whitespace-pre-line"
      >
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });
}

export const ReturnPolicyPage: React.FC = () => {
  const { viewParam, settings, navigateTo } = useShop();

  const [activeTab, setActiveTab] = useState<PolicyTab>(() => resolvePolicyTab(viewParam));

  useEffect(() => {
    if (viewParam) {
      setActiveTab(resolvePolicyTab(viewParam));
    }
  }, [viewParam]);

  const currentTab = POLICY_BUTTONS.find((b) => b.id === activeTab) || POLICY_BUTTONS[0];

  const commissionDoc = settings?.commissionTermsOfService || initialCommissionTerms;
  const shopTermsDoc = settings?.digitalShopTerms || initialDigitalShopTerms;
  const privacyDoc = settings?.privacyPolicy;

  const displayUpdated =
    activeTab === 'commission-terms'
      ? commissionDoc?.lastUpdated || 'December 2026'
      : activeTab === 'shop-terms'
        ? shopTermsDoc?.lastUpdated || 'December 2026'
        : activeTab === 'privacy'
          ? privacyDoc?.lastUpdated || 'November 2026'
          : 'November 2026';

  const handleSelectTab = (tabId: PolicyTab) => {
    setActiveTab(tabId);
    const target = POLICY_BUTTONS.find((b) => b.id === tabId);
    if (target) {
      navigateTo('policy', target.paramKey);
    }
  };

  return (
    <div className="py-12 sm:py-16 bg-[#FFFDFB] min-h-[80vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Section: Tag + Title + Subtitle */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF5F0] border border-[#EAE1DA] text-xs font-semibold uppercase tracking-[0.12em] text-[#B04E45]">
            <Sparkles className="w-3.5 h-3.5 text-[#B04E45]" />
            <span>Digital Shop Policies</span>
          </div>

          <h1 className="font-section-serif italic font-medium text-4xl sm:text-5xl text-[#26201F] tracking-tight leading-tight">
            Important Information
          </h1>

          <p className="text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed">
            Everything you need to know about our instant digital downloads, usage rights, customer privacy, and custom artwork commissions.
          </p>
        </div>

        {/* The Button Selector Row */}
        <div className="bg-[#FAF5F0] p-2 sm:p-2.5 rounded-3xl border border-[#EAE1DA]">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {POLICY_BUTTONS.map((button) => {
              const Icon = button.icon;
              const isActive = activeTab === button.id;
              return (
                <button
                  key={button.id}
                  type="button"
                  onClick={() => handleSelectTab(button.id)}
                  aria-pressed={isActive}
                  className={`flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer text-center ${
                    isActive
                      ? 'bg-[#B04E45] text-[#FFFFFF] shadow-sm ring-2 ring-[#B04E45]/20'
                      : 'bg-[#FFFFFF] text-[#26201F] hover:bg-[#FAF5F0] hover:text-[#B04E45] border border-[#EAE1DA]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FFFFFF]' : 'text-[#B04E45]'}`} />
                  <span className="truncate">{button.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Breakdown Section Card */}
        <div className="space-y-6">
          {/* Section Summary Callout Banner */}
          <div className="p-5 sm:p-6 bg-[#FAF5F0] rounded-3xl border border-[#EAE1DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="p-2.5 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] text-[#B04E45] shrink-0">
                <currentTab.icon className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B04E45]">
                    {currentTab.tag}
                  </span>
                  <span className="text-xs text-[#7A6F6B]">·</span>
                  <span className="text-xs text-[#7A6F6B] font-medium">Last updated: {displayUpdated}</span>
                </div>
                <h2 className="font-heading font-semibold text-lg sm:text-xl text-[#26201F]">
                  {currentTab.title}
                </h2>
              </div>
            </div>

            <div className="text-xs font-medium text-[#7A6F6B] bg-[#FFFFFF] px-3.5 py-2 rounded-xl border border-[#EAE1DA] shrink-0 w-fit">
              <span>Section Breakdown Below ↓</span>
            </div>
          </div>

          {/* Breakdown Content 1: Return & Refund Policy */}
          {activeTab === 'refund' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Instant Delivery</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Digital files are delivered immediately upon checkout completion.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>14-Day Duplicate Guarantee</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Accidental double purchases are refunded 100% via PayPal.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>File Assistance</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Corrupted or missing file links are replaced immediately.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed space-y-6">
                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    1. Instant Digital Delivery &amp; Final Sale Nature
                  </h3>
                  <p className="font-normal leading-relaxed">
                    All items available in the Cheumeitzii Digital Shop are downloadable digital files (lossless PNGs, HEIC wallpapers, and high-resolution ZIP archives). Because digital media is delivered irrevocably upon order completion, standard returns or refunds for change of mind are not accepted.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    2. Accidental Duplicate Purchases (14-Day Full Refund Guarantee)
                  </h3>
                  <p className="font-normal leading-relaxed">
                    If you accidentally purchase the same wallpaper, theme bundle, or digital stationery item twice (for example due to a double-click or connection delay during checkout), notify us at <span className="font-medium text-[#26201F]">shop.sleepyshroom@gmail.com</span> within 14 days with your order numbers. We will promptly issue a 100% full refund on the duplicate charge.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    3. Damaged, Corrupted or Inaccessible Files
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Every asset is exported at 300 DPI and verified before release. In the rare event that a downloaded ZIP archive is corrupted, fails to unpack, or has an unresolvable technical flaw, contact us right away. We will immediately reissue fresh, verified download links or provide direct file attachments. If we cannot resolve a technical file issue, a full refund will be provided.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    4. Device Compatibility &amp; Free Custom Cropping
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Our desktop wallpapers are provided up to 6K resolution and mobile wallpapers up to 1290×2796 pixels to fit all major modern monitors, iPads, iPhones, and Android devices. If your screen has an uncommon aspect ratio and the wallpaper requires a tailored crop, reach out anytime and we will prepare a custom crop for your screen free of charge!
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    5. How to Request Support
                  </h3>
                  <p className="font-normal leading-relaxed">
                    For any questions regarding your downloads or order receipts, email us at <span className="font-medium text-[#26201F]">shop.sleepyshroom@gmail.com</span> or use our Contact Form. Please include your Order ID or PayPal transaction reference. We respond within 12–24 hours.
                  </p>
                </section>
              </div>
            </div>
          )}

          {/* Breakdown Content 2: Privacy Policy */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Zero Ad Tracking</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    We never sell, rent, or trade your personal information.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>RA 10173 Compliance</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Full adherence to the Philippine Data Privacy Act of 2012.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Encrypted Checkout</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    PayPal handles payment security; no raw card data is stored.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed space-y-6">
                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    1. Overview &amp; Commitment (Philippines Data Privacy Act — RA 10173)
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Cheumeitzii is an independent digital art studio operating from the Philippines. We respect your privacy and handle personal data responsibly in good faith, in accordance with Republic Act No. 10173.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    2. Information We Collect
                  </h3>
                  <p className="font-normal leading-relaxed">
                    We collect only the information needed to fulfill digital orders and provide customer support:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 font-normal leading-relaxed">
                    <li>Account details (name, email) when signing in or creating a customer account.</li>
                    <li>Order transaction records (purchased products, download tokens, and payment status).</li>
                    <li>Newsletter email address only when you explicitly opt in with consent.</li>
                    <li>Support messages and inquiry details you choose to send us.</li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    3. Payment Security &amp; Card Processing
                  </h3>
                  <p className="font-normal leading-relaxed">
                    All payments are processed securely off-site through PayPal. Cheumeitzii never sees, processes, or stores raw credit or debit card numbers, CVV security codes, or banking passwords.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    4. Essential Browser Storage
                  </h3>
                  <p className="font-normal leading-relaxed">
                    We use essential local browser storage solely to preserve your shopping cart, login session, and checkout progress. We do not sell personal data or deploy intrusive third-party advertising trackers.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    5. Third-Party Infrastructure Providers
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Cheumeitzii relies solely on trusted, secure service partners: PayPal (payment processing), Supabase (secure database and authentication), and Resend (transactional email receipts and download links).
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    6. Your Privacy Rights &amp; Contact
                  </h3>
                  <p className="font-normal leading-relaxed">
                    You have the right to request access to, correction of, or deletion of your customer account data at any time by emailing <span className="font-medium text-[#26201F]">shop.sleepyshroom@gmail.com</span>. You can also unsubscribe from marketing emails with one click anytime.
                  </p>
                </section>
              </div>
            </div>
          )}

          {/* Breakdown Content 3: Digital Shop Terms & Conditions */}
          {activeTab === 'shop-terms' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>Personal Use License</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Display on your personal desktops, phones, tablets, and printable art.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Commercial Protection</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Resale, physical merch reproduction, AI dataset training, and NFTs are prohibited.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>100% Artist Copyright</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    All original illustrations and character designs are copyrighted by Mei.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed space-y-6">
                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    1. Digital Products Nature &amp; Scope
                  </h3>
                  <p className="font-normal leading-relaxed">
                    All items available in the Cheumeitzii Digital Shop are downloadable digital files crafted for personal enjoyment, including desktop, tablet, and mobile wallpapers, digital stationery, journals, stickers, and printable artwork. No physical goods are shipped.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    2. Payment &amp; Purchases
                  </h3>
                  <p className="font-normal leading-relaxed">
                    We accept verified payments through PayPal, debit and credit cards, and supported local QR payments. Every purchase is verified in real time, and digital orders confirm immediately upon successful checkout verification.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    3. Instant Download Access &amp; Backup
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Immediately following payment, your high-resolution download links unlock on your Order Confirmation screen, inside your Customer Account order history, and via confirmation email. If a link expires or fails to unpack, email us with your order number and we will promptly regenerate your files.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    4. Personal Usage Rights &amp; Display License
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Purchasing a digital product grants a non-exclusive, non-transferable Personal Use License. You may set the artwork as your personal screen wallpaper, personal planner, and personal home printing. You may not resell, redistribute, publicly share file links, or claim the artwork as your own.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    5. Strict Commercial Prohibitions
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Printing our artwork onto physical merchandise for sale, redistributing files in asset packs, scraping or ingesting art into artificial intelligence (AI) training datasets, and minting NFTs or blockchain tokens is strictly forbidden.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    6. Intellectual Property &amp; Copyright Ownership
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Cheumeitzii (Mei) retains 100% intellectual property, moral rights, and copyright ownership over every original illustration, character design, and digital asset. A purchase grants a display license only and never transfers copyright.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    7. Refunds &amp; Store Policies
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Because digital media is delivered irrevocably upon checkout, sales are generally final. However, duplicate purchases of the same product reported within 14 days and unresolvable corrupted files are guaranteed a full refund upon verification.
                  </p>
                </section>
              </div>
            </div>
          )}

          {/* Breakdown Content 4: Commission Terms of Service */}
          {activeTab === 'commission-terms' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5" />
                    <span>Queue Slot Reservation</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Review spots and queue tickets confirmed upon form submission.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Milestone Approvals</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Sketch review and progress updates before final coloring.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Personal Display Rights</span>
                  </div>
                  <p className="text-xs text-[#5C5350] font-normal leading-relaxed">
                    Avatar and header display with visible credit to Cheumeitzii.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed space-y-6">
                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    1. Commission Scope &amp; Communication
                  </h3>
                  <p className="font-normal leading-relaxed">
                    These Commission Terms of Service apply exclusively to custom artwork requests (Chibi Icon YCH, Custom Chibi Icon, Custom Icon Illustration, and Glossy Roblox GFX). Submitting a request reserves a review spot and is managed independently from pre-made digital shop downloads.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    2. Visual References &amp; Stage Revisions
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Please provide clear character references, color preferences, and pose notes when submitting your request. Minor adjustments are welcomed during the initial sketch stage. Major redesigns requested after lineart and coloring has commenced may incur an additional revision fee.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    3. Turnaround Times &amp; Live Queue Progress
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Estimated turnaround times (typically 3–14 days depending on package complexity) begin once your slot is accepted and invoice arrangements are made. You can view your ticket status anytime on our live public Commission Queue page.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    4. Usage Rights (Personal vs. Commercial)
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Standard commissions are licensed for personal display (social avatars, profile banners, and personal wallpapers with visible artist credit to Cheumeitzii). Commercial monetization, merchandise resale, or streaming branding packages require the Commercial Rights add-on. Strictly no AI training or NFT minting is permitted.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    5. Invoicing &amp; Milestone Payments
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Invoice details and payment arrangements are confirmed directly via email or your preferred social contact after your request is reviewed and approved.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    6. Cancellations &amp; Refund Schedule
                  </h3>
                  <p className="font-normal leading-relaxed">
                    Full refunds are available if cancellation occurs before sketch work begins. Once sketch creation is underway, refunds are calculated proportionally based on the stage of completion.
                  </p>
                </section>
              </div>
            </div>
          )}
        </div>

        {/* Footer Support Portal Bar: Keep Contact and FAQ as is */}
        <div className="bg-[#FAF5F0] rounded-3xl p-6 border border-[#EAE1DA] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#26201F]">
              Have questions about an order or policy?
            </h4>
            <p className="text-xs text-[#7A6F6B] font-normal">
              Mei personally reviews all messages and resolves any order or download questions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#FDF1EE] text-[#26201F] border border-[#EAE1DA] rounded-2xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-[#B04E45]" />
              <span>Contact / Support</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('faq')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#FCF5E8] text-[#26201F] border border-[#EAE1DA] rounded-2xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#B04E45]" />
              <span>FAQ &amp; Help Center</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
