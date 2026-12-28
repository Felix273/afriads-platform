"use client";

import { useSyncExternalStore } from "react";
import type { AdDraft } from "./ad";
import type { EnteredSale, ResultRow, Workspace } from "./types";
import { sampleRows } from "./sample";

/**
 * Preview storage: one workspace, kept in this browser only.
 * When the backend is ready, replace the functions in this file with API calls. Nothing else touches storage.
 */
const KEY = "afriads.workspace";
const listeners = new Set<() => void>();
let current: Workspace | null | undefined;

function load(): Workspace | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Workspace | null;
    return saved?.version === 1 && Array.isArray(saved.rows) ? saved : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store it, for example because it is full. */
function save(next: Workspace | null): boolean {
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    return false;
  }
  current = next;
  listeners.forEach((listener) => listener());
  return true;
}

const get = () => (current === undefined ? (current = load()) : current);

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    current = load();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** undefined while the page is still loading, null when nobody has signed up in this browser. */
export const useWorkspace = () => useSyncExternalStore<Workspace | null | undefined>(subscribe, get, () => undefined);

export const createWorkspace = (businessName: string) =>
  save({ version: 1, businessName, source: null, fileName: null, rows: [], enteredSales: [] });

function update(change: (workspace: Workspace) => Workspace) {
  const workspace = get();
  return workspace ? save(change(workspace)) : false;
}

export const loadSample = () =>
  update((w) => ({ ...w, source: "sample", fileName: null, rows: sampleRows(), enteredSales: [], pictures: {} }));

export const replaceResults = (rows: ResultRow[], fileName: string) =>
  update((w) => ({ ...w, source: "file", fileName, rows, enteredSales: w.source === "file" ? w.enteredSales : [], pictures: w.source === "file" ? w.pictures : {} }));

export const addSale = (sale: Omit<EnteredSale, "id">) =>
  update((w) => ({ ...w, enteredSales: [...w.enteredSales, { ...sale, id: crypto.randomUUID() }] }));

export const setPicture = (campaign: string, picture: string) =>
  update((w) => ({ ...w, pictures: { ...w.pictures, [campaign]: picture } }));

export const removeSale = (id: string) =>
  update((w) => ({ ...w, enteredSales: w.enteredSales.filter((sale) => sale.id !== id) }));

export function saveDraft(draft: AdDraft) {
  if (get()?.draft !== draft) update((w) => ({ ...w, draft }));
}

export const deleteWorkspace = () => save(null);
