import React, { useEffect, useMemo, useState } from 'react';
import { Heart, ArrowRight, X, Image as ImageIcon } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { CheumeitziiLogoIcon, SocialPlatformIcon } from '../components/common/Icons.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { getVisibleSocialPlatforms } from '../utils/socialMedia.ts';
import { OptimizedImage } from '../components/common/OptimizedImage.tsx';
import { resolveAboutPortfolioSettings } from '../utils/aboutPortfolioConfig.ts';
import type { AboutPortfolioItem } from '../types/index.ts';

const DEFAULT_ABOUT_INTRO =
  "Hi, I'm Mei — known online as Cheumeitzii (Mei.tzii ♡) — the digital illustrator and creator behind this cozy art world.\n\nMy art centers around soft pastel atmospheres, expressive characters, playful chibis, and tiny storybook details. Whether I'm illustrating personal artworks, designing multi-device wallpapers and printable stationery, or creating a custom portrait for a client, I love building warm creative spaces you can enjoy every day.\n\nThank you so much for visiting Cheumeitzii and supporting independent art. Every download, share, and commission helps bring more dreamy ideas to life!";

export const AboutMePage: React.FC = () => {
  const { settings, navigateTo } = useShop();
  const activeSocials = getVisibleSocialPlatforms(settings);

  const savedIntro = settings?.aboutMe?.introduction?.trim() || '';
  const isLegacyDefaultIntro =
    !savedIntro ||
    /sleepyshroom/i.test(savedIntro);

  const aboutIntro = isLegacyDefaultIntro ? DEFAULT_ABOUT_INTRO : savedIntro;
  const profileImage =
    settings?.aboutMe?.profileImage || '/src/assets/images/cheumeitzii_hero_studio_1796613191897.jpg';

  const portfolioConfig = useMemo(
    () => resolveAboutPortfolioSettings(settings?.aboutPortfolio),
    [settings?.aboutPortfolio]
  );

  const visibleCategories = useMemo(
    () =>
      portfolioConfig.categories
        .filter((cat) => cat.visible !== false)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [portfolioConfig.categories]
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    () => visibleCategories[0]?.id || ''
  );
  const [lightboxItem, setLightboxItem] = useState<AboutPortfolioItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (visibleCategories.length === 0) {
      setSelectedCategoryId('');
      return;
    }
    if (!visibleCategories.some((cat) => cat.id === selectedCategoryId)) {
      setSelectedCategoryId(visibleCategories[0].id);
    }
  }, [visibleCategories, selectedCategoryId]);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  const activeCategory = useMemo(
    () =>
      visibleCategories.find((cat) => cat.id === selectedCategoryId) ||
      visibleCategories[0] ||
      null,
    [visibleCategories, selectedCategoryId]
  );

  const activeItems = useMemo(() => {
    if (!activeCategory) return [];
    return [...activeCategory.items]
      .filter((item) => Boolean(item.imageUrl || item.title))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [activeCategory]);

  return (
    <div className="py-12 sm:py-16 bg-[#FFFDFB]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Artist Introduction Card: Picture Left + Intro Right */}
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Profile Image */}
            <div className="md:col-span-5">
              <div className="relative mx-auto max-w-xs aspect-square rounded-3xl overflow-hidden border border-[#EAE1DA] shadow-sm bg-[#FAF5F0]">
                <OptimizedImage
                  src={profileImage}
                  alt="Mei (Cheumeitzii), digital artist and creator"
                  variant="hero"
                  loading="eager"
                  fallbackWidth={640}
                  fallbackHeight={640}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Introduction Text */}
            <div className="md:col-span-7 space-y-4 text-center md:text-left">
              <div className="inline-flex items-center justify-center md:justify-start gap-1.5 text-xs sm:text-sm font-bold text-[#B04E45] uppercase tracking-wider">
                <Heart className="w-4 h-4 text-[#B04E45] fill-current" />
                <span>About Cheumeitzii</span>
              </div>
              <h1 className="font-section-serif italic font-semibold text-3xl sm:text-4xl text-[#26201F] tracking-tight">
                Meet Mei — Artist &amp; Illustrator
              </h1>
              <p className="text-sm sm:text-base text-[#5C5350] font-medium leading-relaxed whitespace-pre-line">
                {aboutIntro}
              </p>

              <p className="font-signature text-2xl text-[#B04E45]">
                Mei.tzii ♡
              </p>

              {activeSocials.length > 0 && (
                <div className="pt-1 flex flex-wrap justify-center md:justify-start gap-2">
                  {activeSocials.map((platform) => (
                    <a
                      key={platform.key}
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#FAF5F0] hover:bg-[#B04E45] text-[#26201F] hover:text-[#FFFFFF] border border-[#EAE1DA] rounded-2xl text-xs font-bold transition-colors"
                    >
                      <SocialPlatformIcon platform={platform.key} size={14} />
                      <span>{platform.label}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Creative Portfolio Category Selector & Gallery */}
        {visibleCategories.length > 0 && activeCategory && (
          <section
            aria-label={portfolioConfig.sectionTitle || 'Creative Portfolio'}
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <SectionHeading as="h2" size="md" align="left">
                {portfolioConfig.sectionTitle || 'Creative Portfolio'}
              </SectionHeading>

              {/* Horizontal pill-style category navigation matching Digital Shop */}
              <div
                role="tablist"
                aria-label="Creative Portfolio Categories"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-2xl bg-[#FAF5F0] border border-[#EAE1DA] w-fit max-w-full"
              >
                {visibleCategories.map((category) => {
                  const active = activeCategory.id === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategoryId(category.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#FFFFFF] text-[#26201F] shadow-xs'
                          : 'text-[#7A6F6B] hover:text-[#26201F]'
                      }`}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeItems.length > 0 ? (
              <div
                role="tabpanel"
                aria-label={activeCategory.name}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
              >
                {activeItems.map((item) => {
                  const isBroken = Boolean(failedImages[item.id]) || !item.imageUrl;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!isBroken) setLightboxItem(item);
                      }}
                      className="group text-left bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] overflow-hidden hover:border-[#D5C3B8] hover:shadow-xs transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B04E45]"
                    >
                      <div className="aspect-4/3 w-full bg-[#FAF5F0] overflow-hidden">
                        {!isBroken ? (
                          <OptimizedImage
                            src={item.imageUrl}
                            alt={item.title}
                            variant="thumb"
                            loading="eager"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#7A6F6B] gap-1.5">
                            <ImageIcon className="w-6 h-6 opacity-50" />
                            <span className="text-xs font-medium">{item.title}</span>
                          </div>
                        )}
                      </div>
                      <div className="px-4 py-3">
                        <p className="text-sm font-semibold text-[#26201F] truncate">
                          {item.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-[#FAF5F0]/70 rounded-2xl border border-[#EAE1DA] py-10 px-6 text-center">
                <p className="text-xs sm:text-sm font-medium text-[#7A6F6B]">
                  No portfolio pieces added to {activeCategory.name} yet.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Personal Thank You Card */}
        <div className="bg-[#FFFFFF] rounded-3xl p-8 border border-[#EAE1DA] text-center space-y-4">
          <div className="flex justify-center">
            <CheumeitziiLogoIcon size={48} />
          </div>
          <SectionHeading as="h2" size="md">
            Thank you for visiting Cheumeitzii!
          </SectionHeading>
          <p className="text-xs sm:text-sm text-[#7A6F6B] font-medium max-w-md mx-auto">
            Have a question about an illustration, digital download, or custom commission? Feel free to say hello anytime.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('collections')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#B04E45] hover:bg-[#913D36] text-[#FFFFFF] text-xs sm:text-sm font-bold rounded-2xl shadow-xs transition-all cursor-pointer"
            >
              <span>Browse Digital Shop</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#FFFFFF] hover:bg-[#FAF5F0] text-[#26201F] text-xs sm:text-sm font-bold rounded-2xl border border-[#EAE1DA] transition-all cursor-pointer"
            >
              <span>Say Hello</span>
            </button>
          </div>
        </div>
      </div>

      {/* Minimalist Image + Title Lightbox */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-[#26201F]/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-[#FFFFFF] rounded-3xl border border-[#EAE1DA] overflow-hidden shadow-xl"
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close preview"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-[#FFFFFF]/95 hover:bg-[#FAF5F0] border border-[#EAE1DA] text-[#26201F] flex items-center justify-center shadow-xs cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="bg-[#FAF5F0] max-h-[75vh] flex items-center justify-center overflow-hidden">
              <OptimizedImage
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                variant="hero"
                loading="eager"
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain"
              />
            </div>
            <div className="px-5 py-4 border-t border-[#EAE1DA]">
              <p className="font-heading font-semibold text-base text-[#26201F]">
                {lightboxItem.title}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
