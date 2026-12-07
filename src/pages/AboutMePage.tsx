import React from 'react';
import { Heart, ArrowRight, Palette, ShoppingBag, Brush } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { CheumeitziiLogoIcon, SocialPlatformIcon } from '../components/common/Icons.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { getVisibleSocialPlatforms } from '../utils/socialMedia.ts';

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

  return (
    <div className="py-12 sm:py-16 bg-[#FFFDFB]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Artist Introduction Card: Picture Left + Intro Right */}
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-10 border border-[#EAE1DA] shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Profile Image */}
            <div className="md:col-span-5">
              <div className="relative mx-auto max-w-xs aspect-square rounded-3xl overflow-hidden border border-[#EAE1DA] shadow-sm bg-[#FAF5F0]">
                <img
                  src={profileImage}
                  alt="Mei (Cheumeitzii), digital artist and creator"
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

        {/* Overview of the 3 Creative World Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={() => navigateTo('explore')}
            className="group text-left bg-[#FAF5F0] rounded-3xl p-6 border border-[#EAE1DA] hover:bg-[#FDF1EE]/70 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] flex items-center justify-center text-[#B04E45]">
              <Palette className="w-5 h-5" />
            </div>
            <h2 className="font-heading font-bold text-base text-[#26201F] group-hover:text-[#B04E45]">
              1. Explore Portfolio
            </h2>
            <p className="text-xs text-[#5C5350] font-medium leading-relaxed">
              Original illustrations, character artwork, chibis, and curated visual galleries showcasing my artistic journey.
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B04E45]">
              <span>View Gallery</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('shop')}
            className="group text-left bg-[#FAF5F0] rounded-3xl p-6 border border-[#EAE1DA] hover:bg-[#FCF5E8] hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] flex items-center justify-center text-[#B04E45]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h2 className="font-heading font-bold text-base text-[#26201F] group-hover:text-[#B04E45]">
              2. Digital Shop
            </h2>
            <p className="text-xs text-[#5C5350] font-medium leading-relaxed">
              Desktop, mobile &amp; tablet wallpapers, printable art, digital illustrations, stationery, bundles, and freebies.
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B04E45]">
              <span>Browse Shop</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('commissions')}
            className="group text-left bg-[#FAF5F0] rounded-3xl p-6 border border-[#EAE1DA] hover:bg-[#FDF1EE]/70 hover:shadow-md transition-all cursor-pointer space-y-3"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF] border border-[#EAE1DA] flex items-center justify-center text-[#B04E45]">
              <Brush className="w-5 h-5" />
            </div>
            <h2 className="font-heading font-bold text-base text-[#26201F] group-hover:text-[#B04E45]">
              3. Custom Commissions
            </h2>
            <p className="text-xs text-[#5C5350] font-medium leading-relaxed">
              Personalized Chibi Icon YCHs, Custom Chibi Icons, Custom Icon Illustrations, and Glossy Roblox GFX.
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B04E45]">
              <span>See Menu &amp; Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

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
              onClick={() => navigateTo('shop')}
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
    </div>
  );
};
