"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import { AdminTabs } from "@/components/admin/ui/AdminTabs";
import { StickySaveBar } from "@/components/admin/ui/StickySaveBar";
import { useUnsavedChanges } from "@/components/admin/ui/useUnsavedChanges";
import {
  SiteSettings,
  HeroSlide,
  FactItem,
  HighlightItem,
  TimelineMilestone,
  FaqItem,
  DevelopmentVertical,
  VisionMissionPhilosophy,
  TeamMember,
  TeamPhotoPosition,
  defaultContent,
  defaultMedia,
  defaultVerticals,
  defaultVisionMission,
  defaultTeam,
} from "@/lib/types";
import { getTeamPhotoStyle } from "@/components/TeamMembersSlider";
import { ToastContainer, ConfirmModal, ToastMessage } from "@/components/admin/AdminDialogs";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";
import { uploadImage } from "@/lib/imageOptimizer";

interface CopyFieldDef {
  key: keyof SiteSettings["site_info"];
  label: string;
  placeholder: string;
  isLong?: boolean;
}

interface CopySectionDef {
  title: string;
  desc: string;
  fields: CopyFieldDef[];
}

const copySections: CopySectionDef[] = [
  {
    title: "Projects & Portfolio Section (Homepage + /projects)",
    desc: "Controls the eyebrow, headline, and summary introducing featured developments on Homepage and /projects.",
    fields: [
      { key: "projectsEyebrow", label: "Projects Eyebrow", placeholder: "LANDMARK DEVELOPMENTS" },
      { key: "projectsHeadline", label: "Projects Section Headline", placeholder: "Featured Industrial Parks & Townships" },
      { key: "projectsDescription", label: "Projects Summary Description", placeholder: "Master-planned industrial hubs offering ready-to-build industrial plots.", isLong: true },
    ],
  },
  {
    title: "Master Plan Blueprints Section (Homepage)",
    desc: "Controls the section header above the interactive Master Plan viewer on the Homepage.",
    fields: [
      { key: "masterplanEyebrow", label: "Master Plan Eyebrow", placeholder: "A CLEARER PICTURE STARTS HERE" },
      { key: "masterplanHeadline", label: "Master Plan Headline", placeholder: "See the plan. Understand the place." },
      { key: "masterplanDescription", label: "Master Plan Description", placeholder: "Comprehensive master layout blueprints detailing plot zoning, utility corridors, and freight access points.", isLong: true },
    ],
  },
  {
    title: "Gallery & Visuals Section (Homepage + /gallery)",
    desc: "Controls the eyebrow, headline, and subtitle introducing the site progress photo gallery.",
    fields: [
      { key: "galleryEyebrow", label: "Gallery Eyebrow", placeholder: "PROJECT GALLERY" },
      { key: "galleryHeadline", label: "Gallery Section Headline", placeholder: "On-Site Infrastructure & Progress" },
      { key: "galleryDescription", label: "Gallery Description", placeholder: "Visual evidence of broad internal roads, boundary walls, and high-cube electricity feeds.", isLong: true },
    ],
  },
  {
    title: "Blog & Insights Section (Homepage + /blog Hero)",
    desc: "Controls the homepage blog strip and the dedicated /blog index page hero headlines.",
    fields: [
      { key: "blogSectionEyebrow", label: "Homepage Blog Eyebrow", placeholder: "INSIGHTS & MARKET INTELLIGENCE" },
      { key: "blogSectionHeadline", label: "Homepage Blog Headline", placeholder: "Latest News & Investment Analysis" },
      { key: "blogSectionDescription", label: "Homepage Blog Description", placeholder: "Expert perspectives on industrial land, connectivity corridors, and policies.", isLong: true },
      { key: "blogEyebrow", label: "/blog Page Eyebrow", placeholder: "EDITORIAL STUDIO" },
      { key: "blogHeadline", label: "/blog Page Headline", placeholder: "MAAS Industrial Ventures Intelligence" },
      { key: "blogDescription", label: "/blog Page Subtitle", placeholder: "Stay informed on land acquisition, GST incentives, and industrial hub expansions.", isLong: true },
    ],
  },
  {
    title: "Customer FAQs Section (Homepage + /contact)",
    desc: "Controls the section header above the accordion FAQs on Homepage and /contact.",
    fields: [
      { key: "faqEyebrow", label: "FAQ Eyebrow", placeholder: "COMMON INQUIRIES" },
      { key: "faqHeadline", label: "FAQ Headline", placeholder: "Statutory & Plot Allocation FAQs" },
      { key: "faqDescription", label: "FAQ Description", placeholder: "Clear answers to plot allocation, road specifications, and state subsidy guidelines.", isLong: true },
    ],
  },
  {
    title: "Contact & Enquiry Section (Homepage + /contact Hero)",
    desc: "Controls the lead capture banner at the bottom of the Homepage and /contact page header.",
    fields: [
      { key: "contactEyebrow", label: "Contact Eyebrow", placeholder: "DIRECT DEVELOPER ADVISORY" },
      { key: "contactHeadline", label: "Contact Section Headline", placeholder: "Schedule a Site Visit or Request Investor Kit" },
      { key: "contactDescription", label: "Contact Description", placeholder: "Connect with our principal land planners to evaluate unit sizes, FAR ratios, and power availability.", isLong: true },
    ],
  },
];

interface ContentManagerProps {
  settings: SiteSettings;
  onUpdate: (patch: Partial<SiteSettings>) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}

