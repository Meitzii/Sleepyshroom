import type {
  AboutPortfolioCategory,
  AboutPortfolioItem,
  AboutPortfolioSettings,
} from '../types/index.ts';

export const DEFAULT_ABOUT_PORTFOLIO_SETTINGS: AboutPortfolioSettings = {
  sectionTitle: 'Creative Portfolio',
  categories: [
    {
      id: 'illustrations',
      name: 'Illustrations',
      visible: true,
      sortOrder: 1,
      items: [
        {
          id: 'abp-ill-1',
          title: 'Clover Meadow Sketchbook Afternoon',
          imageUrl: '/src/assets/images/portfolio_character_meadow_1796613191770.jpg',
          sortOrder: 1,
        },
        {
          id: 'abp-ill-2',
          title: 'Twilight Camellia Portrait',
          imageUrl: '/src/assets/images/commission_custom_icon_1796613192656.jpg',
          sortOrder: 2,
        },
        {
          id: 'abp-ill-3',
          title: 'Goodnight Crescent Chibi',
          imageUrl: '/src/assets/images/commission_chibi_ych_1796613191819.jpg',
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'gfx',
      name: 'GFX',
      visible: true,
      sortOrder: 2,
      items: [
        {
          id: 'abp-gfx-1',
          title: 'Strawberry Milk Bear Hoodie GFX',
          imageUrl: '/src/assets/images/commission_roblox_gfx_1796613192999.jpg',
          sortOrder: 1,
        },
        {
          id: 'abp-gfx-2',
          title: 'Starlit Mushroom Studio Render',
          imageUrl: '/src/assets/images/theme_mushroom_dreams_1794020165115.jpg',
          sortOrder: 2,
        },
      ],
    },
    {
      id: 'graphic-design',
      name: 'Graphic Design',
      visible: true,
      sortOrder: 3,
      items: [
        {
          id: 'abp-gd-1',
          title: 'Cozy Desk Stationery Suite',
          imageUrl: '/src/assets/images/stationery_homepage_feature_1794968172632.jpg',
          sortOrder: 1,
        },
        {
          id: 'abp-gd-2',
          title: 'Pastel Botanical Journal Layout',
          imageUrl: '/src/assets/images/stationery_notes_journal_1794967640146.jpg',
          sortOrder: 2,
        },
        {
          id: 'abp-gd-3',
          title: 'Soft Meadow Sticker Sheet',
          imageUrl: '/src/assets/images/stationery_digital_stickers_1794967641996.jpg',
          sortOrder: 3,
        },
      ],
    },
  ],
};

function cloneDefaults(): AboutPortfolioSettings {
  return {
    sectionTitle: DEFAULT_ABOUT_PORTFOLIO_SETTINGS.sectionTitle,
    categories: DEFAULT_ABOUT_PORTFOLIO_SETTINGS.categories.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => ({ ...item })),
    })),
  };
}

export function resolveAboutPortfolioSettings(
  raw?: Partial<AboutPortfolioSettings> | null
): AboutPortfolioSettings {
  const defaults = cloneDefaults();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const rawCategories = Array.isArray(raw.categories) ? raw.categories : null;
  if (!rawCategories || rawCategories.length === 0) {
    return {
      sectionTitle:
        typeof raw.sectionTitle === 'string' && raw.sectionTitle.trim()
          ? raw.sectionTitle.trim()
          : defaults.sectionTitle,
      categories: defaults.categories,
    };
  }

  const seenCatIds = new Set<string>();
  const categories: AboutPortfolioCategory[] = [];

  rawCategories.forEach((cat, catIdx) => {
    if (!cat || typeof cat !== 'object') return;
    const rawId = String(cat.id || '').trim();
    const id = rawId && !seenCatIds.has(rawId) ? rawId : `cat-${catIdx + 1}`;
    seenCatIds.add(id);

    const name = String(cat.name || '').trim() || `Category ${catIdx + 1}`;
    const rawItems = Array.isArray(cat.items) ? cat.items : [];
    const seenItemIds = new Set<string>();
    const items: AboutPortfolioItem[] = [];

    rawItems.forEach((item, itemIdx) => {
      if (!item || typeof item !== 'object') return;
      const itemIdRaw = String(item.id || '').trim();
      const itemId = itemIdRaw && !seenItemIds.has(itemIdRaw) ? itemIdRaw : `${id}-item-${itemIdx + 1}`;
      seenItemIds.add(itemId);

      items.push({
        id: itemId,
        title: String(item.title || '').trim() || 'Untitled Piece',
        imageUrl: String(item.imageUrl || '').trim(),
        sortOrder: Number.isFinite(Number(item.sortOrder))
          ? Number(item.sortOrder)
          : itemIdx + 1,
      });
    });

    items.sort((a, b) => a.sortOrder - b.sortOrder);

    categories.push({
      id,
      name,
      visible: cat.visible !== false,
      sortOrder: Number.isFinite(Number(cat.sortOrder))
        ? Number(cat.sortOrder)
        : catIdx + 1,
      items: items.map((it, idx) => ({ ...it, sortOrder: idx + 1 })),
    });
  });

  categories.sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    sectionTitle:
      typeof raw.sectionTitle === 'string' && raw.sectionTitle.trim()
        ? raw.sectionTitle.trim()
        : defaults.sectionTitle,
    categories: categories.map((c, idx) => ({ ...c, sortOrder: idx + 1 })),
  };
}
