import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Hero } from './components/Hero';
import { HomeMap } from './components/HomeMap';
import { HomeKiosks } from './components/HomeKiosks';
import { HomeBeaches } from './components/HomeBeaches';
import { HomeAgenda } from './components/HomeAgenda';
import { HomeCommunity } from './components/HomeCommunity';
import { HomeCity } from './components/HomeCity';
import { HomeMerchantBand } from './components/HomeMerchantBand';
import { Footer } from './components/Footer';
import { MobileFloatingBar } from './components/MobileFloatingBar';
import { ConfigNotice } from './components/ConfigNotice';
import type { ReportTargetInfo } from './components/ReportDialog';
import { useAuth } from './context/AuthContext';
import { useData } from './context/DataContext';
import { goTo, parseHash, useRoute } from './lib/router';
import type { KioskMerchant, PlanCode } from './types';

const MerchantModal = lazy(() => import('./components/MerchantModal').then((m) => ({ default: m.MerchantModal })));
const UserExperienceModal = lazy(() => import('./components/UserExperienceModal').then((m) => ({ default: m.UserExperienceModal })));
const AuthModal = lazy(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })));
const ReviewModal = lazy(() => import('./components/ReviewModal').then((m) => ({ default: m.ReviewModal })));
const MyBusinessModal = lazy(() => import('./components/MyBusinessModal').then((m) => ({ default: m.MyBusinessModal })));
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const ReportDialog = lazy(() => import('./components/ReportDialog').then((m) => ({ default: m.ReportDialog })));
const SaquaremaChurchSection = lazy(() => import('./components/SaquaremaChurchSection').then((m) => ({ default: m.SaquaremaChurchSection })));
const BeachRadar = lazy(() => import('./components/BeachRadar').then((m) => ({ default: m.BeachRadar })));
const InteractiveFinder = lazy(() => import('./components/InteractiveFinder').then((m) => ({ default: m.InteractiveFinder })));
const KioskMarketplace = lazy(() => import('./components/KioskMarketplace').then((m) => ({ default: m.KioskMarketplace })));
const SurfCapitalWsl = lazy(() => import('./components/SurfCapitalWsl').then((m) => ({ default: m.SurfCapitalWsl })));
const MerchantConversion = lazy(() => import('./components/MerchantConversion').then((m) => ({ default: m.MerchantConversion })));
const SocialProofAndFaq = lazy(() => import('./components/SocialProofAndFaq').then((m) => ({ default: m.SocialProofAndFaq })));
const Community = lazy(() => import('./components/Community').then((m) => ({ default: m.Community })));

