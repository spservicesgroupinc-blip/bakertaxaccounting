import { useEffect, useState } from 'react';
import { AboutServicesSection } from './components/AboutServicesSection';
import { BookingModal } from './components/BookingModal';
import { BookingSection } from './components/BookingSection';
import { ContactSection } from './components/ContactSection';
import { DirectContactStrip } from './components/DirectContactStrip';
import { HeroCarousel } from './components/HeroCarousel';
import { LegalSheet } from './components/LegalSheet';
import { LocationSection } from './components/LocationSection';
import { LegalDocType, SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import {
  BookedBlock,
  ConfirmedAppointment,
  loadLocalBookedSlots,
  saveLocalBookedSlot,
} from './utils/scheduling';

export default function App() {
  const [bookedBlocks, setBookedBlocks] = useState<BookedBlock[]>(() =>
    loadLocalBookedSlots()
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | undefined>(
    undefined
  );
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const handleOpenBooking = (serviceId?: string) => {
    if (serviceId) {
      setSelectedServiceId(serviceId);
    }
    setIsBookingModalOpen(true);
  };

  const handleBookingConfirmed = (
    _appointment: ConfirmedAppointment,
    block: BookedBlock
  ) => {
    const updated = saveLocalBookedSlot(block);
    setBookedBlocks(updated);
  };

  const hasParallaxOverlay =
    isDrawerOpen || isBookingModalOpen || activeLegalDoc !== null;

  return (
    <div className="min-h-screen bg-[#0B0F15]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Context-preserving parallax container when drawer or bottom sheet opens */}
      <div
        className={`min-h-screen bg-[#F8FAFC] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] origin-top ${
          hasParallaxOverlay
            ? 'scale-[0.955] rounded-2xl overflow-hidden will-change-transform'
            : ''
        }`}
      >
        <SiteHeader
          onOpenBooking={handleOpenBooking}
          isDrawerOpen={isDrawerOpen}
          onDrawerOpenChange={setIsDrawerOpen}
        />

        <main>
          <HeroCarousel
            onOpenBooking={() => handleOpenBooking()}
            paused={hasParallaxOverlay}
          />
          <DirectContactStrip />
          <AboutServicesSection
            onSelectServiceForBooking={(svcId) => handleOpenBooking(svcId)}
          />
          <BookingSection
            selectedServiceId={selectedServiceId}
            bookedBlocks={bookedBlocks}
            onBookingConfirmed={handleBookingConfirmed}
          />
          <ContactSection />
          <LocationSection onOpenBooking={() => handleOpenBooking()} />
        </main>

        <SiteFooter
          onOpenBooking={() => handleOpenBooking()}
          onOpenLegal={(doc) => setActiveLegalDoc(doc)}
        />
      </div>

      {/* Reusable Booking Bottom Sheet / Modal */}
      <BookingModal
        isOpen={isBookingModalOpen}
        initialServiceId={selectedServiceId}
        bookedBlocks={bookedBlocks}
        onClose={() => setIsBookingModalOpen(false)}
        onBookingConfirmed={handleBookingConfirmed}
      />

      {/* Contextual Legal Bottom Sheet */}
      <LegalSheet
        activeDoc={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
      />
    </div>
  );
}
