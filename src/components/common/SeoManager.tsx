import React, { useEffect } from 'react';
import { useShop } from '../../context/ShopContext.tsx';

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(url: string) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export const SeoManager: React.FC = () => {
  const { activeView, viewParam, products, collections, settings } = useShop();

  useEffect(() => {
    const rawSiteUrl = (settings?.seo?.siteUrl || '').trim();
    const normalizedSiteUrl =
      !rawSiteUrl || /sleepyshroom\.vercel\.app/i.test(rawSiteUrl)
        ? 'https://cheumeitzii.vercel.app'
        : rawSiteUrl;
    const baseUrl = normalizedSiteUrl.replace(/\/+$/, '');

    const rawDefaultTitle = (settings?.seo?.defaultTitle || '').trim();
    let title =
      !rawDefaultTitle || /sleepyshroom/i.test(rawDefaultTitle)
        ? 'Cheumeitzii — Digital Art Studio, Shop & Custom Commissions'
        : rawDefaultTitle;

    const rawDefaultDesc = (settings?.seo?.defaultDescription || '').trim();
    let description =
      !rawDefaultDesc || /sleepyshroom/i.test(rawDefaultDesc)
        ? 'Enter the creative world of Cheumeitzii (Mei.tzii): original illustrations, dreamy wallpapers, printable stationery, and custom commissions.'
        : rawDefaultDesc;

    let ogType = 'website';
    let ogImage = `${baseUrl}/src/assets/images/cheumeitzii_hero_studio_1796613191897.jpg`;
    let canonical = `${baseUrl}/`;
    let ogPrice = '';
    let ogCurrency = '';
    let breadcrumbLd: Record<string, unknown> | null = null;
    let collectionLd: Record<string, unknown> | null = null;

    if (activeView === 'product' && viewParam) {
      const prod = products.find((p) => p.slug === viewParam || p.id === viewParam);
      if (prod) {
        title = `${prod.title} | Cheumeitzii Shop`;
        description = prod.description.slice(0, 155);
        ogType = 'product';
        const img = prod.images[0] || '';
        ogImage = img.startsWith('http') ? img : `${baseUrl}${img.startsWith('/') ? '' : '/'}${img}`;
        canonical = `${baseUrl}/#product/${encodeURIComponent(prod.slug)}`;
        ogPrice = Number(prod.price || 0).toFixed(2);
        ogCurrency = 'USD';
        breadcrumbLd = {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: prod.collection || 'Shop',
              item:
                prod.productType === 'stationery'
                  ? `${baseUrl}/collections/digital-stationery`
                  : `${baseUrl}/#shop`,
            },
            { '@type': 'ListItem', position: 3, name: prod.title, item: canonical },
          ],
        };
      }
    } else if (activeView === 'explore') {
      title = 'Explore Art Portfolio | Cheumeitzii';
      description =
        'Browse original illustrations, character art, chibis, and themed galleries by Cheumeitzii (Mei.tzii).';
      canonical = `${baseUrl}/#explore`;
    } else if (activeView === 'shop') {
      title = 'Digital Shop — Wallpapers, Prints & Stationery | Cheumeitzii';
      description =
        'Shop desktop, mobile & tablet wallpapers, digital illustrations, printable art, bundles, digital stationery, and freebies by Cheumeitzii.';
      canonical = `${baseUrl}/#shop`;
    } else if (activeView === 'commissions') {
      title =
        viewParam === 'queue'
          ? 'Commission Queue | Cheumeitzii'
          : 'Art Commissions Menu & Request | Cheumeitzii';
      description =
        'Commission Chibi Icon YCHs, Custom Chibi Icons, Custom Icon Illustrations, and Glossy Roblox GFX from Cheumeitzii.';
      canonical = viewParam === 'queue' ? `${baseUrl}/#commissions/queue` : `${baseUrl}/#commissions`;
    } else if (activeView === 'digital-shop-terms') {
      title = 'Digital Shop Terms & Conditions | Cheumeitzii';
      description =
        'Usage rights, digital download delivery, refund guidelines, and licensing terms for Cheumeitzii Digital Shop products.';
      canonical = `${baseUrl}/#digital-shop-terms`;
    } else if (activeView === 'commission-terms') {
      title = 'Commission Terms of Service | Cheumeitzii';
      description =
        'Terms of Service, payment workflow, revisions, turnaround, and artwork usage rights for custom Cheumeitzii commissions.';
      canonical = `${baseUrl}/#commission-terms`;
    } else if (activeView === 'collections' && viewParam && !viewParam.includes('=')) {
      const col = collections.find(
        (c) => c.slug.toLowerCase() === viewParam.toLowerCase() || c.id.toLowerCase() === viewParam.toLowerCase()
      );
      if (col) {
        title = `${col.name} Theme Collection | Cheumeitzii`;
        description = (col.description || description).slice(0, 155);
        const img = col.bannerImage || col.coverImage || '';
        if (img) {
          ogImage = img.startsWith('http') ? img : `${baseUrl}${img.startsWith('/') ? '' : '/'}${img}`;
        }
        canonical = `${baseUrl}/collections/${encodeURIComponent(col.slug)}`;
        collectionLd = {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: col.name,
          description: col.description,
          url: canonical,
        };
        breadcrumbLd = {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name:
                col.collectionType === 'stationery' || col.slug === 'digital-stationery'
                  ? 'Digital Stationery'
                  : 'Wallpaper Collections',
              item:
                col.collectionType === 'stationery' || col.slug === 'digital-stationery'
                  ? `${baseUrl}/collections/digital-stationery`
                  : `${baseUrl}/wallpaper-collections`,
            },
            { '@type': 'ListItem', position: 3, name: col.name, item: canonical },
          ],
        };
      }
    } else if (activeView === 'collections') {
      title = 'Wallpaper Collections & Bundles | Cheumeitzii';
      description =
        'Browse cozy illustrations, wallpapers, icon packs, and multi-device bundles sorted by theme and screen size.';
      canonical = `${baseUrl}/wallpaper-collections`;
    } else if (activeView === 'faq') {
      title = 'Frequently Asked Questions | Cheumeitzii';
      description =
        'Answers to common questions about PayPal & local QR checkout, instant digital downloads, device resolutions, and licensing.';
      canonical = `${baseUrl}/#faq`;
    } else if (activeView === 'privacy-policy') {
      title = 'Privacy Policy | Cheumeitzii';
      description =
        'Learn how Cheumeitzii collects, safeguards, and processes personal information under the Data Privacy Act of 2012 (RA 10173).';
      canonical = `${baseUrl}/#privacy-policy`;
    } else if (activeView === 'terms-of-service') {
      title = 'Terms of Service | Cheumeitzii';
      description =
        'Read the Cheumeitzii Terms of Service covering digital purchases, personal-use licensing, refunds, and responsibilities.';
      canonical = `${baseUrl}/#terms-of-service`;
    } else if (activeView === 'about') {
      title = 'About Cheumeitzii | Digital Artist & Illustrator';
      description =
        'Meet Mei (Mei.tzii), the independent digital illustrator behind Cheumeitzii, digital goods, and custom commissions.';
      canonical = `${baseUrl}/#about`;
    } else if (activeView === 'contact') {
      title = 'Contact & Customer Support | Cheumeitzii';
      description =
        'Reach Cheumeitzii studio support at shop.sleepyshroom@gmail.com for order help, commission questions, or download assistance.';
      canonical = `${baseUrl}/#contact`;
    } else if (activeView === 'policy') {
      title = 'Store Policies & Refunds | Cheumeitzii';
      description =
        'Digital product refund policy, copyright guidelines, privacy notice, and customer support terms for Cheumeitzii.';
      canonical = `${baseUrl}/#policy`;
    }

    document.title = title;
    setMetaTag('name', 'description', description);
    setCanonicalLink(canonical);

    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:url', canonical);
    setMetaTag(
      'property',
      'og:site_name',
      settings?.storeName && !/sleepyshroom/i.test(settings.storeName) ? settings.storeName : 'Cheumeitzii'
    );
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', ogImage);

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogImage);

    // Standard product OpenGraph metadata
    setMetaTag('property', 'product:price:amount', ogPrice);
    setMetaTag('property', 'product:price:currency', ogCurrency);
    setMetaTag('property', 'og:availability', ogPrice ? 'instock' : '');

    // Dynamic JSON-LD script element for BreadcrumbList & CollectionPage
    const existingDynamicLd = document.getElementById('cheumeitzii-dynamic-jsonld');
    const graph: Record<string, unknown>[] = [];
    if (breadcrumbLd) graph.push(breadcrumbLd);
    if (collectionLd) graph.push(collectionLd);

    if (graph.length > 0) {
      let script = existingDynamicLd as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = 'cheumeitzii-dynamic-jsonld';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(graph.length === 1 ? graph[0] : graph);
    } else if (existingDynamicLd) {
      existingDynamicLd.remove();
    }
  }, [activeView, viewParam, products, collections, settings]);

  return null;
};
