"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { SiteSettings } from "@/lib/types";
import { LeadsTable } from "@/components/admin/LeadsTable";
import { SectionToggles, sectionDefinitions } from "@/components/admin/SectionToggles";
import { ContentManager } from "@/components/admin/ContentManager";
import { ContactSocialForm } from "@/components/admin/ContactSocialForm";
import { TrackingConfig } from "@/components/admin/TrackingConfig";
import { SeoManager } from "@/components/admin/SeoManager";
import { ConfirmModal } from "@/components/admin/AdminDialogs";
import { TableSkeleton, CardSkeleton } from "@/components/admin/ui/AdminSkeleton";
import { AdminTabIcons } from "@/components/admin/ui/AdminIcons";
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader";

// Dynamically code-split heavy studio managers so initial /admin leads page load is lightweight
const ProjectsManager = dynamic(
  () => import("@/components/admin/ProjectsManager").then((m) => m.ProjectsManager),
  {
    ssr: false,
    loading: () => <CardSkeleton />,
  }
);

const BlogManager = dynamic(
  () => import("@/components/admin/BlogManager").then((m) => m.BlogManager),
  {
    ssr: false,
    loading: () => <TableSkeleton rows={6} cols={5} />,
  }
);

const SectionImageManager = dynamic(
  () => import("@/components/admin/SectionImageManager").then((m) => m.SectionImageManager),
  {
    ssr: false,
    loading: () => <CardSkeleton />,
  }
);

const MediaLibrary = dynamic(
  () => import("@/components/admin/MediaLibrary").then((m) => m.MediaLibrary),
  {
    ssr: false,
    loading: () => <CardSkeleton />,
  }
);

const SmtpSettingsForm = dynamic(
  () => import("@/components/admin/SmtpSettingsForm").then((m) => m.SmtpSettingsForm),
  {
    ssr: false,
    loading: () => <CardSkeleton />,
  }
);

export type AdminTab =
  | "leads"
  | "projects"
  | "blogs"
  | "media_library"
  | "media"
  | "content"
  | "sections"
  | "contact"
  | "smtp"
  | "tracking"
  | "seo";

const VALID_TABS: AdminTab[] = [
  "leads",
  "projects",
  "blogs",
  "media_library",
  "media",
  "content",
  "sections",
  "contact",
  "smtp",
  "tracking",
  "seo",
];

interface AdminDashboardClientProps {
  initialSettings: SiteSettings;
  metrics: {
    totalLeads: number;
    newLeads: number;
    todayLeads: number;
  };
}

