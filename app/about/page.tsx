import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContact } from "@/components/FloatingContact";
import { Arrow } from "@/components/ui/Arrow";
import { CardSlider } from "@/components/ui/CardSlider";
import { ExpandableProse } from "@/components/ui/ExpandableProse";
import { PurposeShowcase } from "@/components/PurposeShowcase";
import { TeamMembersSlider } from "@/components/TeamMembersSlider";
import { getAllSettings } from "@/lib/db";
import { defaultTeam } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us | MAAS Industrial Ventures Pvt. Limited",
  description:
    "Learn about MAAS Industrial Ventures Pvt. Limited — land and real estate developers creating industrial hubs, demarcated industrial plots, and residential developments across strategic corridors.",
  keywords: [
    "About MAAS Industrial Ventures",
    "industrial land developer India",
    "industrial parks Modinagar Ghaziabad",
    "Hapur industrial plots",
    "real estate development company",
  ],
  alternates: {
    canonical: "/about",
  },
};

const verticalIcons = [
  // 01: Industrial Development
  <svg key="icon-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
    <path d="M17 18h1" /><path d="M12 18h1" /><path d="M7 18h1" />
  </svg>,
  // 02: Industrial Plot Development
  <svg key="icon-1" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M3 9h18" /><path d="M3 15h18" /><path d="M9 3v18" /><path d="M15 3v18" />
  </svg>,
  // 03: Residential Development
  <svg key="icon-2" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>,
  // 04: Land & Real Estate Development
  <svg key="icon-3" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </svg>,
];

