"use client";

import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/ui/Arrow";
import { CardSlider } from "@/components/ui/CardSlider";
import { ProjectItem } from "@/lib/types";

interface ProjectsSectionProps {
  projects: ProjectItem[];
  eyebrow?: string;
  headline?: string;
  description?: string;
}

export function ProjectsSection({
  projects,
  eyebrow = "Our Landmark Developments",
  headline = "Industrial Land Opportunities & Planned Developments.",
  description = "Strategically positioned along prime expressway corridors in Western Uttar Pradesh. Engineered with completed boundary demarcation, heavy concrete roads, continuous power feeds, and government policy benefits.",
}: ProjectsSectionProps) {
  if (!projects || projects.length === 0) return null;

  function handleEnquireClick(projectTitle: string) {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("open-enquiry-modal", {
          detail: {
            title: `Enquiry: ${projectTitle}`,
            project: projectTitle,
            requirement: "500 to 1,000 Sq. Yards",
          },
        })
      );
    }
  }

  return (
    <section className="projects-section section-pad" id="projects">
      <div className="page-wrap">
        <div className="section-label">
          <span>02</span> / Projects Portfolio
        </div>

        <div className="editorial-section-head">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="section-title">{headline}</h2>
            {description && <p className="editorial-head-lead">{description}</p>}
          </div>
          <Link href="/projects" className="editorial-view-all">
            View All ({projects.length}) <Arrow diagonal />
          </Link>
        </div>

        <CardSlider
          ariaLabel="Projects Portfolio"
          desktopCols={2}
          tabletCols={2}
          mobileCols={1}
          gap={32}
          className="projects-editorial-slider"
        >
          {projects.map((project, idx) => {
            const roadDisplay = /rcc|concrete/i.test(project.roadWidth)
              ? "Heavy-Duty RCC"
              : project.roadWidth.split(".")[0] || "45–52 Ft. Wide";
            const corridorDisplay =
              project.addressShort || project.location.split(",")[0] || "Delhi-NCR Corridor";

            return (
              <article
                key={project.id || idx}
                className="proj-editorial-card"
                id={`project-${project.slug}`}
              >
                <Link href={`/projects/${project.slug}`} className="proj-editorial-media">
                  <Image
                    src={
                      project.coverImage ||
                      "/images/industrial-hero.webp"
                    }
                    alt={project.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="proj-editorial-img"
                  />
                  <span className="proj-editorial-status">
                    {project.status || "Active"}
                  </span>
                </Link>

                <div className="proj-editorial-body">
                  <h3 className="proj-editorial-title">
                    <Link href={`/projects/${project.slug}`}>{project.title}</Link>
                  </h3>

                  <p className="proj-editorial-location">
                    {project.location || corridorDisplay}
                  </p>

                  <p className="proj-editorial-primary-spec">{project.plotSizes}</p>

                  <div className="proj-editorial-meta">
                    <span>{roadDisplay}</span>
                    <span className="meta-sep" aria-hidden="true">·</span>
                    <span>{corridorDisplay}</span>
                    {project.subsidiesInfo && (
                      <>
                        <span className="meta-sep" aria-hidden="true">·</span>
                        <span>UP MSME 2022</span>
                      </>
                    )}
                  </div>

                  <div className="proj-editorial-actions">
                    <Link href={`/projects/${project.slug}`} className="editorial-inline-link">
                      Explore Project <Arrow diagonal />
                    </Link>
                    <button
                      type="button"
                      className="editorial-inline-link is-muted"
                      onClick={() => handleEnquireClick(project.title)}
                      data-enquiry-trigger
                      data-enquiry-project={project.title}
                    >
                      Schedule Visit <Arrow />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </CardSlider>
      </div>
    </section>
  );
}
