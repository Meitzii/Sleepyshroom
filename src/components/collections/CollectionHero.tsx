import React from 'react';
import { Sparkles, Home, ChevronRight, Layers, Smartphone, Monitor } from 'lucide-react';
import type { Collection } from '../../types/index.ts';
import { useShop } from '../../context/ShopContext.tsx';
import { FormattedText } from '../common/FormattedText.tsx';
import { OptimizedImage } from '../common/OptimizedImage.tsx';

interface CollectionHeroProps {
  collection: Collection;
  totalProducts: number;
}

export const CollectionHero: React.FC<CollectionHeroProps> = ({ collection, totalProducts }) => {
  const { navigateTo } = useShop();

  const heroImage = collection.bannerImage || collection.coverImage || '/src/assets/images/hero_mushroom_cottage_1794020164209.jpg';

  return (
    <div className="relative overflow-hidden bg-[#FFFFFF] border-b border-neutral-200 pb-12 sm:pb-16 pt-6 sm:pt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#777777] font-medium mb-6 flex-wrap">
          <button
            onClick={() => navigateTo('home')}
            className="hover:text-[#A64B3C] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-300" />
          <button
            onClick={() => navigateTo('collections')}
            className="hover:text-[#A64B3C] transition-colors cursor-pointer"
          >
            Wallpaper Collections
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-300" />
          <span className="text-[#292929] font-bold truncate max-w-[200px] sm:max-w-none">
            {collection.name}
          </span>
        </nav>

        {/* Hero Card Container */}
        <div className="bg-[#FFFFFF] rounded-3xl border border-neutral-200 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0">
          
          {/* Left Column: Collection Information */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            
            {/* Badges row */}
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-neutral-50 text-[#A64B3C] border border-neutral-200">
                <Sparkles className="w-3 h-3 text-[#A64B3C]" />
                Curated Theme Collection
              </span>

              {collection.isNew && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#A64B3C] text-[#FFFFFF] shadow-xs">
                  NEW RELEASE
                </span>
              )}

              {collection.featured && !collection.isNew && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#292929] text-[#FFFFFF]">
                  FEATURED
                </span>
              )}

              {collection.isLimitedEdition && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#FFFFFF] text-[#A64B3C] border border-[#A64B3C]/40">
                  LIMITED EDITION
                  {collection.endDate
                    ? ` · Until ${new Date(collection.endDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}`
                    : ''}
                </span>
              )}
            </div>

            {/* Collection Title */}
            <h1 className="font-section-serif font-normal text-3xl sm:text-4xl lg:text-5xl text-[#292929] tracking-tight mb-4 leading-tight">
              {collection.name}
            </h1>

            {/* Charming Description */}
            <div className="text-sm sm:text-base text-[#777777] leading-relaxed mb-8 max-w-xl">
              <FormattedText text={collection.description || 'Step into this peaceful collection of cozy illustrations, soft palettes, and tranquil digital aesthetics crafted for all your screens.'} />
            </div>

            {/* Collection Highlights / Meta */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-neutral-200 text-center sm:text-left">
              <div className="bg-neutral-50 rounded-2xl p-3 border border-neutral-200">
                <div className="text-xs text-[#777777] font-medium flex items-center gap-1 justify-center sm:justify-start">
                  <Layers className="w-3.5 h-3.5 text-[#A64B3C]" />
                  <span>Items</span>
                </div>
                <div className="text-lg font-extrabold text-[#292929] mt-0.5">
                  {totalProducts} {totalProducts === 1 ? 'Design' : 'Designs'}
                </div>
              </div>

              <div className="bg-neutral-50 rounded-2xl p-3 border border-neutral-200">
                <div className="text-xs text-[#777777] font-medium flex items-center gap-1 justify-center sm:justify-start">
                  <Monitor className="w-3.5 h-3.5 text-[#A64B3C]" />
                  <span>Resolution</span>
                </div>
                <div className="text-lg font-extrabold text-[#292929] mt-0.5">
                  4K &amp; 5K UHD
                </div>
              </div>

              <div className="bg-neutral-50 rounded-2xl p-3 border border-neutral-200">
                <div className="text-xs text-[#777777] font-medium flex items-center gap-1 justify-center sm:justify-start">
                  <Smartphone className="w-3.5 h-3.5 text-[#A64B3C]" />
                  <span>Delivery</span>
                </div>
                <div className="text-lg font-extrabold text-[#292929] mt-0.5">
                  Instant
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Theme Banner Artwork */}
          <div className="lg:col-span-5 relative min-h-[260px] sm:min-h-[340px] lg:min-h-full bg-neutral-100 overflow-hidden">
            <OptimizedImage
              src={heroImage}
              alt={collection.name}
              variant="hero"
              loading="eager"
              fetchPriority="high"
              fallbackWidth={1280}
              fallbackHeight={800}
              className="w-full h-full object-cover object-center select-none"
            />
            {/* Subtle bottom gradient shadow */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
            
            {/* Theme watermark badge */}
            <div className="absolute bottom-3 right-3 bg-[#FFFDFB]/92 backdrop-blur-md px-3 py-1.5 rounded-xl border border-[#EAE1DA] text-[11px] font-bold text-[#26201F] shadow-xs flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#B04E45]" />
              <span>Cheumeitzii original artwork · Mei ♡</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
