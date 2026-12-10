import type { Product, ThemeBundle } from '../types/index.ts';
import { stripRichFormatting } from './richText.ts';

export function isProductBundleItem(product: Partial<Product> | null | undefined): boolean {
  if (!product) return false;
  return Boolean(
    product.isBundle ||
      product.category === 'bundle' ||
      product.productType === 'bundle'
  );
}

export function isProductIconPackItem(product: Partial<Product> | null | undefined): boolean {
  if (!product) return false;
  return Boolean(
    product.category === 'icon_pack' || product.productType === 'icon_pack'
  );
}

export function themeBundleToProduct(bundle: ThemeBundle): Product {
  return {
    id: `prod-bundle-${bundle.id}`,
    title: bundle.title,
    slug: bundle.slug,
    description: bundle.description,
    price: Number(bundle.bundlePrice) || 0,
    compareAtPrice: bundle.originalPrice || undefined,
    theme: bundle.collectionName || 'Bundles',
    collection: bundle.collectionName || 'Theme Bundles',
    collectionId: bundle.collectionId || undefined,
    category: 'bundle',
    productType: 'bundle',
    isBundle: true,
    bundleItemCount: Array.isArray(bundle.productIds) ? bundle.productIds.length : 0,
    bundleProductIds: Array.isArray(bundle.productIds) ? bundle.productIds : [],
    bundleSavingsPercent: bundle.savingsPercent || 0,
    deviceTypes: ['desktop', 'mobile', 'tablet'],
    resolutions: ['4K Desktop', 'Retina Mobile', 'High-Res Tablet', 'ZIP Archive'],
    fileFormat: 'Lossless 300 DPI PNG & ZIP Archive',
    fileSize: '45.0 MB',
    whatsIncluded:
      Array.isArray(bundle.includedItems) && bundle.includedItems.length > 0
        ? bundle.includedItems
        : ['Complete Theme Set', 'All Screen Sizes', 'Personal Use License'],
    images: bundle.previewImage
      ? [bundle.previewImage]
      : ['/src/assets/images/hero_mushroom_cottage_1794020164209.jpg'],
    featured: Boolean(bundle.featured),
    isNew: false,
    popularity: 95,
    status: bundle.status === 'draft' ? 'draft' : 'published',
    createdAt: bundle.createdAt || new Date().toISOString(),
    downloadFileName: `${bundle.slug}_complete_bundle.zip`,
  };
}

export function mergeProductsWithThemeBundles(
  products: Product[],
  bundles: ThemeBundle[]
): Product[] {
  if (!Array.isArray(bundles) || bundles.length === 0) return products;

  const extraBundles: Product[] = [];
  for (const bundle of bundles) {
    if (bundle.status === 'draft') continue;
    const bundlePlainTitle = stripRichFormatting(bundle.title).toLowerCase();
    const alreadyExists = products.some(
      (p) =>
        p.id === `prod-bundle-${bundle.id}` ||
        p.id === bundle.id ||
        p.slug === bundle.slug ||
        (isProductBundleItem(p) &&
          stripRichFormatting(p.title).toLowerCase() === bundlePlainTitle)
    );
    if (!alreadyExists) {
      extraBundles.push(themeBundleToProduct(bundle));
    }
  }

  return extraBundles.length > 0 ? [...products, ...extraBundles] : products;
}
