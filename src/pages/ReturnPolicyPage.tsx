import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Lock,
  FileCheck,
  Scale,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Mail,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  FileText,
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

function renderPolicyMarkdown(markdown: string) {
  return markdown.split(/\n\n+/).map((block, idx) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="font-heading font-bold text-base sm:text-lg text-[#26201F] pt-4 first:pt-0 border-t border-[#EAE1DA] first:border-t-0"
        >
          {trimmed.replace(/^##\s+/, '')}
        </h2>
      );
    }
    const lines = trimmed.split('\n');
    if (lines.every((l) => l.trim().startsWith('- '))) {
      return (
        <ul
          key={idx}
          className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed"
        >
          {lines.map((l, li) => (
            <li key={li}>{l.replace(/^-\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1')}</li>
          ))}
        </ul>
      );
    }
    return (
      <p
        key={idx}
        className="text-xs sm:text-sm text-[#5C5350] font-normal leading-relaxed whitespace-pre-line"
      >
        {trimmed.replace(/\*\*(.*?)\*\*/g, '$1')}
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
                  <p className="text-xs text-[#5C5350]">
                    Digital files are delivered immediately upon checkout completion.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>14-Day Duplicate Guarantee</span>
                  </div>
                  <p className="text-xs text-[#5C5350]">
                    Accidental double purchases are refunded 100% via PayPal.
                  </p>
                </div>
                <div className="p-4 bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] space-y-1">
                  <div className="text-xs font-semibold text-[#B04E45] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>File Assistance</span>
                  </div>
                  <p className="text-xs text-[#5C5350]">
                    Corrupted or missing file links are replaced immediately.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs text-xs sm:text-sm text-[#5C5350] leading-relaxed space-y-6">
                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    1. Instant Digital Delivery &amp; Final Sale Nature
                  </h3>
                  <p>
                    All items available in the Cheumeitzii Digital Shop are downloadable digital files (lossless PNGs, HEIC wallpapers, and high-resolution ZIP archives). Because digital media is delivered irrevocably upon order completion, standard returns or refunds for change of mind are not accepted.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    2. Accidental Duplicate Purchases (14-Day Full Refund Guarantee)
                  </h3>
                  <p>
                    If you accidentally purchase the same wallpaper, theme bundle, or digital stationery item twice (for example due to a double-click or connection delay during checkout), notify us at <strong>shop.sleepyshroom@gmail.com</strong> within 14 days with your order numbers. We will promptly issue a 100% full refund on the duplicate charge.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    3. Damaged, Corrupted or Inaccessible Files
                  </h3>
                  <p>
                    Every asset is exported at 300 DPI and verified before release. In the rare event that a downloaded ZIP archive is corrupted, fails to unpack, or has an unresolvable technical flaw, contact us right away. We will immediately reissue fresh, verified download links or provide direct file attachments. If we cannot resolve a technical file issue, a full refund will be provided.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    4. Device Compatibility &amp; Free Custom Cropping
                  </h3>
                  <p>
                    Our desktop wallpapers are provided up to 6K resolution and mobile wallpapers up to 1290×2796 pixels to fit all major modern monitors, iPads, iPhones, and Android devices. If your screen has an uncommon aspect ratio and the wallpaper requires a tailored crop, reach out anytime and we will prepare a custom crop for your screen free of charge!
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                    5. How to Request Support
                  </h3>
                  <p>
                    For any questions regarding your downloads or order receipts, email us at <strong>shop.sleepyshroom@gmail.com</strong> or use our Contact Form. Please include your Order ID or PayPal transaction reference. We respond within 12–24 hours.
                  </p>
                </section>
              </div>
            </div>
          )}

          {/* Breakdown Content 2: Privacy Policy */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div className="p-4 sm:p-5 bg-[#FAF5F0] rounded-2xl border border-[#EAE1DA] flex items-start gap-3">
                <Lock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-[#26201F] font-medium leading-relaxed space-y-1">
                  <p className="font-semibold">Zero-Tracking &amp; Minimal Data Philosophy</p>
                  <p className="text-[#5C5350]">
                    Cheumeitzii does not sell, rent, or trade your personal data. We collect only what is strictly required to fulfill your digital orders and provide customer support, in alignment with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173).
                  </p>
                </div>
              </div>

              {privacyDoc?.ownerReviewRequiredNotice && (
                <div className="p-4 rounded-2xl bg-[#FAF5F0] border border-[#B04E45]/30 flex items-start gap-3 text-xs text-[#26201F]">
                  <AlertCircle className="w-4 h-4 text-[#B04E45] shrink-0 mt-0.5" />
                  <p className="font-semibold">{privacyDoc.ownerReviewRequiredNotice}</p>
                </div>
              )}

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs text-xs sm:text-sm text-[#5C5350] leading-relaxed space-y-5">
                {privacyDoc?.content ? (
                  renderPolicyMarkdown(privacyDoc.content)
                ) : (
                  <>
                    <section className="space-y-2">
                      <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                        1. Overview &amp; Commitment (Philippines Data Privacy Act — RA 10173)
                      </h3>
                      <p>
                        Cheumeitzii is an independent digital art studio operating from the Philippines. We respect your privacy and handle personal data responsibly in alignment with Republic Act No. 10173.
                      </p>
                    </section>

                    <section className="space-y-2">
                      <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                        2. Information We Collect
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5">
                        <li>Account details (name, email) when signing in or creating a customer account.</li>
                        <li>Order transaction records (purchased products, download tokens, PayPal reference).</li>
                        <li>Newsletter email address only when you explicitly opt in with consent.</li>
                        <li>Support messages and inquiry details you choose to send us.</li>
                      </ul>
                    </section>

                    <section className="space-y-2">
                      <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                        3. Payment Security (PayPal &amp; Card Transactions)
                      </h3>
                      <p>
                        All payments are processed securely through PayPal. Cheumeitzii never sees, processes, or stores raw credit/debit card numbers or CVV codes.
                      </p>
                    </section>

                    <section className="space-y-2">
                      <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                        4. Essential Browser Storage
                      </h3>
                      <p>
                        We use essential local browser storage solely to preserve your cart, login session, and checkout progress. We do not use third-party advertising tracking cookies.
                      </p>
                    </section>

                    <section className="space-y-2">
                      <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                        5. Third-Party Infrastructure Providers
                      </h3>
                      <p>
                        Cheumeitzii relies only on trusted partners: PayPal (payment processing), Supabase (secure database &amp; authentication), and Resend (transactional email receipts).
                      </p>
                    </section>

                    <section className="space-y-2">
                      <h3 className="font-heading font-semibold text-base sm:text-lg text-[#26201F]">
                        6. Your Privacy Rights &amp; Contact
                      </h3>
                      <p>
                        You may request access to, correction of, or deletion of your stored customer records at any time by emailing <strong>shop.sleepyshroom@gmail.com</strong>.
                      </p>
                    </section>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Breakdown Content 3: Digital Shop Terms & Conditions */}
          {activeTab === 'shop-terms' && (
            <div className="space-y-6">
              <div className="p-4 sm:p-5 bg-[#FAF5F0] rounded-2xl border border-[#EAE1DA] flex items-start gap-3">
                <FileCheck className="w-5 h-5 text-[#B04E45] shrink-0 mt-0.5" />
                <div className="text-xs text-[#26201F] font-medium leading-relaxed space-y-1">
                  <p className="font-semibold">Digital Shop License &amp; Terms</p>
                  <p className="text-[#5C5350]">
                    Governs all instant-download wallpapers, digital stationery, and printable goods sold or downloaded from cheumeitzii.vercel.app.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs space-y-5 text-xs sm:text-sm text-[#5C5350] leading-relaxed">
                {renderPolicyMarkdown(shopTermsDoc?.content || initialDigitalShopTerms.content)}
              </div>
            </div>
          )}

          {/* Breakdown Content 4: Commission Terms of Service */}
          {activeTab === 'commission-terms' && (
            <div className="space-y-6">
              <div className="p-4 sm:p-5 bg-[#FCF5E8] rounded-2xl border border-[#EAE1DA] flex items-start gap-3">
                <Scale className="w-5 h-5 text-[#B04E45] shrink-0 mt-0.5" />
                <div className="text-xs text-[#26201F] font-medium leading-relaxed space-y-1">
                  <p className="font-semibold">Custom Commission Agreement (Independent from Digital Shop)</p>
                  <p className="text-[#5C5350]">
                    Applies strictly to custom illustration, Chibi Icon YCH, and Roblox GFX commissions. Submitting a commission request reserves a review spot.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-2xs space-y-5 text-xs sm:text-sm text-[#5C5350] leading-relaxed">
                {renderPolicyMarkdown(commissionDoc?.content || initialCommissionTerms.content)}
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
            <p className="text-xs text-[#7A6F6B]">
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
