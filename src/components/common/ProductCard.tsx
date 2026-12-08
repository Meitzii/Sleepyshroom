import React, { useState } from 'react';
import { ShoppingBag, Check, Download } from 'lucide-react';
import { useShop } from '../../context/ShopContext.tsx';
import type { Product } from '../../types/index.ts';
import { ProtectedArtworkPreview } from './ProtectedArtworkPreview.tsx';
import { FormattedText } from './FormattedText.tsx';
import { stripRichFormatting } from '../../utils/richText.ts';
import { getStationeryCategoryLabel, isStationeryProduct } from '../../data/stationeryCatalog.ts';

interface ProductCardProps {
  product: Product;
  orientation?: 'landscape' | 'portrait' | 'auto';
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  orientation = 'auto',
}) => {
  const { addToCart, downloadFreebie, navigateTo, formatPrice } = useShop();
  const [added, setAdded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const plainTitle = stripRichFormatting(product.title);
  const isFree = Boolean(product.isFree || product.price === 0);
  const isStationery = isStationeryProduct(product);
  const isArtPrint =
    product.productType === 'digital-illustration' || product.productType === 'printable-art';
  const discountPercent =
    !isFree && product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  const categoryLabel = isStationery
    ? getStationeryCategoryLabel(product.category)
    : product.productType === 'digital-illustration'
      ? 'Digital Illustration'
      : product.productType === 'printable-art'
        ? 'Printable Art'
        : product.category === 'seasonal'
          ? 'Seasonal'
          : product.isBundle || product.category === 'bundle'
            ? 'Bundle'
            : product.category === 'icon_pack' || product.productType === 'icon_pack'
              ? 'Icon Pack'
              : product.deviceTypes.includes('desktop') && !product.deviceTypes.includes('mobile')
                ? 'Desktop'
                : product.deviceTypes.includes('tablet') && !product.deviceTypes.includes('mobile') && !product.deviceTypes.includes('desktop')
                  ? 'Tablet'
                  : 'Mobile & Tablet';

  const isPortrait =
    !isStationery &&
    (isArtPrint ||
      orientation === 'portrait' ||
      (orientation === 'auto' &&
        product.deviceTypes.includes('mobile') &&
        !product.deviceTypes.includes('desktop')));

  // Single concise badge max so artwork stays uncluttered
  const singleCornerBadge = isFree
    ? { label: 'Free', className: 'bg-[#B04E45] text-[#FFFFFF]' }
    : product.isBundle
      ? { label: 'Bundle', className: 'bg-[#26201F] text-[#FFFFFF]' }
      : discountPercent > 0
        ? { label: `-${discountPercent}%`, className: 'bg-[#B04E45] text-[#FFFFFF]' }
        : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const handleDirectDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDownloading(true);
    downloadFreebie(product);
    setTimeout(() => setDownloading(false), 2000);
  };

  return (
    <div
      onClick={() => navigateTo('product', product.slug)}
      className="group bg-[#FFFFFF] rounded-2xl border border-[#EAE1DA] hover:border-[#D8C9BE] overflow-hidden hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 flex flex-col cursor-pointer"
    >
      {/* Artwork / Product Preview Canvas */}
      <div
        className={
          isStationery
            ? 'relative w-full overflow-hidden bg-[#FAF5F0] flex items-center justify-center'
            : `relative w-full overflow-hidden bg-[#FAF5F0] ${
                isArtPrint ? 'aspect-4/5' : isPortrait ? 'aspect-9/14' : 'aspect-16/10'
              }`
        }
      >
        <ProtectedArtworkPreview
          src={product.images[0]}
          alt={plainTitle}
          watermarkOpacity={0.18}
          showWatermark={true}
          containerClassName={
            isStationery
              ? 'relative w-full overflow-hidden select-none bg-[#FAF5F0]'
              : 'relative w-full h-full overflow-hidden select-none'
          }
          className={
            isStationery
              ? 'block w-full h-auto max-h-[380px] object-contain transition-transform duration-500 group-hover:scale-103'
              : 'w-full h-full object-cover transition-transform duration-500 group-hover:scale-103'
          }
        />

        {singleCornerBadge && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider shadow-xs ${singleCornerBadge.className}`}
          >
            {singleCornerBadge.label}
          </span>
        )}
      </div>

      {/* Minimal Editorial Product Details */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#7A6F6B]">
            <span className="truncate">{product.collection || product.theme}</span>
            <span className="shrink-0 text-[#B04E45]">{categoryLabel}</span>
          </div>
          <h4 className="font-heading font-semibold text-[15px] text-[#26201F] group-hover:text-[#B04E45] transition-colors leading-snug">
            <FormattedText text={product.title} inline disableLinks />
          </h4>
          {product.subtitle && (
            <div className="text-[11px] text-[#7A6F6B] leading-snug">
              <FormattedText text={product.subtitle} inline disableLinks />
            </div>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#F4ECE5] flex items-center justify-between gap-2 mt-auto">
          <div className="flex items-baseline gap-1.5">
            {isFree ? (
              <span className="text-[15px] font-semibold text-[#B04E45] tracking-tight">
                Free
              </span>
            ) : (
              <span className="text-[15px] font-semibold text-[#B04E45] tabular-nums tracking-tight">
                {formatPrice(product.price)}
              </span>
            )}
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs text-[#8D8680] font-normal line-through tabular-nums">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          {isFree ? (
            <button
              type="button"
              onClick={handleDirectDownload}
              aria-label={`Download ${plainTitle} for free`}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                downloading
                  ? 'bg-emerald-700 text-[#FFFFFF]'
                  : 'bg-[#FAF5F0] hover:bg-[#B04E45] text-[#26201F] hover:text-[#FFFFFF]'
              }`}
            >
              {downloading ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloading ? 'Saved' : 'Download'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              aria-label={`Add ${plainTitle} to cart`}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                added
                  ? 'bg-emerald-700 text-[#FFFFFF]'
                  : 'bg-[#B04E45] hover:bg-[#913D36] text-[#FFFFFF]'
              }`}
            >
              {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
              <span>{added ? 'Added' : 'Add'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
