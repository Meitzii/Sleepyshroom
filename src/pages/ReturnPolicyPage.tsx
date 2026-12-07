import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldAlert,
  Lock,
  BookOpen,
  MessageCircle,
  CheckCircle2,
  Palette,
  ShoppingBag,
  FileCheck,
  Scale,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import {
  initialCommissionTerms,
  initialDigitalShopTerms,
} from '../data/initialData.ts';

type PolicyTab =
  | 'refund'
  | 'shop-terms'
  | 'privacy'
  | 'copyright'
  | 'support'
  | 'commission-terms';

interface TabConfig {
  id: PolicyTab;
  category: 'shop' | 'commission';
  label: string;
  icon: React.FC<{ className?: string }>;
  title: string;
  lastUpdated: string;
}

const SHOP_TABS: TabConfig[] = [
  {
    id: 'refund',
    category: 'shop',
    label: 'Return & Refund Policy',
    icon: ShieldAlert,
    title: 'Digital Goods Return & Refund Policy',
    lastUpdated: 'November 2026',
  },
  {
    id: 'shop-terms',
    category: 'shop',
    label: 'Digital Shop Terms & Conditions',
    icon: FileCheck,
    title: 'Digital Shop Terms & Conditions',
    lastUpdated: 'December 2026',
  },
  {
    id: 'privacy',
    category: 'shop',
    label: 'Privacy Policy',
    icon: Lock,
    title: 'Customer Privacy & Data Protection Policy',
    lastUpdated: 'November 2026',
  },
  {
    id: 'copyright',
    category: 'shop',
    label: 'Copyright & License',
    icon: BookOpen,
    title: 'Intellectual Property, Copyright & Personal License',
    lastUpdated: 'November 2026',
  },
  {
    id: 'support',
    category: 'shop',
    label: 'Contact & Support',
    icon: MessageCircle,
    title: 'Customer Care & File Delivery Support Policy',
    lastUpdated: 'November 2026',
  },
];

const COMMISSION_TABS: TabConfig[] = [
  {
    id: 'commission-terms',
    category: 'commission',
    label: 'Commission Terms of Service',
    icon: Scale,
    title: 'Commission Terms of Service',
    lastUpdated: 'December 2026',
  },
];

const ALL_TABS: TabConfig[] = [...SHOP_TABS, ...COMMISSION_TABS];

