import React from 'react';
import { Palette, Mail, ArrowRight } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { initialCommissionTerms } from '../data/initialData.ts';

function renderMarkdown(markdown: string) {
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

export const CommissionTermsPage: React.FC = () => {
  const { settings, navigateTo } = useShop();
  const doc = settings?.commissionTermsOfService || initialCommissionTerms;

  return (
    <div className="py-12 sm:py-16 bg-[#FFFFFF] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A64B3C]">
            <Palette className="w-4 h-4" />
            <span>Cheumeitzii Custom Artwork Policy</span>
          </div>
          <SectionHeading as="h1" size="lg">
            {doc?.title || 'Commission Terms of Service'}
          </SectionHeading>
          <p className="text-xs font-bold text-[#777777]">
            Last updated: {doc?.lastUpdated || 'December 2026'}
          </p>
          <p className="text-xs sm:text-sm text-[#777777] font-medium max-w-2xl mx-auto">
            Applies strictly to custom illustration and Roblox GFX commissions. Pre-made digital shop downloads follow our separate Digital Shop Terms &amp; Conditions.
          </p>
        </div>

        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-neutral-200 space-y-5 shadow-2xs">
          {renderMarkdown(doc?.content || initialCommissionTerms.content)}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FCF3E2]/60 rounded-2xl p-5 border border-[#EADCC8]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#292929]">
            <Mail className="w-4 h-4 text-[#A64B3C]" />
            <span>Ready to request a custom slot or have a question?</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigateTo('commissions')}
              className="text-xs font-bold text-[#A64B3C] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Back to Commission Menu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('policy', 'refund')}
              className="text-xs font-bold text-[#777777] hover:text-[#292929] hover:underline cursor-pointer"
            >
              Policies &amp; Support
            </button>
            <button
              type="button"
              onClick={() => navigateTo('digital-shop-terms')}
              className="text-xs font-bold text-[#777777] hover:text-[#292929] hover:underline cursor-pointer"
            >
              Digital Shop Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