export function AdminDashboardClient({
  initialSettings,
  metrics,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("leads");
  const [settings, setSettings] = useState(initialSettings);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingNav, setPendingNav] = useState<
    { type: "tab"; tab: AdminTab } | { type: "logout" } | null
  >(null);

  const drawer = useRef<HTMLElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!sidebarOpen) return;
    const panel = drawer.current;
    const trigger = openButton.current;
    const media = window.matchMedia("(max-width: 900px)");
    const closeOnDesktop = () => { if (!media.matches) setSidebarOpen(false); };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel?.querySelector<HTMLButtonElement>(".admin-sidebar-close")?.focus();
    media.addEventListener("change", closeOnDesktop);
    return () => {
      media.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = previousOverflow;
      trigger?.focus({ preventScroll: true });
    };
  }, [sidebarOpen]);

  // Sync active tab with URL query parameter & browser history
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as AdminTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }

    const savedCollapsed = localStorage.getItem("maas_admin_sidebar_collapsed");
    if (savedCollapsed === "true") {
      setSidebarCollapsed(true);
    }

    const handlePopState = () => {
      const currentParams = new URLSearchParams(window.location.search);
      const currentTab = currentParams.get("tab") as AdminTab | null;
      if (currentTab && VALID_TABS.includes(currentTab)) {
        setActiveTab(currentTab);
      } else {
        setActiveTab("leads");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function executeTabChange(tab: AdminTab) {
    setHasUnsavedChanges(false);
    setActiveTab(tab);
    setSidebarOpen(false);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("edit");
      url.searchParams.delete("action");
      if (tab === "leads") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", tab);
      }
      if (url.href !== window.location.href) window.history.pushState({}, "", url.toString());
      document.querySelector(".admin-main-wrap")?.scrollTo(0, 0);
      window.scrollTo(0, 0);
    }
  }

  function handleTabChange(tab: AdminTab) {
    if (tab === activeTab) {
      setSidebarOpen(false);
      return;
    }
    if (hasUnsavedChanges) {
      setSidebarOpen(false);
      setPendingNav({ type: "tab", tab });
      return;
    }
    executeTabChange(tab);
  }

  function toggleSidebarCollapsed() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("maas_admin_sidebar_collapsed", String(next));
      return next;
    });
  }

  async function executeLogout() {
    setHasUnsavedChanges(false);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch {
      router.push("/admin/login");
    }
  }

  function handleLogout() {
    if (hasUnsavedChanges) {
      setPendingNav({ type: "logout" });
      return;
    }
    void executeLogout();
  }

  async function updateSettings(patch: Partial<SiteSettings>) {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error("Failed to update setting");
    const data = await res.json();
    setSettings(data.settings);
  }

  function updateSettingPart<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    return updateSettings({ [key]: value });
  }

  const activeSectionsCount = sectionDefinitions.filter(({ key }) => settings.sections[key]).length;

  const tabLabels: Record<AdminTab, { title: string; category: string; description: string }> = {
    leads: {
      title: "Leads & Inquiries",
      category: "Operations",
      description: "Review buyer enquiries, qualification stages, and follow-ups.",
    },
    projects: {
      title: "Projects Portfolio",
      category: "Operations",
      description: "Manage industrial township developments, master specifications, and brochures.",
    },
    blogs: {
      title: "Blog & Insights",
      category: "Operations",
      description: "Publish market updates, investment guides, and SEO-optimized articles.",
    },
    media_library: {
      title: "Media Library",
      category: "Operations",
      description: "Centralized storage for all uploaded banners, project photos, and blueprints.",
    },
    content: {
      title: "Page Content & Copy",
      category: "Website Content",
      description: "Unified editor for Hero Banner & Slides, Company Story, 4 Verticals, Vision, Section Headings, Facts, and FAQs.",
    },
    media: {
      title: "Visuals & Blueprints",
      category: "Website Content",
      description: "Manage Overview Section photo, Master Plan Blueprints, Project Gallery, and Brand Logo.",
    },
    sections: {
      title: "Section Toggles",
      category: "Website Content",
      description: "Turn homepage sections on or off to customize the live layout.",
    },
    contact: {
      title: "Company & Contact",
      category: "Configuration",
      description: "Update official contact details, physical office location, and social media channels.",
    },
    smtp: {
      title: "SMTP & Email Alerts",
      category: "Configuration",
      description: "Configure optional SMTP mail delivery for instant lead email notifications.",
    },
    seo: {
      title: "SEO & Social Share",
      category: "Configuration",
      description: "Configure search engine titles, meta descriptions, and OpenGraph preview cards.",
    },
    tracking: {
      title: "Analytics & Pixels",
      category: "Configuration",
      description: "Manage Google Tag Manager, Meta Pixel, and conversion tracking IDs.",
    },
  };

  return (
    <div className="admin-app-layout">
      {/* Backdrop for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left-Side Navigation Sidebar */}
      <aside
        id="admin-navigation" ref={drawer}
        aria-label="Admin navigation" role={sidebarOpen ? "dialog" : undefined} aria-modal={sidebarOpen || undefined}
        onKeyDown={event => {
          if (!sidebarOpen) return;
          if (event.key === "Escape") setSidebarOpen(false);
          if (event.key !== "Tab") return;
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a[href], button")).filter(el => el.offsetWidth > 0);
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }}
        className={`admin-sidebar ${sidebarOpen ? "is-open" : ""} ${
          sidebarCollapsed && !sidebarOpen ? "is-collapsed" : ""
        }`}
      >
        {/* Brand Header */}
        <div className="admin-sidebar-header">
          <a href="/admin" className="admin-sidebar-logo" title="MAAS Admin Dashboard">
            {sidebarCollapsed && !sidebarOpen ? (
              <Image
                src={settings.seo?.faviconUrl || "/images/maas-mark.png"}
                alt="MAAS"
                width={34}
                height={34}
                unoptimized={(settings.seo?.faviconUrl || "").endsWith(".svg") || (settings.seo?.faviconUrl || "").startsWith("data:")}
                style={{ borderRadius: "8px", objectFit: "cover" }}
              />
            ) : (
              <Image
                src="/images/maas-logo-white.svg"
                alt="MAAS Industrial Ventures"
                width={170}
                height={38}
                priority
                style={{ width: "auto", height: "30px", objectFit: "contain" }}
              />
            )}
          </a>
          <button
            type="button"
            className="admin-sidebar-close mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Navigation Section */}
        <nav className="admin-sidebar-nav">
          {(
            [
              { label: "Operations", items: ["leads", "projects", "blogs", "media_library"] },
              { label: "Website Content", items: ["content", "media", "sections"] },
              { label: "Configuration", items: ["contact", "smtp", "seo", "tracking"] },
            ] as Array<{ label: string; items: AdminTab[] }>
          ).map((group, groupIdx) => (
            <div key={group.label} className={groupIdx > 0 ? "sidebar-group-spacer" : undefined}>
              <div className="sidebar-group-label">{group.label}</div>
              {group.items.map((tab) => {
                const Icon = AdminTabIcons[tab];
                return (
                  <button
                    key={tab}
                    type="button"
                    className={`sidebar-nav-item ${activeTab === tab ? "is-active" : ""}`}
                    aria-current={activeTab === tab ? "page" : undefined}
                    onClick={() => handleTabChange(tab)}
                    title={tabLabels[tab].title}
                  >
                    <span className="sidebar-item-icon">
                      <Icon size={16} />
                    </span>
                    <span className="sidebar-item-label">{tabLabels[tab].title}</span>
                    {tab === "leads" && metrics.totalLeads > 0 && (
                      <span className="sidebar-item-badge">{metrics.totalLeads}</span>
                    )}
                    {tab === "sections" && (
                      <span className="sidebar-item-count">
                        {activeSectionsCount}/{sectionDefinitions.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="admin-sidebar-footer">
          <div className="sidebar-user-card">
            <div className="sidebar-user-avatar">AD</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Administrator</div>
              <div className="sidebar-user-role">MAAS Industrial Ventures</div>
            </div>
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div inert={sidebarOpen} className={`admin-main-wrap ${sidebarCollapsed ? "sidebar-is-collapsed" : ""}`}>
        {/* Sleek Executive Topbar */}
        <header className="admin-minimal-topbar">
          <div className="topbar-left">
            {/* Mobile Drawer Toggle */}
            <button
              type="button"
              className="sidebar-toggle-btn mobile-only"
              onClick={() => setSidebarOpen(true)}
              ref={openButton} aria-expanded={sidebarOpen} aria-controls="admin-navigation"
              aria-label="Open navigation sidebar"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </button>

            {/* Desktop Sidebar Collapse Toggle */}
            <button
              type="button"
              className="sidebar-collapse-toggle-btn desktop-only"
              onClick={toggleSidebarCollapsed}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
            </button>

            {/* Clean Breadcrumb Hierarchy */}
            <nav className="topbar-breadcrumb-nav" aria-label="Breadcrumb">
              <span className="breadcrumb-root">Admin</span>
              <span className="breadcrumb-separator" aria-hidden="true">/</span>
              <span className="breadcrumb-category">{tabLabels[activeTab].category}</span>
              <span className="breadcrumb-separator" aria-hidden="true">/</span>
              <div className="breadcrumb-active-chip">
                <span className="active-chip-title">{tabLabels[activeTab].title}</span>
              </div>
            </nav>
          </div>

          <div className="topbar-actions">
            {/* Direct Link to Live Site */}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="topbar-link-btn"
              title="Open public website in new tab"
            >
              <span>View Website</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h6v6" />
                <path d="M10 14 21 3" />
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              </svg>
            </a>

            {/* Quick Sign Out Action */}
            <button
              type="button"
              className="topbar-action-icon-btn desktop-only"
              onClick={handleLogout}
              title="Sign Out of Admin"
              aria-label="Sign Out"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
            </button>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="admin-main-content">
          {/* Unified Compact Header + KPI Metric Strip for Leads Dashboard */}
          {activeTab === "leads" && (
            <section className="inbox-overview" aria-label="Leads overview">
              <AdminPageHeader
                category={tabLabels.leads.category}
                title="Leads & Inquiries"
                description={tabLabels.leads.description}
              />
              <div className="minimal-stats-strip">
              <div
                className="minimal-stat-card"
                title="Total Enquiries received across all channels"
              >
                <span className="minimal-stat-num">{metrics.totalLeads}</span>
                <span className="minimal-stat-lbl">Total Enquiries</span>
              </div>

              <div
                className="minimal-stat-card"
                title="New Uncontacted buyer leads"
              >
                <span className="minimal-stat-num">
                  {metrics.newLeads}
                </span>
                <span className="minimal-stat-lbl">New Uncontacted</span>
              </div>

              <div
                className="minimal-stat-card"
                title="Leads submitted in the past 24 hours"
              >
                <span className="minimal-stat-num">
                  {metrics.todayLeads}
                </span>
                <span className="minimal-stat-lbl">Past 24 Hours</span>
              </div>

              <button type="button"
                className="minimal-stat-card stats-link"
                onClick={() => handleTabChange("sections")}
                title="Click to manage Section Controls"
              >
                <span className="minimal-stat-num">
                  {activeSectionsCount}/{sectionDefinitions.length}
                </span>
                <span className="minimal-stat-lbl">Active Sections</span>
              </button>
            </div>
            </section>
          )}

          {/* Active Tab Panel */}
          <div className="admin-tab-body">
            {activeTab === "leads" && <LeadsTable />}

            {activeTab === "projects" && <ProjectsManager onDirtyChange={setHasUnsavedChanges} />}

            {activeTab === "blogs" && <BlogManager onDirtyChange={setHasUnsavedChanges} />}

            {activeTab === "media_library" && <MediaLibrary />}

            {activeTab === "media" && (
              <SectionImageManager
                initialMedia={settings.media}
                onUpdate={(next) => updateSettingPart("media", next)}
              />
            )}

            {activeTab === "content" && (
              <ContentManager
                settings={settings}
                onUpdate={updateSettings}
                onDirtyChange={setHasUnsavedChanges}
              />
            )}

            {activeTab === "sections" && (
              <SectionToggles
                initialSections={settings.sections}
                onUpdate={(next) => updateSettingPart("sections", next)}
              />
            )}

            {activeTab === "contact" && (
              <ContactSocialForm
                initialSiteInfo={settings.site_info}
                initialSocialLinks={settings.social_links}
                onUpdate={updateSettings}
                onDirtyChange={setHasUnsavedChanges}
              />
            )}

            {activeTab === "smtp" && <SmtpSettingsForm onDirtyChange={setHasUnsavedChanges} />}

            {activeTab === "tracking" && (
              <TrackingConfig
                initialTracking={settings.tracking}
                onUpdate={(next) => updateSettingPart("tracking", next)}
                onDirtyChange={setHasUnsavedChanges}
              />
            )}

            {activeTab === "seo" && (
              <SeoManager
                initialSeo={settings.seo}
                media={settings.media}
                onUpdate={(next) => updateSettingPart("seo", next)}
                onDirtyChange={setHasUnsavedChanges}
              />
            )}
          </div>
        </main>
      </div>

      <ConfirmModal
        isOpen={pendingNav !== null}
        title="Unsaved Changes"
        message="You have unsaved edits on this page. Leaving now will discard them — stay on this page to save first?"
        confirmLabel="Discard & Leave"
        cancelLabel="Stay & Save"
        isDanger={true}
        onConfirm={() => {
          const target = pendingNav;
          setPendingNav(null);
          if (target?.type === "tab") {
            executeTabChange(target.tab);
          } else if (target?.type === "logout") {
            void executeLogout();
          }
        }}
        onCancel={() => setPendingNav(null)}
      />
    </div>
  );
}
