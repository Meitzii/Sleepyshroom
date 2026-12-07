import React, { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ShopProvider, useShop } from './context/ShopContext.tsx';
import { Header } from './components/Header.tsx';
import { MobileNavDrawer } from './components/MobileNavDrawer.tsx';
import { CartDrawer } from './components/cart/CartDrawer.tsx';
import { HeroSection } from './components/home/HeroSection.tsx';
import {
  FeaturedArtworkSection,
  FeaturedShopProductsSection,
  CommissionsPreviewSection,
  LatestAnnouncementsSection,
} from './components/home/CheumeitziiHomeSections.tsx';
import { BrandIntroSection } from './components/home/BrandIntroSection.tsx';
import { LiveActivityToast } from './components/common/LiveActivityToast.tsx';
import { CheumeitziiLogoIcon } from './components/common/Icons.tsx';
import { ScrollReveal } from './components/common/ScrollReveal.tsx';
import { SeoManager } from './components/common/SeoManager.tsx';
import { Footer } from './components/Footer.tsx';

// Page components
import { ExplorePage } from './pages/ExplorePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { CommissionsPage } from './pages/CommissionsPage.tsx';
import { DigitalShopTermsPage } from './pages/DigitalShopTermsPage.tsx';
import { CommissionTermsPage } from './pages/CommissionTermsPage.tsx';
import { CollectionsPage } from './pages/CollectionsPage.tsx';
import { CollectionPage } from './pages/CollectionPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { CustomerAccountPage } from './pages/CustomerAccountPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { AboutMePage } from './pages/AboutMePage.tsx';
import { ReturnPolicyPage } from './pages/ReturnPolicyPage.tsx';
import { FaqPage } from './pages/FaqPage.tsx';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage.tsx';
import { TermsOfServicePage } from './pages/TermsOfServicePage.tsx';
import { UnsubscribePage } from './pages/UnsubscribePage.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';

const MainLayout: React.FC = () => {
  const { activeView, viewParam, settings, loading } = useShop();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FFFDFB] text-[#26201F] space-y-3">
        <div className="p-3 rounded-3xl bg-[#FDF1EE] border border-[#EAE1DA] animate-pulse">
          <CheumeitziiLogoIcon size={44} />
        </div>
        <p className="font-section-serif italic text-xl text-[#26201F]">
          Opening Cheumeitzii studio...
        </p>
        <p className="font-signature text-base text-[#B04E45]">
          Mei ♡
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDFB] text-[#26201F] selection:bg-[#FDF1EE] selection:text-[#26201F]">
      <SeoManager />

      <Header onOpenMenu={() => setMobileMenuOpen(true)} />

      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <CartDrawer />

      <main className="flex-1">
        {activeView === 'home' && (
          <>
            {settings?.showHero !== false && (
              <ScrollReveal direction="up" distance={12} durationMs={550} initialVisible={true}>
                <HeroSection />
              </ScrollReveal>
            )}
            <ScrollReveal direction="up" distance={18} durationMs={600} threshold={0.08}>
              <FeaturedArtworkSection />
            </ScrollReveal>
            <ScrollReveal direction="up" distance={18} durationMs={600} threshold={0.08}>
              <FeaturedShopProductsSection />
            </ScrollReveal>
            <ScrollReveal direction="up" distance={18} durationMs={600} threshold={0.08}>
              <CommissionsPreviewSection />
            </ScrollReveal>
            <ScrollReveal direction="up" distance={18} durationMs={600} threshold={0.08}>
              <LatestAnnouncementsSection />
            </ScrollReveal>
            {settings?.showBrandIntro !== false && (
              <ScrollReveal direction="up" distance={18} durationMs={600} threshold={0.08}>
                <BrandIntroSection />
              </ScrollReveal>
            )}
          </>
        )}

        {activeView === 'explore' && <ExplorePage />}

        {activeView === 'shop' && <ShopPage />}

        {activeView === 'commissions' && <CommissionsPage />}

        {activeView === 'digital-shop-terms' && <DigitalShopTermsPage />}

        {activeView === 'commission-terms' && <CommissionTermsPage />}

        {activeView === 'collections' && (
          viewParam && !viewParam.includes('=')
            ? <CollectionPage slug={viewParam} />
            : <CollectionsPage />
        )}

        {activeView === 'product' && (
          <ProductDetailPage slug={viewParam || ''} />
        )}

        {activeView === 'checkout' && <CheckoutPage />}

        {activeView === 'confirmation' && (
          <OrderConfirmationPage token={viewParam || ''} />
        )}

        {activeView === 'account' && <CustomerAccountPage />}

        {activeView === 'contact' && <ContactPage />}

        {activeView === 'about' && <AboutMePage />}

        {activeView === 'faq' && <FaqPage />}

        {activeView === 'privacy-policy' && <PrivacyPolicyPage />}

        {activeView === 'terms-of-service' && <TermsOfServicePage />}

        {activeView === 'unsubscribe' && <UnsubscribePage />}

        {activeView === 'policy' && <ReturnPolicyPage />}

        {activeView === 'admin' && <AdminDashboard />}
      </main>

      <LiveActivityToast />

      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ShopProvider>
      <MainLayout />
      <Analytics />
    </ShopProvider>
  );
}
