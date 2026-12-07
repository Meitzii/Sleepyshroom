import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useShop } from '../../context/ShopContext.tsx';
import { CheumeitziiLogoIcon, SocialPlatformIcon } from '../common/Icons.tsx';
import { SectionHeading } from '../common/SectionHeading.tsx';
import { getVisibleSocialPlatforms } from '../../utils/socialMedia.ts';

const DEFAULT_BRAND_INTRO =
  'Cheumeitzii is a cozy creative world by Mei (Mei.tzii ♡)—uniting original character artwork, downloadable wallpapers and printable stationery, and custom character commissions.';

export const BrandIntroSection: React.FC = () => {
  const { settings, navigateTo } = useShop();
  const activeSocials = getVisibleSocialPlatforms(settings);

  const heading = settings?.brandIntroHeading || 'A cozy world crafted by Mei ♡';
  const rawSavedText = settings?.brandIntroText || '';
  const hasLegacyBrandMention = /sleepyshroom/i.test(rawSavedText);
  const text = !rawSavedText || hasLegacyBrandMention ? DEFAULT_BRAND_INTRO : rawSavedText;

  return (
    <section className="py-14 sm:py-18 chm-paper-surface border-t border-[#EAE1DA]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className="p-3.5 bg-[#FFFFFF] rounded-3xl border border-[#EAE1DA] shadow-2xs">
            <CheumeitziiLogoIcon size={48} />
          </div>
        </div>

        <SectionHeading as="h2" size="md">
          {heading}
        </SectionHeading>

        <p className="text-sm sm:text-base text-[#5C5350] leading-relaxed max-w-2xl mx-auto">
          {text}
        </p>

        <p className="font-signature text-2xl text-[#B04E45]">
          — Mei.tzii ♡
        </p>

        {activeSocials.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {activeSocials.map((platform) => (
              <a
                key={platform.key}
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#B04E45] text-[#26201F] hover:text-[#FFFFFF] border border-[#EAE1DA] hover:border-[#B04E45] rounded-2xl text-xs font-semibold transition-colors"
              >
                <SocialPlatformIcon platform={platform.key} size={14} />
                <span>{platform.label}</span>
              </a>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigateTo('about')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#B04E45] hover:bg-[#913D36] rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>About Cheumeitzii</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigateTo('explore')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#26201F] bg-[#FFFFFF] hover:bg-[#FDF1EE] border border-[#EAE1DA] rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Explore Portfolio</span>
          </button>
        </div>
      </div>
    </section>
  );
};
