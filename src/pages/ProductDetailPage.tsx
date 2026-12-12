import React, { useEffect, useState } from 'react';
import { 
  ShoppingBag, 
  Check, 
  Sparkles, 
  Download, 
  Monitor, 
  Smartphone, 
  Tablet, 
  ShieldCheck, 
  ChevronRight, 
  ArrowLeft,
  FileCheck,
  Layers,
  Lock,
  HelpCircle,
  FileText
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { ProductCard } from '../components/common/ProductCard.tsx';
import { ProtectedArtworkPreview } from '../components/common/ProtectedArtworkPreview.tsx';
import { OptimizedImage } from '../components/common/OptimizedImage.tsx';
import { FormattedText } from '../components/common/FormattedText.tsx';
import { stripRichFormatting } from '../utils/richText.ts';
import { ProductReviewsSection } from '../components/product/ProductReviewsSection.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { mergeProductsWithThemeBundles } from '../utils/bundleProduct.ts';
import {
  DIGITAL_STATIONERY_COLLECTION_SLUG,
  getStationeryCategoryLabel,
  isStationeryCategoryId,
  isStationeryProduct,
  isStationeryProductHiddenByCategory,
} from '../data/stationeryCatalog.ts';

interface ProductDetailPageProps {
  slug: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug }) => {
  const { products, bundles, addToCart, downloadFreebie, navigateTo, formatPrice, settings } = useShop();

  const mergedProducts = React.useMemo(
    () => mergeProductsWithThemeBundles(products, bundles),
    [products, bundles]
  );

  const rawProduct = mergedProducts.find(p => p.slug === slug || p.id === slug);
  const product =
    rawProduct && !isStationeryProductHiddenByCategory(rawProduct, settings?.stationeryCategoryVisibility)
      ? rawProduct
      : undefined;
  const isStationery = isStationeryProduct(product);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [devicePreview, setDevicePreview] = useState<'desktop' | 'mobile' | 'tablet'>(
    isStationery ? 'tablet' : 'desktop'
  );
  const [added, setAdded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setActiveImageIndex(0);
    setDevicePreview(isStationery ? 'tablet' : 'desktop');
  }, [slug, isStationery]);

  if (!product) {
    return (
      <div className="py-20 text-center max-w-md mx-auto px-4">
        <p className="text-4xl mb-4">🍄</p>
        <h2 className="font-heading font-bold text-2xl text-[#292929] mb-2">
          Design Not Found
        </h2>
        <p className="text-sm text-[#777777] font-medium mb-6">
          The digital download you are looking for may have been retired or temporarily tucked away.
        </p>
        <button
          onClick={() => navigateTo('collections')}
          className="px-6 py-3 bg-[#A64B3C] text-[#FFFCF7] rounded-xl text-sm font-bold hover:bg-[#8E3E30] transition-all cursor-pointer"
        >
          Return to Collections
        </button>
      </div>
    );
  }

  // Related products from same category/collection/theme (excluding hidden stationery categories)
  const relatedProducts = products
    .filter(
      p =>
        p.id !== product.id &&
        !isStationeryProductHiddenByCategory(p, settings?.stationeryCategoryVisibility) &&
        (isStationery
          ? isStationeryProduct(p)
          : !isStationeryProduct(p) && (p.theme === product.theme || p.collection === product.collection))
    )
    .slice(0, 3);

  const handleAddToCart = () => {
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const handleBuyNow = () => {
    addToCart(product, 1, false);
    navigateTo('checkout');
  };

  const activeImage = product.images[activeImageIndex] || product.images[0];
  const plainProductTitle = stripRichFormatting(product.title);
  const plainProductDesc = stripRichFormatting(product.description);

  return (
    <div className="py-8 sm:py-12 bg-[#FFFFFF]">
      {/* Schema.org Product Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: plainProductTitle,
            description: plainProductDesc,
            image: product.images.map(img =>
              img.startsWith('http') ? img : `https://cheumeitzii.vercel.app${img}`
            ),
            offers: {
              '@type': 'Offer',
              price: product.price,
              priceCurrency: 'USD',
              availability: 'https://schema.org/InStock',
              seller: {
                '@type': 'Organization',
                name: 'Cheumeitzii',
              },
            },
          }),
        }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-[#777777] font-bold mb-6 flex-wrap">
          <button onClick={() => navigateTo('home')} className="hover:text-[#A64B3C] cursor-pointer">
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <button
            onClick={() =>
              navigateTo('collections', isStationery ? DIGITAL_STATIONERY_COLLECTION_SLUG : null)
            }
            className="hover:text-[#A64B3C] cursor-pointer"
          >
            {isStationery ? 'Digital Stationery' : 'Wallpapers'}
          </button>
          {isStationery && isStationeryCategoryId(product.category) && (
            <>
              <ChevronRight className="w-3.5 h-3.5" />
              <button
                onClick={() => navigateTo('collections', String(product.category))}
                className="hover:text-[#A64B3C] cursor-pointer"
              >
                {getStationeryCategoryLabel(product.category)}
              </button>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#292929] font-extrabold truncate max-w-xs">
            {plainProductTitle}
          </span>
        </nav>

        {/* 2-Column Product Detail View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
              {/* Left Column: Image Previews (Gallery for Stationery, Interactive Screen Preview for Wallpapers) */}
          <div className="lg:col-span-7 space-y-4">
            {!isStationery && (
              <>
                {/* Device Mockup Toggle Header */}
                <div className="flex items-center justify-between pb-2 border-b border-[#EAE6E1]">
                  <span className="text-xs font-semibold text-[#242120] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#A64B3C]" />
                    <span>Screen Preview</span>
                  </span>
                  <div className="flex items-center gap-1 bg-[#F5F3F0] p-1 rounded-xl">
                    <button
                      onClick={() => setDevicePreview('desktop')}
                      className={`p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        devicePreview === 'desktop'
                          ? 'bg-[#FFFFFF] text-[#A64B3C] shadow-xs'
                          : 'text-[#6E6863] hover:text-[#242120]'
                      }`}
                      title="Desktop Monitor Frame"
                    >
                      <Monitor className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDevicePreview('mobile')}
                      className={`p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        devicePreview === 'mobile'
                          ? 'bg-[#FFFFFF] text-[#A64B3C] shadow-xs'
                          : 'text-[#6E6863] hover:text-[#242120]'
                      }`}
                      title="Phone Lock Screen Frame"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDevicePreview('tablet')}
                      className={`p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        devicePreview === 'tablet'
                          ? 'bg-[#FFFFFF] text-[#A64B3C] shadow-xs'
                          : 'text-[#6E6863] hover:text-[#242120]'
                      }`}
                      title="Tablet Screen Frame"
                    >
                      <Tablet className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Main Interactive Screen Frame (Wallpapers) */}
                <div className="bg-[#F7F5F2] p-4 sm:p-6 rounded-2xl border border-[#EAE6E1] flex items-center justify-center min-h-[380px] sm:min-h-[460px]">
                  {devicePreview === 'desktop' && (
                    /* Desktop Monitor Frame */
                    <div className="w-full max-w-2xl bg-[#292929] rounded-2xl p-2.5 sm:p-3.5 shadow-2xl border-2 border-[#EADCC8]/40 flex flex-col items-center">
                      <div className="w-full aspect-16/10 rounded-lg overflow-hidden bg-black relative">
                        <ProtectedArtworkPreview
                          src={activeImage}
                          alt={plainProductTitle}
                          variant="hero"
                          fetchPriority="high"
                          watermarkOpacity={0.24}
                          showWatermark={true}
                          className="w-full h-full object-cover"
                        />
                        {/* Simulated macOS / Desktop Menu Bar */}
                        <div className="absolute top-0 inset-x-0 h-4 bg-black/40 backdrop-blur-xs flex items-center justify-between px-3 text-[9px] text-white/90 z-20 pointer-events-none">
                          <span>10:42 AM</span>
                          <span>100% 🔋</span>
                        </div>
                      </div>
                      {/* Stand */}
                      <div className="w-16 h-3 bg-[#1e1e1e] mt-1.5 rounded-b" />
                      <div className="w-28 h-1.5 bg-[#292929] rounded-full" />
                    </div>
                  )}

                  {devicePreview === 'mobile' && (
                    /* Phone Frame */
                    <div className="w-64 sm:w-72 aspect-9/18 bg-[#292929] rounded-[40px] p-2.5 shadow-2xl border-4 border-[#EADCC8]/50 relative flex flex-col">
                      {/* Speaker Notch */}
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-20 h-4 bg-black rounded-full z-20 flex items-center justify-end pr-2 pointer-events-none">
                        <div className="w-2 h-2 rounded-full bg-slate-900 border border-slate-800" />
                      </div>
                      {/* Screen Content */}
                      <div className="w-full h-full rounded-[30px] overflow-hidden relative">
                        <ProtectedArtworkPreview
                          src={activeImage}
                          alt={plainProductTitle}
                          variant="hero"
                          fetchPriority="high"
                          watermarkOpacity={0.24}
                          showWatermark={true}
                          className="w-full h-full object-cover"
                        />
                        {/* Simulated iOS Clock */}
                        <div className="absolute top-12 inset-x-0 text-center text-white text-shadow drop-shadow-md z-20 pointer-events-none">
                          <p className="text-xs font-medium tracking-wide">Friday, November 6</p>
                          <p className="font-heading font-bold text-4xl mt-0.5 tracking-tight">09:41</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {devicePreview === 'tablet' && (
                    /* Tablet Frame */
                    <div className="w-80 sm:w-96 aspect-4/3 bg-[#292929] rounded-3xl p-3 shadow-2xl border-4 border-[#EADCC8]/40 flex flex-col">
                      <div className="w-full h-full rounded-2xl overflow-hidden relative">
                        <ProtectedArtworkPreview
                          src={activeImage}
                          alt={plainProductTitle}
                          variant="hero"
                          fetchPriority="high"
                          watermarkOpacity={0.24}
                          showWatermark={true}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-4 text-[10px] text-white/90 font-medium z-20 pointer-events-none">
                          9:41 AM · 100%
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {isStationery && (
              /* Natural-proportion Digital Stationery Preview (no wallpaper device frame) */
              <div className="bg-neutral-50/70 p-3 sm:p-5 rounded-3xl border border-neutral-200 flex items-center justify-center">
                <ProtectedArtworkPreview
                  src={activeImage}
                  alt={plainProductTitle}
                  variant="hero"
                  fetchPriority="high"
                  watermarkOpacity={0.22}
                  showWatermark={true}
                  containerClassName="relative inline-block max-w-full overflow-hidden rounded-2xl border border-[#EADCC8]/80 bg-[#FFFCF7] shadow-sm select-none"
                  className="block max-w-full w-auto h-auto max-h-[680px] object-contain"
                />
              </div>
            )}

            {/* Image Thumbnails Gallery */}
            {product.images.length > 1 && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      isStationery ? 'w-20 h-20 bg-[#FFFCF7]' : 'w-20 h-14'
                    } ${
                      activeImageIndex === idx
                        ? 'border-[#A64B3C] scale-102 shadow-sm'
                        : 'border-[#EADCC8] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ProtectedArtworkPreview
                      src={img}
                      alt={`${plainProductTitle} view ${idx + 1}`}
                      showWatermark={false}
                      className={isStationery ? 'w-full h-full object-contain' : 'w-full h-full object-cover'}
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Digital Download Notice Banner */}
            <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-neutral-200 flex items-start gap-3">
              <Download className="w-5 h-5 text-[#A64B3C] shrink-0 mt-0.5" />
              <div className="text-xs text-[#292929] space-y-1">
                <p className="font-extrabold text-[#292929]">
                  Instant Digital Download
                </p>
                <p className="text-[#777777] font-medium leading-relaxed">
                  {isStationery
                    ? 'This is a digital stationery download. No physical items will be shipped. You will receive instant download access upon checkout and via your email confirmation receipt.'
                    : 'This is a digital wallpaper file. No physical goods will be shipped. You will receive immediate download access upon checkout and via your email confirmation receipt.'}
                </p>
              </div>
            </div>

          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="bg-[#FFFFFF] rounded-2xl p-6 sm:p-7 border border-[#EAE6E1] space-y-6">
              
              {/* Category & Theme Metadata */}
              <div className="flex items-center gap-2 text-xs text-[#6E6863] font-medium">
                <span>{product.theme}</span>
                <span aria-hidden="true">·</span>
                <span>{product.collection}</span>
              </div>

              {/* Title & Optional Subtitle */}
              <div className="space-y-1.5">
                <h1 className="font-heading font-semibold text-2xl sm:text-3xl text-[#242120] tracking-tight leading-tight">
                  <FormattedText text={product.title} inline />
                </h1>
                {product.subtitle && (
                  <div className="text-sm text-[#5C5350] leading-relaxed">
                    <FormattedText text={product.subtitle} inline />
                  </div>
                )}
              </div>

              {/* Clean Download Summary Bar (no pulsing activity dots) */}
              <div className="px-3.5 py-2.5 bg-[#F7F5F2] rounded-xl border border-[#EAE6E1] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 text-[#242120] font-semibold tabular-nums">
                  <Download className="w-3.5 h-3.5 text-[#A64B3C]" />
                  <span>{(product.downloadCount || 0).toLocaleString()} downloads</span>
                </span>
                <span className="text-[11px] font-medium text-[#6E6863]">
                  Instant digital access
                </span>
              </div>

              {/* Price Row */}
              <div className="flex items-baseline gap-3">
                {Boolean(product.isFree || product.price === 0) ? (
                  <span className="text-3xl sm:text-4xl font-semibold text-[#A64B3C] tracking-tight">
                    Free
                  </span>
                ) : (
                  <span className="text-3xl sm:text-4xl font-semibold text-[#A64B3C] tabular-nums tracking-tight">
                    {formatPrice(product.price)}
                  </span>
                )}
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <span className="text-base text-[#8D8680] font-normal line-through tabular-nums">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
                <span className="text-xs font-medium text-[#6E6863]">
                  {Boolean(product.isFree || product.price === 0)
                    ? 'Complimentary gift'
                    : isStationery
                      ? 'Instant download'
                      : 'All resolutions included'}
                </span>
              </div>

              {/* Description */}
              {product.description && (
                <div className="text-sm text-[#5C5350] font-medium leading-relaxed">
                  <FormattedText text={product.description} />
                </div>
              )}

              {/* Purchase or Freebie Action Buttons */}
              <div className="space-y-3 pt-2">
                {Boolean(product.isFree || product.price === 0) ? (
                  <div className="space-y-2.5">
                    <button
                      onClick={() => {
                        setDownloading(true);
                        downloadFreebie(product);
                        setTimeout(() => setDownloading(false), 2500);
                      }}
                      className={`w-full py-4 px-6 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                        downloading
                          ? 'bg-emerald-700 text-[#FFFCF7]'
                          : 'bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] active:scale-98'
                      }`}
                    >
                      {downloading ? (
                        <>
                          <Check className="w-5 h-5" />
                          <span>Download Started! Check Your Downloads</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-5 h-5" />
                          <span>
                            {isStationery
                              ? 'Download Free Stationery (Instant Access)'
                              : 'Download Free Wallpaper (Instant Access)'}
                          </span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                        added
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-[#FAF5F0] hover:bg-[#F3EBE3] border-[#EAE1DA] text-[#5C5350]'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added to Bag ($0.00) — Complete free checkout for email link</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5 text-[#A64B3C]" />
                          <span>Or Add to Bag ($0.00) for Email Delivery &amp; Order Portal</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={handleAddToCart}
                      className={`w-full py-3.5 px-6 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        added
                          ? 'bg-emerald-700 text-[#FFFCF7] shadow-xs'
                          : 'bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] active:scale-98 shadow-sm'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Added to Your Cozy Bag!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleBuyNow}
                      className="w-full py-3.5 px-6 rounded-2xl text-sm font-bold text-[#292929] bg-[#FFFFFF] hover:bg-neutral-50 active:scale-98 border border-neutral-200 transition-all flex items-center justify-center cursor-pointer"
                    >
                      Buy Now with 1-Click Checkout
                    </button>
                  </>
                )}
              </div>

              {/* Technical Specifications Breakdown */}
              <div className="border-t border-neutral-200 pt-5 space-y-4">
                
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#292929]">
                  Digital Package Specifications
                </h3>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200">
                    <p className="text-[#777777] font-bold">Device Compatibility</p>
                    <p className="font-bold text-[#292929] mt-0.5 capitalize">
                      {product.deviceTypes.join(', ')}
                    </p>
                  </div>
                  <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200">
                    <p className="text-[#777777] font-bold">Archive Package Size</p>
                    <p className="font-bold text-[#292929] mt-0.5">
                      {product.fileSize}
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200 text-xs space-y-1">
                  <p className="text-[#777777] font-bold">Included File Formats</p>
                  <p className="font-bold text-[#292929] text-xs">
                    {product.fileFormat ||
                      (isStationery
                        ? 'Interactive PDF & High-Resolution PNG Files'
                        : 'Lossless 300 DPI PNG, High-Resolution JPEG, & Uncompressed ZIP Archives')}
                  </p>
                </div>

                <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200 text-xs">
                  <p className="text-[#777777] font-bold">
                    {isStationery ? 'Compatibility & Format Specs' : 'Calibrated Resolutions'}
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {product.resolutions.map((res, i) => (
                      <li key={i} className="font-bold text-[#292929] flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-[#A64B3C]" />
                        <span>{res}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200 text-xs">
                  <p className="text-[#777777] font-bold">What's In The Package</p>
                  <ul className="mt-1 space-y-1">
                    {product.whatsIncluded.map((inc, i) => (
                      <li key={i} className="text-[#292929] font-medium flex items-start gap-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-[#A64B3C] shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {product.isBundle && Array.isArray(product.bundleProductIds) && product.bundleProductIds.length > 0 && (() => {
                  const bundleChildren = product.bundleProductIds
                    .map(cid => products.find(p => p.id === cid))
                    .filter((p): p is NonNullable<typeof p> => Boolean(p));
                  if (bundleChildren.length === 0) return null;
                  return (
                    <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200 text-xs space-y-2">
                      <p className="text-[#777777] font-bold flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#A64B3C]" />
                        <span>Included Digital Products ({bundleChildren.length})</span>
                      </p>
                      <div className="space-y-1.5">
                        {bundleChildren.map(child => (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => navigateTo('product', child.slug)}
                            className="w-full flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FFFFFF] hover:bg-neutral-50 border border-neutral-200 text-left transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <OptimizedImage
                                src={child.images[0]}
                                alt={child.title}
                                variant="thumb"
                                loading="eager"
                                width={32}
                                height={32}
                                className="w-8 h-8 rounded object-cover border border-neutral-200 shrink-0"
                              />
                              <span className="font-bold text-[#292929] truncate">{child.title}</span>
                            </div>
                            <span className="text-[11px] font-bold text-[#A64B3C] shrink-0 tabular-nums">
                              {child.isFree || child.price === 0 ? 'Free' : formatPrice(child.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Personal-Use License Notice */}
                <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#292929]">
                    <Lock className="w-3.5 h-3.5 text-[#A64B3C]" />
                    <span>Personal Use Licensing</span>
                  </div>
                  <p className="text-[#777777] font-medium leading-relaxed text-[11px]">
                    Licensed for unlimited personal use across all your computers, phones, and tablets. Reselling, sublicensing, commercial sharing, or unauthorized redistribution is strictly prohibited under copyright.
                  </p>
                </div>

                {/* Instant Delivery Guarantee */}
                <div className="p-3 bg-neutral-50/70 rounded-xl border border-neutral-200 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#292929]">
                    <HelpCircle className="w-3.5 h-3.5 text-[#A64B3C]" />
                    <span>Instant Digital Delivery</span>
                  </div>
                  <p className="text-[#777777] font-medium leading-relaxed text-[11px]">
                    Downloads unlock instantly on your confirmation page upon payment capture. You also receive an automated email receipt with a lifetime access link.
                  </p>
                </div>

              </div>

              {/* Guarantees */}
              <div className="border-t border-neutral-200 pt-4 flex items-center gap-2 text-xs text-[#292929] font-bold">
                <ShieldCheck className="w-4 h-4 text-[#A64B3C]" />
                <span>Lossless 300 DPI Original Artwork &amp; 14-Day Duplicate Protection</span>
              </div>

            </div>

          </div>

        </div>

        {/* Customer Reviews (Authenticated Verified Purchasers Only) */}
        <ProductReviewsSection productId={product.id} productTitle={product.title} />

        {/* Related Designs Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 sm:mt-20 pt-12 border-t border-neutral-200">
            <div className="text-center mb-10 space-y-3">
              <SectionHeading
                as="h2"
                size="md"
                subtitle={
                  isStationery
                    ? 'You might also enjoy these matching cozy digital stationery pieces.'
                    : 'You might also adore these matching cozy wallpapers.'
                }
              >
                {isStationery ? 'More Digital Stationery' : `More from ${product.theme}`}
              </SectionHeading>
              <div>
                <button
                  onClick={() =>
                    isStationery
                      ? navigateTo('collections', DIGITAL_STATIONERY_COLLECTION_SLUG)
                      : navigateTo('collections', `theme=${encodeURIComponent(product.theme)}`)
                  }
                  className="text-xs font-bold text-[#A64B3C] hover:underline cursor-pointer"
                >
                  View collection
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedProducts.map(rel => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
};
