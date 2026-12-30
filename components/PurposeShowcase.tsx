"use client";

import { useState } from "react";
import { VisionMissionPhilosophy } from "@/lib/types";

type PurposeTabKey = "vision" | "mission" | "philosophy";

interface PurposeShowcaseProps {
  visionMission: VisionMissionPhilosophy;
}

const TABS: Array<{ id: PurposeTabKey; num: string; label: string }> = [
  { id: "vision", num: "01", label: "Our Vision" },
  { id: "mission", num: "02", label: "Our Mission" },
  { id: "philosophy", num: "03", label: "Philosophy" },
];

/**
 * Displays Vision, Mission, and Development Philosophy as an airy 2-column + quote
 * showcase on desktop and a clean single-pane tabbed switcher on compact screens.
 * All three statements remain rendered in the DOM for SEO.
 */
export function PurposeShowcase({ visionMission }: PurposeShowcaseProps) {
  const [activeTab, setActiveTab] = useState<PurposeTabKey>("vision");

  return (
    <div className="purpose-showcase-wrap">
      <div className="purpose-mobile-tabs" role="tablist" aria-label="Purpose and guiding principles">
        {TABS.map((tab, idx) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`purpose-tab-btn ${activeTab === tab.id ? "is-active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const next = e.key === "ArrowRight" ? (idx + 1) % TABS.length : (idx - 1 + TABS.length) % TABS.length;
              setActiveTab(TABS[next].id);
            }}
          >
            <span className="purpose-tab-num">{tab.num}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="vision-mission-row">
        <div className={`purpose-card vm-vision ${activeTab === "vision" ? "is-mobile-active" : "is-mobile-hidden"}`}>
          <div className="purpose-badge-row">
            <span className="purpose-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </span>
            <span className="purpose-label">Our Vision</span>
          </div>
          <p className="purpose-text">{visionMission.vision}</p>
        </div>

        <div className={`purpose-card vm-mission ${activeTab === "mission" ? "is-mobile-active" : "is-mobile-hidden"}`}>
          <div className="purpose-badge-row">
            <span className="purpose-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </span>
            <span className="purpose-label">Our Mission</span>
          </div>
          <p className="purpose-text">{visionMission.mission}</p>
        </div>
      </div>

      <div className={`philosophy-showcase ${activeTab === "philosophy" ? "is-mobile-active" : "is-mobile-hidden"}`}>
        <span className="philosophy-quote-mark" aria-hidden="true">“</span>
        <div className="philosophy-content">
          <span className="philosophy-eyebrow">Development Philosophy</span>
          <blockquote className="philosophy-quote">
            {visionMission.philosophyTitle || "We don't just sell land. We develop the places where the future takes shape."}
          </blockquote>
          {visionMission.philosophyText && (
            <p className="philosophy-body">{visionMission.philosophyText}</p>
          )}
          <div className="philosophy-signature">
            <strong>MAAS Industrial Ventures Pvt. Limited</strong>
            <span>Board of Development &amp; Planning</span>
          </div>
        </div>
      </div>
    </div>
  );
}
