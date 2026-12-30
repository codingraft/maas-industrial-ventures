"use client";

import { useState, useCallback, useEffect } from "react";
import Image from "next/image";
import styles from "./HeroSlider.module.css";
import { Arrow } from "@/components/ui/Arrow";
import { HeroSlide } from "@/lib/types";

interface HeroSliderProps {
  slides: HeroSlide[];
  locationText?: string;
  brandShortName?: string;
  heroEyebrow?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  heroDescription?: string;
  primaryBtnText?: string;
  secondaryBtnText?: string;
  bottomHighlights?: string[];
}

export function HeroSlider({
  slides,
  locationText = "Industrial & Residential Land Development | India",
  brandShortName = "MAAS Industrial Ventures",
  heroEyebrow,
  heroHeadline,
  heroSubheadline,
  heroDescription,
  primaryBtnText = "Explore Our Projects",
  secondaryBtnText = "Get in Touch",
  bottomHighlights = [
    "Industrial Hub Development",
    "Industrial Plot Development",
    "Residential Land Development",
    "Real Estate Development",
  ],
}: HeroSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const total = slides?.length || 0;

  const nextSlide = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % total);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [total, isPaused, currentIndex]);

  if (!slides || slides.length === 0) return null;

  const activeSlide = slides[currentIndex];

  const displayEyebrow =
    activeSlide.eyebrow || heroEyebrow || `${brandShortName} · Land & Real Estate Developers`;

  const displayTitle =
    activeSlide.title || heroHeadline || "Developing Land. Building Opportunities.";

  const displaySubtitle =
    activeSlide.subtitle || heroSubheadline || "Creating Industrial Hubs & Residential Developments for a Better Tomorrow.";

  const displayDesc =
    activeSlide.description !== undefined
      ? activeSlide.description
      : currentIndex === 0
        ? heroDescription || "We are land and real estate developers focused on creating thoughtfully planned industrial hubs, industrial plots and residential developments. Transforming land into destinations for enterprise growth."
        : undefined;

  const [firstSentence, ...rest] = displayTitle.split(/(?<=\.)\s+/);
  const seededPhoto = "https://images.unsplash.com/photo-1758304481470-e575d1d44efa?auto=format&fit=crop&w=2400&q=85";

  return (
    <section
      className="hero hero-slider hero-editorial-shell"
      aria-label="MAAS Industrial Ventures Hero Banner"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      {/* Full-Bleed Architectural Photo Stage */}
      <div className="hero-editorial-stage">
        {slides.map((slide, idx) => (
          <div
            key={slide.id || idx}
            className={`hero-slide-layer ${idx === currentIndex ? "is-active" : ""}`}
            aria-hidden={idx !== currentIndex}
          >
            <Image
              className="hero-image hero-editorial-image"
              src={slide.src === seededPhoto ? "/images/industrial-hero.webp" : slide.src}
              alt={slide.alt || "Industrial infrastructure"}
              fill
              priority={idx === 0}
              sizes="100vw"
            />
          </div>
        ))}

        {/* Soft Directional Scrim — keeps upper & right photography bright */}
        <div className="hero-editorial-scrim" aria-hidden="true" />

        {/* Minimal Lower-Left Editorial Lockup + Bottom-Right Controls */}
        <div className="hero-editorial-content">
          <div className="hero-editorial-grid">
            <div className="hero-editorial-copy">
              <p className="hero-editorial-eyebrow">
                <span className="hero-eyebrow-rule" aria-hidden="true" />
                <span>{displayEyebrow}</span>
              </p>

              <h1 id="hero-title" key={`title-${currentIndex}`} className="hero-editorial-title">
                {firstSentence}{" "}
                {rest.length > 0 && <span className="hero-gold-accent">{rest.join(" ")}</span>}
              </h1>

              {displaySubtitle && (
                <p key={`subtitle-${currentIndex}`} className="hero-editorial-sub">
                  {displaySubtitle}
                </p>
              )}

              <div className="hero-editorial-actions">
                <a className="button button-gold hero-cta-primary" href="#projects">
                  {primaryBtnText} <Arrow diagonal />
                </a>
                <button
                  type="button"
                  className="button button-outline-light hero-cta-secondary"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(
                        new CustomEvent("open-enquiry-modal", {
                          detail: {
                            title: "Priority Project Allocation Consultation",
                            requirement: "Industrial Land",
                          },
                        })
                      );
                    }
                  }}
                  data-enquiry-trigger
                  data-enquiry-title="Priority Project Allocation Consultation"
                >
                  {secondaryBtnText}
                </button>
              </div>
            </div>

            {total > 1 && (
              <div
                className="hero-editorial-controls"
                role="group"
                aria-label="Slide selection"
                onKeyDown={(event) => {
                  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                  event.preventDefault();
                  if (event.key === "ArrowRight") nextSlide();
                  else prevSlide();
                }}
              >
                <span className="hero-editorial-counter" aria-live="polite">
                  0{currentIndex + 1} <span>/ 0{total}</span>
                </span>
                <div className="hero-editorial-dashes">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`hero-editorial-dash ${idx === currentIndex ? "is-active" : ""}`}
                      onClick={() => setCurrentIndex(idx)}
                      aria-pressed={idx === currentIndex}
                      aria-label={`Slide ${idx + 1}`}
                    />
                  ))}
                </div>
                <div className="hero-editorial-arrows">
                  <button
                    type="button"
                    className="hero-editorial-arrow"
                    onClick={prevSlide}
                    aria-label="Previous Slide"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="hero-editorial-arrow"
                    onClick={nextSlide}
                    aria-label="Next Slide"
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Single Quiet Companion Strip Below Photo (Preserves All Slide Copy & Pillars) */}
      {(displayDesc || (bottomHighlights && bottomHighlights.length > 0)) && (
        <div className="hero-editorial-ribbon" aria-label="Development Overview & Verticals">
          <div className="hero-editorial-ribbon-inner">
            <div className="hero-ribbon-meta">
              {locationText && <span className="hero-ribbon-location">{locationText}</span>}
              {displayDesc && (
                <p key={`desc-${currentIndex}`} className="hero-ribbon-desc">
                  {displayDesc}
                </p>
              )}
            </div>

            {bottomHighlights && bottomHighlights.length > 0 && (
              <div className="hero-ribbon-pillars">
                {bottomHighlights.map((hl, idx) => (
                  <div key={idx} className="hero-ribbon-pillar">
                    <span className="hero-ribbon-num">0{idx + 1}</span>
                    <span className="hero-ribbon-label">{hl}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