export default async function AboutPage() {
  const settings = await getAllSettings();
  const { site_info, sections, media, social_links, verticals, vision_mission: visionMission } = settings;
  const team = Array.isArray(settings.team) ? settings.team : defaultTeam;
  const showTeam = site_info.teamEnabled !== false && team.length > 0;

  const paragraphs = site_info.overviewParagraphs && site_info.overviewParagraphs.length > 0
    ? site_info.overviewParagraphs
    : [
        "MAAS Industrial Ventures Pvt. Limited is a land and real estate development company specialising in industrial and residential development. We focus on identifying land opportunities, planning and developing integrated industrial hubs, creating industrial plots and developing residential plotted projects.",
        "We are developers who believe that every piece of land has the potential to become something greater. From developing industrial hubs that provide opportunities for businesses and manufacturers to create residential developments for individuals and families, our aim is to transform land into well-planned destinations.",
        "Our work goes beyond selling land. We focus on the development process — from land identification and planning to project development and offering developed plots to buyers. Through our projects, we aim to create opportunities for businesses, entrepreneurs, investors and communities.",
      ];

  return (
    <>
      <SiteHeader
        brandName={site_info.brandName}
        logoSrc={media.logo}
        phone={site_info.phone}
        sections={sections}
      />

      <main className="about-dedicated-page" id="top">
        {/* About Visual-First Split Hero */}
        <section className="about-hero-section page-wrap">
          <div className="about-hero-split">
            <div className="about-hero-copy">
              <div className="section-label">
                <span>01</span> / Company Profile &amp; Pedigree
              </div>
              <p className="eyebrow">{site_info.overviewEyebrow || "About MAAS Industrial Ventures Pvt. Limited"}</p>
              <h1 className="about-hero-heading">
                {site_info.overviewHeadline || (
                  <>
                    We Develop Land.<br />
                    <em>We Build Destinations.</em><br />
                    We Create Opportunities.
                  </>
                )}
              </h1>
              <p className="about-hero-lead">
                {site_info.introduction || "A considered land development enterprise engineering institutional manufacturing estates, demarcated industrial plots, and planned communities."}
              </p>
              <div className="about-badge-strip">
                <span className="about-pill">
                  <span className="pill-dot" /> Institutional Clearances
                </span>
                <span className="about-pill">
                  <span className="pill-dot" /> Demarcated Possession
                </span>
                <span className="about-pill">
                  <span className="pill-dot" /> High-Load Infrastructure
                </span>
              </div>
            </div>

            {media.overviewImage?.src && (
              <div className="about-hero-media image-frame">
                <Image
                  src={media.overviewImage.src}
                  alt={media.overviewImage.alt || "MAAS Industrial Land Development"}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 48vw"
                />
                <span className="image-caption">
                  {media.overviewImage.caption || "MAAS Industrial Ventures · Developing Land. Building Opportunities."}
                </span>
                <span className="image-stamp">
                  DEVELOPING<br />DESTINATIONS
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Airy Progressive-Disclosure Narrative Band */}
        <section className="about-narrative-section page-wrap">
          <div className="about-narrative-band">
            <h2 className="about-subheading">
              Engineering Land Into Purposeful Destinations.
            </h2>
            <ExpandableProse
              paragraphs={paragraphs}
              initialCount={1}
              expandLabel="Read full company story"
              collapseLabel="Show less"
              leadClassName="narrative-lead"
              bodyClassName="narrative-p"
              className="about-narrative-prose"
            />
          </div>
        </section>

        {/* 4 Development Verticals Section */}
        <section className="about-verticals-section page-wrap" id="verticals">
          <div className="verticals-header">
            <div className="verticals-header-text">
              <div className="section-label">
                <span>02</span> / Strategic Focus
              </div>
              <p className="eyebrow">{site_info.verticalsEyebrow || "Our Focus Areas"}</p>
              <h2>{site_info.verticalsHeadline || "Our 4 Development Verticals"}</h2>
              <p className="verticals-sub">
                {site_info.verticalsDescription || "From strategic industrial manufacturing estates to planned plotted communities, our developments are engineered for long-term value."}
              </p>
            </div>
          </div>

          <CardSlider
            ariaLabel="Development Verticals"
            desktopCols={4}
            tabletCols={2}
            mobileCols={1}
            gap={20}
            className="verticals-slider"
          >
            {verticals.map((vert, idx) => (
              <div key={vert.id || idx} className="vertical-card">
                <div className="vertical-card-header">
                  <div className="vertical-card-icon" aria-hidden="true">
                    {verticalIcons[idx % verticalIcons.length]}
                  </div>
                  <div className="vertical-badge-wrap">
                    <span className="vertical-num">0{idx + 1}</span>
                    <span className="vertical-tag">{vert.tag || "Vertical"}</span>
                  </div>
                </div>
                <h3 className="vertical-title">{vert.title}</h3>
                <p className="vertical-desc">{vert.description}</p>
                <div className="vertical-card-foot">
                  <Link href="/projects" className="vertical-link">
                    <span>View Related Projects</span>
                    <Arrow diagonal />
                  </Link>
                </div>
              </div>
            ))}
          </CardSlider>
        </section>

        {/* Vision, Mission & Philosophy Feature Showcase */}
        {visionMission && (
          <section className="about-purpose-section page-wrap">
            <div className="section-label">
              <span>03</span> / Purpose &amp; Guiding Principles
            </div>
            <PurposeShowcase visionMission={visionMission} />
          </section>
        )}

        {/* Leadership & Team Section (Admin Controlled) */}
        {showTeam && (
          <section className="about-team-section page-wrap" id="team">
            <div className="team-section-header">
              <div className="section-label">
                <span>04</span> / {site_info.teamEyebrow || "Leadership & Advisory"}
              </div>
              <p className="eyebrow">{site_info.teamEyebrow || "Leadership & Advisory"}</p>
              <h2 className="about-subheading">{site_info.teamHeadline || "People Behind MAAS Developments"}</h2>
              {site_info.teamDescription && (
                <p className="team-section-lead">{site_info.teamDescription}</p>
              )}
            </div>

            <TeamMembersSlider team={team} />
          </section>
        )}

        {/* Development Standards / Why Choose MAAS */}
        <section className="about-standards-section page-wrap">
          <div className="section-label">
            <span>{showTeam ? "05" : "04"}</span> / Execution Benchmarks
          </div>
          <h2 className="about-subheading">Built to Institutional Specifications</h2>
          <CardSlider
            ariaLabel="Execution Benchmarks"
            desktopCols={4}
            tabletCols={2}
            mobileCols={1}
            gap={18}
            className="standards-slider"
          >
            <div className="standard-item">
              <span className="standard-num">01</span>
              <h4>Engineered Concrete Roads</h4>
              <p>Wide 45–52 ft heavy-duty RCC roads engineered to withstand 40+ tonne multi-axle freight and continuous container transport.</p>
            </div>
            <div className="standard-item">
              <span className="standard-num">02</span>
              <h4>Completed Plot Demarcation</h4>
              <p>Physical corner-stone demarcation and ground-level grading completed in advance for immediate construction commencement upon registration.</p>
            </div>
            <div className="standard-item">
              <span className="standard-num">03</span>
              <h4>High-Tension Dedicated Power</h4>
              <p>Dedicated industrial feeder lines, transformer substations, and planned dual storm/effluent drainage corridors.</p>
            </div>
            <div className="standard-item">
              <span className="standard-num">04</span>
              <h4>State Policy &amp; Subsidy Assistance</h4>
              <p>Facilitation of Uttar Pradesh MSME Promotion Policy 2022 benefits, capital investment subsidies, and stamp duty exemptions.</p>
            </div>
          </CardSlider>
        </section>

        {/* Direct CTA Banner */}
        <section className="about-cta-banner page-wrap">
          <div className="about-cta-card">
            <div className="about-cta-copy">
              <p className="eyebrow">Enterprise Allocation Desk</p>
              <h3>Ready to explore available land or discuss customized requirements?</h3>
              <p>Our senior advisory desk provides plot demarcations, technical dossiers, and site visit scheduling.</p>
            </div>
            <div className="about-cta-actions">
              <Link href="/projects" className="button button-gold">
                View Active Projects <Arrow diagonal />
              </Link>
              <Link href="/contact" className="button button-outline-light">
                Contact Advisory Desk <Arrow />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        brandName={site_info.brandName}
        logoSrc={media.logo}
        tagline={site_info.tagline}
        address={site_info.address}
        phone={site_info.phone}
        email={site_info.email}
        socialLinks={social_links}
      />

      <FloatingContact
        phone={site_info.phone}
        whatsapp={site_info.whatsapp}
        brochureUrl={site_info.brochureUrl}
      />
    </>
  );
}
