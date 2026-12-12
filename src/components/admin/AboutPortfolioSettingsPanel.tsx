import React, { useMemo, useState } from 'react';
import {
  Palette,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type {
  AboutPortfolioCategory,
  AboutPortfolioItem,
  AboutPortfolioSettings,
  WebsiteSettings,
} from '../../types/index.ts';
import {
  DEFAULT_ABOUT_PORTFOLIO_SETTINGS,
  resolveAboutPortfolioSettings,
} from '../../utils/aboutPortfolioConfig.ts';
import { ImageUploadField } from './ImageUploadField.tsx';

interface AboutPortfolioSettingsPanelProps {
  settings: WebsiteSettings;
  getToken: () => Promise<string | null>;
  onChangeSettings: (next: WebsiteSettings) => void;
  onSaveSettings: () => void;
  savingSettings: boolean;
}

export const AboutPortfolioSettingsPanel: React.FC<AboutPortfolioSettingsPanelProps> = ({
  settings,
  getToken,
  onChangeSettings,
  onSaveSettings,
  savingSettings,
}) => {
  const portfolioCfg = useMemo(
    () => resolveAboutPortfolioSettings(settings.aboutPortfolio),
    [settings.aboutPortfolio]
  );

  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    () => portfolioCfg.categories[0]?.id || 'illustrations'
  );

  const activeCategory = useMemo(
    () =>
      portfolioCfg.categories.find((c) => c.id === activeCategoryId) ||
      portfolioCfg.categories[0] ||
      null,
    [portfolioCfg.categories, activeCategoryId]
  );

  const commitPortfolio = (nextPortfolio: AboutPortfolioSettings) => {
    onChangeSettings({
      ...settings,
      aboutPortfolio: {
        ...nextPortfolio,
        categories: nextPortfolio.categories.map((cat, idx) => ({
          ...cat,
          sortOrder: idx + 1,
          items: cat.items.map((it, itemIdx) => ({
            ...it,
            sortOrder: itemIdx + 1,
          })),
        })),
      },
    });
  };

  const updateCategory = (
    categoryId: string,
    updater: (cat: AboutPortfolioCategory) => AboutPortfolioCategory
  ) => {
    commitPortfolio({
      ...portfolioCfg,
      categories: portfolioCfg.categories.map((cat) =>
        cat.id === categoryId ? updater(cat) : cat
      ),
    });
  };

  const handleMoveCategory = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= portfolioCfg.categories.length) return;
    const next = [...portfolioCfg.categories];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    commitPortfolio({ ...portfolioCfg, categories: next });
  };

  const handleAddCategory = () => {
    const newId = `cat-${Date.now().toString(36)}`;
    const newCat: AboutPortfolioCategory = {
      id: newId,
      name: 'New Category',
      visible: true,
      sortOrder: portfolioCfg.categories.length + 1,
      items: [],
    };
    commitPortfolio({
      ...portfolioCfg,
      categories: [...portfolioCfg.categories, newCat],
    });
    setActiveCategoryId(newId);
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (portfolioCfg.categories.length <= 1) return;
    const remaining = portfolioCfg.categories.filter((c) => c.id !== categoryId);
    commitPortfolio({ ...portfolioCfg, categories: remaining });
    if (activeCategoryId === categoryId && remaining[0]) {
      setActiveCategoryId(remaining[0].id);
    }
  };

  const handleAddItem = (categoryId: string) => {
    const newItem: AboutPortfolioItem = {
      id: `abp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      title: 'New Artwork Title',
      imageUrl: '',
      sortOrder: 999,
    };
    updateCategory(categoryId, (cat) => ({
      ...cat,
      items: [...cat.items, newItem],
    }));
  };

  const handleUpdateItem = (
    categoryId: string,
    itemId: string,
    patch: Partial<AboutPortfolioItem>
  ) => {
    updateCategory(categoryId, (cat) => ({
      ...cat,
      items: cat.items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleMoveItem = (categoryId: string, index: number, delta: -1 | 1) => {
    updateCategory(categoryId, (cat) => {
      const targetIdx = index + delta;
      if (targetIdx < 0 || targetIdx >= cat.items.length) return cat;
      const nextItems = [...cat.items];
      const [moved] = nextItems.splice(index, 1);
      nextItems.splice(targetIdx, 0, moved);
      return { ...cat, items: nextItems };
    });
  };

  const handleDeleteItem = (categoryId: string, itemId: string) => {
    updateCategory(categoryId, (cat) => ({
      ...cat,
      items: cat.items.filter((item) => item.id !== itemId),
    }));
  };

  const handleResetDefaults = () => {
    commitPortfolio({
      sectionTitle: DEFAULT_ABOUT_PORTFOLIO_SETTINGS.sectionTitle,
      categories: DEFAULT_ABOUT_PORTFOLIO_SETTINGS.categories.map((cat) => ({
        ...cat,
        items: cat.items.map((it) => ({ ...it })),
      })),
    });
    setActiveCategoryId(DEFAULT_ABOUT_PORTFOLIO_SETTINGS.categories[0].id);
  };

  return (
    <div id="admin-creative-portfolio" className="space-y-5 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6F7A] flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" />
            <span>About Page · Creative Portfolio</span>
          </h3>
          <p className="text-[11px] text-[#45313D] mt-0.5">
            Manage category tabs, visibility, artwork images, titles, and display order shown on the About page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3 py-2 bg-white hover:bg-[#FCF3E2] text-[#5C4952] border border-[#E8C9C1] rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={onSaveSettings}
            disabled={savingSettings}
            className="px-4 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {savingSettings ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Save Creative Portfolio</span>
          </button>
        </div>
      </div>

      {/* Section Title */}
      <div className="bg-white p-4 rounded-2xl border border-[#E8C9C1] max-w-sm">
        <label
          htmlFor="about-portfolio-section-title"
          className="block text-xs font-bold text-[#1E1419] mb-1"
        >
          Portfolio Section Title
        </label>
        <input
          id="about-portfolio-section-title"
          type="text"
          value={portfolioCfg.sectionTitle || ''}
          onChange={(e) =>
            commitPortfolio({ ...portfolioCfg, sectionTitle: e.target.value })
          }
          placeholder="Creative Portfolio"
          className="w-full px-3 py-2 text-xs bg-[#FAF5F0]/50 border border-[#E8C9C1] rounded-xl text-[#1E1419]"
        />
      </div>

      {/* Categories Overview & Selector */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8C9C1] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#1E1419]">
            Portfolio Categories ({portfolioCfg.categories.length})
          </p>
          <button
            type="button"
            onClick={handleAddCategory}
            className="px-3 py-1.5 bg-[#FCF3E2] hover:bg-[#EADCC8] text-[#26201F] border border-[#EADCC8] rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Category</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {portfolioCfg.categories.map((cat, cIdx) => {
            const selected = activeCategory?.id === cat.id;
            return (
              <div
                key={cat.id}
                onClick={() => setActiveCategoryId(cat.id)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                  selected
                    ? 'bg-[#FCF3E2]/75 border-[#A64B3C] shadow-2xs'
                    : 'bg-[#FAF5F0]/60 border-[#E8C9C1] hover:border-[#C5A49B]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-[#7A6F6B] tabular-nums">
                    Tab {cIdx + 1} · {cat.items.length} items
                  </span>
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={cIdx === 0}
                      onClick={() => handleMoveCategory(cIdx, -1)}
                      aria-label={`Move ${cat.name} left`}
                      className="p-1 rounded-lg border border-[#E8C9C1] bg-white text-[#5C4952] hover:text-[#1E1419] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={cIdx === portfolioCfg.categories.length - 1}
                      onClick={() => handleMoveCategory(cIdx, 1)}
                      aria-label={`Move ${cat.name} right`}
                      className="p-1 rounded-lg border border-[#E8C9C1] bg-white text-[#5C4952] hover:text-[#1E1419] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCategory(cat.id, (prev) => ({
                          ...prev,
                          visible: prev.visible === false,
                        }))
                      }
                      title={cat.visible !== false ? 'Visible on About page' : 'Hidden on About page'}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
                        cat.visible !== false
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                      }`}
                    >
                      {cat.visible !== false ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                    {portfolioCfg.categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        aria-label={`Delete category ${cat.name}`}
                        className="p-1 rounded-lg border border-[#E8C9C1] bg-white text-[#8B6F7A] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={cat.name}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    updateCategory(cat.id, (prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder="Category tab name"
                  aria-label={`Category ${cIdx + 1} name`}
                  className="w-full px-3 py-1.5 text-xs font-bold bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Category Items Editor */}
      {activeCategory && (
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8C9C1] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8C9C1]/60 pb-3">
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#1E1419]">
                {activeCategory.name} — Portfolio Items ({activeCategory.items.length})
              </h4>
              <p className="text-[11px] text-[#5C4952]">
                Each item displays its artwork image and title cleanly in the About page gallery.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleAddItem(activeCategory.id)}
              className="px-3.5 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Portfolio Item</span>
            </button>
          </div>

          {activeCategory.items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeCategory.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#FAF5F0]/55 border border-[#E8C9C1] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#7A6F6B] tabular-nums">
                      Item #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveItem(activeCategory.id, idx, -1)}
                        aria-label={`Move ${item.title} up`}
                        className="p-1.5 rounded-lg bg-white border border-[#E8C9C1] text-[#5C4952] hover:text-[#1E1419] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeCategory.items.length - 1}
                        onClick={() => handleMoveItem(activeCategory.id, idx, 1)}
                        aria-label={`Move ${item.title} down`}
                        className="p-1.5 rounded-lg bg-white border border-[#E8C9C1] text-[#5C4952] hover:text-[#1E1419] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(activeCategory.id, item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E8C9C1] text-[#8B6F7A] hover:text-red-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1E1419] mb-1">
                      Artwork Title
                    </label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        handleUpdateItem(activeCategory.id, item.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Enter artwork title"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E8C9C1] rounded-xl text-[#1E1419]"
                    />
                  </div>

                  <ImageUploadField
                    label="Artwork Image"
                    value={item.imageUrl}
                    onChange={(url) =>
                      handleUpdateItem(activeCategory.id, item.id, { imageUrl: url })
                    }
                    getToken={getToken}
                    folder="portfolio"
                    aspectClass="aspect-4/3"
                    allowClear
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center rounded-2xl bg-[#FAF5F0]/50 border border-dashed border-[#E8C9C1]">
              <p className="text-xs font-medium text-[#7A6F6B] mb-3">
                No portfolio items inside {activeCategory.name} yet.
              </p>
              <button
                type="button"
                onClick={() => handleAddItem(activeCategory.id)}
                className="px-4 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Artwork</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
