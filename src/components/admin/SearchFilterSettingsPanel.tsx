import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  RotateCcw,
  Save,
  Loader2,
  Search,
  Layers,
  BookOpen,
  Compass,
  FolderOpen,
  Eye,
  EyeOff,
} from 'lucide-react';
import type {
  Collection,
  CustomSearchFilterTag,
  Product,
  SearchFilterSettings,
  StationeryCategorySlug,
  WebsiteSettings,
} from '../../types/index.ts';
import {
  DEFAULT_SEARCH_FILTER_SETTINGS,
  resolveSearchFilterSettings,
} from '../../utils/searchFiltersConfig.ts';
import {
  DIGITAL_STATIONERY_CATEGORIES,
  isStationeryCollection,
  isStationeryProduct,
  resolveStationeryCategoryVisibility,
} from '../../data/stationeryCatalog.ts';

interface SearchFilterSettingsPanelProps {
  settings: WebsiteSettings;
  collections: Collection[];
  products: Product[];
  onChangeSettings: (next: WebsiteSettings) => void;
  onSaveSettings: () => void;
  savingSettings: boolean;
  onToggleStationeryCategory: (categoryId: StationeryCategorySlug) => void;
  togglingCategoryId: string | null;
}

type SectionTab = 'wallpapers' | 'stationery' | 'collectionDetail' | 'exploreAndHome';

const EXPLORE_CATEGORY_DEFAULTS: { id: string; defaultLabel: string }[] = [
  { id: 'all', defaultLabel: 'All Works' },
  { id: 'featured', defaultLabel: 'Featured' },
  { id: 'digital-illustration', defaultLabel: 'Digital Illustrations' },
  { id: 'character-illustration', defaultLabel: 'Character Art' },
  { id: 'chibi', defaultLabel: 'Chibi' },
  { id: 'themed-gallery', defaultLabel: 'Themed Galleries' },
];