function resolvePolicyTab(param: string | null | undefined): PolicyTab {
  const clean = String(param || '').trim().toLowerCase();
  if (clean === 'terms' || clean === 'shop-terms' || clean === 'digital-shop-terms') {
    return 'shop-terms';
  }
  if (clean === 'commission' || clean === 'commission-terms' || clean === 'commissions') {
    return 'commission-terms';
  }
  if (clean === 'privacy' || clean === 'copyright' || clean === 'support' || clean === 'refund') {
    return clean as PolicyTab;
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
          className="font-heading font-bold text-lg sm:text-xl text-[#292929] pt-4 border-t border-neutral-100 first:border-t-0 first:pt-0"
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
          className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#555555] font-medium"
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
        className="text-xs sm:text-sm text-[#555555] font-medium leading-relaxed whitespace-pre-line"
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

  const currentTabConfig = ALL_TABS.find((t) => t.id === activeTab) || ALL_TABS[0];
  const commissionDoc = settings?.commissionTermsOfService || initialCommissionTerms;
  const shopTermsDoc = settings?.digitalShopTerms || initialDigitalShopTerms;

  const displayTitle =
    activeTab === 'commission-terms'
      ? commissionDoc?.title || currentTabConfig.title
      : activeTab === 'shop-terms'
        ? shopTermsDoc?.title || currentTabConfig.title
        : currentTabConfig.title;

  const displayUpdated =
    activeTab === 'commission-terms'
      ? commissionDoc?.lastUpdated || currentTabConfig.lastUpdated
      : activeTab === 'shop-terms'
        ? shopTermsDoc?.lastUpdated || currentTabConfig.lastUpdated
        : currentTabConfig.lastUpdated;

  const handleSelectTab = (tabId: PolicyTab) => {
    setActiveTab(tabId);
    if (tabId === 'refund' || tabId === 'privacy' || tabId === 'copyright' || tabId === 'support') {
      navigateTo('policy', tabId);
    } else if (tabId === 'shop-terms') {
      navigateTo('policy', 'shop-terms');
    } else if (tabId === 'commission-terms') {
      navigateTo('policy', 'commission-terms');
    }
  };

  return (
    <div className="py-12 sm:py-16 bg-[#FFFDFB]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2.5 max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B04E45]">
            Policies &amp; Support · Cheumeitzii
          </p>
          <SectionHeading as="h1" size="lg">
            {displayTitle}
          </SectionHeading>
          <p className="text-xs text-[#7A6B66] font-medium">
            Last Updated: {displayUpdated} · Digital Shop and Custom Commission policies are maintained independently.
          </p>
        </div>

        {/* Categorized Policies & Support Navigation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Category 1: Digital Shop Policies */}
          <div className="lg:col-span-8 bg-[#FAF5F0] border border-[#EAE1DA] rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#26201F]">
              <ShoppingBag className="w-4 h-4 text-[#A64B3C]" />
              <span>Digital Shop Policies &amp; Support</span>
            </div>
            <p className="text-[11px] text-[#7A6B66] font-medium">
              Applies only to digital shop downloads (wallpapers, stationery, and digital bundles).
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SHOP_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#B04E45] text-[#FFFDFB] shadow-xs'
                        : 'bg-[#FFFFFF] text-[#5C5350] hover:text-[#26201F] border border-[#EAE1DA] hover:border-[#B04E45]/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category 2: Commission Policies */}
          <div className="lg:col-span-4 bg-[#FCF3E2]/70 border border-[#EADCC8] rounded-3xl p-4 sm:p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#26201F]">
                <Palette className="w-4 h-4 text-[#A64B3C]" />
                <span>Commission Policies</span>
              </div>
              <p className="text-[11px] text-[#7A6B66] font-medium">
                Applies exclusively to custom illustration and Roblox GFX commission orders.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMMISSION_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#B04E45] text-[#FFFDFB] shadow-xs'
                        : 'bg-[#FFFFFF] text-[#26201F] border border-[#EADCC8] hover:border-[#B04E45]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dynamic Tab Content */}
        {activeTab === 'refund' && (
          <div className="space-y-6">
            <div className="p-4 sm:p-5 bg-neutral-50/70 rounded-2xl border border-neutral-200 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#A64B3C] shrink-0 mt-0.5" />
              <div className="text-xs text-[#292929] font-medium leading-relaxed space-y-1">
                <p className="font-bold">Digital Shop Refund Policy (Independent from Commissions)</p>
                <p className="text-[#777777]">
                  Because all Digital Shop wallpapers and stationery files are delivered instantly as unencrypted digital downloads, physical returns are not possible. Custom artwork commissions follow separate payment &amp; refund rules under Commission Terms of Service.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-xs text-xs sm:text-sm text-[#555555] leading-relaxed space-y-6">
              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  1. Instant Digital Delivery
                </h2>
                <p>
                  Upon completing checkout through PayPal, digital download tokens are generated immediately. You are presented with direct download links on your confirmation screen, and an automated backup receipt is sent to your email. Because files are delivered irrevocably, standard returns for buyer&apos;s remorse or change of mind are not accepted.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  2. Accidental Duplicate Purchases (14-Day Full Refund Guarantee)
                </h2>
                <p>
                  If you accidentally purchase the same wallpaper or bundle twice due to double clicking or checking out twice, simply forward your receipts or order numbers to <strong>shop.sleepyshroom@gmail.com</strong> within 14 days. We will gladly and immediately issue a 100% full refund on the duplicate order via PayPal.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  3. Corrupted or Defective Files
                </h2>
                <p>
                  Every wallpaper is quality-checked at 300 DPI lossless resolution before release. If you ever encounter an archive that fails to extract, a corrupt download stream, or an image file with unexpected artifacts, please notify us immediately. We will test the file, correct any issue, and reissue a clean, fresh download mirror. If we cannot resolve a technical issue with a file, a full refund will be provided.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  4. Device Display Compatibility
                </h2>
                <p>
                  Our files are provided in standardized ultra-high resolutions (up to 6016×3384 for desktop and 1290×2796 for mobile). Please verify your device screen resolution before ordering. If your device uses an unconventional aspect ratio and the wallpaper requires custom cropping, reach out and we will gladly create a tailored crop for you free of charge!
                </p>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'shop-terms' && (
          <div className="space-y-6">
            <div className="p-4 sm:p-5 bg-neutral-50/70 rounded-2xl border border-neutral-200 flex items-start gap-3">
              <FileText className="w-5 h-5 text-[#A64B3C] shrink-0 mt-0.5" />
              <div className="text-xs text-[#292929] font-medium leading-relaxed space-y-1">
                <p className="font-bold">Digital Shop Terms &amp; Conditions (Digital Storefront Only)</p>
                <p className="text-[#777777]">
                  Governs instant-download digital shop items on cheumeitzii.vercel.app. Custom art commissions follow their own separate Commission Terms of Service.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-xs space-y-5">
              {renderPolicyMarkdown(shopTermsDoc?.content || initialDigitalShopTerms.content)}
            </div>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-6">
            <div className="p-4 sm:p-5 bg-neutral-50/70 rounded-2xl border border-neutral-200 flex items-start gap-3">
              <Lock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs text-[#292929] font-medium leading-relaxed space-y-1">
                <p className="font-bold">Zero-Tracking &amp; Minimal Data Philosophy</p>
                <p className="text-[#777777]">
                  Cheumeitzii does not sell, rent, or trade your personal data. We collect only what is strictly required to fulfill your digital orders and provide customer support.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-xs text-xs sm:text-sm text-[#555555] leading-relaxed space-y-6">
              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  1. Information We Collect
                </h2>
                <p>
                  When you make a purchase or submit a contact inquiry, we receive your name, email address, order details, and IP address for transaction verification and fraud prevention. We never receive, process, or store your credit card numbers or banking passwords—all financial transactions are processed securely through PayPal&apos;s PCI-compliant infrastructure.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  2. How Your Information Is Used
                </h2>
                <ul className="list-disc pl-5 space-y-1 text-[#555555]">
                  <li>Delivering your secure digital download tokens and automated order receipts.</li>
                  <li>Maintaining your order history so you can retrieve your purchased files in the future.</li>
                  <li>Responding to your customer service questions, compatibility requests, or duplicate purchase claims.</li>
                  <li>Sending optional seasonal drop announcements (only if you explicitly subscribed to our newsletter; you can unsubscribe at any time with one click).</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  3. Third-Party Service Providers
                </h2>
                <p>
                  We share data solely with trusted infrastructure providers required to operate our digital shop:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-[#555555]">
                  <li><strong>PayPal:</strong> To securely process transactions and prevent payment fraud.</li>
                  <li><strong>Supabase:</strong> To securely store customer account records and order tokens in an encrypted PostgreSQL database.</li>
                  <li><strong>Resend / SMTP:</strong> To transmit your transactional order receipts and download links.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  4. Data Retention &amp; Your Rights
                </h2>
                <p>
                  We retain order records indefinitely so that you may always retrieve your digital files. You have the right to request access to the personal data we hold about you or request its deletion at any time by emailing <strong>shop.sleepyshroom@gmail.com</strong>.
                </p>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'copyright' && (
          <div className="space-y-6">
            <div className="p-4 sm:p-5 bg-neutral-50/70 rounded-2xl border border-neutral-200 flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-[#292929] font-medium leading-relaxed space-y-1">
                <p className="font-bold">Original Art Protection &amp; Personal License</p>
                <p className="text-[#777777]">
                  Every wallpaper, theme, and illustration is the original intellectual property of Cheumeitzii (Mei). Your purchase grants you a personal enjoyment license.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-xs text-xs sm:text-sm text-[#555555] leading-relaxed space-y-6">
              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  1. Ownership of Artwork
                </h2>
                <p>
                  All illustrations, color palettes, digital compositions, character designs, and branding associated with Cheumeitzii are protected by copyright and intellectual property laws. Purchasing a wallpaper transfers a license to display the art—it does not transfer copyright ownership.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  2. Permitted Personal Uses (Allowed)
                </h2>
                <div className="space-y-2 text-[#555555]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Setting as the wallpaper, lock screen, or background on your personal smartphones, tablets, laptops, desktop monitors, and smartwatches.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Displaying personal desktop setups or phone home screens featuring our wallpapers on social media (tagging <em>@meitzii.art</em> is always loved!).</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Backing up your purchased files to your personal private cloud drive or external storage.</span>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  3. Prohibited Commercial Uses (Strictly Forbidden)
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-[#555555]">
                  <li><strong>No Reselling or Redistribution:</strong> You may not resell, redistribute, sublicense, share via public download links, or include our files in digital asset packs.</li>
                  <li><strong>No Commercial Merchandising:</strong> You may not print our designs onto physical merchandise (stickers, t-shirts, mugs, phone cases, physical posters) for sale or distribution.</li>
                  <li><strong>No AI Model Training:</strong> Scraping, ingestion, or feeding of Cheumeitzii artwork into generative AI models, LoRA weights, or datasets is strictly prohibited.</li>
                  <li><strong>No Blockchain or NFTs:</strong> Minting, tokenizing, or associating our artwork with NFTs or crypto assets is strictly forbidden.</li>
                </ul>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'support' && (
          <div className="space-y-6">
            <div className="p-4 sm:p-5 bg-neutral-50/70 rounded-2xl border border-neutral-200 flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-[#A64B3C] shrink-0 mt-0.5" />
              <div className="text-xs text-[#292929] font-medium leading-relaxed space-y-1">
                <p className="font-bold">Human, Warm &amp; Dedicated Support</p>
                <p className="text-[#777777]">
                  Every inquiry is personally answered by Mei, the artist behind Cheumeitzii. We are here to make your experience smooth and joyful.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-xs text-xs sm:text-sm text-[#555555] leading-relaxed space-y-6">
              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  1. How Support Is Delivered
                </h2>
                <p>
                  Customer support is provided via direct email and our online contact portal. You can reach us at:
                </p>
                <div className="p-4 bg-neutral-50/70 border border-neutral-200 rounded-2xl space-y-1 text-xs">
                  <p>
                    <strong>Support &amp; Store Inquiries:</strong>{' '}
                    <a
                      href="mailto:shop.sleepyshroom@gmail.com"
                      className="text-[#A64B3C] font-bold hover:underline"
                    >
                      shop.sleepyshroom@gmail.com
                    </a>
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  2. Response Time Commitment
                </h2>
                <p>
                  We aim to respond to all inquiries within <strong>12 to 24 hours</strong>, 7 days a week. During major holiday drops, responses may occasionally take up to 48 hours, but we will always get back to you and resolve any issue.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#292929]">
                  3. What to Include When Contacting Us
                </h2>
                <p>To help us assist you as swiftly as possible, please provide:</p>
                <ul className="list-disc pl-5 space-y-1 text-[#555555]">
                  <li>Your Order ID or PayPal transaction reference.</li>
                  <li>The email address used during checkout.</li>
                  <li>Your device model and operating system (if asking about setup or resolution).</li>
                  <li>A screenshot or description of any error encountered.</li>
                </ul>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'commission-terms' && (
          <div className="space-y-6">
            <div className="p-4 sm:p-5 bg-[#FCF3E2]/70 rounded-2xl border border-[#EADCC8] flex items-start gap-3">
              <Palette className="w-5 h-5 text-[#A64B3C] shrink-0 mt-0.5" />
              <div className="text-xs text-[#292929] font-medium leading-relaxed space-y-1">
                <p className="font-bold">Custom Commission Policy (Independent from Digital Shop Refunds)</p>
                <p className="text-[#5C5350]">
                  Applies strictly to custom illustration and Roblox GFX commissions. Pre-made digital shop downloads follow our separate Digital Goods Return &amp; Refund Policy and Digital Shop Terms &amp; Conditions.
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EADCC8] shadow-xs space-y-5">
              {renderPolicyMarkdown(commissionDoc?.content || initialCommissionTerms.content)}
            </div>
          </div>
        )}

        {/* Contact Help Footer Banner */}
        <div className="text-center pt-4 space-y-3">
          <p className="text-xs text-[#777777] font-medium">
            Have a specific question not covered in our Digital Shop or Commission policies?
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#A64B3C] text-[#FFFCF7] rounded-xl text-xs font-bold hover:bg-[#8E3E30] transition-all cursor-pointer shadow-xs"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Open Contact Support Form</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('commissions')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FFFFFF] text-[#292929] border border-[#EAE1DA] rounded-xl text-xs font-bold hover:border-[#A64B3C] transition-all cursor-pointer"
            >
              <Palette className="w-4 h-4 text-[#A64B3C]" />
              <span>View Commission Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
