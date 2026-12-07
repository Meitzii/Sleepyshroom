import React from 'react';
import { ShieldCheck, Mail, ArrowRight, FileCheck } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { initialDigitalShopTerms } from '../data/initialData.ts';

function renderTermsMarkdown(markdown: string) {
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

export const DigitalShopTermsPage: React.FC = () => {
  const { settings, navigateTo } = useShop();
  const doc = settings?.digitalShopTerms || initialDigitalShopTerms;

  return (
    <div className="py-12 sm:py-16 bg-[#FFFDFB] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B04E45]">
            <FileCheck className="w-4 h-4" />
            <span>Cheumeitzii Digital Shop Policy</span>
          </div>
          <SectionHeading as="h1" size="lg">
            {doc?.title || 'Digital Shop Terms & Conditions'}
          </SectionHeading>
          <p className="text-xs font-bold text-[#7A6B66]">
            Last updated: {doc?.lastUpdated || 'December 2026'}
          </p>
          <p className="text-xs sm:text-sm text-[#6E605B] font-medium max-w-2xl mx-auto">
            This policy applies exclusively to downloadable digital products purchased or downloaded from our Digital Shop. Custom commissions follow a separate policy.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] space-y-5 shadow-2xs">
          {renderTermsMarkdown(doc?.content || initialDigitalShopTerms.content)}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#FAF5F0] rounded-2xl p-5 border border-[#EAE1DA] flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#292929]">
                <Mail className="w-4 h-4 text-[#A64B3C]" />
                <span>Need Download or Order Help?</span>
              </div>
              <p className="text-xs text-[#777777] font-medium">
                Reach us at {settings?.contactEmail || 'shop.sleepyshroom@gmail.com'} or via our Support page.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('policy', 'refund')}
                className="text-xs font-bold text-[#A64B3C] hover:underline inline-flex items-center gap-1 cursor-pointer w-fit"
              >
                <span>Return &amp; Refund Policy</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="text-xs font-bold text-[#6E605B] hover:text-[#A64B3C] hover:underline inline-flex items-center gap-1 cursor-pointer w-fit"
              >
                <span>Contact Support</span>
              </button>
            </div>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl p-5 border border-neutral-200 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#292929]">
                <ShieldCheck className="w-4 h-4 text-[#A64B3C]" />
                <span>Looking for Custom Commission Terms?</span>
              </div>
              <p className="text-xs text-[#777777] font-medium">
                Custom artwork orders have their own independent Commission Terms of Service.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('commission-terms')}
              className="text-xs font-bold text-[#A64B3C] hover:underline inline-flex items-center gap-1 cursor-pointer w-fit"
            >
              <span>View Commission Terms of Service</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
