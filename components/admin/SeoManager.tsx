"use client";

import { useState, useRef, useMemo } from "react";
import Image from "next/image";
import { SeoSettings, SiteSettings } from "@/lib/types";
import { ToastContainer, ConfirmModal, ToastMessage } from "@/components/admin/AdminDialogs";
import { AdminTabs } from "@/components/admin/ui/AdminTabs";
import { StickySaveBar } from "@/components/admin/ui/StickySaveBar";
import { useUnsavedChanges } from "@/components/admin/ui/useUnsavedChanges";
import { uploadImage } from "@/lib/imageOptimizer";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

interface SeoManagerProps {
  initialSeo: SeoSettings;
  media: SiteSettings["media"];
  onUpdate: (updated: SeoSettings) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}

export function SeoManager({ initialSeo, media, onUpdate, onDirtyChange }: SeoManagerProps) {
  const [seo, setSeo] = useState<SeoSettings>(initialSeo);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialSeo));
  const [activeSubTab, setActiveSubTab] = useState<"general" | "social" | "branding" | "indexing" | "schema">("general");
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<"ogImage" | "faviconUrl" | "appleTouchIconUrl" | null>(null);
  const [pickerTarget, setPickerTarget] = useState<"ogImage" | "faviconUrl" | "appleTouchIconUrl" | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const appleIconInputRef = useRef<HTMLInputElement>(null);

  // In-app toasts & confirmation
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    action: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    action: () => {},
  });

  function notify(title: string, type: ToastMessage["type"] = "success", message?: string) {
    const id = Date.now().toString() + Math.random().toString(36).slice(2, 6);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  const isDirty = useMemo(() => JSON.stringify(seo) !== savedSnapshot, [seo, savedSnapshot]);

  async function handleSave(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await onUpdate(seo);
      setSavedSnapshot(JSON.stringify(seo));
      notify("SEO & Social Metadata updated successfully!", "success");
    } catch {
      notify("Failed to save SEO settings. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    try {
      setSeo(JSON.parse(savedSnapshot) as SeoSettings);
      notify("Unsaved SEO edits discarded.", "info");
    } catch {
      // Ignore parse fallback
    }
  }

  useUnsavedChanges({
    isDirty,
    isSaving: saving,
    onSave: () => handleSave(),
    onDirtyChange,
  });

  async function handleTargetedUpload(
    field: "ogImage" | "faviconUrl" | "appleTouchIconUrl",
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(field);
    try {
      const url = await uploadImage(file);
      setSeo((prev) => ({ ...prev, [field]: url }));
      const label =
        field === "ogImage"
          ? "Social Share (OG) image"
          : field === "faviconUrl"
            ? "Favicon / App Icon"
            : "Apple Touch Icon";
      notify(`${label} uploaded successfully! Click Save to publish.`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Image upload failed";
      notify(msg, "error");
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  }

  // Length calculation & health checks
  const titleLen = seo.metaTitle.length;
  const descLen = seo.metaDescription.length;

  const isTitleOptimal = titleLen >= 40 && titleLen <= 65;
  const isDescOptimal = descLen >= 120 && descLen <= 165;

  const previewOrigin = (seo.canonicalUrl || "https://maasindustrialventures.com").replace(/\/$/, "");
  const previewLogo = seo.faviconUrl || "/images/maas-mark.png";
  const generatedSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${previewOrigin}/#organization`,
        name: seo.manifestName || "MAAS Industrial Ventures Pvt. Limited",
        url: previewOrigin,
        logo: /^https?:\/\//i.test(previewLogo)
          ? previewLogo
          : `${previewOrigin}/${previewLogo.replace(/^\//, "")}`,
        description: seo.metaDescription,
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: seo.orgContactType || "sales",
            areaServed: "IN",
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${previewOrigin}/#website`,
        name: seo.manifestName || "MAAS Industrial Ventures Pvt. Limited",
        url: previewOrigin,
      },
    ],
  };

  return (
    <div className="seo-manager-wrap">
      {/* Toast Notification Container */}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={() => {
          confirmDialog.action();
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        }}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Top Header Card */}
      <div className="admin-card">
        <div className="admin-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <h2 className="admin-card-title">Search & social previews</h2>
            <p className="admin-card-desc">
              Manage how MAAS Industrial Ventures ranks on Google, displays on search result pages (SERPs), and shares on WhatsApp, LinkedIn, and Facebook.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            {isDirty && <span className="admin-dirty-pill">● Unsaved changes</span>}
            <button
              type="button"
              className="btn-gold"
              onClick={() => handleSave()}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save SEO Settings"}
            </button>
          </div>
        </div>

        {/* Sub-Tabs Navigation */}
        <div style={{ marginBottom: "20px" }}>
          <AdminTabs
            tabs={[
              { id: "general", label: "Search Engine Meta" },
              { id: "social", label: "Social Share & OG" },
              { id: "branding", label: "Branding & Manifest" },
              { id: "indexing", label: "Indexing & Webmasters" },
              { id: "schema", label: "Schema.org Structured Data" },
            ]}
            activeTab={activeSubTab}
            onChange={(tabId) => setActiveSubTab(tabId as typeof activeSubTab)}
          />
        </div>

        {/* =========================================================================
            TAB 1: GENERAL SEARCH ENGINE METADATA
            ========================================================================= */}
        {activeSubTab === "general" && (
          <div className="seo-tab-pane">
            {/* Live Google Search Preview Card */}
            <div className="serp-preview-box">
              <div className="serp-preview-header">
                <span className="serp-header-title">Live Google Search Result Preview</span>
                <span className="serp-tag">Google SERP Snippet</span>
              </div>
              <div className="serp-card">
                <div className="serp-url-row">
                  <span className="serp-favicon">🌐</span>
                  <div className="serp-url-texts">
                    <span className="serp-site-name">MAAS Industrial Ventures</span>
                    <span className="serp-breadcrumb-url">{seo.canonicalUrl || "https://maasindustrialventures.com"}</span>
                  </div>
                </div>
                <div className="serp-title">
                  {seo.metaTitle || "MAAS Industrial Ventures Pvt Limited | High-Capacity Industrial Infrastructure"}
                </div>
                <div className="serp-snippet">
                  {seo.metaDescription || "MAAS Industrial Ventures delivers high-capacity, infrastructure-ready industrial addresses engineered for modern manufacturing and warehousing."}
                </div>
              </div>
            </div>

            {/* Meta Title Field */}
            <div className="form-row" style={{ marginTop: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px", flexWrap: "wrap", gap: "6px" }}>
                <label className="form-label" style={{ margin: 0 }}>
                  Page Title (Meta Title &lt;title&gt;)
                </label>
                <span className={`char-counter-pill ${isTitleOptimal ? "is-good" : "is-warn"}`}>
                  {titleLen}/60 characters {isTitleOptimal ? "• Optimal" : "• Recommended 45-65"}
                </span>
              </div>
              <input
                type="text"
                className="admin-input-field"
                value={seo.metaTitle}
                onChange={(e) => setSeo({ ...seo, metaTitle: e.target.value })}
                placeholder="e.g. MAAS Industrial Ventures Pvt Limited | High-Capacity Industrial Infrastructure"
              />
              <div className="form-help">
                Appears as the primary clickable headline in Google, Bing, and browser tabs.
              </div>
            </div>

            {/* Meta Description Field */}
            <div className="form-row">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px", flexWrap: "wrap", gap: "6px" }}>
                <label className="form-label" style={{ margin: 0 }}>
                  Page Meta Description (&lt;meta name=&quot;description&quot;&gt;)
                </label>
                <span className={`char-counter-pill ${isDescOptimal ? "is-good" : "is-warn"}`}>
                  {descLen}/160 characters {isDescOptimal ? "• Optimal" : "• Recommended 120-160"}
                </span>
              </div>
              <textarea
                className="admin-textarea-field"
                rows={3}
                value={seo.metaDescription}
                onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })}
                placeholder="Brief summary detailing industrial plots, warehouse solutions, and turnkey land allocation..."
              />
              <div className="form-help">
                Appears under the title link in search results to drive click-through rate (CTR).
              </div>
            </div>

            {/* Target Keywords Field */}
            <div className="form-row">
              <label className="form-label">Focus Target Keywords</label>
              <input
                type="text"
                className="admin-input-field"
                value={seo.keywords}
                onChange={(e) => setSeo({ ...seo, keywords: e.target.value })}
                placeholder="industrial land, warehouse for lease, industrial plots India, logistics park"
              />
              <div className="form-help">
                Comma-separated keywords representing prime industrial and warehousing search intent.
              </div>
            </div>

            {/* Canonical URL Field */}
            <div className="form-row">
              <label className="form-label">Canonical URL</label>
              <input
                type="url"
                className="admin-input-field"
                value={seo.canonicalUrl}
                onChange={(e) => setSeo({ ...seo, canonicalUrl: e.target.value.trim() })}
                placeholder="https://maasindustrialventures.com"
              />
              <div className="form-help">
                Directs search engines to your authoritative domain to avoid duplicate-content penalties.
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: SOCIAL MEDIA & OPENGRAPH
            ========================================================================= */}
        {activeSubTab === "social" && (
          <div className="seo-tab-pane">
            {/* Live Social Share Card Preview */}
            <div className="social-preview-box">
              <div className="serp-preview-header">
                <span className="serp-header-title">Live Social Share Preview (WhatsApp / LinkedIn / Facebook)</span>
                <span className="serp-tag">Open Graph Card</span>
              </div>
              <div className="social-share-card">
                <div className="social-card-image-wrap">
                  {seo.ogImage ? (
                    <Image
                      src={seo.ogImage}
                      alt={seo.ogTitle || "Social Preview"}
                      fill
                      style={{ objectFit: "cover" }}
                    />
                  ) : (
                    <div className="social-card-no-image">No Image Assigned (1200 x 630 Recommended)</div>
                  )}
                </div>
                <div className="social-card-body">
                  <div className="social-card-domain">
                    {(() => {
                      try {
                        return seo.canonicalUrl ? new URL(seo.canonicalUrl).hostname.toUpperCase() : "MAASINDUSTRIALVENTURES.COM";
                      } catch {
                        return "MAASINDUSTRIALVENTURES.COM";
                      }
                    })()}
                  </div>
                  <div className="social-card-title">
                    {seo.ogTitle || seo.metaTitle || "MAAS Industrial Ventures"}
                  </div>
                  <div className="social-card-desc">
                    {seo.ogDescription || seo.metaDescription || "A considered industrial address for businesses planning what comes next."}
                  </div>
                </div>
              </div>
            </div>

            {/* Open Graph Title */}
            <div className="form-row" style={{ marginTop: "24px" }}>
              <label className="form-label">Open Graph (Social) Title</label>
              <input
                type="text"
                className="admin-input-field"
                value={seo.ogTitle}
                onChange={(e) => setSeo({ ...seo, ogTitle: e.target.value })}
                placeholder="Leave blank to fallback to standard Page Meta Title"
              />
              <div className="form-help">
                Custom headline shown when link is shared in WhatsApp chats, LinkedIn feeds, and Twitter posts.
              </div>
            </div>

            {/* Open Graph Description */}
            <div className="form-row">
              <label className="form-label">Open Graph (Social) Description</label>
              <textarea
                className="admin-textarea-field"
                rows={2}
                value={seo.ogDescription}
                onChange={(e) => setSeo({ ...seo, ogDescription: e.target.value })}
                placeholder="Leave blank to fallback to standard Page Meta Description"
              />
            </div>

            {/* Open Graph Image & Uploader */}
            <div className="form-row">
              <label className="form-label">Social Share Image (og:image)</label>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "8px" }}>
                <input
                  type="text"
                  className="admin-input-field"
                  style={{ flex: 1 }}
                  value={seo.ogImage}
                  onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })}
                  placeholder="/images/og-default.jpg or uploaded URL"
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  accept="image/*"
                  onChange={(e) => handleTargetedUpload("ogImage", e)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingField === "ogImage"}
                >
                  {uploadingField === "ogImage" ? "Uploading..." : "↑ Upload New"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setPickerTarget("ogImage")}
                  title="Choose from Media Library"
                >
                  Choose from Library
                </button>
              </div>

              {/* Quick Image Presets */}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ fontSize: "11px", color: "var(--admin-text-dim)" }}>Quick Presets:</span>
                {[
                  { label: "Default Brand Card", src: "/images/og-default.jpg" },
                  ...media.heroSlides.slice(0, 2).map((slide, index) => ({ label: "Hero Slide " + (index + 1), src: slide.src })),
                  { label: "Master Plan Blueprint", src: media.masterplanPlans[0]?.src },
                ].filter(preset => preset.src).map(preset => (
                  <button key={preset.label} type="button" className="btn-minimal"
                    onClick={() => setSeo({ ...seo, ogImage: preset.src })}>
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="form-help">
                Recommended dimension: 1200 x 630 pixels (Aspect Ratio: 1.91:1) in PNG, JPG, or WebP.
              </div>
            </div>

            {/* Twitter Card Details */}
            <div className="form-grid-2">
              <div className="form-row">
                <label className="form-label">Twitter / X Card Format</label>
                <select
                  className="filter-select"
                  style={{ width: "100%" }}
                  value={seo.twitterCard}
                  onChange={(e) => setSeo({ ...seo, twitterCard: e.target.value as "summary" | "summary_large_image" })}
                >
                  <option value="summary_large_image">summary_large_image (High-Impact Hero Banner)</option>
                  <option value="summary">summary (Compact Square Thumbnail)</option>
                </select>
              </div>

              <div className="form-row">
                <label className="form-label">Twitter / X Creator Handle</label>
                <input
                  type="text"
                  className="admin-input-field"
                  value={seo.twitterHandle}
                  onChange={(e) => setSeo({ ...seo, twitterHandle: e.target.value })}
                  placeholder="@maasindustrialventures"
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2.5: BRANDING, FAVICON, THEME COLOR, MANIFEST & 404 COPY
            ========================================================================= */}
        {activeSubTab === "branding" && (
          <div className="seo-tab-pane">
            {/* Live Browser Tab & Mobile Chrome Preview */}
            <div className="serp-preview-box" style={{ marginBottom: "22px" }}>
              <div className="serp-preview-header">
                <span className="serp-header-title">Live Browser Tab &amp; App Theme Preview</span>
                <span className="serp-tag">Favicon + Manifest</span>
              </div>
              <div
                style={{
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: "1px solid var(--admin-border)",
                  background: seo.backgroundColor || "#f5f4ef",
                }}
              >
                <div
                  style={{
                    background: seo.themeColor || "#1b2b26",
                    padding: "10px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    color: "#ffffff",
                  }}
                >
                  <Image
                    src={seo.faviconUrl || "/images/maas-mark.png"}
                    alt="Favicon preview"
                    width={20}
                    height={20}
                    unoptimized={(seo.faviconUrl || "").endsWith(".svg") || (seo.faviconUrl || "").startsWith("data:")}
                    style={{ borderRadius: "4px", objectFit: "cover", flexShrink: 0 }}
                  />
                  <span style={{ fontSize: "12.5px", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {seo.manifestShortName || "MAAS Ventures"} — {previewOrigin.replace(/^https?:\/\//, "")}
                  </span>
                </div>
                <div style={{ padding: "12px 14px", fontSize: "12px", color: "#33483f" }}>
                  App splash background: <strong>{seo.backgroundColor || "#f5f4ef"}</strong> · Browser bar: <strong>{seo.themeColor || "#1b2b26"}</strong>
                </div>
              </div>
            </div>

            {/* Favicon / App Icon */}
            <div className="form-row">
              <label className="form-label">Favicon / App Icon (Square 512×512 PNG recommended)</label>
              <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "10px",
                    overflow: "hidden",
                    border: "1px solid var(--admin-border)",
                    background: seo.themeColor || "#1b2b26",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Image
                    src={seo.faviconUrl || "/images/maas-mark.png"}
                    alt="Site favicon"
                    width={48}
                    height={48}
                    unoptimized={(seo.faviconUrl || "").endsWith(".svg") || (seo.faviconUrl || "").startsWith("data:")}
                    style={{ objectFit: "cover" }}
                  />
                </div>
                <input
                  type="text"
                  className="admin-input-field"
                  style={{ flex: 1, minWidth: "200px" }}
                  value={seo.faviconUrl || ""}
                  onChange={(e) => setSeo({ ...seo, faviconUrl: e.target.value })}
                  placeholder="/images/maas-mark.png"
                />
                <input
                  type="file"
                  ref={faviconInputRef}
                  style={{ display: "none" }}
                  accept="image/*"
                  onChange={(e) => handleTargetedUpload("faviconUrl", e)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={uploadingField === "faviconUrl"}
                  onClick={() => faviconInputRef.current?.click()}
                >
                  {uploadingField === "faviconUrl" ? "Uploading..." : "↑ Upload"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setPickerTarget("faviconUrl")}
                >
                  Library
                </button>
                <button
                  type="button"
                  className="btn-minimal"
                  onClick={() => setSeo({ ...seo, faviconUrl: "/images/maas-mark.png" })}
                >
                  Reset
                </button>
              </div>
              <div className="form-help">
                Powers the browser tab icon, collapsed Admin sidebar mark, PWA icon, and Schema.org <code>Organization.logo</code>.
              </div>
            </div>

            {/* Apple Touch Icon */}
            <div className="form-row">
              <label className="form-label">Apple Touch Icon (iOS Home Screen 180×180)</label>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="text"
                  className="admin-input-field"
                  style={{ flex: 1, minWidth: "200px" }}
                  value={seo.appleTouchIconUrl || ""}
                  onChange={(e) => setSeo({ ...seo, appleTouchIconUrl: e.target.value })}
                  placeholder="/apple-icon.png"
                />
                <input
                  type="file"
                  ref={appleIconInputRef}
                  style={{ display: "none" }}
                  accept="image/*"
                  onChange={(e) => handleTargetedUpload("appleTouchIconUrl", e)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={uploadingField === "appleTouchIconUrl"}
                  onClick={() => appleIconInputRef.current?.click()}
                >
                  {uploadingField === "appleTouchIconUrl" ? "Uploading..." : "↑ Upload"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setPickerTarget("appleTouchIconUrl")}
                >
                  Library
                </button>
                <button
                  type="button"
                  className="btn-minimal"
                  onClick={() => setSeo({ ...seo, appleTouchIconUrl: "/apple-icon.png" })}
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Theme & Background Colors */}
            <div className="form-grid-2">
              <div className="form-row">
                <label className="form-label">Mobile Browser Theme Color</label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(seo.themeColor || "") ? seo.themeColor : "#1b2b26"}
                    onChange={(e) => setSeo({ ...seo, themeColor: e.target.value })}
                    style={{ width: "44px", height: "40px", padding: "2px", borderRadius: "6px", border: "1px solid var(--admin-border)", cursor: "pointer" }}
                    aria-label="Browser theme color picker"
                  />
                  <input
                    type="text"
                    className="admin-input-field"
                    style={{ flex: 1 }}
                    value={seo.themeColor || ""}
                    onChange={(e) => setSeo({ ...seo, themeColor: e.target.value })}
                    placeholder="#1b2b26"
                  />
                </div>
              </div>

              <div className="form-row">
                <label className="form-label">Web App Splash Background Color</label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(seo.backgroundColor || "") ? seo.backgroundColor : "#f5f4ef"}
                    onChange={(e) => setSeo({ ...seo, backgroundColor: e.target.value })}
                    style={{ width: "44px", height: "40px", padding: "2px", borderRadius: "6px", border: "1px solid var(--admin-border)", cursor: "pointer" }}
                    aria-label="App background color picker"
                  />
                  <input
                    type="text"
                    className="admin-input-field"
                    style={{ flex: 1 }}
                    value={seo.backgroundColor || ""}
                    onChange={(e) => setSeo({ ...seo, backgroundColor: e.target.value })}
                    placeholder="#f5f4ef"
                  />
                </div>
              </div>
            </div>

            {/* Web App Manifest Fields */}
            <div className="form-grid-2">
              <div className="form-row">
                <label className="form-label">Web App Full Name (manifest.webmanifest)</label>
                <input
                  type="text"
                  className="admin-input-field"
                  value={seo.manifestName || ""}
                  onChange={(e) => setSeo({ ...seo, manifestName: e.target.value })}
                  placeholder="MAAS Industrial Ventures Pvt. Limited"
                />
              </div>

              <div className="form-row">
                <label className="form-label">Web App Short Name (Home Screen Label)</label>
                <input
                  type="text"
                  className="admin-input-field"
                  value={seo.manifestShortName || ""}
                  onChange={(e) => setSeo({ ...seo, manifestShortName: e.target.value })}
                  placeholder="MAAS Ventures"
                />
              </div>
            </div>

            <div className="form-row">
              <label className="form-label">Web App Description</label>
              <textarea
                className="admin-textarea-field"
                rows={2}
                value={seo.manifestDescription || ""}
                onChange={(e) => setSeo({ ...seo, manifestDescription: e.target.value })}
                placeholder="Integrated industrial hubs, demarcated industrial plots, and planned residential developments."
              />
            </div>

            {/* Branded 404 Copy */}
            <div style={{ marginTop: "20px", paddingTop: "18px", borderTop: "1px solid var(--admin-border)" }}>
              <div className="form-row">
                <label className="form-label">Branded 404 Page Headline</label>
                <input
                  type="text"
                  className="admin-input-field"
                  value={seo.notFoundTitle || ""}
                  onChange={(e) => setSeo({ ...seo, notFoundTitle: e.target.value })}
                  placeholder="Page Not Found"
                />
              </div>
              <div className="form-row">
                <label className="form-label">Branded 404 Page Description</label>
                <textarea
                  className="admin-textarea-field"
                  rows={2}
                  value={seo.notFoundDescription || ""}
                  onChange={(e) => setSeo({ ...seo, notFoundDescription: e.target.value })}
                  placeholder="The page or project link you opened may have moved or is no longer available."
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: INDEXING & WEBMASTERS DIRECTIVES
            ========================================================================= */}
        {activeSubTab === "indexing" && (
          <div className="seo-tab-pane">
            <div className="form-grid-2" style={{ marginBottom: "20px" }}>
              {/* Robots Index Switch */}
              <div className="admin-switch-card">
                <div style={{ flex: 1 }}>
                  <div className="switch-card-title">Search Engine Indexing (robots: index)</div>
                  <div className="switch-card-desc">
                    {seo.robotsIndex
                      ? "Search engine bots (Googlebot, Bingbot) are permitted to index and list the site."
                      : "Site is marked 'noindex' (hidden from public search engines)."}
                  </div>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={seo.robotsIndex}
                    onChange={(e) => setSeo({ ...seo, robotsIndex: e.target.checked })}
                  />
                  <span className="slider round" />
                </label>
              </div>

              {/* Robots Follow Switch */}
              <div className="admin-switch-card">
                <div style={{ flex: 1 }}>
                  <div className="switch-card-title">Follow Hyperlinks (robots: follow)</div>
                  <div className="switch-card-desc">
                    {seo.robotsFollow
                      ? "Search bots follow internal navigation links to crawl all township content."
                      : "Search bots are restricted from following internal links (nofollow)."}
                  </div>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={seo.robotsFollow}
                    onChange={(e) => setSeo({ ...seo, robotsFollow: e.target.checked })}
                  />
                  <span className="slider round" />
                </label>
              </div>
            </div>

            {/* Google Search Console Verification */}
            <div className="form-row">
              <label className="form-label">Google Search Console HTML Tag Token</label>
              <input
                type="text"
                className="admin-input-field"
                value={seo.googleSiteVerification}
                onChange={(e) => setSeo({ ...seo, googleSiteVerification: e.target.value })}
                placeholder="e.g. d_XXXXX-XXXXXXXXXXXXXXX or full <meta ...> tag"
              />
              {(/\.html$/i.test(seo.googleSiteVerification.trim()) ||
                /^google-site-verification\s*:/i.test(seo.googleSiteVerification.trim())) && (
                <div className="form-help" style={{ color: "var(--gold-dark)", marginTop: "6px" }}>
                  This looks like an HTML verification filename (e.g.{" "}
                  <code>google159f212445d78f4a.html</code>), not an HTML tag token. Keep the
                  file inside <code>public/</code> and leave this field empty unless you also use
                  Google&apos;s <code>&lt;meta&gt;</code> tag method.
                </div>
              )}
              <div className="form-help">
                Optional HTML-tag method: injected as{" "}
                <code>&lt;meta name=&quot;google-site-verification&quot; content=&quot;...&quot; /&gt;</code>.
                If you verified via an uploaded <code>google*.html</code> file in <code>public/</code>,
                this field can remain blank.
              </div>
            </div>

            {/* Bing Webmaster Tools Verification */}
            <div className="form-row">
              <label className="form-label">Bing Webmaster Tools Verification Token</label>
              <input
                type="text"
                className="admin-input-field"
                value={seo.bingSiteVerification}
                onChange={(e) => setSeo({ ...seo, bingSiteVerification: e.target.value.trim() })}
                placeholder="e.g. 7D3XXXXXXXXXXXXXX"
              />
              <div className="form-help">
                Injected as <code>&lt;meta name=&quot;msvalidate.01&quot; content=&quot;...&quot; /&gt;</code> for Bing and Yahoo Webmaster verification.
              </div>
            </div>

            {/* Automatic Sitemap, Robots & Live SEO Diagnostics */}
            <div className="seo-info-callout">
              <div style={{ fontWeight: 700, color: "var(--admin-text-main)", marginBottom: "6px" }}>
                ⚡ Live SEO &amp; Branding Diagnostics
              </div>
              <div style={{ fontSize: "12px", color: "var(--admin-text-muted)", lineHeight: 1.6, marginBottom: "10px" }}>
                Click any link below to verify your live generated SEO &amp; branding endpoints:
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {[
                  { href: "/sitemap.xml", label: "Sitemap XML" },
                  { href: "/robots.txt", label: "Robots.txt" },
                  { href: "/manifest.webmanifest", label: "Web App Manifest" },
                  { href: "/google159f212445d78f4a.html", label: "Google HTML File" },
                  { href: seo.ogImage || "/images/og-default.jpg", label: "OG Share Image" },
                  { href: seo.faviconUrl || "/images/maas-mark.png", label: "Favicon Mark" },
                ].map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-minimal"
                    style={{ textDecoration: "none" }}
                  >
                    {item.label} ↗
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: SCHEMA.ORG STRUCTURED DATA (JSON-LD)
            ========================================================================= */}
        {activeSubTab === "schema" && (
          <div className="seo-tab-pane">
            <div className="admin-switch-card" style={{ marginBottom: "14px" }}>
              <div style={{ flex: 1 }}>
                <div className="switch-card-title">Schema.org JSON-LD Structured Data</div>
                <div className="switch-card-desc">
                  Injects Organization, WebSite, and Project RealEstateListing rich snippets across the site.
                </div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={seo.structuredDataEnabled}
                  onChange={(e) => setSeo({ ...seo, structuredDataEnabled: e.target.checked })}
                />
                <span className="slider round" />
              </label>
            </div>

            <div className="admin-switch-card" style={{ marginBottom: "18px" }}>
              <div style={{ flex: 1 }}>
                <div className="switch-card-title">FAQPage Rich Schema</div>
                <div className="switch-card-desc">
                  Outputs structured FAQ Q&amp;A schema on Homepage and /contact for Google rich answers and AI summaries.
                </div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={seo.faqSchemaEnabled !== false}
                  onChange={(e) => setSeo({ ...seo, faqSchemaEnabled: e.target.checked })}
                />
                <span className="slider round" />
              </label>
            </div>

            <div className="form-row">
              <label className="form-label">Organization Contact Type</label>
              <select
                className="filter-select"
                style={{ width: "100%", maxWidth: "360px" }}
                value={seo.orgContactType || "sales"}
                onChange={(e) => setSeo({ ...seo, orgContactType: e.target.value })}
              >
                <option value="sales">Sales &amp; Plot Allocation (sales)</option>
                <option value="customer support">Customer Support (customer support)</option>
                <option value="reservations">Site Visit Reservations (reservations)</option>
                <option value="billing support">Billing &amp; Accounts (billing support)</option>
              </select>
            </div>

            {/* Live Generated JSON-LD Code Block */}
            <div className="form-row">
              <label className="form-label">Live Generated JSON-LD Snippet Preview</label>
              <pre className="schema-code-preview">
                {JSON.stringify(generatedSchema, null, 2)}
              </pre>
              <div className="form-help">
                Automatically rendered into the public homepage &lt;head&gt; when enabled to qualify for Google Rich Snippets.
              </div>
            </div>
          </div>
        )}

        {/* Sticky Save Action Footer */}
        <div style={{ marginTop: "28px", paddingTop: "18px", borderTop: "1px solid var(--admin-border)", display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            className="btn-gold"
            onClick={() => handleSave()}
            disabled={saving}
          >
            {saving ? "Saving Changes..." : "Save SEO Settings"}
          </button>
        </div>
      </div>

      <MediaPickerModal
        isOpen={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        currentUrl={
          pickerTarget === "faviconUrl"
            ? seo.faviconUrl || ""
            : pickerTarget === "appleTouchIconUrl"
              ? seo.appleTouchIconUrl || ""
              : seo.ogImage
        }
        title={
          pickerTarget === "faviconUrl"
            ? "Select Favicon / App Icon"
            : pickerTarget === "appleTouchIconUrl"
              ? "Select Apple Touch Icon"
              : "Select Social Share (OG) Image from Media Library"
        }
        onSelect={(url) => {
          if (!pickerTarget) return;
          setSeo((prev) => ({ ...prev, [pickerTarget]: url }));
          notify("Image selected from Media Library! Click Save to publish.", "success");
          setPickerTarget(null);
        }}
      />

      <StickySaveBar
        isDirty={isDirty}
        saving={saving}
        onSave={() => handleSave()}
        onDiscard={handleDiscard}
        saveLabel="Save SEO Settings"
        sectionLabel="SEO & Social Share"
      />
    </div>
  );
}
