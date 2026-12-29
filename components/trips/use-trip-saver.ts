"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { tripsApi } from "@/lib/api";
import { toTripPayload, validateTrip, type Trip, type TripForm } from "@/lib/trip-form";

const AUTOSAVE_DELAY_MS = 2000;

export type SaveState = "idle" | "saving" | "saved" | "error";

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Failed to save");

/**
 * Saves a trip form.
 * - New trips and drafts are saved as a draft while editing and when leaving the page.
 * - Published trips are visible to travelers, so they are only saved with the button or, if
 *   valid, when leaving the page.
 */
export function useTripSaver(form: TripForm, trip?: Trip) {
  const queryClient = useQueryClient();
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const isDraft = !trip || trip.status === "Draft";
  const formRef = useRef(form);
  const idRef = useRef(trip?._id);
  const savedRef = useRef<string | null>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const publishingRef = useRef(false);

  // Remember what is already on the server (runs once, with the initial form)
  useEffect(() => {
    if (savedRef.current === null) savedRef.current = JSON.stringify(toTripPayload(formRef.current));
  }, []);

  const isDirty = useCallback(
    () => savedRef.current !== null && JSON.stringify(toTripPayload(formRef.current)) !== savedRef.current,
    []
  );

  // Requests run one at a time: the first one creates the trip, later ones update it
  const persist = useCallback(
    (asDraft: boolean) => {
      const payload = toTripPayload(formRef.current);
      const request = queueRef.current
        .catch(() => undefined)
        .then(async () => {
          const body = { ...payload, isDraft: asDraft };
          const res = idRef.current
            ? await tripsApi.update(idRef.current, body)
            : await tripsApi.create(body);
          idRef.current = res.data.data.trip._id as string;
          savedRef.current = JSON.stringify(payload);
          queryClient.invalidateQueries({ queryKey: ["trips"] });
          queryClient.invalidateQueries({ queryKey: ["trip", idRef.current] });
          queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
        });
      queueRef.current = request;
      return request;
    },
    [queryClient]
  );

  const saveDraft = useCallback(async () => {
    setSaveState("saving");
    try {
      await persist(true);
      setSaveState("saved");
      return true;
    } catch (err) {
      setSaveState("error");
      toast.error(errorMessage(err), { id: "trip-draft-error" });
      return false;
    }
  }, [persist]);

  const publish = useCallback(async () => {
    publishingRef.current = true; // no autosave may turn it back into a draft
    setSaveState("saving");
    try {
      await persist(false);
      return true;
    } catch (err) {
      publishingRef.current = false;
      setSaveState("error");
      toast.error(errorMessage(err));
      return false;
    }
  }, [persist]);

  useEffect(() => {
    formRef.current = form;
    if (!isDraft) return;
    const timer = setTimeout(() => {
      if (isDirty() && !publishingRef.current) void saveDraft();
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [form, isDraft, isDirty, saveDraft]);

  // Leaving for another page of the dashboard
  useEffect(
    () => () => {
      if (!isDirty() || publishingRef.current) return;
      const problem = isDraft ? null : validateTrip(formRef.current);
      if (problem) {
        toast.error(`Your last changes were not saved. ${problem}`);
        return;
      }
      persist(isDraft).then(
        () => toast.success(isDraft ? "Trip saved as draft" : "Trip changes saved"),
        (err) => toast.error(`Your last changes were not saved. ${errorMessage(err)}`)
      );
    },
    [isDraft, isDirty, persist]
  );

  // Closing or reloading the browser tab
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (isDirty()) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  return { isDraft, saveState, saveDraft, publish };
}
