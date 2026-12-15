"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface StickySaveBarProps {
  isDirty: boolean;
  saving?: boolean;
  onSave: () => void | Promise<void>;
  onDiscard?: () => void;
  saveLabel?: string;
  sectionLabel?: string;
}

/**
 * Portal-rendered sticky bottom dock shown whenever an Admin editor has pending edits,
 * keeping Save and Discard always reachable on screen without scrolling.
 */
export function StickySaveBar({
  isDirty,
  saving = false,
  onSave,
  onDiscard,
  saveLabel = "Save Changes",
  sectionLabel,
}: StickySaveBarProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isDirty || !mounted) return null;

  return createPortal(
    <div className="admin-sticky-save-bar" role="region" aria-label="Unsaved changes actions">
      <div className="sticky-save-status">
        <span className="sticky-save-dot" aria-hidden="true" />
        <div className="sticky-save-copy">
          <strong>Unsaved changes</strong>
          <span>
            {sectionLabel ? `${sectionLabel} · ` : ""}
            Press <kbd>Ctrl+S</kbd> or click Save before leaving
          </span>
        </div>
      </div>

      <div className="sticky-save-actions">
        {onDiscard && (
          <button
            type="button"
            className="sticky-save-discard"
            disabled={saving}
            onClick={onDiscard}
          >
            Discard
          </button>
        )}
        <button
          type="button"
          className="sticky-save-submit"
          disabled={saving}
          onClick={() => void onSave()}
        >
          {saving ? "Saving…" : `✓ ${saveLabel}`}
        </button>
      </div>
    </div>,
    document.body
  );
}
