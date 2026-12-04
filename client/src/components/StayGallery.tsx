import { useEffect, useMemo, useState } from 'react';
import { Expand, X } from 'lucide-react';
import { StayArtwork, type StayArtworkScene } from '../assets/StayArtwork';
import type { Property } from '../types/stay';
import {
  getPropertyPhotoUrl,
  getRegionalCompanionPhotoUrl,
} from '../utils/propertyMedia';
import { StayPhoto } from './StayPhoto';

interface StayGalleryProps {
  property: Property;
}

interface GalleryFrame {
  id: string;
  title: string;
  caption: string;
  kind: 'photo' | 'artwork';
  photoUrl?: string;
  cropClassName?: string;
  artworkScene?: StayArtworkScene;
}

export function StayGallery({ property }: StayGalleryProps) {
  const primaryPhoto = getPropertyPhotoUrl(property);
  const companionPhoto = getRegionalCompanionPhotoUrl(property);

  const frames: GalleryFrame[] = useMemo(
    () => [
      {
        id: 'exterior',
        title: 'Architectural Facade',
        caption: `Illustrative architectural study for ${property.title} (${property.neighborhood}, ${property.city})`,
        kind: 'photo',
        photoUrl: primaryPhoto,
        artworkScene: 'exterior',
      },
      {
        id: 'materials',
        title: 'Materials & Light',
        caption: 'Focused crop highlighting regional timber, stone, and daylight texture',
        kind: 'photo',
        photoUrl: primaryPhoto,
        cropClassName: 'object-[24%_38%] scale-125',
        artworkScene: 'courtyard',
      },
      {
        id: 'bath',
        title: 'Bath & Stone Craft',
        caption: 'Illustrative Indian boutique stone & brass bathroom sanctuary',
        kind: 'photo',
        photoUrl: '/images/stays/scene-bath-courtyard.jpg',
        artworkScene: 'interior',
      },
      {
        id: 'region',
        title: `${property.city} Atmosphere`,
        caption: `Illustrative regional hospitality study in ${property.city}`,
        kind: 'photo',
        photoUrl: companionPhoto ?? primaryPhoto,
        artworkScene: 'veranda',
      },
      {
        id: 'elevation',
        title: 'Architectural Plate',
        caption: `Handcrafted SVG elevation study for ${property.title}`,
        kind: 'artwork',
        artworkScene: 'setting',
      },
    ],
    [property, primaryPhoto, companionPhoto]
  );

  const [activeId, setActiveId] = useState<string>('exterior');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const activeFrame =
    frames.find((frame) => frame.id === activeId) ?? frames[0];

  useEffect(() => {
    setActiveId('exterior');
    setLightboxOpen(false);
  }, [property.slug]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  return (
    <div className="space-y-2.5">
      {/* Desktop 5-Panel Editorial Gallery */}
      <div className="grid gap-2 overflow-hidden rounded-[18px] border border-sand bg-ivory-soft shadow-card md:grid-cols-12">
        <div className="group relative aspect-[16/10] w-full overflow-hidden md:col-span-7 md:aspect-auto md:h-[380px]">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={`Enlarge ${activeFrame.title} for ${property.title}`}
            className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
          >
            {activeFrame.kind === 'photo' && activeFrame.photoUrl ? (
              <StayPhoto
                src={activeFrame.photoUrl}
                artworkVariant={property.artworkVariant}
                alt={`${property.title} — ${activeFrame.title}`}
                loading="eager"
                className="h-full w-full"
                imgClassName={`transition-transform duration-500 group-hover:scale-[1.02] ${
                  activeFrame.cropClassName ?? ''
                }`}
              />
            ) : (
              <StayArtwork
                variant={property.artworkVariant}
                scene={activeFrame.artworkScene ?? 'exterior'}
                label={`${property.title} — ${activeFrame.title}`}
                className="h-full w-full transition-transform duration-500 group-hover:scale-[1.02]"
              />
            )}
          </button>

          <span className="pointer-events-none absolute bottom-3.5 left-3.5 rounded-full border border-sand/90 bg-ivory/95 px-3 py-1 text-[11px] font-semibold text-charcoal shadow-sm backdrop-blur-sm">
            {activeFrame.title} · {property.city}
          </span>

          <div className="absolute bottom-3.5 right-3.5 flex items-center gap-2">
            {activeFrame.id !== 'exterior' && (
              <button
                type="button"
                onClick={() => setActiveId('exterior')}
                className="rounded-full border border-sand/90 bg-ivory/95 px-3 py-1 text-[11px] font-medium text-charcoal shadow-sm backdrop-blur-sm transition-colors hover:border-terracotta hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
              >
                Main view
              </button>
            )}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Open larger gallery view"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand/90 bg-ivory/95 px-3 py-1 text-[11px] font-medium text-charcoal shadow-sm backdrop-blur-sm transition-colors hover:border-terracotta hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              <Expand className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Enlarge</span>
            </button>
          </div>
        </div>

        <div className="hidden grid-cols-2 gap-2 md:col-span-5 md:grid md:h-[380px]">
          {frames.slice(1).map((frame) => {
            const isActive = activeFrame.id === frame.id;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() =>
                  setActiveId((prev) =>
                    prev === frame.id ? 'exterior' : frame.id
                  )
                }
                aria-pressed={isActive}
                aria-label={`Select ${frame.title} view`}
                className={`group relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta ${
                  isActive ? 'ring-2 ring-inset ring-terracotta' : ''
                }`}
              >
                {frame.kind === 'photo' && frame.photoUrl ? (
                  <StayPhoto
                    src={frame.photoUrl}
                    artworkVariant={property.artworkVariant}
                    alt={`${property.title} — ${frame.title}`}
                    className="h-full w-full"
                    imgClassName={`transition-transform duration-300 group-hover:scale-[1.04] ${
                      frame.cropClassName ?? ''
                    }`}
                  />
                ) : (
                  <StayArtwork
                    variant={property.artworkVariant}
                    scene={frame.artworkScene ?? 'setting'}
                    label={`${property.title} — ${frame.title}`}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                )}
                <span className="pointer-events-none absolute bottom-2 left-2 rounded-full border border-sand/90 bg-ivory/95 px-2.5 py-0.5 text-[10px] font-semibold text-charcoal shadow-sm backdrop-blur-sm">
                  {frame.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile View Switcher Pills */}
      <div className="flex flex-wrap items-center gap-2 md:hidden">
        {frames.map((frame) => {
          const active = activeFrame.id === frame.id;
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => setActiveId(frame.id)}
              aria-pressed={active}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                active
                  ? 'bg-charcoal text-ivory'
                  : 'border border-sand bg-ivory-soft text-charcoal-soft'
              }`}
            >
              {frame.title}
            </button>
          );
        })}
      </div>

      {/* Honest Illustrative Photography Disclosure */}
      <p className="text-[11px] text-charcoal-muted">
        Illustrative regional hospitality photography and architectural studies for this demonstration catalogue listing.
      </p>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${property.title} — ${activeFrame.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-[18px] border border-sand bg-ivory p-3 shadow-2xl sm:p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-dark">
                  {property.title}
                </p>
                <p className="text-sm font-semibold text-charcoal">
                  {activeFrame.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close enlarged gallery view"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-ivory-soft text-charcoal transition-colors hover:border-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-sand bg-ivory-muted">
              {activeFrame.kind === 'photo' && activeFrame.photoUrl ? (
                <StayPhoto
                  src={activeFrame.photoUrl}
                  artworkVariant={property.artworkVariant}
                  alt={activeFrame.caption}
                  loading="eager"
                  className="h-full w-full"
                />
              ) : (
                <StayArtwork
                  variant={property.artworkVariant}
                  scene={activeFrame.artworkScene ?? 'exterior'}
                  label={activeFrame.caption}
                  className="h-full w-full"
                />
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-xs text-charcoal-muted">{activeFrame.caption}</p>
              <div className="flex flex-wrap gap-1.5">
                {frames.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setActiveId(frame.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      frame.id === activeFrame.id
                        ? 'bg-charcoal text-ivory'
                        : 'border border-sand bg-ivory-soft text-charcoal-soft hover:border-charcoal'
                    }`}
                  >
                    {frame.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
