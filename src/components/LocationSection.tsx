import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { BUSINESS } from '../config/business';

interface LocationSectionProps {
  onOpenBooking: () => void;
}

type MapMode = 'roadmap' | 'satellite';

function MapToolbarView({
  mapType,
  onMapTypeChange,
  hasInteractiveMap,
  onRecenter,
}: {
  mapType: MapMode;
  onMapTypeChange: (mode: MapMode) => void;
  hasInteractiveMap: boolean;
  onRecenter?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
      <div
        role="group"
        aria-label="Map view mode"
        className="inline-flex rounded-[10px] bg-[#E2E8F0]/75 p-1"
      >
        <button
          type="button"
          onClick={() => onMapTypeChange('roadmap')}
          aria-pressed={mapType === 'roadmap'}
          disabled={!hasInteractiveMap}
          className={`min-h-[44px] sm:min-h-[38px] rounded-[8px] px-3.5 sm:px-3 text-[13px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed ${
            mapType === 'roadmap'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Street Map
        </button>
        <button
          type="button"
          onClick={() => onMapTypeChange('satellite')}
          aria-pressed={mapType === 'satellite'}
          disabled={!hasInteractiveMap}
          className={`min-h-[44px] sm:min-h-[38px] rounded-[8px] px-3.5 sm:px-3 text-[13px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed ${
            mapType === 'satellite'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Satellite
        </button>
      </div>

      {hasInteractiveMap && onRecenter && (
        <button
          type="button"
          onClick={onRecenter}
          className="inline-flex min-h-[44px] sm:min-h-[40px] items-center rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-semibold text-[#0F172A] hover:border-[#1B3B6F] hover:text-[#1B3B6F] active:scale-[0.97] transition-all cursor-pointer"
        >
          Recenter
        </button>
      )}
    </div>
  );
}

function InteractiveMapToolbar({
  mapType,
  onMapTypeChange,
}: {
  mapType: MapMode;
  onMapTypeChange: (mode: MapMode) => void;
}) {
  const map = useMap();

  const handleRecenter = () => {
    if (!map) return;
    map.panTo(BUSINESS.coordinates);
    map.setZoom(BUSINESS.defaultMapZoom);
  };

  return (
    <MapToolbarView
      mapType={mapType}
      onMapTypeChange={onMapTypeChange}
      hasInteractiveMap
      onRecenter={handleRecenter}
    />
  );
}

function OfficeMarkerWithInfoWindow() {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);

  // Collapsed by default on mobile (< 640px), open on desktop (>= 640px)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 640) {
      setInfoOpen(true);
    }
  }, []);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={BUSINESS.coordinates}
        onClick={() => setInfoOpen((prev) => !prev)}
        title={BUSINESS.name}
      >
        <Pin
          background={BUSINESS.accent.primary}
          borderColor="#0B0F15"
          glyphColor={BUSINESS.accent.darkAccent}
          scale={1.15}
        />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#0F172A]">
            <p className="font-[var(--font-display)] text-[14px] font-bold">
              {BUSINESS.name}
            </p>
            <p className="mt-0.5 text-[12px] text-[#334155]">
              {BUSINESS.addressCityState}
            </p>
            <p className="mt-1 text-[12px] text-[#64748B]">
              In-person office visits by appointment. Day and evening slots available.
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function LocationSection({ onOpenBooking }: LocationSectionProps) {
  const mapsApiKey = (import.meta.env?.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  const [mapType, setMapType] = useState<MapMode>('roadmap');
  const [copied, setCopied] = useState(false);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldLoadMap(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const directionsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    BUSINESS.directionsQuery
  )}`;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(BUSINESS.addressFull);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <section ref={sectionRef} id="location" className="bg-white py-16 md:py-24 border-t border-[#E2E8F0]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 xl:px-8">
        <div className="max-w-[640px] mb-8 md:mb-10">
          <p className="text-[13px] font-semibold text-[#1B3B6F]">
            Service Area &amp; Appointments
          </p>
          <h2 className="mt-2 font-[var(--font-display)] text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.15] text-[#0F172A]">
            Serving clients across Northeast Indiana.
          </h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-[#334155]">
            Office consultations are scheduled by appointment only so every client receives private, uninterrupted time. Directions and suite details are shared directly when you book.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left (8 cols): Interactive Google Map with Docked Top Toolbar */}
          <div className="lg:col-span-8 rounded-[12px] border border-[#E2E8F0] bg-white overflow-hidden flex flex-col">
            {mapsApiKey && shouldLoadMap ? (
              <APIProvider
                apiKey={mapsApiKey}
                libraries={['marker']}
                language="en"
                region="US"
              >
                <InteractiveMapToolbar
                  mapType={mapType}
                  onMapTypeChange={setMapType}
                />
                <div className="relative h-[340px] sm:h-[420px] lg:h-[460px] w-full">
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    renderingType="RASTER"
                    defaultCenter={BUSINESS.coordinates}
                    defaultZoom={BUSINESS.defaultMapZoom}
                    mapTypeId={mapType}
                    gestureHandling="cooperative"
                    mapTypeControl={false}
                    streetViewControl={false}
                    fullscreenControl={false}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <OfficeMarkerWithInfoWindow />
                  </GoogleMap>
                </div>
              </APIProvider>
            ) : mapsApiKey ? (
              <>
                <MapToolbarView
                  mapType={mapType}
                  onMapTypeChange={setMapType}
                  hasInteractiveMap={false}
                />
                <div className="h-[340px] sm:h-[420px] lg:h-[460px] w-full bg-[#F8FAFC] flex items-center justify-center text-[14px] text-[#64748B]">
                  Loading interactive map…
                </div>
              </>
            ) : (
              <>
                <MapToolbarView
                  mapType={mapType}
                  onMapTypeChange={setMapType}
                  hasInteractiveMap={false}
                />
                <div className="flex flex-1 min-h-[320px] flex-col items-center justify-center bg-[#F8FAFC] p-8 text-center">
                  <h3 className="font-[var(--font-display)] text-[19px] font-bold text-[#0F172A]">
                    {BUSINESS.name}
                  </h3>
                  <p className="mt-1.5 text-[14px] text-[#334155] max-w-[38ch]">
                    {BUSINESS.addressStreet}, {BUSINESS.addressCityState}
                  </p>
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-[#1B3B6F] px-5 text-[14px] font-semibold text-white hover:bg-[#142D56] transition-colors"
                  >
                    <span>Get Directions on Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                </div>
              </>
            )}
          </div>

          {/* Right (4 cols): Office Details Card */}
          <div className="lg:col-span-4 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 flex flex-col justify-between">
            <div className="space-y-5">
              <div>
                <p className="text-[12px] font-semibold text-[#64748B]">
                  Office &amp; Service Area
                </p>
                <h3 className="mt-1 font-[var(--font-display)] text-[19px] font-bold text-[#0F172A]">
                  {BUSINESS.name}
                </h3>
                <div className="mt-2 text-[15px] text-[#334155] leading-relaxed space-y-0.5">
                  <p>{BUSINESS.addressStreet}</p>
                  <p>{BUSINESS.addressCityState}</p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="mt-3.5 inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-semibold text-[#0F172A] hover:border-[#1B3B6F] hover:text-[#1B3B6F] active:scale-[0.97] transition-all cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#15803D]" strokeWidth={2.25} />
                      <span className="text-[#15803D]">Address Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" strokeWidth={1.75} />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>
              </div>

              <div className="border-t border-[#E2E8F0] pt-4 divide-y divide-[#E2E8F0] text-[14px]">
                <a
                  href={BUSINESS.phonePrimaryHref}
                  className="flex min-h-[44px] items-center justify-between gap-2 py-2 group"
                >
                  <span className="text-[#64748B]">Primary</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums group-hover:text-[#1B3B6F]">
                    {BUSINESS.phonePrimary}
                  </span>
                </a>
                <a
                  href={BUSINESS.phoneSecondaryHref}
                  className="flex min-h-[44px] items-center justify-between gap-2 py-2 group"
                >
                  <span className="text-[#64748B]">Secondary</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums group-hover:text-[#1B3B6F]">
                    {BUSINESS.phoneSecondary}
                  </span>
                </a>
                <div className="py-2.5">
                  <p className="text-[12px] text-[#64748B]">Hours</p>
                  <p className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
                    {BUSINESS.hoursSummary}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#334155]">
                    {BUSINESS.appointmentsNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E2E8F0] space-y-2.5">
              <a
                href={directionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] w-full items-center justify-center rounded-[10px] bg-[#1B3B6F] px-4 text-[15px] font-semibold text-white hover:bg-[#142D56] active:scale-[0.98] transition-all"
              >
                Get Driving Directions
              </a>

              <button
                type="button"
                onClick={onOpenBooking}
                className="flex min-h-[46px] w-full items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-4 text-[14px] font-semibold text-[#0F172A] hover:border-[#1B3B6F] hover:text-[#1B3B6F] active:scale-[0.98] transition-all cursor-pointer"
              >
                Schedule Online
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
