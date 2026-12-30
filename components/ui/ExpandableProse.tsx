"use client";

import { useId, useState } from "react";

interface ExpandableProseProps {
  paragraphs: string[];
  initialCount?: number;
  expandLabel?: string;
  collapseLabel?: string;
  leadClassName?: string;
  bodyClassName?: string;
  className?: string;
}

/**
 * Renders the leading paragraph(s) prominently while keeping secondary paragraphs
 * in the DOM behind a smooth CSS grid collapse for SEO and progressive disclosure.
 */
export function ExpandableProse({
  paragraphs,
  initialCount = 1,
  expandLabel = "Continue reading",
  collapseLabel = "Show less",
  leadClassName = "narrative-lead",
  bodyClassName = "narrative-p",
  className = "",
}: ExpandableProseProps) {
  const [expanded, setExpanded] = useState(false);
  const regionId = useId();

  const cleanParagraphs = paragraphs.map((p) => p.trim()).filter(Boolean);
  if (cleanParagraphs.length === 0) return null;

  const visible = cleanParagraphs.slice(0, initialCount);
  const hidden = cleanParagraphs.slice(initialCount);

  return (
    <div className={`expandable-prose ${className}`}>
      {visible.map((text, idx) => (
        <p key={`vis-${idx}`} className={idx === 0 ? leadClassName : bodyClassName}>
          {text}
        </p>
      ))}

      {hidden.length > 0 && (
        <>
          <div
            id={regionId}
            className={`expandable-prose-drawer ${expanded ? "is-open" : ""}`}
            aria-hidden={!expanded}
          >
            <div className="expandable-prose-inner">
              {hidden.map((text, idx) => (
                <p key={`hid-${idx}`} className={bodyClassName}>
                  {text}
                </p>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="expandable-prose-toggle"
            aria-expanded={expanded}
            aria-controls={regionId}
            onClick={() => setExpanded((prev) => !prev)}
          >
            <span>{expanded ? collapseLabel : expandLabel}</span>
            <span className="expandable-prose-arrow" aria-hidden="true">
              {expanded ? "↑" : "↓"}
            </span>
          </button>
        </>
      )}
    </div>
  );
}