export default function App() {
  const [isMerchantModalOpen, setIsMerchantModalOpen] = useState<boolean>(false);
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<PlanCode>('pago');
  const [reviewTarget, setReviewTarget] = useState<KioskMerchant | null>(null);
  const [editBusinessId, setEditBusinessId] = useState<string | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [reportTarget, setReportTarget] = useState<ReportTargetInfo | null>(null);
  const { requireAuth, modal: authModal } = useAuth();
  const { refreshMerchants } = useData();
  const [isUserPreviewModalOpen, setIsUserPreviewModalOpen] = useState<boolean>(false);
  const [selectedRadarBeachId, setSelectedRadarBeachId] = useState<string>('itauna');
  const [filteredMarketplaceBeach, setFilteredMarketplaceBeach] = useState<string | undefined>(undefined);
  const route = useRoute();

  useEffect(() => {
    const { anchor } = parseHash();
    if (anchor) {
      requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }));
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [route]);

  const handleOpenMerchantModal = (planCode: PlanCode = 'pago') => {
    requireAuth(
      () => {
        setSelectedPlanForModal(planCode);
        setIsMerchantModalOpen(true);
      },
      { view: 'cadastro', tipo: 'comerciante' }
    );
  };

  const handleOpenAppPreview = () => {
    requireAuth(() => setIsUserPreviewModalOpen(true), { view: 'cadastro', tipo: 'turista' });
  };

  const handleReview = (merchant: KioskMerchant) => {
    requireAuth(() => setReviewTarget(merchant), { view: 'login' });
  };

  const handleReportMerchant = (merchant: KioskMerchant) => {
    requireAuth(() => setReportTarget({ tipo: 'estabelecimento', id: merchant.id, titulo: merchant.name }), { view: 'login' });
  };

  const handleSelectBeachFromHero = (beachId: string) => {
    setSelectedRadarBeachId(beachId);
    goTo('mar');
  };

  const handleFilterMarketplaceByBeach = (beachName: string) => {
    setFilteredMarketplaceBeach(beachName || undefined);
    goTo('quiosques');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <ConfigNotice />

      <AnnouncementBar onOpenMerchantModal={() => handleOpenMerchantModal('pago')} />

      <Navbar
        onOpenMerchantModal={() => handleOpenMerchantModal('pago')}
        onOpenAppPreview={handleOpenAppPreview}
        onEditBusiness={setEditBusinessId}
        onOpenAdmin={() => setIsAdminOpen(true)}
      />

      <main key={route} className="flex-1 page-enter">
        <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
        {route === 'inicio' && (
          <>
            <Hero />
            <HomeMap />
            <HomeKiosks />
            <HomeBeaches onSelectBeach={handleSelectBeachFromHero} />
            <HomeAgenda />
            <HomeCommunity />
            <HomeCity />
            <Suspense fallback={null}>
              <SocialProofAndFaq />
            </Suspense>
            <HomeMerchantBand onOpenMerchantModal={() => handleOpenMerchantModal('pago')} />
          </>
        )}

        {route === 'mar' && (
          <>
            <BeachRadar
              selectedBeachId={selectedRadarBeachId}
              onFilterMarketplaceByBeach={handleFilterMarketplaceByBeach}
            />
            <InteractiveFinder onSeeBeachPlaces={handleFilterMarketplaceByBeach} />
          </>
        )}

        {route === 'quiosques' && (
          <KioskMarketplace
            onOpenMerchantModal={() => handleOpenMerchantModal('pago')}
            filteredBeach={filteredMarketplaceBeach}
            onClearBeachFilter={() => setFilteredMarketplaceBeach(undefined)}
            onReview={handleReview}
            onReport={handleReportMerchant}
          />
        )}

        {route === 'eventos' && <SurfCapitalWsl onOpenAppPreview={handleOpenAppPreview} />}

        {route === 'comunidade' && <Community onReport={setReportTarget} />}

        {route === 'historia' && <SaquaremaChurchSection onSelectBeach={handleSelectBeachFromHero} />}

        {route === 'comerciantes' && <MerchantConversion onOpenMerchantModal={handleOpenMerchantModal} />}
        </Suspense>
      </main>

      <Footer
        onOpenMerchantModal={() => handleOpenMerchantModal('pago')}
        onOpenAppPreview={handleOpenAppPreview}
      />

      <MobileFloatingBar onOpenMerchantModal={() => handleOpenMerchantModal('pago')} />

      <Suspense fallback={null}>
        {isMerchantModalOpen && (
          <MerchantModal
            isOpen
            onClose={() => setIsMerchantModalOpen(false)}
            onComplete={(id) => {
              setIsMerchantModalOpen(false);
              setEditBusinessId(id);
            }}
            defaultPlan={selectedPlanForModal}
          />
        )}
        {isUserPreviewModalOpen && <UserExperienceModal isOpen onClose={() => setIsUserPreviewModalOpen(false)} />}
        {reviewTarget && <ReviewModal merchant={reviewTarget} onClose={() => setReviewTarget(null)} onSaved={() => void refreshMerchants()} />}
        {editBusinessId && (
          <MyBusinessModal businessId={editBusinessId} onClose={() => setEditBusinessId(null)} onSaved={() => void refreshMerchants()} />
        )}
        {isAdminOpen && <AdminPanel open onClose={() => setIsAdminOpen(false)} onChanged={() => void refreshMerchants()} />}
        {reportTarget && <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />}
        {authModal.open && <AuthModal />}
      </Suspense>
    </div>
  );
}

