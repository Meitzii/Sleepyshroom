import React from 'react';
import {
  X,
  Sparkles,
  Monitor,
  Smartphone,
  Tablet,
  MessageCircle,
  Heart,
  FileText,
  User,
  ShieldCheck,
  BookOpen,
  Palette,
  Brush,
  Clock,
  Scale,
  Globe,
  Download,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { CheumeitziiLogoIcon } from './common/Icons.tsx';
import { DIGITAL_STATIONERY_COLLECTION_SLUG } from '../data/stationeryCatalog.ts';
import { SUPPORTED_CURRENCIES } from '../utils/currency.ts';

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({ isOpen, onClose }) => {
  const { navigateTo, user, currency, setCurrency } = useShop();

  if (!isOpen) return null;

  const handleNav = (view: string, param: string | null = null) => {
    navigateTo(view, param);
    onClose();
  };

  const isAdmin =
    Boolean(user) &&
    (user?.role === 'admin' ||
      user?.isAdmin ||
      user?.email.toLowerCase() === 'shop.sleepyshroom@gmail.com' ||
      user?.email.toLowerCase() === 'angelmusniosida376@gmail.com');

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#26201F]/35 backdrop-blur-xs transition-opacity duration-300"
      />

      {/* Drawer Container */}
      <div className="relative w-full max-w-xs bg-[#FFFDFB] h-full shadow-2xl flex flex-col z-10 border-r border-[#EAE1DA]">
        {/* Drawer Header */}
        <div className="p-5 flex items-center justify-between border-b border-[#EAE1DA] bg-[#FAF5F0]">
          <div className="flex items-center gap-3">
            <CheumeitziiLogoIcon size={34} />
            <div>
              <h2 className="font-section-serif italic font-semibold text-2xl text-[#26201F] leading-none">
                Cheumeitzii
              </h2>
              <p className="text-[11px] font-semibold text-[#7A6F6B] mt-1">
                Art Studio · Mei ♡
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-2 text-[#26201F] hover:bg-[#FDF1EE] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#A64B3C]" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('about')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Heart className="w-4 h-4 text-[#777777]" />
            <span>About Cheumeitzii</span>
          </button>

          {/* Shop Section */}
          <div className="pt-4 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Digital Shop
          </div>

          <button
            type="button"
            onClick={() => handleNav('collections')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#777777]" />
            <span>Wallpaper Collections</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('collections', DIGITAL_STATIONERY_COLLECTION_SLUG)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#777777]" />
            <span>Digital Stationery</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('collections', 'device=desktop')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Monitor className="w-4 h-4 text-[#777777]" />
            <span>Desktop Wallpapers</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('collections', 'device=mobile')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-[#777777]" />
            <span>Mobile Wallpapers</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('collections', 'device=tablet')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Tablet className="w-4 h-4 text-[#777777]" />
            <span>Tablet Wallpapers</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('collections', 'free=true')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#A64B3C] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#A64B3C]" />
            <span>Freebies</span>
          </button>

          {/* Commissions Section */}
          <div className="pt-4 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Commissions
          </div>

          <button
            type="button"
            onClick={() => handleNav('commissions')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Brush className="w-4 h-4 text-[#A64B3C]" />
            <span>Commission Menu</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('commissions', 'queue')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Clock className="w-4 h-4 text-[#777777]" />
            <span>Commission Queue</span>
          </button>

          {/* Policies & Support */}
          <div className="pt-4 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Policies &amp; Support
          </div>

          <p className="px-3 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A64B3C]">
            Digital Shop Policies
          </p>

          <button
            type="button"
            onClick={() => handleNav('policy', 'refund')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#A64B3C]" />
            <span>Return &amp; Refund Policy</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('policy', 'digital-shop-terms')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#777777]" />
            <span>Digital Shop Terms &amp; Conditions</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('policy', 'privacy-policy')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#777777]" />
            <span>Privacy Policy</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('contact')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-[#777777]" />
            <span>Contact / Support</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('faq')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#777777]" />
            <span>FAQ &amp; Help Center</span>
          </button>

          <p className="px-3 pt-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A64B3C]">
            Commission Policies
          </p>

          <button
            type="button"
            onClick={() => handleNav('policy', 'commission-terms')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <Scale className="w-4 h-4 text-[#A64B3C]" />
            <span>Commission Terms of Service</span>
          </button>

          <div className="pt-4 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            My Account
          </div>

          <button
            type="button"
            onClick={() => handleNav('account')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#292929] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
          >
            <User className="w-4 h-4 text-[#777777]" />
            <span>{user ? `Account (${user.name})` : 'Sign In / Account'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('confirmation', '')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#B04E45] hover:bg-[#FDF1EE] transition-colors text-left cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#B04E45]" />
            <span>Find My Downloads &amp; Order</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#A64B3C] hover:bg-neutral-100 transition-colors text-left cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#A64B3C]" />
              <span>Admin Dashboard</span>
            </button>
          )}

          {/* Currency Preference */}
          <div className="pt-4 px-3 pb-2 space-y-1.5">
            <label
              htmlFor="drawer-currency-select"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#777777]"
            >
              <Globe className="w-3.5 h-3.5 text-[#A64B3C]" />
              <span>Currency</span>
            </label>
            <select
              id="drawer-currency-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-[#26201F] bg-[#FAF5F0] border border-[#EAE1DA] focus:outline-none focus:ring-2 focus:ring-[#B04E45]/30 cursor-pointer"
            >
              {SUPPORTED_CURRENCIES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.code} ({opt.symbol}) — {opt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-[#EAE1DA] bg-[#FAF5F0] text-center">
          <p className="font-signature text-base text-[#B04E45]">
            Crafted with coziness by Mei ♡
          </p>
          <p className="text-[10px] text-[#7A6F6B] mt-0.5">
            © 2026 Cheumeitzii · Mei.tzii Studio
          </p>
        </div>
      </div>
    </div>
  );
};