export function ContentManager({ settings, onUpdate, onDirtyChange }: ContentManagerProps) {
  const [activeSubTab, setActiveSubTab] = useState<
    "hero" | "overview" | "verticals" | "vision" | "team" | "facts" | "highlights" | "faqs" | "public-copy"
  >("hero");

  // Hero & Overview local state
  const [siteInfo, setSiteInfo] = useState({ ...settings.site_info });

  // Unified Hero Banner Slides local state (Single Source of Truth)
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(() => {
    const existingSlides = settings.media?.heroSlides;
    if (existingSlides && existingSlides.length > 0) {
      return existingSlides.map((slide, idx) => ({
        ...slide,
        description:
          slide.description !== undefined
            ? slide.description
            : idx === 0
              ? settings.site_info.heroDescription || ""
              : "",
      }));
    }
    return defaultMedia.heroSlides.map((slide, idx) => ({
      ...slide,
      eyebrow: idx === 0 ? settings.site_info.heroEyebrow || slide.eyebrow : slide.eyebrow,
      title: idx === 0 ? settings.site_info.heroHeadline || slide.title : slide.title,
      subtitle: idx === 0 ? settings.site_info.heroSubheadline || slide.subtitle : slide.subtitle,
      description: idx === 0 ? settings.site_info.heroDescription || "" : "",
    }));
  });
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);
  const [heroPicker, setHeroPicker] = useState<{ open: boolean; slideIndex?: number }>({ open: false });
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<number | "new" | null>(null);
  const [collapsedSlideIds, setCollapsedSlideIds] = useState<Record<string, boolean>>({});

  // 4 Bottom highlights
  const [bottomHighlights, setBottomHighlights] = useState<string[]>(
    settings.site_info.bottomHighlights && settings.site_info.bottomHighlights.length > 0
      ? settings.site_info.bottomHighlights
      : [
          "Industrial Hub Development",
          "Industrial Plot Development",
          "Residential Land Development",
          "Real Estate Development",
        ]
  );

  // 3 Overview paragraphs
  const [overviewParagraphs, setOverviewParagraphs] = useState<string[]>(
    settings.site_info.overviewParagraphs && settings.site_info.overviewParagraphs.length > 0
      ? settings.site_info.overviewParagraphs
      : [
          "MAAS Industrial Ventures Pvt. Limited is a land and real estate development company specialising in industrial and residential development. We focus on identifying land opportunities, planning and developing integrated industrial hubs, creating industrial plots and developing residential plotted projects.",
          "We are developers who believe that every piece of land has the potential to become something greater. From developing industrial hubs that provide opportunities for businesses and manufacturers to create residential developments for individuals and families, our aim is to transform land into well-planned destinations.",
          "Our work goes beyond selling land. We focus on the development process — from land identification and planning to project development and offering developed plots to buyers. Through our projects, we aim to create opportunities for businesses, entrepreneurs, investors and communities.",
        ]
  );

  // 4 Verticals local state
  const [verticals, setVerticals] = useState<DevelopmentVertical[]>(
    settings.verticals && settings.verticals.length > 0
      ? settings.verticals
      : defaultVerticals
  );

  // Vision, Mission & Philosophy local state
  const [visionMission, setVisionMission] = useState<VisionMissionPhilosophy>(
    settings.vision_mission || defaultVisionMission
  );

  // Leadership & Team local state (/about)
  const [team, setTeam] = useState<TeamMember[]>(
    Array.isArray(settings.team) ? settings.team : defaultTeam
  );
  const [teamPicker, setTeamPicker] = useState<{ open: boolean; memberIndex?: number }>({ open: false });
  const [uploadingTeamIdx, setUploadingTeamIdx] = useState<number | null>(null);
  const [collapsedTeamIds, setCollapsedTeamIds] = useState<Record<string, boolean>>({});

  // Content strip local state
  const [facts, setFacts] = useState<FactItem[]>(
    settings.content?.facts && settings.content.facts.length > 0
      ? settings.content.facts
      : defaultContent.facts
  );

  const [highlights, setHighlights] = useState<HighlightItem[]>(
    settings.content?.highlights && settings.content.highlights.length > 0
      ? settings.content.highlights
      : defaultContent.highlights
  );

  const [timeline, setTimeline] = useState<TimelineMilestone[]>(
    settings.content?.timeline && settings.content.timeline.length > 0
      ? settings.content.timeline
      : defaultContent.timeline
  );

  const [faqs, setFaqs] = useState<FaqItem[]>(
    settings.content?.faqs && settings.content.faqs.length > 0
      ? settings.content.faqs
      : defaultContent.faqs
  );

  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify({
      siteInfo: { ...settings.site_info },
      heroSlides: (() => {
        const existingSlides = settings.media?.heroSlides;
        if (existingSlides && existingSlides.length > 0) {
          return existingSlides.map((slide, idx) => ({
            ...slide,
            description:
              slide.description !== undefined
                ? slide.description
                : idx === 0
                  ? settings.site_info.heroDescription || ""
                  : "",
          }));
        }
        return defaultMedia.heroSlides.map((slide, idx) => ({
          ...slide,
          eyebrow: idx === 0 ? settings.site_info.heroEyebrow || slide.eyebrow : slide.eyebrow,
          title: idx === 0 ? settings.site_info.heroHeadline || slide.title : slide.title,
          subtitle: idx === 0 ? settings.site_info.heroSubheadline || slide.subtitle : slide.subtitle,
          description: idx === 0 ? settings.site_info.heroDescription || "" : "",
        }));
      })(),
      bottomHighlights:
        settings.site_info.bottomHighlights && settings.site_info.bottomHighlights.length > 0
          ? settings.site_info.bottomHighlights
          : [
              "Industrial Hub Development",
              "Industrial Plot Development",
              "Residential Land Development",
              "Real Estate Development",
            ],
      overviewParagraphs:
        settings.site_info.overviewParagraphs && settings.site_info.overviewParagraphs.length > 0
          ? settings.site_info.overviewParagraphs
          : [
              "MAAS Industrial Ventures Pvt. Limited is a land and real estate development company specialising in industrial and residential development. We focus on identifying land opportunities, planning and developing integrated industrial hubs, creating industrial plots and developing residential plotted projects.",
              "We are developers who believe that every piece of land has the potential to become something greater. From developing industrial hubs that provide opportunities for businesses and manufacturers to create residential developments for individuals and families, our aim is to transform land into well-planned destinations.",
              "Our work goes beyond selling land. We focus on the development process — from land identification and planning to project development and offering developed plots to buyers. Through our projects, we aim to create opportunities for businesses, entrepreneurs, investors and communities.",
            ],
      verticals: settings.verticals && settings.verticals.length > 0 ? settings.verticals : defaultVerticals,
      visionMission: settings.vision_mission || defaultVisionMission,
      team: Array.isArray(settings.team) ? settings.team : defaultTeam,
      facts: settings.content?.facts && settings.content.facts.length > 0 ? settings.content.facts : defaultContent.facts,
      highlights: settings.content?.highlights && settings.content.highlights.length > 0 ? settings.content.highlights : defaultContent.highlights,
      timeline: settings.content?.timeline && settings.content.timeline.length > 0 ? settings.content.timeline : defaultContent.timeline,
      faqs: settings.content?.faqs && settings.content.faqs.length > 0 ? settings.content.faqs : defaultContent.faqs,
    })
  );

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        siteInfo,
        heroSlides,
        bottomHighlights,
        overviewParagraphs,
        verticals,
        visionMission,
        team,
        facts,
        highlights,
        timeline,
        faqs,
      }),
    [siteInfo, heroSlides, bottomHighlights, overviewParagraphs, verticals, visionMission, team, facts, highlights, timeline, faqs]
  );
  const isDirty = currentSnapshot !== savedSnapshot;

  const [saving, setSaving] = useState(false);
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

  function addToast(type: "success" | "error" | "info", title: string, message?: string) {
    const id = "toast-" + Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleHeroSlideUpload(slideIndex: number | "new", e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSlideIdx(slideIndex);
    try {
      const url = await uploadImage(file, { maxDimension: 2200, quality: 0.85 });
      if (slideIndex === "new") {
        const nextSlide: HeroSlide = {
          id: `slide-${Date.now()}`,
          src: url,
          alt: "MAAS Industrial Ventures Aerial Perspective",
          eyebrow: `${siteInfo.shortName || "MAAS"} · LAND & REAL ESTATE DEVELOPERS`,
          title: "Developing Land. Building Opportunities.",
          subtitle: "Purpose-built industrial hubs and planned residential corridors.",
          description: "",
        };
        const nextSlides = [...heroSlides, nextSlide];
        setHeroSlides(nextSlides);
        setPreviewSlideIdx(nextSlides.length - 1);
        addToast("info", "New slide uploaded", "Click 'Save All Changes' to publish.");
      } else {
        const nextSlides = [...heroSlides];
        nextSlides[slideIndex] = { ...nextSlides[slideIndex], src: url };
        setHeroSlides(nextSlides);
        addToast("info", "Slide image updated", "Click 'Save All Changes' to publish.");
      }
    } catch (err) {
      addToast("error", "Upload failed", err instanceof Error ? err.message : "Could not upload image");
    } finally {
      setUploadingSlideIdx(null);
    }
  }

  function handleMoveHeroSlide(fromIndex: number, direction: "up" | "down") {
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= heroSlides.length) return;
    const nextSlides = [...heroSlides];
    const [moved] = nextSlides.splice(fromIndex, 1);
    nextSlides.splice(toIndex, 0, moved);
    setHeroSlides(nextSlides);
    setPreviewSlideIdx(toIndex);
  }

  function handleDeleteHeroSlide(slideIndex: number) {
    if (heroSlides.length <= 1) {
      addToast("error", "Cannot delete", "At least one hero slide is required on the homepage.");
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: "Remove Hero Slide",
      message: `Remove Slide 0${slideIndex + 1} from the homepage carousel?`,
      action: () => {
        const nextSlides = heroSlides.filter((_, idx) => idx !== slideIndex);
        setHeroSlides(nextSlides);
        setPreviewSlideIdx((prev) => Math.min(prev, Math.max(nextSlides.length - 1, 0)));
      },
    });
  }

  async function handleTeamPhotoUpload(memberIndex: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTeamIdx(memberIndex);
    try {
      const url = await uploadImage(file, { maxDimension: 1200, quality: 0.85 });
      const next = [...team];
      next[memberIndex] = { ...next[memberIndex], photo: url };
      setTeam(next);
      addToast("info", "Team photo uploaded", "Click 'Save All Changes' to publish.");
    } catch (err) {
      addToast("error", "Upload failed", err instanceof Error ? err.message : "Could not upload image");
    } finally {
      setUploadingTeamIdx(null);
    }
  }

  function handleMoveTeamMember(fromIndex: number, direction: "up" | "down") {
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= team.length) return;
    const next = [...team];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setTeam(next);
  }

  function handleAddTeamMember() {
    setTeam([
      ...team,
      {
        id: `team-${Date.now()}`,
        name: "New Team Member",
        role: "Senior Advisor / Director",
        department: "Advisory",
        bio: "Experienced specialist overseeing industrial park planning, client advisory, and timely project delivery.",
        photo: "",
        phone: "",
        email: "",
        linkedin: "",
        instagram: "",
        facebook: "",
        twitter: "",
        youtube: "",
      },
    ]);
  }

  function handleDeleteTeamMember(idx: number) {
    setConfirmDialog({
      isOpen: true,
      title: "Remove Team Member",
      message: `Remove ${team[idx]?.name || `Member #${idx + 1}`} from the /about page team roster?`,
      action: () => {
        setTeam(team.filter((_, i) => i !== idx));
      },
    });
  }

  async function handleSaveAll() {
    setSaving(true);
    try {
      const firstSlide = heroSlides[0];
      const nextSiteInfo = {
        ...siteInfo,
        ...(firstSlide
          ? {
              heroEyebrow: firstSlide.eyebrow ?? siteInfo.heroEyebrow,
              heroHeadline: firstSlide.title ?? siteInfo.heroHeadline,
              heroSubheadline: firstSlide.subtitle ?? siteInfo.heroSubheadline,
              heroDescription: firstSlide.description ?? siteInfo.heroDescription,
            }
          : {}),
        bottomHighlights,
        overviewParagraphs,
      };
      const nextMedia = {
        ...settings.media,
        heroSlides,
        hero: firstSlide?.src || settings.media?.hero || "/images/maas/gate-view.jpg",
      };

      await onUpdate({
        content: { facts, highlights, timeline, faqs },
        site_info: nextSiteInfo,
        verticals,
        vision_mission: visionMission,
        media: nextMedia,
        team,
      });

      setSiteInfo(nextSiteInfo);
      setSavedSnapshot(
        JSON.stringify({
          siteInfo: nextSiteInfo,
          heroSlides,
          bottomHighlights,
          overviewParagraphs,
          verticals,
          visionMission,
          team,
          facts,
          highlights,
          timeline,
          faqs,
        })
      );
      addToast("success", "Changes Saved Successfully", "All hero slides, copy, verticals, team profiles, and FAQs are updated live.");
    } catch (err) {
      addToast("error", "Failed to save", err instanceof Error ? err.message : "Error saving");
    } finally {
      setSaving(false);
    }
  }

  function handleResetChanges() {
    try {
      const parsed = JSON.parse(savedSnapshot);
      setSiteInfo(parsed.siteInfo);
      setHeroSlides(parsed.heroSlides);
      setBottomHighlights(parsed.bottomHighlights);
      setOverviewParagraphs(parsed.overviewParagraphs);
      setVerticals(parsed.verticals);
      setVisionMission(parsed.visionMission);
      setTeam(parsed.team);
      setFacts(parsed.facts);
      setHighlights(parsed.highlights);
      setTimeline(parsed.timeline);
      setFaqs(parsed.faqs);
      addToast("info", "Edits Discarded", "Reverted back to the last saved configuration.");
    } catch {
      // Ignore parse fallback
    }
  }

  useUnsavedChanges({
    isDirty,
    isSaving: saving,
    onSave: handleSaveAll,
    onDirtyChange,
  });

  return (
    <div className="admin-card">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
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

      <MediaPickerModal
        isOpen={heroPicker.open}
        onClose={() => setHeroPicker({ open: false })}
        currentUrl={
          heroPicker.slideIndex !== undefined && heroSlides[heroPicker.slideIndex]
            ? heroSlides[heroPicker.slideIndex].src
            : undefined
        }
        title={heroPicker.slideIndex === undefined ? "Select Image for New Hero Slide" : `Choose Image for Hero Slide #${heroPicker.slideIndex + 1}`}
        onSelect={(url, alt) => {
          if (heroPicker.slideIndex === undefined) {
            const nextSlide: HeroSlide = {
              id: `slide-${Date.now()}`,
              src: url,
              alt: alt || "MAAS Industrial Ventures Aerial Perspective",
              eyebrow: `${siteInfo.shortName || "MAAS"} · LAND & REAL ESTATE DEVELOPERS`,
              title: "Developing Land. Building Opportunities.",
              subtitle: "Purpose-built industrial hubs and planned residential corridors.",
              description: "",
            };
            const nextSlides = [...heroSlides, nextSlide];
            setHeroSlides(nextSlides);
            setPreviewSlideIdx(nextSlides.length - 1);
            addToast("info", "New slide added", "Click 'Save All Changes' to publish.");
          } else {
            const nextSlides = [...heroSlides];
            nextSlides[heroPicker.slideIndex] = {
              ...nextSlides[heroPicker.slideIndex],
              src: url,
              ...(alt && !nextSlides[heroPicker.slideIndex].alt ? { alt } : {}),
            };
            setHeroSlides(nextSlides);
            addToast("info", "Slide photo updated", "Click 'Save All Changes' to publish.");
          }
          setHeroPicker({ open: false });
        }}
      />

      <MediaPickerModal
        isOpen={teamPicker.open}
        onClose={() => setTeamPicker({ open: false })}
        currentUrl={
          teamPicker.memberIndex !== undefined && team[teamPicker.memberIndex]
            ? team[teamPicker.memberIndex].photo
            : undefined
        }
        title={
          teamPicker.memberIndex !== undefined
            ? `Choose Portrait for ${team[teamPicker.memberIndex]?.name || `Member #${teamPicker.memberIndex + 1}`}`
            : "Choose Team Member Portrait"
        }
        onSelect={(url) => {
          if (teamPicker.memberIndex !== undefined) {
            const next = [...team];
            next[teamPicker.memberIndex] = { ...next[teamPicker.memberIndex], photo: url };
            setTeam(next);
            addToast("info", "Member photo selected", "Click 'Save All Changes' to publish.");
          }
          setTeamPicker({ open: false });
        }}
      />

      {/* Sleek Content Studio Action Header */}
      <div
        className="admin-content-toolbar"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "14px",
          paddingBottom: "18px",
          marginBottom: "20px",
          borderBottom: "1px solid var(--admin-border-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "rgba(212, 175, 55, 0.12)",
              border: "1px solid rgba(212, 175, 55, 0.28)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--admin-gold)",
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          </div>
          <div>
            <h2 style={{ fontSize: "18px", fontWeight: 700, color: "var(--admin-text-main)", margin: 0, letterSpacing: "-0.01em" }}>
              Website content
            </h2>
            <p style={{ fontSize: "12.5px", color: "var(--admin-text-muted)", margin: "3px 0 0 0" }}>
              Update hero copy, company story, 4 verticals, vision, and FAQs with live previews.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {isDirty && <span className="admin-dirty-pill">● Unsaved changes</span>}
          <button
            type="button"
            className="btn-gold"
            onClick={handleSaveAll}
            disabled={saving}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 22px",
              fontSize: "13.5px",
              fontWeight: 700,
              borderRadius: "6px",
              boxShadow: "0 2px 10px rgba(212, 175, 55, 0.22)",
              cursor: saving ? "not-allowed" : "pointer",
            }}
          >
            {saving ? (
              <>
                <span className="status-dot-pulse" style={{ background: "var(--white)" }} />
                <span>Saving Changes…</span>
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                <span>Save All Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div>
        <AdminTabs
          tabs={[
            { id: "hero", label: "🌟 Hero Banner & Slides", count: heroSlides.length },
            { id: "overview", label: "🏢 Company Story" },
            { id: "verticals", label: "🏗️ 4 Verticals", count: verticals.length },
            { id: "vision", label: "🧭 Vision & Philosophy" },
            { id: "team", label: "👥 Leadership & Team", count: team.length },
            { id: "public-copy", label: "🏷️ Section Headings" },
            { id: "facts", label: "📊 Project Facts", count: facts.length },
            { id: "faqs", label: "💬 Customer FAQs", count: faqs.length },
          ]}
          activeTab={activeSubTab}
          onChange={(tabId) => setActiveSubTab(tabId as typeof activeSubTab)}
        />
      </div>

      <div style={{ marginTop: "24px" }}>
        {/* 1. UNIFIED HERO BANNER & SLIDES STUDIO */}
        {activeSubTab === "hero" && (() => {
          const safePreviewIdx = Math.min(previewSlideIdx, Math.max(heroSlides.length - 1, 0));
          const previewSlide = heroSlides[safePreviewIdx] || heroSlides[0];
          return (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {/* Live Interactive Hero Preview Mockup */}
            <div className="admin-dark-preview admin-preview-dark"
              style={{
                background: previewSlide?.src
                  ? `linear-gradient(100deg, color-mix(in srgb, var(--obsidian) 92%, transparent) 0%, color-mix(in srgb, var(--obsidian) 70%, transparent) 55%, color-mix(in srgb, var(--obsidian) 48%, transparent) 100%), url("${previewSlide.src}") center / cover no-repeat`
                  : "var(--obsidian)",
                border: "1px solid var(--obsidian-border)",
                borderRadius: "6px",
                padding: "20px",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginBottom: "14px",
                  paddingBottom: "10px",
                  borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", fontWeight: 700, color: "var(--gold-light)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--gold-light)", display: "inline-block" }} />
                  Live Hero Preview (Slide 0{safePreviewIdx + 1} / 0{heroSlides.length})
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => setPreviewSlideIdx((safePreviewIdx - 1 + heroSlides.length) % heroSlides.length)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: "4px",
                      background: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.2)",
                      color: "var(--white)",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                    title="Previous Slide"
                  >
                    ‹ Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSlideIdx((safePreviewIdx + 1) % heroSlides.length)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: "4px",
                      background: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.2)",
                      color: "var(--white)",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                    title="Next Slide"
                  >
                    Next ›
                  </button>
                </div>
              </div>

              {/* Eyebrow */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "3px 10px",
                  borderRadius: "2px",
                  background: "color-mix(in srgb, var(--gold) 18%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--gold-light) 35%, transparent)",
                  color: "var(--gold-light)",
                  fontSize: "10.5px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  marginBottom: "10px",
                }}
              >
                <span>{previewSlide?.eyebrow || "MAAS INDUSTRIAL VENTURES PVT. LIMITED"}</span>
              </div>

              {/* Headline H1 */}
              <h3
                style={{
                  fontSize: "24px",
                  fontWeight: 400,
                  fontFamily: "var(--serif)",
                  color: "var(--white)",
                  lineHeight: 1.15,
                  margin: "0 0 8px 0",
                  letterSpacing: "-0.02em",
                }}
              >
                {previewSlide?.title || "Developing Land. Building Opportunities."}
              </h3>

              {/* Subheadline */}
              <p style={{ fontSize: "14px", fontWeight: 500, color: "var(--gold-light)", lineHeight: 1.4, margin: "0 0 8px 0" }}>
                {previewSlide?.subtitle || "Creating Industrial Hubs & Residential Developments for a Better Tomorrow."}
              </p>

              {/* Body Description */}
              {previewSlide?.description && (
                <p style={{ fontSize: "12.5px", color: "var(--on-dark)", lineHeight: 1.55, margin: "0 0 16px 0", maxWidth: "700px" }}>
                  {previewSlide.description}
                </p>
              )}

              {/* CTA Buttons */}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "16px", marginTop: "6px" }}>
                <span
                  style={{
                    padding: "7px 16px",
                    borderRadius: "2px",
                    background: "var(--gold-light)",
                    color: "var(--obsidian)",
                    fontWeight: 700,
                    fontSize: "11px",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                  }}
                >
                  {siteInfo.heroPrimaryBtnText || "Explore Our Projects"} ↗
                </span>
                <span
                  style={{
                    padding: "7px 16px",
                    borderRadius: "2px",
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "1px solid rgba(255, 255, 255, 0.28)",
                    color: "var(--white)",
                    fontWeight: 600,
                    fontSize: "11px",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                  }}
                >
                  {siteInfo.heroSecondaryBtnText || "Get in Touch"}
                </span>
              </div>

              {/* 4 Bottom Pillars Preview */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "8px",
                  paddingTop: "12px",
                  borderTop: "1px solid rgba(255, 255, 255, 0.12)",
                }}
              >
                {bottomHighlights.map((hl, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "6px 10px",
                      background: "color-mix(in srgb, var(--obsidian) 70%, transparent)",
                      border: "1px solid var(--obsidian-border)",
                      borderRadius: "2px",
                      fontSize: "11.5px",
                      color: "var(--on-dark)",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span style={{ color: "var(--gold-light)", fontWeight: 700 }}>0{i + 1}</span>
                    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{hl}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Unified Card 1: Hero Carousel Slides (Photo + Text Per Slide) */}
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
                <div>
                  <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>🎞️</span>
                    <span>Hero Carousel Slides (Homepage Banner)</span>
                  </h3>
                  <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: 0 }}>
                    Single source of truth for every hero slide: image, eyebrow pill, headline, subtitle, and description render 1:1 on the live website.
                  </p>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: "12.5px", padding: "7px 13px" }}
                    onClick={() => setHeroPicker({ open: true, slideIndex: undefined })}
                  >
                    + Add Slide from Library
                  </button>
                  <label className="btn-gold" style={{ cursor: "pointer", fontSize: "12.5px", padding: "7px 14px", borderRadius: "6px", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    {uploadingSlideIdx === "new" ? "Uploading..." : "+ Upload New Slide"}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      disabled={uploadingSlideIdx === "new"}
                      onChange={(e) => handleHeroSlideUpload("new", e)}
                    />
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {heroSlides.map((slide, idx) => (
                  <div
                    key={slide.id || idx}
                    style={{
                      padding: "16px",
                      background: "var(--surface)",
                      border: safePreviewIdx === idx ? "1.5px solid var(--admin-gold)" : "1px solid var(--admin-border-subtle)",
                      borderRadius: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px", paddingBottom: "10px", borderBottom: "1px solid var(--admin-border-subtle)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--admin-gold)", background: "rgba(181, 134, 48, 0.14)", padding: "3px 9px", borderRadius: "4px", letterSpacing: "0.05em" }}>
                          SLIDE 0{idx + 1} OF 0{heroSlides.length}
                        </span>
                        <strong style={{ fontSize: "13.5px", color: "var(--admin-text-main)" }}>
                          {slide.title || "Untitled Hero Slide"}
                        </strong>
                        {safePreviewIdx !== idx && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: "11px", padding: "2px 8px" }}
                            onClick={() => setPreviewSlideIdx(idx)}
                          >
                            Preview Slide
                          </button>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                        {heroSlides.length >= 2 && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: "4px 9px", fontSize: "11.5px" }}
                            onClick={() => {
                              const key = slide.id || `slide-${idx}`;
                              setCollapsedSlideIds((prev) => ({ ...prev, [key]: !prev[key] }));
                            }}
                          >
                            {collapsedSlideIds[slide.id || `slide-${idx}`] ? "Expand" : "Collapse"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "4px 9px", fontSize: "11.5px" }}
                          disabled={idx === 0}
                          onClick={() => handleMoveHeroSlide(idx, "up")}
                          title="Move Up"
                        >
                          ▲ Up
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "4px 9px", fontSize: "11.5px" }}
                          disabled={idx === heroSlides.length - 1}
                          onClick={() => handleMoveHeroSlide(idx, "down")}
                          title="Move Down"
                        >
                          ▼ Down
                        </button>
                        {heroSlides.length > 1 && (
                          <button
                            type="button"
                            className="btn-danger"
                            style={{ padding: "4px 10px", fontSize: "11.5px" }}
                            onClick={() => handleDeleteHeroSlide(idx)}
                          >
                            Delete Slide
                          </button>
                        )}
                      </div>
                    </div>

                    {!collapsedSlideIds[slide.id || `slide-${idx}`] && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "18px", alignItems: "start" }}>
                      <div>
                        <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", borderRadius: "4px", overflow: "hidden", border: "1px solid var(--admin-border-subtle)", background: "var(--obsidian)" }}>
                          {slide.src && (
                            <Image
                              src={slide.src}
                              alt={slide.alt || slide.title}
                              fill
                              style={{ objectFit: "cover" }}
                              unoptimized={slide.src.endsWith(".svg") || slide.src.startsWith("data:")}
                            />
                          )}
                        </div>
                        <p style={{ fontSize: "11px", color: "var(--admin-text-dim)", margin: "6px 0 0" }}>
                          Recommended: 16:9 landscape (e.g. 1920×1080px).
                        </p>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "10px" }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: "12px", padding: "7px 10px" }}
                            onClick={() => setHeroPicker({ open: true, slideIndex: idx })}
                          >
                            🖼️ Library
                          </button>
                          <label className="btn-secondary" style={{ fontSize: "12px", padding: "7px 10px", textAlign: "center", cursor: "pointer" }}>
                            {uploadingSlideIdx === idx ? "Uploading..." : "📁 Upload New"}
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: "none" }}
                              disabled={uploadingSlideIdx === idx}
                              onChange={(e) => handleHeroSlideUpload(idx, e)}
                            />
                          </label>
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div>
                          <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                            Category Eyebrow Pill
                          </label>
                          <input
                            type="text"
                            className="admin-input"
                            value={slide.eyebrow || ""}
                            onChange={(e) => {
                              const next = [...heroSlides];
                              next[idx] = { ...next[idx], eyebrow: e.target.value };
                              setHeroSlides(next);
                              setPreviewSlideIdx(idx);
                            }}
                            placeholder="e.g. MAAS INDUSTRIAL VENTURES PVT. LIMITED"
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                            Main Slide Headline (H1 Serif)
                          </label>
                          <input
                            type="text"
                            className="admin-input"
                            value={slide.title}
                            onChange={(e) => {
                              const next = [...heroSlides];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setHeroSlides(next);
                              setPreviewSlideIdx(idx);
                            }}
                            placeholder="e.g. Developing Land. Building Opportunities."
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                            Subheading Copy (Gold Accent)
                          </label>
                          <input
                            type="text"
                            className="admin-input"
                            value={slide.subtitle}
                            onChange={(e) => {
                              const next = [...heroSlides];
                              next[idx] = { ...next[idx], subtitle: e.target.value };
                              setHeroSlides(next);
                              setPreviewSlideIdx(idx);
                            }}
                            placeholder="e.g. Creating Industrial Hubs & Residential Developments for a Better Tomorrow."
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                            Slide Description Paragraph (Optional)
                          </label>
                          <textarea
                            rows={2}
                            className="admin-textarea"
                            value={slide.description || ""}
                            onChange={(e) => {
                              const next = [...heroSlides];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setHeroSlides(next);
                              setPreviewSlideIdx(idx);
                            }}
                            placeholder="Supporting narrative paragraph below the subheading..."
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                            Image Alt Text (SEO &amp; Accessibility)
                          </label>
                          <input
                            type="text"
                            className="admin-input"
                            value={slide.alt}
                            onChange={(e) => {
                              const next = [...heroSlides];
                              next[idx] = { ...next[idx], alt: e.target.value };
                              setHeroSlides(next);
                            }}
                            placeholder="Describe the hero photograph for search engines"
                          />
                        </div>
                      </div>
                    </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Card 2: Call to Action Buttons */}
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>🔘</span>
                <span>Call to Action Button Labels</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 16px 0" }}>
                Labels for the primary action button (jumps to Projects) and secondary button (opens Contact/Enquiry).
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                <div className="admin-field">
                  <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Primary Button Label (Gold Fill)
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.heroPrimaryBtnText || "Explore Our Projects"}
                    onChange={(e) => setSiteInfo({ ...siteInfo, heroPrimaryBtnText: e.target.value })}
                    placeholder="Explore Our Projects"
                  />
                </div>

                <div className="admin-field">
                  <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Secondary Button Label (Outline)
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.heroSecondaryBtnText || "Get in Touch"}
                    onChange={(e) => setSiteInfo({ ...siteInfo, heroSecondaryBtnText: e.target.value })}
                    placeholder="Get in Touch"
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Location Bar & Glance Highlight Pills */}
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>📌</span>
                <span>Location Bar &amp; Glance Highlight Pills</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 16px 0" }}>
                The 4 quick-glance service pills and location badge pinned beneath the hero banner.
              </p>

              <div className="admin-field admin-field-full" style={{ marginBottom: "16px" }}>
                <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                  Location Pin Tag
                </label>
                <input
                  type="text"
                  className="admin-input"
                  value={siteInfo.locationHighlight || "Industrial & Residential Land Development | India"}
                  onChange={(e) => setSiteInfo({ ...siteInfo, locationHighlight: e.target.value })}
                  placeholder="e.g. Industrial & Residential Land Development | India"
                />
              </div>

              <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "8px", display: "block" }}>
                Bottom 4 Highlight Pills
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "10px" }}>
                {bottomHighlights.map((hl, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px 12px",
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--admin-border-subtle)",
                      borderRadius: "8px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "var(--admin-gold)",
                        padding: "3px 7px",
                        background: "rgba(212, 175, 55, 0.12)",
                        borderRadius: "4px",
                        flexShrink: 0,
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <input
                      type="text"
                      className="admin-input"
                      value={hl}
                      style={{ padding: "6px 10px", fontSize: "12.5px" }}
                      onChange={(e) => {
                        const next = [...bottomHighlights];
                        next[idx] = e.target.value;
                        setBottomHighlights(next);
                      }}
                    />
                    <button
                      type="button"
                      className="btn-danger"
                      style={{ padding: "6px 10px", flexShrink: 0 }}
                      onClick={() => setBottomHighlights(bottomHighlights.filter((_, i) => i !== idx))}
                      title="Remove highlight"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginTop: "12px" }}>
                {bottomHighlights.length < 6 ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                    onClick={() => setBottomHighlights([...bottomHighlights, "New Development Highlight"])}
                  >
                    <span>+</span>
                    <span>Add Highlight Pill</span>
                  </button>
                ) : <span />}
              </div>
            </div>
          </div>
          );
        })()}

        {/* 2. OVERVIEW / COMPANY STORY TAB */}
        {activeSubTab === "overview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>📖</span>
                <span>Company Story Headline &amp; Narrative (Homepage + /about)</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 16px 0" }}>
                Unified editor for the Homepage Company Overview band and the dedicated /about page.
              </p>

              <div className="admin-form-grid" style={{ gap: "16px", marginBottom: "18px" }}>
                <div className="admin-field">
                  <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Overview Eyebrow Tag (Homepage + /about)
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.overviewEyebrow || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, overviewEyebrow: e.target.value })}
                    placeholder="e.g. OUR EXPERTISE & DEVELOPMENT VISION"
                  />
                </div>

                <div className="admin-field">
                  <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Overview CTA Button Label (Homepage)
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.overviewCtaText || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, overviewCtaText: e.target.value })}
                    placeholder="e.g. Read Our Company Story"
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Company Story Main Headline (Homepage + /about H1)
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.overviewHeadline || "We Develop Land. We Build Destinations. We Create Opportunities."}
                    onChange={(e) => setSiteInfo({ ...siteInfo, overviewHeadline: e.target.value })}
                    placeholder="e.g. We Develop Land. We Build Destinations. We Create Opportunities."
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Executive Introduction Lead (/about Hero Lead)
                  </label>
                  <textarea
                    rows={2}
                    className="admin-textarea"
                    value={siteInfo.introduction || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, introduction: e.target.value })}
                    placeholder="A considered land development enterprise engineering institutional manufacturing estates..."
                  />
                </div>
              </div>

              <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                Narrative Paragraphs (Official Corporate Profile)
              </label>
              <p style={{ fontSize: "11.5px", color: "var(--admin-text-muted)", margin: "0 0 10px 0" }}>
                Paragraphs 01 &amp; 02 show on the Homepage Overview section; all paragraphs appear in full on /about.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {overviewParagraphs.map((para, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "14px 16px",
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--admin-border-subtle)",
                      borderRadius: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--admin-gold)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Paragraph 0{idx + 1}
                      </span>
                      {overviewParagraphs.length > 1 && (
                        <button
                          type="button"
                          className="btn-danger"
                          style={{ padding: "3px 8px", fontSize: "11px" }}
                          onClick={() => setOverviewParagraphs(overviewParagraphs.filter((_, i) => i !== idx))}
                          title="Remove paragraph"
                        >
                          ✕ Remove
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      className="admin-textarea"
                      value={para}
                      onChange={(e) => {
                        const next = [...overviewParagraphs];
                        next[idx] = e.target.value;
                        setOverviewParagraphs(next);
                      }}
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn-secondary"
                style={{ marginTop: "14px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                onClick={() => setOverviewParagraphs([...overviewParagraphs, "New company overview paragraph detailing expansion, zoning compliance, or client benefits."])}
              >
                <span>+</span>
                <span>Add Story Paragraph</span>
              </button>
            </div>
          </div>
        )}

        {activeSubTab === "public-copy" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {copySections.map((sec, secIdx) => (
              <div
                key={secIdx}
                className="admin-card-inner"
                style={{
                  padding: "20px",
                  background: "var(--admin-bg-card-subtle)",
                  borderRadius: "10px",
                  border: "1px solid var(--admin-border-subtle)",
                }}
              >
                <div style={{ marginBottom: "16px" }}>
                  <h3 style={{ fontSize: "15px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0" }}>
                    {sec.title}
                  </h3>
                  <p style={{ fontSize: "12.5px", color: "var(--admin-text-muted)", margin: 0 }}>
                    {sec.desc}
                  </p>
                </div>

                <div className="admin-form-grid" style={{ gap: "14px" }}>
                  {sec.fields.map((f) => (
                    <div className="admin-field admin-field-full" key={String(f.key)}>
                      <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "6px", display: "block" }}>
                        {f.label}
                      </label>
                      {f.isLong ? (
                        <textarea
                          rows={2}
                          className="admin-textarea"
                          value={String(siteInfo[f.key] || "")}
                          onChange={(e) => setSiteInfo({ ...siteInfo, [f.key]: e.target.value })}
                          placeholder={f.placeholder}
                        />
                      ) : (
                        <input
                          type="text"
                          className="admin-input"
                          value={String(siteInfo[f.key] || "")}
                          onChange={(e) => setSiteInfo({ ...siteInfo, [f.key]: e.target.value })}
                          placeholder={f.placeholder}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3. VERTICALS TAB */}
        {activeSubTab === "verticals" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>🏷️</span>
                <span>Verticals Section Heading (Homepage + /about)</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 16px 0" }}>
                Controls the heading and summary introducing the 4 verticals section.
              </p>
              <div className="admin-form-grid" style={{ gap: "14px" }}>
                <div className="admin-field">
                  <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Verticals Eyebrow
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.verticalsEyebrow || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, verticalsEyebrow: e.target.value })}
                    placeholder="e.g. CORE CAPABILITIES"
                  />
                </div>
                <div className="admin-field">
                  <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Verticals Headline
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.verticalsHeadline || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, verticalsHeadline: e.target.value })}
                    placeholder="e.g. Four Pillars of Strategic Development"
                  />
                </div>
                <div className="admin-field admin-field-full">
                  <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Verticals Summary Description
                  </label>
                  <textarea
                    rows={2}
                    className="admin-textarea"
                    value={siteInfo.verticalsDescription || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, verticalsDescription: e.target.value })}
                    placeholder="Delivering end-to-end industrial infrastructure and plotted township developments."
                  />
                </div>
              </div>
            </div>

            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>🏗️</span>
                <span>4 Core Development Verticals</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 18px 0" }}>
                The 4 operational pillars displayed in the interactive grid on the homepage.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "16px" }}>
                {verticals.map((vert, idx) => (
                  <div
                    key={vert.id || idx}
                    style={{
                      padding: "16px",
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--admin-border-subtle)",
                      borderRadius: "8px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--admin-gold)", padding: "3px 8px", background: "rgba(212, 175, 55, 0.12)", borderRadius: "4px" }}>
                        VERTICAL 0{idx + 1}
                      </span>
                      <input
                        type="text"
                        className="admin-input"
                        value={vert.tag || "Vertical"}
                        style={{ width: "150px", padding: "4px 8px", fontSize: "11.5px" }}
                        placeholder="Tag e.g. Industrial Hubs"
                        onChange={(e) => {
                          const next = [...verticals];
                          next[idx] = { ...vert, tag: e.target.value };
                          setVerticals(next);
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                        Vertical Title
                      </label>
                      <input
                        type="text"
                        className="admin-input"
                        value={vert.title}
                        onChange={(e) => {
                          const next = [...verticals];
                          next[idx] = { ...vert, title: e.target.value };
                          setVerticals(next);
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                        Description
                      </label>
                      <textarea
                        rows={3}
                        className="admin-textarea"
                        value={vert.description}
                        onChange={(e) => {
                          const next = [...verticals];
                          next[idx] = { ...vert, description: e.target.value };
                          setVerticals(next);
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 4. VISION & MISSION TAB */}
        {activeSubTab === "vision" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "20px" }}>
            <div
              className="admin-card-inner"
              style={{
                padding: "20px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>🎯</span>
                <span>Our Vision</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 12px 0" }}>
                Long-term development aspiration.
              </p>
              <textarea
                rows={4}
                className="admin-textarea"
                value={visionMission.vision}
                onChange={(e) => setVisionMission({ ...visionMission, vision: e.target.value })}
              />
            </div>

            <div
              className="admin-card-inner"
              style={{
                padding: "20px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>🚀</span>
                <span>Our Mission</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 12px 0" }}>
                Day-to-day operational commitment.
              </p>
              <textarea
                rows={4}
                className="admin-textarea"
                value={visionMission.mission}
                onChange={(e) => setVisionMission({ ...visionMission, mission: e.target.value })}
              />
            </div>

            <div
              className="admin-card-inner"
              style={{
                padding: "20px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
                gridColumn: "1 / -1",
              }}
            >
              <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>🧭</span>
                <span>Our Development Philosophy</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 14px 0" }}>
                Core guiding philosophy governing land acquisition and township planning.
              </p>
              <div style={{ marginBottom: "12px" }}>
                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                  Philosophy Headline
                </label>
                <input
                  type="text"
                  className="admin-input"
                  value={visionMission.philosophyTitle}
                  onChange={(e) => setVisionMission({ ...visionMission, philosophyTitle: e.target.value })}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                  Philosophy Narrative
                </label>
                <textarea
                  rows={3}
                  className="admin-textarea"
                  value={visionMission.philosophyText}
                  onChange={(e) => setVisionMission({ ...visionMission, philosophyText: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {/* 5. LEADERSHIP & TEAM TAB (/about) */}
        {activeSubTab === "team" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                <div>
                  <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>👥</span>
                    <span>Leadership &amp; Team Section Settings (/about)</span>
                  </h3>
                  <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: 0 }}>
                    Full admin control over visibility, section headings, portraits, roles, bios, and order on the /about page.
                  </p>
                </div>

                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "7px 12px",
                    borderRadius: "8px",
                    border: "1px solid var(--admin-border-subtle)",
                    background: "var(--surface)",
                    cursor: "pointer",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    color: "var(--admin-text-main)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={siteInfo.teamEnabled !== false}
                    onChange={(e) => setSiteInfo({ ...siteInfo, teamEnabled: e.target.checked })}
                    style={{ width: "15px", height: "15px", accentColor: "var(--gold-dark)" }}
                  />
                  <span>Show Team Section on /about</span>
                </label>
              </div>

              <div className="admin-form-grid" style={{ gap: "14px" }}>
                <div className="admin-field">
                  <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Section Eyebrow Tag
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.teamEyebrow || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, teamEyebrow: e.target.value })}
                    placeholder="e.g. Leadership & Advisory"
                  />
                </div>
                <div className="admin-field">
                  <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Section Headline
                  </label>
                  <input
                    type="text"
                    className="admin-input"
                    value={siteInfo.teamHeadline || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, teamHeadline: e.target.value })}
                    placeholder="e.g. People Behind MAAS Developments"
                  />
                </div>
                <div className="admin-field admin-field-full">
                  <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px" }}>
                    Section Description
                  </label>
                  <textarea
                    rows={2}
                    className="admin-textarea"
                    value={siteInfo.teamDescription || ""}
                    onChange={(e) => setSiteInfo({ ...siteInfo, teamDescription: e.target.value })}
                    placeholder="Experienced land planners, infrastructure engineers, and industrial advisors..."
                  />
                </div>
              </div>
            </div>

            {/* Team Roster Cards */}
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "18px" }}>
                <div>
                  <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 3px 0" }}>
                    Team Members Roster ({team.length})
                  </h3>
                  <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: 0 }}>
                    Upload portraits or leave photo empty to automatically render a branded monogram badge.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-gold"
                  style={{ fontSize: "12.5px", padding: "8px 14px", borderRadius: "6px" }}
                  onClick={handleAddTeamMember}
                >
                  + Add Team Member
                </button>
              </div>

              {team.length === 0 ? (
                <div style={{ padding: "24px", textAlign: "center", border: "1px dashed var(--admin-border-subtle)", borderRadius: "8px", color: "var(--admin-text-muted)", fontSize: "13px" }}>
                  No team members configured yet. Click <strong>+ Add Team Member</strong> above to add leadership or advisory profiles.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {team.map((member, idx) => {
                    const initials = (member.name || "M")
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase() || "")
                      .join("") || "MV";

                    return (
                      <div
                        key={member.id || idx}
                        style={{
                          padding: "16px",
                          background: "var(--surface)",
                          border: "1px solid var(--admin-border-subtle)",
                          borderRadius: "10px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px", paddingBottom: "10px", borderBottom: "1px solid var(--admin-border-subtle)" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--admin-gold)", background: "rgba(181, 134, 48, 0.14)", padding: "3px 9px", borderRadius: "4px" }}>
                              MEMBER 0{idx + 1} OF 0{team.length}
                            </span>
                            <strong style={{ fontSize: "13.5px", color: "var(--admin-text-main)" }}>
                              {member.name || "Unnamed Member"}
                            </strong>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                            {team.length >= 2 && (
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: "4px 9px", fontSize: "11.5px" }}
                                onClick={() => {
                                  const key = member.id || `member-${idx}`;
                                  setCollapsedTeamIds((prev) => ({ ...prev, [key]: !prev[key] }));
                                }}
                              >
                                {collapsedTeamIds[member.id || `member-${idx}`] ? "Expand" : "Collapse"}
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: "4px 9px", fontSize: "11.5px" }}
                              disabled={idx === 0}
                              onClick={() => handleMoveTeamMember(idx, "up")}
                            >
                              ▲ Up
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: "4px 9px", fontSize: "11.5px" }}
                              disabled={idx === team.length - 1}
                              onClick={() => handleMoveTeamMember(idx, "down")}
                            >
                              ▼ Down
                            </button>
                            <button
                              type="button"
                              className="btn-danger"
                              style={{ padding: "4px 10px", fontSize: "11.5px" }}
                              onClick={() => handleDeleteTeamMember(idx)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {!collapsedTeamIds[member.id || `member-${idx}`] && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "18px", alignItems: "start" }}>
                          <div>
                            <div
                              style={{
                                position: "relative",
                                width: "100%",
                                maxWidth: "240px",
                                aspectRatio: "4 / 3",
                                borderRadius: "8px",
                                overflow: "hidden",
                                border: "1px solid var(--admin-border-subtle)",
                                background: "var(--surface-subtle)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {member.photo ? (
                                <Image
                                  src={member.photo}
                                  alt={member.name || "Team Member"}
                                  fill
                                  style={getTeamPhotoStyle(member.photoPosition)}
                                  unoptimized={member.photo.endsWith(".svg") || member.photo.startsWith("data:")}
                                />
                              ) : (
                                <div style={{ textAlign: "center", color: "var(--gold-dark)" }}>
                                  <div style={{ fontSize: "28px", fontWeight: 700, fontFamily: "serif", letterSpacing: "0.06em" }}>{initials}</div>
                                  <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)", marginTop: "4px" }}>Monogram Mode</div>
                                </div>
                              )}
                            </div>

                            <div style={{ maxWidth: "240px", marginTop: "8px" }}>
                              <label style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                Photo Framing
                              </label>
                              <select
                                className="admin-select"
                                style={{ width: "100%" }}
                                value={member.photoPosition || "upper"}
                                onChange={(e) => {
                                  const next = [...team];
                                  next[idx] = { ...next[idx], photoPosition: e.target.value as TeamPhotoPosition };
                                  setTeam(next);
                                }}
                              >
                                <option value="upper">Upper Face (Recommended)</option>
                                <option value="top">Top Edge</option>
                                <option value="center">Center Crop</option>
                                <option value="contain">Fit Whole Photo (No Crop)</option>
                              </select>
                              <p style={{ fontSize: "11px", color: "var(--admin-text-dim)", margin: "4px 0 0" }}>
                                Best: 4:3 upper-body headshot.
                              </p>
                            </div>

                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px", maxWidth: "240px" }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ flex: 1, fontSize: "11.5px", padding: "6px 8px" }}
                                onClick={() => setTeamPicker({ open: true, memberIndex: idx })}
                              >
                                🖼️ Library
                              </button>
                              <label className="btn-secondary" style={{ flex: 1, fontSize: "11.5px", padding: "6px 8px", textAlign: "center", cursor: "pointer" }}>
                                {uploadingTeamIdx === idx ? "Uploading…" : "📁 Upload"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: "none" }}
                                  disabled={uploadingTeamIdx === idx}
                                  onChange={(e) => handleTeamPhotoUpload(idx, e)}
                                />
                              </label>
                              {member.photo && (
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  style={{ width: "100%", fontSize: "11px", padding: "4px 8px" }}
                                  onClick={() => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], photo: "" };
                                    setTeam(next);
                                  }}
                                >
                                  Clear Photo (Use Monogram)
                                </button>
                              )}
                            </div>
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))", gap: "10px" }}>
                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  Full Name
                                </label>
                                <input
                                  type="text"
                                  className="admin-input"
                                  value={member.name}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], name: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="e.g. Rajeshwar Sharma"
                                />
                              </div>

                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  Role / Designation
                                </label>
                                <input
                                  type="text"
                                  className="admin-input"
                                  value={member.role}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], role: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="e.g. Managing Director"
                                />
                              </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))", gap: "10px" }}>
                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  Department Badge (Optional)
                                </label>
                                <input
                                  type="text"
                                  className="admin-input"
                                  value={member.department || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], department: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="e.g. Land Strategy"
                                />
                              </div>

                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  Mobile Number (Optional)
                                </label>
                                <input
                                  type="tel"
                                  className="admin-input"
                                  value={member.phone || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], phone: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="+91 98765 43210"
                                />
                              </div>

                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  Direct Email (Optional)
                                </label>
                                <input
                                  type="email"
                                  className="admin-input"
                                  value={member.email || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], email: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="director@maasventures.com"
                                />
                              </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))", gap: "10px" }}>
                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  LinkedIn URL (Optional)
                                </label>
                                <input
                                  type="url"
                                  className="admin-input"
                                  value={member.linkedin || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], linkedin: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="https://linkedin.com/in/..."
                                />
                              </div>

                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  Instagram URL (Optional)
                                </label>
                                <input
                                  type="url"
                                  className="admin-input"
                                  value={member.instagram || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], instagram: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="https://instagram.com/..."
                                />
                              </div>

                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  Facebook URL (Optional)
                                </label>
                                <input
                                  type="url"
                                  className="admin-input"
                                  value={member.facebook || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], facebook: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="https://facebook.com/..."
                                />
                              </div>

                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  X / Twitter URL (Optional)
                                </label>
                                <input
                                  type="url"
                                  className="admin-input"
                                  value={member.twitter || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], twitter: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="https://x.com/..."
                                />
                              </div>

                              <div>
                                <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                  YouTube URL (Optional)
                                </label>
                                <input
                                  type="url"
                                  className="admin-input"
                                  value={member.youtube || ""}
                                  onChange={(e) => {
                                    const next = [...team];
                                    next[idx] = { ...next[idx], youtube: e.target.value };
                                    setTeam(next);
                                  }}
                                  placeholder="https://youtube.com/..."
                                />
                              </div>
                            </div>

                            <div>
                              <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                                Profile Bio &amp; Responsibilities
                              </label>
                              <textarea
                                rows={2}
                                className="admin-textarea"
                                value={member.bio}
                                onChange={(e) => {
                                  const next = [...team];
                                  next[idx] = { ...next[idx], bio: e.target.value };
                                  setTeam(next);
                                }}
                                placeholder="Short background on experience, domain expertise, and development oversight..."
                              />
                            </div>
                          </div>
                        </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 6. FACTS STRIP TAB */}
        {activeSubTab === "facts" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>📊</span>
                <span>Project Facts Summary Strip</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 18px 0" }}>
                The key metrics displayed in the horizontal summary bar below the hero (e.g. 150+ Acres, 45m Road).
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                {facts.map((fact, idx) => (
                  <div
                    key={fact.id || idx}
                    style={{
                      padding: "14px 16px",
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--admin-border-subtle)",
                      borderRadius: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--admin-gold)" }}>
                        METRIC #{idx + 1}
                      </span>
                      {facts.length > 1 && (
                        <button
                          type="button"
                          className="btn-danger"
                          style={{ padding: "2px 7px", fontSize: "11px" }}
                          onClick={() => setFacts(facts.filter((_, i) => i !== idx))}
                          title="Remove metric"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <div>
                        <label style={{ fontSize: "11.5px", color: "var(--admin-text-muted)", display: "block", marginBottom: "2px" }}>
                          Label / Specification
                        </label>
                        <input
                          type="text"
                          className="admin-input"
                          value={fact.label}
                          onChange={(e) => {
                            const next = [...facts];
                            next[idx] = { ...fact, label: e.target.value };
                            setFacts(next);
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: "11.5px", color: "var(--admin-text-muted)", display: "block", marginBottom: "2px" }}>
                          Value / Magnitude
                        </label>
                        <input
                          type="text"
                          className="admin-input"
                          value={fact.value}
                          onChange={(e) => {
                            const next = [...facts];
                            next[idx] = { ...fact, value: e.target.value };
                            setFacts(next);
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn-secondary"
                style={{ marginTop: "16px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                onClick={() => setFacts([...facts, { id: `fact-${Date.now()}`, label: "Parameter", value: "Value" }])}
              >
                <span>+</span>
                <span>Add Project Fact</span>
              </button>
            </div>
          </div>
        )}

        {/* 6. FAQS TAB */}
        {activeSubTab === "faqs" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              className="admin-card-inner"
              style={{
                padding: "22px",
                background: "var(--admin-bg-card-subtle)",
                borderRadius: "10px",
                border: "1px solid var(--admin-border-subtle)",
              }}
            >
              <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--admin-text-main)", margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>💬</span>
                <span>Customer Frequently Asked Questions (FAQ)</span>
              </h3>
              <p style={{ fontSize: "12px", color: "var(--admin-text-muted)", margin: "0 0 18px 0" }}>
                The interactive accordions answering buyer questions on permissions, sizing, utilities, and pricing.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {faqs.map((faq, idx) => (
                  <div
                    key={faq.id || idx}
                    style={{
                      padding: "16px",
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--admin-border-subtle)",
                      borderRadius: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--admin-gold)" }}>
                        QUESTION 0{idx + 1}
                      </span>
                      <button
                        type="button"
                        className="btn-danger"
                        style={{ padding: "3px 8px", fontSize: "11px" }}
                        onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                        title="Remove question"
                      >
                        ✕ Remove
                      </button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div>
                        <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                          Question Text
                        </label>
                        <input
                          type="text"
                          className="admin-input"
                          value={faq.question}
                          onChange={(e) => {
                            const next = [...faqs];
                            next[idx] = { ...faq, question: e.target.value };
                            setFaqs(next);
                          }}
                          placeholder="e.g. What plot sizes are available?"
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--admin-text-main)", marginBottom: "4px", display: "block" }}>
                          Detailed Answer
                        </label>
                        <textarea
                          rows={3}
                          className="admin-textarea"
                          value={faq.answer}
                          onChange={(e) => {
                            const next = [...faqs];
                            next[idx] = { ...faq, answer: e.target.value };
                            setFaqs(next);
                          }}
                          placeholder="Answer explanation..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn-secondary"
                style={{ marginTop: "16px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                onClick={() => setFaqs([...faqs, { id: `faq-${Date.now()}`, question: "New Question?", answer: "Answer description." }])}
              >
                <span>+</span>
                <span>Add FAQ Item</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <StickySaveBar
        isDirty={isDirty}
        saving={saving}
        onSave={handleSaveAll}
        onDiscard={handleResetChanges}
        saveLabel="Save All Changes"
        sectionLabel="Page Content & Copy"
      />
    </div>
  );
}