export const SearchFilterSettingsPanel: React.FC<SearchFilterSettingsPanelProps> = ({
  settings,
  collections,
  products,
  onChangeSettings,
  onSaveSettings,
  savingSettings,
  onToggleStationeryCategory,
  togglingCategoryId,
}) => {
  const [activeSection, setActiveSection] = useState<SectionTab>('wallpapers');
  const [newWallpaperTagLabel, setNewWallpaperTagLabel] = useState('');
  const [newWallpaperTagQuery, setNewWallpaperTagQuery] = useState('');
  const [newStationeryTagLabel, setNewStationeryTagLabel] = useState('');
  const [newStationeryTagQuery, setNewStationeryTagQuery] = useState('');

  const filterCfg = useMemo(
    () => resolveSearchFilterSettings(settings.searchFilterSettings),
    [settings.searchFilterSettings]
  );

  const wallpaperCollections = useMemo(
    () => collections.filter((c) => !isStationeryCollection(c)),
    [collections]
  );

  const detectedStationeryThemes = useMemo(() => {
    const themes = products
      .filter((p) => isStationeryProduct(p))
      .map((p) => String(p.theme || '').trim())
      .filter(Boolean);
    return Array.from(new Set(themes));
  }, [products]);

  const stationeryVisibility = useMemo(
    () => resolveStationeryCategoryVisibility(settings.stationeryCategoryVisibility),
    [settings.stationeryCategoryVisibility]
  );

  const updateSection = <K extends keyof SearchFilterSettings>(
    section: K,
    patch: Partial<SearchFilterSettings[K]>
  ) => {
    onChangeSettings({
      ...settings,
      searchFilterSettings: {
        ...filterCfg,
        [section]: {
          ...filterCfg[section],
          ...patch,
        },
      },
    });
  };

  const resetSection = (section: SectionTab) => {
    onChangeSettings({
      ...settings,
      searchFilterSettings: {
        ...filterCfg,
        [section]: { ...DEFAULT_SEARCH_FILTER_SETTINGS[section] },
      },
    });
  };

  const toggleHiddenWallpaperTheme = (slugOrId: string) => {
    const current = filterCfg.wallpapers.hiddenThemeSlugs;
    const exists = current.includes(slugOrId);
    const next = exists ? current.filter((v) => v !== slugOrId) : [...current, slugOrId];
    updateSection('wallpapers', { hiddenThemeSlugs: next });
  };

  const toggleHiddenStationeryTheme = (themeName: string) => {
    const current = filterCfg.stationery.hiddenThemes;
    const exists = current.includes(themeName);
    const next = exists ? current.filter((v) => v !== themeName) : [...current, themeName];
    updateSection('stationery', { hiddenThemes: next });
  };

  const addCustomTag = (target: 'wallpapers' | 'stationery') => {
    const label = (target === 'wallpapers' ? newWallpaperTagLabel : newStationeryTagLabel).trim();
    const matchQuery =
      (target === 'wallpapers' ? newWallpaperTagQuery : newStationeryTagQuery).trim() || label;
    if (!label) return;

    const newTag: CustomSearchFilterTag = {
      id: `tag-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      matchQuery,
      enabled: true,
    };

    if (target === 'wallpapers') {
      updateSection('wallpapers', {
        customTags: [...filterCfg.wallpapers.customTags, newTag],
      });
      setNewWallpaperTagLabel('');
      setNewWallpaperTagQuery('');
    } else {
      updateSection('stationery', {
        customTags: [...filterCfg.stationery.customTags, newTag],
      });
      setNewStationeryTagLabel('');
      setNewStationeryTagQuery('');
    }
  };

  const updateCustomTag = (
    target: 'wallpapers' | 'stationery',
    tagId: string,
    patch: Partial<CustomSearchFilterTag>
  ) => {
    const list =
      target === 'wallpapers' ? filterCfg.wallpapers.customTags : filterCfg.stationery.customTags;
    const next = list.map((tag) => (tag.id === tagId ? { ...tag, ...patch } : tag));
    updateSection(target, { customTags: next });
  };

  const removeCustomTag = (target: 'wallpapers' | 'stationery', tagId: string) => {
    const list =
      target === 'wallpapers' ? filterCfg.wallpapers.customTags : filterCfg.stationery.customTags;
    updateSection(target, { customTags: list.filter((tag) => tag.id !== tagId) });
  };

  const toggleExploreCategoryHidden = (catId: string) => {
    const current = filterCfg.exploreAndHome.hiddenExploreCategories;
    const exists = current.includes(catId);
    const next = exists ? current.filter((v) => v !== catId) : [...current, catId];
    updateSection('exploreAndHome', { hiddenExploreCategories: next });
  };

  const sections: { id: SectionTab; label: string; icon: React.ReactNode }[] = [
    { id: 'wallpapers', label: 'Wallpaper Collections', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'stationery', label: 'Digital Stationery', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'collectionDetail', label: 'Collection Pages', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'exploreAndHome', label: 'Home & Portfolio', icon: <Compass className="w-3.5 h-3.5" /> },
  ];

  const renderToggleRow = (
    label: string,
    checked: boolean,
    onToggle: (next: boolean) => void,
    inputVal?: string,
    onInputChange?: (val: string) => void,
    inputPlaceholder?: string
  ) => (
    <div className="bg-white rounded-2xl border border-[#E8C9C1] p-3 space-y-2">
      <label className="flex items-center justify-between gap-2 cursor-pointer text-xs font-bold text-[#1E1419]">
        <span>{label}</span>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onToggle(e.target.checked)}
          className="accent-[#A64B3C] w-4 h-4 cursor-pointer"
        />
      </label>
      {onInputChange && (
        <input
          type="text"
          value={inputVal || ''}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder={inputPlaceholder || 'Display label'}
          disabled={!checked}
          className="w-full px-3 py-1.5 text-xs bg-[#F9F6F0] border border-[#E8C9C1] rounded-xl text-[#1E1419] disabled:opacity-50"
        />
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6F7A] flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#A64B3C]" />
            <span>Search &amp; Filter Controls Across Storefront</span>
          </h3>
          <p className="text-[11px] text-[#33222C] mt-0.5">
            Customize search bars, filter labels, default sort order, visible themes, and custom filter tags for Wallpaper Collections, Digital Stationery, Collection pages, Home Shop, and Portfolio.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => resetSection(activeSection)}
            className="px-3 py-2 rounded-xl bg-white hover:bg-[#FCF3E2] border border-[#E8C9C1] text-[11px] font-bold text-[#33222C] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Section</span>
          </button>
          <button
            type="button"
            onClick={onSaveSettings}
            disabled={savingSettings}
            className="px-4 py-2 rounded-xl bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] text-[11px] font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer"
          >
            {savingSettings ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{savingSettings ? 'Saving...' : 'Save Filter Settings'}</span>
          </button>
        </div>
      </div>

      {/* Section Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {sections.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                  : 'bg-white text-[#33222C] border border-[#E8C9C1] hover:bg-[#FCF3E2]'
              }`}
            >
              {sec.icon}
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: WALLPAPER COLLECTIONS */}
      {activeSection === 'wallpapers' && (
        <div className="space-y-5 bg-white/75 p-5 rounded-3xl border border-[#E8C9C1]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">
                Sidebar Heading
              </label>
              <input
                type="text"
                value={filterCfg.wallpapers.sidebarTitle}
                onChange={(e) => updateSection('wallpapers', { sidebarTitle: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">
                Search Input Placeholder
              </label>
              <input
                type="text"
                value={filterCfg.wallpapers.searchPlaceholder}
                onChange={(e) =>
                  updateSection('wallpapers', { searchPlaceholder: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">Default Sort Order</label>
              <select
                value={filterCfg.wallpapers.defaultSort}
                onChange={(e) =>
                  updateSection('wallpapers', {
                    defaultSort: e.target.value as SearchFilterSettings['wallpapers']['defaultSort'],
                  })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              >
                <option value="newest">Newest Releases</option>
                <option value="popularity">Most Popular</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Core Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {renderToggleRow(
              'Show Search Box',
              filterCfg.wallpapers.showSearchBar,
              (val) => updateSection('wallpapers', { showSearchBar: val })
            )}
            {renderToggleRow(
              'Show Collection Cards When Idle',
              filterCfg.wallpapers.showLandingCardsWhenIdle,
              (val) => updateSection('wallpapers', { showLandingCardsWhenIdle: val })
            )}
            {renderToggleRow(
              'Show Top Filter Bar',
              filterCfg.wallpapers.showDeviceBar,
              (val) => updateSection('wallpapers', { showDeviceBar: val }),
              filterCfg.wallpapers.allScreensLabel,
              (label) => updateSection('wallpapers', { allScreensLabel: label }),
              'All Screens label'
            )}
            {renderToggleRow(
              'Show Sort Dropdown',
              filterCfg.wallpapers.showSortDropdown,
              (val) => updateSection('wallpapers', { showSortDropdown: val })
            )}
          </div>

          {/* Screen / Format Filter Buttons */}
          <div className="space-y-2.5 pt-2 border-t border-[#E8C9C1]/60">
            <h4 className="text-xs font-bold text-[#1E1419]">
              Screen, Format &amp; Price Filter Options
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {renderToggleRow(
                'Desktop Filter',
                filterCfg.wallpapers.showDesktopFilter,
                (val) => updateSection('wallpapers', { showDesktopFilter: val }),
                filterCfg.wallpapers.desktopLabel,
                (label) => updateSection('wallpapers', { desktopLabel: label })
              )}
              {renderToggleRow(
                'Phone Filter',
                filterCfg.wallpapers.showPhoneFilter,
                (val) => updateSection('wallpapers', { showPhoneFilter: val }),
                filterCfg.wallpapers.phoneLabel,
                (label) => updateSection('wallpapers', { phoneLabel: label })
              )}
              {renderToggleRow(
                'Tablet Filter',
                filterCfg.wallpapers.showTabletFilter,
                (val) => updateSection('wallpapers', { showTabletFilter: val }),
                filterCfg.wallpapers.tabletLabel,
                (label) => updateSection('wallpapers', { tabletLabel: label })
              )}
              {renderToggleRow(
                'Icons Filter',
                filterCfg.wallpapers.showIconsFilter,
                (val) => updateSection('wallpapers', { showIconsFilter: val }),
                filterCfg.wallpapers.iconsLabel,
                (label) => updateSection('wallpapers', { iconsLabel: label })
              )}
              {renderToggleRow(
                'Bundles Filter',
                filterCfg.wallpapers.showBundlesFilter,
                (val) => updateSection('wallpapers', { showBundlesFilter: val }),
                filterCfg.wallpapers.bundlesLabel,
                (label) => updateSection('wallpapers', { bundlesLabel: label })
              )}
              {renderToggleRow(
                'Freebies Filter',
                filterCfg.wallpapers.showFreebiesFilter,
                (val) => updateSection('wallpapers', { showFreebiesFilter: val }),
                filterCfg.wallpapers.freebiesLabel,
                (label) => updateSection('wallpapers', { freebiesLabel: label })
              )}
              {renderToggleRow(
                'Show Icons & Bundles Sidebar Group',
                filterCfg.wallpapers.showIconsBundlesGroup,
                (val) => updateSection('wallpapers', { showIconsBundlesGroup: val }),
                filterCfg.wallpapers.iconsBundlesGroupTitle,
                (label) => updateSection('wallpapers', { iconsBundlesGroupTitle: label })
              )}
              <div className="bg-white rounded-2xl border border-[#E8C9C1] p-3 space-y-2">
                <label className="block text-xs font-bold text-[#1E1419]">
                  Sidebar Icons Row Label
                </label>
                <input
                  type="text"
                  value={filterCfg.wallpapers.iconsSidebarLabel}
                  onChange={(e) =>
                    updateSection('wallpapers', { iconsSidebarLabel: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-xs bg-[#F9F6F0] border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
              {renderToggleRow(
                'Max Price Slider',
                filterCfg.wallpapers.showPriceFilter,
                (val) => updateSection('wallpapers', { showPriceFilter: val }),
                filterCfg.wallpapers.priceFilterLabel,
                (label) => updateSection('wallpapers', { priceFilterLabel: label })
              )}
            </div>
          </div>

          {/* Themes & Collections Section */}
          <div className="space-y-3 pt-2 border-t border-[#E8C9C1]/60">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {renderToggleRow(
                'Show Themes & Collections Group',
                filterCfg.wallpapers.showThemesGroup,
                (val) => updateSection('wallpapers', { showThemesGroup: val }),
                filterCfg.wallpapers.themesGroupTitle,
                (label) => updateSection('wallpapers', { themesGroupTitle: label })
              )}
              <div className="bg-white rounded-2xl border border-[#E8C9C1] p-3 space-y-2">
                <label className="block text-xs font-bold text-[#1E1419]">
                  All Themes Option Label
                </label>
                <input
                  type="text"
                  value={filterCfg.wallpapers.allThemesLabel}
                  onChange={(e) =>
                    updateSection('wallpapers', { allThemesLabel: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-xs bg-[#F9F6F0] border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-[#1E1419] mb-2">
                Visible Wallpaper Themes in Search Filter
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {wallpaperCollections.map((col) => {
                  const key = col.slug || col.id;
                  const isHidden = filterCfg.wallpapers.hiddenThemeSlugs.includes(key);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => toggleHiddenWallpaperTheme(key)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        !isHidden
                          ? 'bg-white border-emerald-200 text-[#1E1419]'
                          : 'bg-[#F9F6F0] border-[#E8C9C1] text-[#8B6F7A] opacity-75'
                      }`}
                    >
                      <span className="truncate">{col.name}</span>
                      {!isHidden ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-[#8B6F7A] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Custom Search Filter Tags (Wallpapers) */}
          <div className="space-y-3 pt-2 border-t border-[#E8C9C1]/60">
            <div>
              <h4 className="text-xs font-bold text-[#1E1419]">
                Custom Wallpaper Filter Options
              </h4>
              <p className="text-[11px] text-[#5C4952]">
                Add custom filter rows (for example: &ldquo;6K Ultra HD&rdquo; matching keyword &ldquo;6K&rdquo;, or &ldquo;Minimalist&rdquo; matching &ldquo;minimalist, calm&rdquo;).
              </p>
            </div>

            {filterCfg.wallpapers.customTags.length > 0 && (
              <div className="space-y-2">
                {filterCfg.wallpapers.customTags.map((tag) => (
                  <div
                    key={tag.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-[#E8C9C1] text-xs"
                  >
                    <input
                      type="text"
                      value={tag.label}
                      onChange={(e) =>
                        updateCustomTag('wallpapers', tag.id, { label: e.target.value })
                      }
                      placeholder="Filter label"
                      className="sm:col-span-4 px-2.5 py-1.5 bg-[#F9F6F0] border border-[#E8C9C1] rounded-lg font-bold"
                    />
                    <input
                      type="text"
                      value={tag.matchQuery}
                      onChange={(e) =>
                        updateCustomTag('wallpapers', tag.id, { matchQuery: e.target.value })
                      }
                      placeholder="Keywords (comma-separated)"
                      className="sm:col-span-5 px-2.5 py-1.5 bg-[#F9F6F0] border border-[#E8C9C1] rounded-lg"
                    />
                    <label className="sm:col-span-2 flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tag.enabled}
                        onChange={(e) =>
                          updateCustomTag('wallpapers', tag.id, { enabled: e.target.checked })
                        }
                        className="accent-[#A64B3C]"
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeCustomTag('wallpapers', tag.id)}
                      aria-label="Remove custom filter"
                      className="sm:col-span-1 p-1.5 rounded-lg text-red-700 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
              <input
                type="text"
                value={newWallpaperTagLabel}
                onChange={(e) => setNewWallpaperTagLabel(e.target.value)}
                placeholder="New filter label (e.g. 6K Ultra HD)"
                className="sm:col-span-4 px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
              <input
                type="text"
                value={newWallpaperTagQuery}
                onChange={(e) => setNewWallpaperTagQuery(e.target.value)}
                placeholder="Matching keywords (e.g. 6K, retina)"
                className="sm:col-span-5 px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
              <button
                type="button"
                onClick={() => addCustomTag('wallpapers')}
                className="sm:col-span-3 px-3 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Filter</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: DIGITAL STATIONERY */}
      {activeSection === 'stationery' && (
        <div className="space-y-5 bg-white/75 p-5 rounded-3xl border border-[#E8C9C1]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">
                Sidebar Heading
              </label>
              <input
                type="text"
                value={filterCfg.stationery.sidebarTitle}
                onChange={(e) => updateSection('stationery', { sidebarTitle: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">
                Search Input Placeholder
              </label>
              <input
                type="text"
                value={filterCfg.stationery.searchPlaceholder}
                onChange={(e) =>
                  updateSection('stationery', { searchPlaceholder: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">Default Sort Order</label>
              <select
                value={filterCfg.stationery.defaultSort}
                onChange={(e) =>
                  updateSection('stationery', {
                    defaultSort: e.target.value as SearchFilterSettings['stationery']['defaultSort'],
                  })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              >
                <option value="newest">Newest Releases</option>
                <option value="best-selling">Most Popular</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {renderToggleRow(
              'Show Search Box',
              filterCfg.stationery.showSearchBar,
              (val) => updateSection('stationery', { showSearchBar: val })
            )}
            {renderToggleRow(
              'Show Category Filter Bar',
              filterCfg.stationery.showCategoryBar,
              (val) => updateSection('stationery', { showCategoryBar: val }),
              filterCfg.stationery.allItemsLabel,
              (label) => updateSection('stationery', { allItemsLabel: label }),
              'All Items label'
            )}
            {renderToggleRow(
              'Max Price Slider',
              filterCfg.stationery.showPriceFilter,
              (val) => updateSection('stationery', { showPriceFilter: val }),
              filterCfg.stationery.priceFilterLabel,
              (label) => updateSection('stationery', { priceFilterLabel: label })
            )}
            {renderToggleRow(
              'Show Sort Dropdown',
              filterCfg.stationery.showSortDropdown,
              (val) => updateSection('stationery', { showSortDropdown: val })
            )}
          </div>

          {/* Stationery Categories ON/OFF directly synced with storefront visibility */}
          <div className="space-y-2.5 pt-2 border-t border-[#E8C9C1]/60">
            <h4 className="text-xs font-bold text-[#1E1419]">
              Stationery Category Filter Buttons (ON / OFF)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {DIGITAL_STATIONERY_CATEGORIES.map((cat) => {
                const isVis = stationeryVisibility[cat.id] !== false;
                const busy = togglingCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={busy}
                    onClick={() => onToggleStationeryCategory(cat.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors disabled:opacity-60 ${
                      isVis
                        ? 'bg-white border-emerald-200 text-[#1E1419]'
                        : 'bg-[#F9F6F0] border-[#E8C9C1] text-[#8B6F7A]'
                    }`}
                  >
                    <span className="truncate">{cat.label}</span>
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A64B3C]" />
                    ) : isVis ? (
                      <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[#8B6F7A] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stationery Themes Section */}
          <div className="space-y-3 pt-2 border-t border-[#E8C9C1]/60">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {renderToggleRow(
                'Show Stationery Themes Group',
                filterCfg.stationery.showThemesGroup,
                (val) => updateSection('stationery', { showThemesGroup: val }),
                filterCfg.stationery.themesGroupTitle,
                (label) => updateSection('stationery', { themesGroupTitle: label })
              )}
              <div className="bg-white rounded-2xl border border-[#E8C9C1] p-3 space-y-2">
                <label className="block text-xs font-bold text-[#1E1419]">
                  All Themes Option Label
                </label>
                <input
                  type="text"
                  value={filterCfg.stationery.allThemesLabel}
                  onChange={(e) =>
                    updateSection('stationery', { allThemesLabel: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-xs bg-[#F9F6F0] border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
            </div>

            {detectedStationeryThemes.length > 0 && (
              <div>
                <p className="text-xs font-bold text-[#1E1419] mb-2">
                  Visible Stationery Themes
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {detectedStationeryThemes.map((themeName) => {
                    const isHidden = filterCfg.stationery.hiddenThemes.includes(themeName);
                    return (
                      <button
                        key={themeName}
                        type="button"
                        onClick={() => toggleHiddenStationeryTheme(themeName)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          !isHidden
                            ? 'bg-white border-emerald-200 text-[#1E1419]'
                            : 'bg-[#F9F6F0] border-[#E8C9C1] text-[#8B6F7A] opacity-75'
                        }`}
                      >
                        <span className="truncate">{themeName}</span>
                        {!isHidden ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-[#8B6F7A] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Custom Search Filter Tags (Stationery) */}
          <div className="space-y-3 pt-2 border-t border-[#E8C9C1]/60">
            <div>
              <h4 className="text-xs font-bold text-[#1E1419]">
                Custom Stationery Filter Options
              </h4>
              <p className="text-[11px] text-[#5C4952]">
                Add custom stationery tags (for example: &ldquo;GoodNotes Ready&rdquo;, &ldquo;Hyperlinked PDF&rdquo;, &ldquo;A4 Printable&rdquo;).
              </p>
            </div>

            {filterCfg.stationery.customTags.length > 0 && (
              <div className="space-y-2">
                {filterCfg.stationery.customTags.map((tag) => (
                  <div
                    key={tag.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-[#E8C9C1] text-xs"
                  >
                    <input
                      type="text"
                      value={tag.label}
                      onChange={(e) =>
                        updateCustomTag('stationery', tag.id, { label: e.target.value })
                      }
                      placeholder="Filter label"
                      className="sm:col-span-4 px-2.5 py-1.5 bg-[#F9F6F0] border border-[#E8C9C1] rounded-lg font-bold"
                    />
                    <input
                      type="text"
                      value={tag.matchQuery}
                      onChange={(e) =>
                        updateCustomTag('stationery', tag.id, { matchQuery: e.target.value })
                      }
                      placeholder="Keywords (comma-separated)"
                      className="sm:col-span-5 px-2.5 py-1.5 bg-[#F9F6F0] border border-[#E8C9C1] rounded-lg"
                    />
                    <label className="sm:col-span-2 flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tag.enabled}
                        onChange={(e) =>
                          updateCustomTag('stationery', tag.id, { enabled: e.target.checked })
                        }
                        className="accent-[#A64B3C]"
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeCustomTag('stationery', tag.id)}
                      aria-label="Remove custom stationery filter"
                      className="sm:col-span-1 p-1.5 rounded-lg text-red-700 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
              <input
                type="text"
                value={newStationeryTagLabel}
                onChange={(e) => setNewStationeryTagLabel(e.target.value)}
                placeholder="New stationery filter label (e.g. GoodNotes)"
                className="sm:col-span-4 px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
              <input
                type="text"
                value={newStationeryTagQuery}
                onChange={(e) => setNewStationeryTagQuery(e.target.value)}
                placeholder="Matching keywords (e.g. goodnotes, pdf)"
                className="sm:col-span-5 px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl"
              />
              <button
                type="button"
                onClick={() => addCustomTag('stationery')}
                className="sm:col-span-3 px-3 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Filter</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: COLLECTION DETAIL PAGES */}
      {activeSection === 'collectionDetail' && (
        <div className="space-y-5 bg-white/75 p-5 rounded-3xl border border-[#E8C9C1]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">
                Sidebar Heading
              </label>
              <input
                type="text"
                value={filterCfg.collectionDetail.sidebarTitle}
                onChange={(e) =>
                  updateSection('collectionDetail', { sidebarTitle: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">
                Collection Search Placeholder
              </label>
              <input
                type="text"
                value={filterCfg.collectionDetail.searchPlaceholder}
                onChange={(e) =>
                  updateSection('collectionDetail', { searchPlaceholder: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1E1419] mb-1">Default Sort Order</label>
              <select
                value={filterCfg.collectionDetail.defaultSort}
                onChange={(e) =>
                  updateSection('collectionDetail', {
                    defaultSort: e.target.value as SearchFilterSettings['collectionDetail']['defaultSort'],
                  })
                }
                className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
              >
                <option value="featured">Featured First</option>
                <option value="newest">Newest Releases</option>
                <option value="best-selling">Most Popular</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {renderToggleRow(
              'Show Search Input Inside Collection',
              filterCfg.collectionDetail.showSearchBar,
              (val) => updateSection('collectionDetail', { showSearchBar: val })
            )}
            {renderToggleRow(
              'Show Category Tabs Bar',
              filterCfg.collectionDetail.showCategoryBar,
              (val) => updateSection('collectionDetail', { showCategoryBar: val })
            )}
            {renderToggleRow(
              'Show Sort Dropdown',
              filterCfg.collectionDetail.showSortDropdown,
              (val) => updateSection('collectionDetail', { showSortDropdown: val })
            )}
            {renderToggleRow(
              'Highlights & Offers Section',
              filterCfg.collectionDetail.showHighlightsGroup,
              (val) => updateSection('collectionDetail', { showHighlightsGroup: val }),
              filterCfg.collectionDetail.highlightsGroupTitle,
              (label) => updateSection('collectionDetail', { highlightsGroupTitle: label })
            )}
            {renderToggleRow(
              'On Sale Toggle',
              filterCfg.collectionDetail.showOnSaleToggle,
              (val) => updateSection('collectionDetail', { showOnSaleToggle: val }),
              filterCfg.collectionDetail.onSaleLabel,
              (label) => updateSection('collectionDetail', { onSaleLabel: label })
            )}
            {renderToggleRow(
              'Theme Bundles Only Toggle',
              filterCfg.collectionDetail.showBundlesToggle,
              (val) => updateSection('collectionDetail', { showBundlesToggle: val }),
              filterCfg.collectionDetail.bundlesOnlyLabel,
              (label) => updateSection('collectionDetail', { bundlesOnlyLabel: label })
            )}
            {renderToggleRow(
              'Product Type Group',
              filterCfg.collectionDetail.showProductTypeGroup,
              (val) => updateSection('collectionDetail', { showProductTypeGroup: val }),
              filterCfg.collectionDetail.productTypeGroupTitle,
              (label) => updateSection('collectionDetail', { productTypeGroupTitle: label })
            )}
            {renderToggleRow(
              'Maximum Price Slider',
              filterCfg.collectionDetail.showPriceFilter,
              (val) => updateSection('collectionDetail', { showPriceFilter: val }),
              filterCfg.collectionDetail.priceFilterLabel,
              (label) => updateSection('collectionDetail', { priceFilterLabel: label })
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: HOME DIGITAL SHOP & PORTFOLIO */}
      {activeSection === 'exploreAndHome' && (
        <div className="space-y-5 bg-white/75 p-5 rounded-3xl border border-[#E8C9C1]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#1E1419]">
                Homepage Digital Shop Quick Filter Tabs
              </h4>
              <label className="flex items-center gap-2 text-xs font-bold text-[#1E1419] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterCfg.exploreAndHome.showHomeShopTabs}
                  onChange={(e) =>
                    updateSection('exploreAndHome', { showHomeShopTabs: e.target.checked })
                  }
                  className="accent-[#A64B3C] w-4 h-4 cursor-pointer"
                />
                <span>Show Tabs on Homepage</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-bold text-[#1E1419] mb-1">Featured Tab Label</label>
                <input
                  type="text"
                  value={filterCfg.exploreAndHome.homeTabFeaturedLabel}
                  onChange={(e) =>
                    updateSection('exploreAndHome', { homeTabFeaturedLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#1E1419] mb-1">Wallpapers Tab Label</label>
                <input
                  type="text"
                  value={filterCfg.exploreAndHome.homeTabWallpapersLabel}
                  onChange={(e) =>
                    updateSection('exploreAndHome', { homeTabWallpapersLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#1E1419] mb-1">Stationery Tab Label</label>
                <input
                  type="text"
                  value={filterCfg.exploreAndHome.homeTabStationeryLabel}
                  onChange={(e) =>
                    updateSection('exploreAndHome', { homeTabStationeryLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#1E1419] mb-1">Freebies Tab Label</label>
                <input
                  type="text"
                  value={filterCfg.exploreAndHome.homeTabFreebiesLabel}
                  onChange={(e) =>
                    updateSection('exploreAndHome', { homeTabFreebiesLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#E8C9C1]/60">
            <h4 className="text-xs font-bold text-[#1E1419]">
              Portfolio / Explore Page Search &amp; Category Filters
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {renderToggleRow(
                'Show Portfolio Search Box',
                filterCfg.exploreAndHome.showExploreSearchBar,
                (val) => updateSection('exploreAndHome', { showExploreSearchBar: val })
              )}
              {renderToggleRow(
                'Show Category Filter Bar',
                filterCfg.exploreAndHome.showExploreCategoryTabs,
                (val) => updateSection('exploreAndHome', { showExploreCategoryTabs: val })
              )}
              <div className="bg-white rounded-2xl border border-[#E8C9C1] p-3 space-y-2">
                <label className="block text-xs font-bold text-[#1E1419] flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-[#A64B3C]" />
                  <span>Portfolio Search Placeholder</span>
                </label>
                <input
                  type="text"
                  value={filterCfg.exploreAndHome.exploreSearchPlaceholder}
                  onChange={(e) =>
                    updateSection('exploreAndHome', {
                      exploreSearchPlaceholder: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 bg-[#F9F6F0] border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EXPLORE_CATEGORY_DEFAULTS.map((cat) => {
                const isHidden = filterCfg.exploreAndHome.hiddenExploreCategories.includes(cat.id);
                const labelVal =
                  filterCfg.exploreAndHome.exploreCategoryLabels[cat.id] ?? cat.defaultLabel;
                return (
                  <div
                    key={cat.id}
                    className="bg-white rounded-2xl border border-[#E8C9C1] p-3 space-y-2 text-xs"
                  >
                    <label className="flex items-center justify-between gap-2 font-bold text-[#1E1419] cursor-pointer">
                      <span>{cat.defaultLabel}</span>
                      <input
                        type="checkbox"
                        checked={!isHidden}
                        onChange={() => toggleExploreCategoryHidden(cat.id)}
                        className="accent-[#A64B3C] w-4 h-4 cursor-pointer"
                      />
                    </label>
                    <input
                      type="text"
                      value={labelVal}
                      disabled={isHidden}
                      onChange={(e) =>
                        updateSection('exploreAndHome', {
                          exploreCategoryLabels: {
                            ...filterCfg.exploreAndHome.exploreCategoryLabels,
                            [cat.id]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 bg-[#F9F6F0] border border-[#E8C9C1] rounded-xl text-[#1E1419] disabled:opacity-50"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
