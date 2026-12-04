import { useState } from 'react';
import { StayArtwork, type StayArtworkScene } from '../assets/StayArtwork';
import type { Property } from '../types/stay';

interface StayGalleryProps {
  property: Property;
}

const GALLERY_SCENES: Array<{
  scene: StayArtworkScene;
  title: string;
}> = [
  { scene: 'exterior', title: 'Architectural Facade' },
  { scene: 'courtyard', title: 'Courtyard & Entry' },
  { scene: 'interior', title: 'Living Sanctuary' },
  { scene: 'veranda', title: 'Sit-Out & Veranda' },
  { scene: 'setting', title: 'Regional Landscape' },
];

export function StayGallery({ property }: StayGalleryProps) {
  const [activeScene, setActiveScene] = useState<StayArtworkScene>('exterior');
  const activeMeta =
    GALLERY_SCENES.find((item) => item.scene === activeScene) ??
    GALLERY_SCENES[0];

  return (
    <div className="space-y-3">
      {/* Desktop 5-Panel Bento Gallery */}
      <div className="grid gap-2 overflow-hidden rounded-3xl border border-sand bg-ivory-soft shadow-card md:grid-cols-12">
        <button
          type="button"
          onClick={() => setActiveScene('exterior')}
          aria-label={`View ${activeMeta.title} for ${property.title}`}
          className="group relative aspect-[16/10] w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta md:col-span-7 md:aspect-auto md:h-[360px]"
        >
          <StayArtwork
            variant={property.artworkVariant}
            scene={activeScene}
            label={`${property.title} — ${activeMeta.title} (${property.city})`}
            className="h-full w-full transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <span className="absolute bottom-3.5 left-3.5 rounded-full border border-sand/80 bg-ivory/95 px-3 py-1 text-[11px] font-semibold text-charcoal">
            {activeMeta.title} · {property.city}
          </span>
        </button>

        <div className="hidden grid-cols-2 gap-2 md:col-span-5 md:grid md:h-[360px]">
          {GALLERY_SCENES.slice(1).map((item) => {
            const isActive = activeScene === item.scene;
            return (
              <button
                key={item.scene}
                type="button"
                onClick={() => setActiveScene(item.scene)}
                aria-pressed={isActive}
                aria-label={`Select ${item.title} preview`}
                className={`group relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta ${
                  isActive ? 'ring-2 ring-inset ring-terracotta' : ''
                }`}
              >
                <StayArtwork
                  variant={property.artworkVariant}
                  scene={item.scene}
                  label={`${property.title} — ${item.title}`}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
                />
                <span className="absolute bottom-2 left-2 rounded-full bg-charcoal/80 px-2.5 py-0.5 text-[10px] font-medium text-ivory">
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile View Switcher Pills */}
      <div className="flex flex-wrap items-center gap-2 md:hidden">
        {GALLERY_SCENES.map((item) => {
          const active = activeScene === item.scene;
          return (
            <button
              key={item.scene}
              type="button"
              onClick={() => setActiveScene(item.scene)}
              aria-pressed={active}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                active
                  ? 'bg-charcoal text-ivory'
                  : 'border border-sand bg-ivory-soft text-charcoal-soft'
              }`}
            >
              {item.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}
