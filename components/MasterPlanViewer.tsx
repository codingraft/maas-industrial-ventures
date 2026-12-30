"use client";

import { useState } from "react";
import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { MasterPlanItem } from "@/lib/types";

interface MasterPlanViewerProps {
  plans: MasterPlanItem[];
  eyebrow?: string;
  headline?: string;
  description?: string;
}

const DEFAULT_PLAN_SPECS = [
  { label: "Land Parcel Area", value: "150+ Acres Master Planned" },
  { label: "Permissible FAR / FSI", value: "Up to 2.0 (High-Cube Ready)" },
  { label: "Internal Road Spines", value: "45m Arterial / 30m Secondary" },
  { label: "Power Grid Feed", value: "Dedicated 33/11 kV Substation" },
  { label: "Eco Perimeter Setback", value: "15% Green Buffer Zone" },
  { label: "Zoning Compliance", value: "Pre-Approved Industrial Clearances" },
];

export function MasterPlanViewer({
  plans,
  eyebrow,
  headline,
  description,
}: MasterPlanViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!plans || plans.length === 0) return null;

  const activePlan = plans[activeIndex] || plans[0];
  const displaySpecs =
    activePlan.specs && activePlan.specs.length > 0
      ? activePlan.specs
      : DEFAULT_PLAN_SPECS;

  return (
    <section className="masterplan section-pad" id="master-plan">
      <div className="page-wrap">
        {/* Header Section */}
        <div className="masterplan-header-wrap">
          <div className="section-label">
            <span>03</span> / The Master Plan
          </div>
          <div className="masterplan-intro-content">
            <p className="eyebrow eyebrow-light">
              <span></span> {eyebrow || "A CLEARER PICTURE STARTS HERE"}
            </p>
            <h2 className="masterplan-title">
              {headline || (
                <>
                  See the plan.<br />
                  <em>Understand the place.</em>
                </>
              )}
            </h2>
            <p className="masterplan-lead">
              {description ||
                "Comprehensive master layout blueprints detailing plot zoning, utility corridors, green buffers, and dedicated freight access points are shared with prospective enterprise partners."}
            </p>
          </div>
        </div>

        {/* Plan Switcher Tabs (When multiple plans are configured) */}
        {plans.length > 1 && (
          <div className="masterplan-tabs-bar" role="tablist" aria-label="Master Plan Views">
            {plans.map((plan, idx) => (
              <button
                key={plan.id || idx}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                className={`masterplan-tab-pill ${idx === activeIndex ? "is-active" : ""}`}
                onClick={() => setActiveIndex(idx)}
              >
                <span className="tab-pill-num">0{idx + 1}</span>
                <span className="tab-pill-text">{plan.title}</span>
              </button>
            ))}
          </div>
        )}

        {/* Master Plan Showcase Card */}
        <div className="masterplan-showcase-card">
          {/* Blueprint Image Preview Frame */}
          <div
            className="masterplan-view-frame"
            onClick={() => setLightboxOpen(true)}
            title="Click to expand high-resolution blueprint"
          >
            <Image
              src={activePlan.src}
              alt={activePlan.alt || activePlan.title}
              fill
              loading="lazy"
              sizes="(max-width: 900px) 100vw, 60vw"
              style={{ objectFit: "contain", padding: "16px" }}
            />
            <span className="plan-tag">
              {activePlan.tag || "VERIFIED MASTER LAYOUT"}
            </span>
            <button
              type="button"
              className="masterplan-expand-hint"
              aria-label="Expand blueprint"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 3 21 3 21 9"/>
                <polyline points="9 21 3 21 3 15"/>
                <line x1="21" y1="3" x2="14" y2="10"/>
                <line x1="3" y1="21" x2="10" y2="14"/>
              </svg>
              <span>Click to Expand High-Res Blueprint</span>
            </button>
          </div>

          {/* Blueprint Specifications & Details */}
          <div className="masterplan-details-panel">
            <div className="plan-badge-row">
              <span className="plan-active-indicator">● Active Perspective</span>
              <div className="plan-nav-inline">
                <span className="plan-counter">View {activeIndex + 1} of {plans.length}</span>
                {plans.length > 1 && (
                  <div className="plan-inline-arrows">
                    <button
                      type="button"
                      className="plan-arrow-btn"
                      onClick={() => setActiveIndex((prev) => (prev - 1 + plans.length) % plans.length)}
                      aria-label="Previous Master Plan"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="15 18 9 12 15 6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="plan-arrow-btn"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % plans.length)}
                      aria-label="Next Master Plan"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <h3 className="plan-active-title">{activePlan.title}</h3>
            {activePlan.subtitle && (
              <p className="plan-active-subtitle">{activePlan.subtitle}</p>
            )}

            {/* Technical Zoning Metrics */}
            <div className="blueprint-specs-grid">
              {displaySpecs.map((spec, sIdx) => (
                <div className="blueprint-spec-item" key={`${spec.label}-${sIdx}`}>
                  <span className="spec-lbl">{spec.label}</span>
                  <strong className="spec-val" style={{ color: "var(--white)" }}>{spec.value}</strong>
                </div>
              ))}
            </div>

            <details className="plan-notes-disclosure">
              <summary className="plan-notes-summary">Plan notes &amp; zoning details</summary>
              <p className="plan-active-desc" style={{ marginTop: "8px", marginBottom: 0 }}>
                {activePlan.description ||
                  "Official zoning division blueprint showing engineered internal road circulation, dedicated utility corridors, clear perimeter green buffers, and modular plot footprints."}
              </p>
            </details>

            {/* Action Bar */}
            <div className="masterplan-actions-bar">
              <button
                type="button"
                className="button button-gold"
                data-enquiry-trigger
                data-enquiry-title="Request Master Plan Dossier"
                data-enquiry-req="Master Plan Blueprint & Zoning"
              >
                Request Master Plan Dossier <Arrow diagonal />
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => setLightboxOpen(true)}
              >
                Inspect Layout Zoom <Arrow />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Blueprint Lightbox */}
      {lightboxOpen && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded Master Plan Layout"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close presentation"
          >
            ✕
          </button>

          <figure
            className="masterplan-lightbox-figure"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="masterplan-lightbox-stage">
              <Image
                src={activePlan.src}
                alt={activePlan.alt || activePlan.title}
                fill
                loading="lazy"
                sizes="95vw"
                style={{ objectFit: "contain" }}
              />
            </div>
            <figcaption className="masterplan-lightbox-caption">
              <span className="plan-tag" style={{ position: "static", display: "inline-block" }}>
                {activePlan.tag || "VERIFIED MASTER LAYOUT"}
              </span>
              <span>
                <strong>{activePlan.title}</strong> — {activePlan.subtitle || "MAAS Industrial Ventures"}
              </span>
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}
