"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, FileText, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DestinationGuidesTab } from "@/components/trips/destination-guides-tab";
import { ItineraryTab } from "@/components/trips/itinerary-tab";
import { UsefulAppsTab } from "@/components/trips/useful-apps-tab";
import { useTripSaver, type SaveState } from "@/components/trips/use-trip-saver";
import { toTripForm, validateTrip, type Trip, type TripForm } from "@/lib/trip-form";

export type UpdateForm = (update: (form: TripForm) => Partial<TripForm>) => void;

const TABS = [
  { value: "itinerary", label: "Itinerary" },
  { value: "destination-guides", label: "Destination guides" },
  { value: "useful-app", label: "Useful App" },
];

const SAVE_STATE_LABELS: Record<SaveState, string> = {
  idle: "Drafts are saved automatically",
  saving: "Saving...",
  saved: "Draft saved",
  error: "Not saved",
};

/** Creates a trip, or edits `trip` when given. */
export function TripFormPage({ trip }: { trip?: Trip }) {
  const router = useRouter();
  const [form, setForm] = useState(() => toTripForm(trip));
  const [uploads, setUploads] = useState(0);
  const { isDraft, saveState, saveDraft, publish } = useTripSaver(form, trip);

  const update: UpdateForm = (fn) => setForm((prev) => ({ ...prev, ...fn(prev) }));
  const trackUpload = async <T,>(upload: Promise<T>) => {
    setUploads((n) => n + 1);
    try {
      return await upload;
    } finally {
      setUploads((n) => n - 1);
    }
  };

  const busy = saveState === "saving" || uploads > 0;

  const handlePublish = async () => {
    const problem = validateTrip(form);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (await publish()) {
      toast.success(
        !trip ? "Trip created successfully" : isDraft ? "Trip published" : "Trip updated successfully"
      );
      router.push("/dashboard/trips");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1 text-sm">
            <Link href="/dashboard/trips" className="text-gray-700 font-medium hover:text-[#D4A646]">
              Trips
            </Link>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-[#D4A646] font-medium">{trip ? "Edit Trip" : "Create Trips"}</span>
          </div>
          <p className="text-gray-500 text-sm">Create and manage travel itineraries</p>
        </div>
        <div className="flex items-center gap-3">
          {isDraft && (
            <>
              <span className="text-xs text-gray-500" aria-live="polite">
                {SAVE_STATE_LABELS[saveState]}
              </span>
              <Button
                variant="outline"
                disabled={busy}
                className="gap-2 h-10 px-4"
                onClick={async () => {
                  if (await saveDraft()) toast.success("Draft saved");
                }}
              >
                <FileText size={16} /> Save Draft
              </Button>
            </>
          )}
          <Button
            onClick={handlePublish}
            disabled={busy}
            className="bg-[#313847] hover:bg-[#3f4d60] text-white gap-2 h-10 px-4"
          >
            <Save size={16} />
            {!trip ? "Create Trip" : isDraft ? "Publish Trip" : "Save Changes"}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm">
        <Tabs defaultValue="itinerary">
          <TabsList
            variant="line"
            className="border-b w-full justify-start rounded-none bg-transparent p-0 gap-2 px-6 pt-4"
          >
            {TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="rounded-md px-5 py-2 data-active:bg-[#313847] data-active:text-white text-sm font-medium"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="itinerary" className="p-6 space-y-6">
            <ItineraryTab form={form} update={update} trackUpload={trackUpload} trip={trip} />
          </TabsContent>
          <TabsContent value="destination-guides" className="p-6 space-y-6">
            <DestinationGuidesTab form={form} update={update} />
          </TabsContent>
          <TabsContent value="useful-app" className="p-6 space-y-3">
            <UsefulAppsTab form={form} update={update} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
