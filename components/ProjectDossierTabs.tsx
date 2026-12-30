"use client";

import { useEffect, useState } from "react";
import { Arrow } from "@/components/ui/Arrow";
import { ExpandableProse } from "@/components/ui/ExpandableProse";

type DossierTabId = "overview" | "features" | "connectivity" | "subsidies";

interface ProjectDossierTabsProps {
  title: string;
  fullDescription?: string;
  features?: string[];
  connectivity?: string[];
  subsidiesInfo?: string;
}

/**
 * Consolidates 4 stacked dossier text cards into a crisp interactive tab panel
 * while keeping every section ID and complete text intact in the DOM for SEO.
 */
export function ProjectDossierTabs({
  fullDescription,
  features = [],
  connectivity = [],
  subsidiesInfo,
}: ProjectDossierTabsProps) {
  const tabs: Array<{ id: DossierTabId; num: string; label: string }> = [];
  if (fullDescription?.trim()) tabs.push({ id: "overview", num: "01", label: "Overview" });
  if (features.length > 0) tabs.push({ id: "features", num: "02", label: "Infrastructure" });
  if (connectivity.length > 0) tabs.push({ id: "connectivity", num: "03", label: "Connectivity" });
  if (subsidiesInfo?.trim()) tabs.push({ id: "subsidies", num: "04", label: "Policy & Subsidies" });

  const [activeTab, setActiveTab] = useState<DossierTabId>(tabs[0]?.id || "overview");

  // Sync active tab when user clicks top jump-anchor links (#overview, #features, etc.)
  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.replace("#", "") as DossierTabId;
      if (tabs.some((t) => t.id === hash)) {
        setActiveTab(hash);
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (tabs.length === 0) return null;

  const overviewParagraphs = (fullDescription || "")
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="dossier-tabs-shell">
      <div className="dossier-tabs-bar" role="tablist" aria-label="Project specifications and dossier">
        {tabs.map((tab, idx) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`dossier-panel-${tab.id}`}
            className={`dossier-tab-btn ${activeTab === tab.id ? "is-active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const next = e.key === "ArrowRight" ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
              setActiveTab(tabs[next].id);
            }}
          >
            <span className="dossier-tab-num">{tab.num}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {fullDescription?.trim() && (
        <article
          id="overview"
          role="tabpanel"
          className={`dossier-card dossier-tabpanel ${activeTab === "overview" ? "is-active" : ""}`}
        >
          <div className="dossier-card-head">
            <span className="dossier-kicker">01 / Master Overview</span>
            <h2 className="dossier-title">Project Overview</h2>
          </div>
          <div className="dossier-body">
            <ExpandableProse
              paragraphs={overviewParagraphs}
              initialCount={1}
              expandLabel="Read full overview"
              collapseLabel="Show less"
              leadClassName="dossier-prose-lead"
              bodyClassName="dossier-prose-p"
            />
          </div>
        </article>
      )}

      {features.length > 0 && (
        <article
          id="features"
          role="tabpanel"
          className={`dossier-card dossier-tabpanel ${activeTab === "features" ? "is-active" : ""}`}
        >
          <div className="dossier-card-head">
            <span className="dossier-kicker">02 / Engineered Utilities</span>
            <h2 className="dossier-title">Site Infrastructure</h2>
          </div>
          <div className="features-compact-grid">
            {features.map((feat, fIdx) => (
              <div key={fIdx} className="feature-tile">
                <span className="feature-check-icon" aria-hidden="true">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span className="feature-tile-text">{feat}</span>
              </div>
            ))}
          </div>
        </article>
      )}

      {connectivity.length > 0 && (
        <article
          id="connectivity"
          role="tabpanel"
          className={`dossier-card dossier-tabpanel ${activeTab === "connectivity" ? "is-active" : ""}`}
        >
          <div className="dossier-card-head">
            <span className="dossier-kicker">03 / Logistics &amp; Corridors</span>
            <h2 className="dossier-title">Strategic Connectivity</h2>
          </div>
          <div className="connectivity-compact-list">
            {connectivity.map((conn, cIdx) => (
              <div key={cIdx} className="connectivity-row">
                <span className="connectivity-index">0{cIdx + 1}</span>
                <div className="connectivity-content">
                  <strong>{conn}</strong>
                </div>
              </div>
            ))}
          </div>
        </article>
      )}

      {subsidiesInfo?.trim() && (
        <article
          id="subsidies"
          role="tabpanel"
          className={`dossier-card dossier-subsidies-card dossier-tabpanel ${activeTab === "subsidies" ? "is-active" : ""}`}
        >
          <div className="subsidies-head-row">
            <div className="subsidies-badge-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <span className="dossier-kicker">04 / Statutory Incentives</span>
              <h2 className="dossier-title">Policy &amp; Subsidies</h2>
            </div>
          </div>
          <p className="subsidies-desc-text">{subsidiesInfo}</p>
          <div className="subsidies-action-row">
            <a href="#detailed-enquiry" className="button button-gold">
              Ask About Subsidy Eligibility <Arrow diagonal />
            </a>
          </div>
        </article>
      )}
    </div>
  );
}
