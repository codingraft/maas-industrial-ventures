"use client";

import { CSSProperties, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { CardSlider } from "@/components/ui/CardSlider";
import {
  ContactMailIcon,
  ContactPhoneIcon,
  SocialGlyph,
  resolveSocialLinks,
} from "@/components/ui/SocialIcons";
import { TeamMember, TeamPhotoPosition } from "@/lib/types";

export function getTeamPhotoStyle(position?: TeamPhotoPosition): CSSProperties {
  switch (position) {
    case "top":
      return { objectFit: "cover", objectPosition: "50% 0%" };
    case "center":
      return { objectFit: "cover", objectPosition: "50% 50%" };
    case "contain":
      return { objectFit: "contain", objectPosition: "50% 50%", padding: "8px" };
    case "upper":
    default:
      return { objectFit: "cover", objectPosition: "50% 18%" };
  }
}

function getInitials(name?: string): string {
  return (
    (name || "M")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "MV"
  );
}

function shouldShowReadMore(bio?: string): boolean {
  if (!bio) return false;
  const trimmed = bio.trim();
  return trimmed.length > 170 || trimmed.split(/\n+/).length > 2;
}

interface TeamMembersSliderProps {
  team: TeamMember[];
}

export function TeamMembersSlider({ team }: TeamMembersSliderProps) {
  const [activeMember, setActiveMember] = useState<TeamMember | null>(null);
  const [mounted, setMounted] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!activeMember) return;
    const prevOverflow = document.body.style.overflow;
    const prevTrigger = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMember(null);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      prevTrigger?.focus?.({ preventScroll: true });
    };
  }, [activeMember]);

  const activeSocials = activeMember ? resolveSocialLinks(activeMember) : [];

  return (
    <>
      <CardSlider
        ariaLabel="Leadership and Advisory Team"
        desktopCols={3}
        tabletCols={2}
        mobileCols={1}
        gap={22}
        className="team-slider"
      >
        {team.map((member, idx) => {
          const initials = getInitials(member.name);
          const socialLinksList = resolveSocialLinks(member);
          const hasContactRow = Boolean(member.email || member.phone);
          const hasSocialRow = socialLinksList.length > 0;
          const canExpand = shouldShowReadMore(member.bio);
          const photoStyle = getTeamPhotoStyle(member.photoPosition);

          return (
            <article key={member.id || idx} className="team-card">
              <div className="team-photo-frame">
                {member.photo ? (
                  <Image
                    src={member.photo}
                    alt={member.name || "Team Member"}
                    fill
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 390px"
                    style={photoStyle}
                    unoptimized={
                      member.photo.endsWith(".svg") ||
                      member.photo.startsWith("data:")
                    }
                  />
                ) : (
                  <div className="team-monogram-fallback" aria-hidden="true">
                    <span className="team-monogram-initials">{initials}</span>
                    <span className="team-monogram-label">MAAS Leadership</span>
                  </div>
                )}
                {member.department && (
                  <span className="team-dept-badge">{member.department}</span>
                )}
              </div>

              <div className="team-card-body">
                <h3 className="team-member-name">{member.name}</h3>
                <p className="team-member-role">{member.role}</p>

                {member.bio && (
                  <div className="team-bio-wrap">
                    <p className="team-member-bio is-clamped">{member.bio}</p>
                    {canExpand && (
                      <button
                        type="button"
                        className="team-bio-more-btn"
                        onClick={() => setActiveMember(member)}
                      >
                        Read full bio <span aria-hidden="true">→</span>
                      </button>
                    )}
                  </div>
                )}

                {(hasContactRow || hasSocialRow) && (
                  <div className="team-card-footer">
                    {hasContactRow && (
                      <div className="team-contact-row">
                        {member.email && (
                          <a
                            href={`mailto:${member.email.trim()}`}
                            className="team-contact-link"
                          >
                            <ContactMailIcon />
                            <span>{member.email.trim()}</span>
                          </a>
                        )}
                        {member.phone && (
                          <a
                            href={`tel:${member.phone.trim()}`}
                            className="team-contact-link"
                          >
                            <ContactPhoneIcon />
                            <span>{member.phone.trim()}</span>
                          </a>
                        )}
                      </div>
                    )}

                    {hasSocialRow && (
                      <div
                        className="team-social-row"
                        aria-label={`${member.name} social profiles`}
                      >
                        {socialLinksList.map((social) => (
                          <a
                            key={social.key}
                            href={social.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="team-social-icon-link"
                            aria-label={social.label}
                            title={social.label}
                          >
                            <SocialGlyph channel={social.key} />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </CardSlider>

      {mounted &&
        activeMember &&
        createPortal(
          <div
            className="team-profile-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-profile-title"
            onClick={() => setActiveMember(null)}
          >
            <div
              className="team-profile-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                ref={closeBtnRef}
                type="button"
                className="team-profile-close"
                aria-label="Close profile"
                onClick={() => setActiveMember(null)}
              >
                ✕
              </button>

              <div className="team-profile-grid">
                <div className="team-profile-photo">
                  {activeMember.photo ? (
                    <Image
                      src={activeMember.photo}
                      alt={activeMember.name || "Team Member"}
                      fill
                      sizes="(max-width: 768px) 90vw, 280px"
                      style={
                        activeMember.photoPosition === "contain"
                          ? { objectFit: "contain", padding: "10px" }
                          : getTeamPhotoStyle(activeMember.photoPosition)
                      }
                      unoptimized={
                        activeMember.photo.endsWith(".svg") ||
                        activeMember.photo.startsWith("data:")
                      }
                    />
                  ) : (
                    <div className="team-monogram-fallback" aria-hidden="true">
                      <span className="team-monogram-initials">
                        {getInitials(activeMember.name)}
                      </span>
                      <span className="team-monogram-label">MAAS Leadership</span>
                    </div>
                  )}
                </div>

                <div className="team-profile-content">
                  {activeMember.department && (
                    <span className="team-profile-dept">
                      {activeMember.department}
                    </span>
                  )}
                  <h3 id="team-profile-title" className="team-profile-name">
                    {activeMember.name}
                  </h3>
                  <p className="team-profile-role">{activeMember.role}</p>

                  <div className="team-profile-bio">
                    {activeMember.bio
                      .split(/\n+/)
                      .filter(Boolean)
                      .map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                  </div>

                  {(activeMember.email ||
                    activeMember.phone ||
                    activeSocials.length > 0) && (
                    <div className="team-profile-footer">
                      <div className="team-contact-row">
                        {activeMember.email && (
                          <a
                            href={`mailto:${activeMember.email.trim()}`}
                            className="team-contact-link"
                          >
                            <ContactMailIcon />
                            <span>{activeMember.email.trim()}</span>
                          </a>
                        )}
                        {activeMember.phone && (
                          <a
                            href={`tel:${activeMember.phone.trim()}`}
                            className="team-contact-link"
                          >
                            <ContactPhoneIcon />
                            <span>{activeMember.phone.trim()}</span>
                          </a>
                        )}
                      </div>

                      {activeSocials.length > 0 && (
                        <div className="team-social-row">
                          {activeSocials.map((social) => (
                            <a
                              key={social.key}
                              href={social.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="team-social-icon-link"
                              aria-label={social.label}
                              title={social.label}
                            >
                              <SocialGlyph channel={social.key} />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
