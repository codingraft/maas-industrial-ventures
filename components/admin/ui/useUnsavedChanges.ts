"use client";

import { useEffect, useRef } from "react";

interface UseUnsavedChangesOptions {
  isDirty: boolean;
  isSaving?: boolean;
  onSave?: () => void | Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * Synchronizes dirty status with parent navigation guards, warns on browser
 * tab close/refresh when unsaved edits exist, and binds Ctrl+S / Cmd+S to save.
 */
export function useUnsavedChanges({
  isDirty,
  isSaving = false,
  onSave,
  onDirtyChange,
}: UseUnsavedChangesOptions) {
  const saveRef = useRef(onSave);
  const dirtyChangeRef = useRef(onDirtyChange);
  saveRef.current = onSave;
  dirtyChangeRef.current = onDirtyChange;

  useEffect(() => {
    dirtyChangeRef.current?.(isDirty);
  }, [isDirty]);

  useEffect(() => {
    return () => {
      dirtyChangeRef.current?.(false);
    };
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        if (!saveRef.current) return;
        event.preventDefault();
        if (!isSaving) {
          void saveRef.current();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving]);
}
