"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DateInput } from "@/components/shared/date-input";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { HeroImageField } from "@/components/trips/hero-image-field";
import type { UpdateForm } from "@/components/trips/trip-form-page";
import { suppliersApi, travelersApi, tripsApi } from "@/lib/api";
import { COUNTRIES } from "@/lib/countries";
import { formatDateWithWeekday, listDays } from "@/lib/dates";
import {
  DESCRIPTION_MAX_LENGTH,
  newSlot,
  type TimeSlot,
  type Trip,
  type TripForm,
} from "@/lib/trip-form";

interface Option {
  value: string;
  label: string;
}

type TrackUpload = <T>(upload: Promise<T>) => Promise<T>;

const toOptions = (items: { _id: string; name: string }[] = []): Option[] =>
  items.map((item) => ({ value: item._id, label: item.name }));

interface ItineraryTabProps {
  form: TripForm;
  update: UpdateForm;
  trackUpload: TrackUpload;
  trip?: Trip;
}

export function ItineraryTab({ form, update, trackUpload, trip }: ItineraryTabProps) {
  const { data: travelers = [] } = useQuery({
    queryKey: ["travelers", "options"],
    queryFn: async () => toOptions((await travelersApi.getAll({ limit: 1000 })).data.data.items),
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers", "options"],
    queryFn: async () => toOptions((await suppliersApi.getAll({ limit: 1000 })).data.data.items),
  });

  const travelerName = (id: string) =>
    travelers.find((t) => t.value === id)?.label ??
    trip?.travelers?.find((t) => t._id === id)?.name ??
    "Traveler";

  const updateSlots = (dayIdx: number, change: (slots: TimeSlot[]) => TimeSlot[]) =>
    update((prev) => {
      const slotsByDay = Array.from(
        { length: Math.max(prev.slotsByDay.length, dayIdx + 1) },
        (_, i) => prev.slotsByDay[i] ?? []
      );
      slotsByDay[dayIdx] = change(slotsByDay[dayIdx]);
      return { slotsByDay };
    });

  const setCountry = (idx: number, country: string) =>
    update((prev) => ({ countries: prev.countries.map((c, i) => (i === idx ? country : c)) }));

  return (
    <>
      <h2 className="text-lg font-semibold">Trips Information</h2>

      <HeroImageField
        value={form.heroImage}
        onChange={(heroImage) => update(() => ({ heroImage }))}
        trackUpload={trackUpload}
      />

      <div className="space-y-1.5">
        <Label htmlFor="trip-name">Trips Name*</Label>
        <Input
          id="trip-name"
          className="h-10"
          placeholder="Echo Valley Tours"
          value={form.name}
          onChange={(e) => update(() => ({ name: e.target.value }))}
        />
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {form.countries.map((country, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>
                  Country {idx + 1}
                  {idx === 0 && "*"}
                </Label>
                {form.countries.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove country ${idx + 1}`}
                    className="text-gray-400 hover:text-red-500"
                    onClick={() =>
                      update((prev) => ({ countries: prev.countries.filter((_, i) => i !== idx) }))
                    }
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <Select value={country || null} onValueChange={(v) => setCountry(idx, v ?? "")}>
                <SelectTrigger className="h-10 w-full" aria-label={`Country ${idx + 1}`}>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.filter(
                    (c) => c.name === country || !form.countries.includes(c.name)
                  ).map((c) => (
                    <SelectItem key={c.code} value={c.name}>
                      <span className="mr-2">{c.flag}</span>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-9 px-3 gap-1"
          onClick={() => update((prev) => ({ countries: [...prev.countries, ""] }))}
        >
          <Plus size={14} /> Add Country
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Trips Start Date*</Label>
          <DateInput
            className="h-10"
            aria-label="Trip start date"
            value={form.startDate}
            onChange={(startDate) => update(() => ({ startDate }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Trips End Date*</Label>
          <DateInput
            className="h-10"
            aria-label="Trip end date"
            value={form.endDate}
            onChange={(endDate) => update(() => ({ endDate }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="departure-time">Departure Time (optional)</Label>
          <Input
            id="departure-time"
            className="h-10"
            type="time"
            value={form.departureTime}
            onChange={(e) => update(() => ({ departureTime: e.target.value }))}
          />
          <p className="text-xs text-gray-500">Used by the departure countdown in the traveler app.</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Add Travelers</Label>
        <div className="border rounded-lg px-2 py-1.5 flex flex-wrap items-center gap-1.5 min-h-10 bg-white">
          {form.travelers.map((id) => (
            <span
              key={id}
              className="flex items-center gap-1 bg-[#313847] text-white text-xs px-2 py-1 rounded-md"
            >
              {travelerName(id)}
              <button
                type="button"
                aria-label={`Remove ${travelerName(id)}`}
                onClick={() =>
                  update((prev) => ({ travelers: prev.travelers.filter((t) => t !== id) }))
                }
              >
                ×
              </button>
            </span>
          ))}
          {/* Always empty: a picked traveler becomes a chip */}
          <Select
            value={null}
            onValueChange={(id: string | null) => {
              if (id) update((prev) => ({ travelers: [...new Set([...prev.travelers, id])] }));
            }}
          >
            <SelectTrigger
              aria-label="Add traveler"
              className="border-none h-7 text-sm shadow-none px-1 flex-1 min-w-32"
            >
              <SelectValue placeholder="Select traveler" />
            </SelectTrigger>
            <SelectContent>
              {travelers
                .filter((t) => !form.travelers.includes(t.value))
                .map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Daily Travel Plan</h2>
        {listDays(form.startDate, form.endDate).map((date, dayIdx) => {
          const slots = form.slotsByDay[dayIdx] ?? [];
          return (
            <div key={date} className="border rounded-xl bg-gray-50/50 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">Day {dayIdx + 1}</p>
                  <p className="text-sm text-gray-400">{formatDateWithWeekday(date)}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="bg-[#313847] text-white hover:bg-[#3f4d60] gap-1 h-9 px-3"
                  onClick={() => updateSlots(dayIdx, (prev) => [...prev, newSlot()])}
                >
                  <Plus size={14} /> Add Time Slot
                </Button>
              </div>

              {slots.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">
                  No time slots yet. Click &quot;Add Time Slot&quot; to get started.
                </p>
              ) : (
                <div className="space-y-3">
                  {slots.map((slot) => (
                    <TimeSlotCard
                      key={slot.key}
                      slot={slot}
                      suppliers={suppliers}
                      trackUpload={trackUpload}
                      onChange={(change) =>
                        updateSlots(dayIdx, (prev) =>
                          prev.map((s) => (s.key === slot.key ? { ...s, ...change(s) } : s))
                        )
                      }
                      onRemove={() =>
                        updateSlots(dayIdx, (prev) => prev.filter((s) => s.key !== slot.key))
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {listDays(form.startDate, form.endDate).length === 0 && (
          <p className="text-gray-400 text-sm">Enter the start and end dates to plan each day.</p>
        )}
      </div>
    </>
  );
}

function TimeSlotCard({
  slot,
  suppliers,
  trackUpload,
  onChange,
  onRemove,
}: {
  slot: TimeSlot;
  suppliers: Option[];
  trackUpload: TrackUpload;
  onChange: (change: (slot: TimeSlot) => Partial<TimeSlot>) => void;
  onRemove: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const supplierItems: { value: string | null; label: string }[] = [
    { value: null, label: "No supplier" },
    ...suppliers,
  ];

  const uploadFiles = async (files: File[]) => {
    setUploading(true);
    for (const file of files) {
      try {
        const asset = await trackUpload(tripsApi.uploadAsset(file));
        onChange((s) => ({ attachments: [...s.attachments, asset] }));
      } catch (err) {
        toast.error(`${file.name}: ${err instanceof Error ? err.message : "upload failed"}`);
      }
    }
    setUploading(false);
  };

  return (
    <div className="bg-white border rounded-xl p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Activity Time</Label>
          <Input
            className="h-10"
            type="time"
            aria-label="Activity time"
            value={slot.activityTime}
            onChange={(e) => onChange(() => ({ activityTime: e.target.value }))}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Activity Title*</Label>
          <Input
            className="h-10"
            placeholder="Hotel Transfer"
            aria-label="Activity title"
            value={slot.activityTitle}
            onChange={(e) => onChange(() => ({ activityTitle: e.target.value }))}
          />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Select Supplier</Label>
            <button
              type="button"
              onClick={onRemove}
              className="text-red-500 hover:text-red-600"
              aria-label="Remove time slot"
            >
              <Trash2 size={14} />
            </button>
          </div>
          {/* `items` makes the field show the supplier's name instead of its database id */}
          <Select
            items={supplierItems}
            value={slot.supplier || null}
            onValueChange={(v: string | null) => onChange(() => ({ supplier: v ?? "" }))}
          >
            <SelectTrigger className="h-10 w-full" aria-label="Supplier">
              <SelectValue placeholder="Select supplier" />
            </SelectTrigger>
            <SelectContent>
              {supplierItems.map((s) => (
                <SelectItem key={s.value ?? "none"} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Description</Label>
        <RichTextEditor
          value={slot.description}
          onChange={(description) => onChange(() => ({ description }))}
          placeholder="Describe the activity"
          minHeight={90}
          maxLength={DESCRIPTION_MAX_LENGTH}
        />
      </div>

      <div className="border-t pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Attachments ({slot.attachments.length})</p>
            <p className="text-xs text-gray-400">Images or PDF, up to 10 MB each</p>
          </div>
          <Button
            size="sm"
            type="button"
            variant="outline"
            disabled={uploading}
            className="gap-1 h-9 px-3"
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploading ? "Uploading..." : "Add File"}
          </Button>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) void uploadFiles(files);
            }}
          />
        </div>
        {slot.attachments.length > 0 && (
          <ul className="text-xs space-y-1">
            {slot.attachments.map((file) => (
              <li key={file.public_id} className="flex items-center gap-2">
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D4A646] hover:underline truncate"
                >
                  {file.filename || file.url}
                </a>
                <button
                  type="button"
                  aria-label={`Remove ${file.filename || "file"}`}
                  className="text-red-500 hover:text-red-600"
                  onClick={() =>
                    onChange((s) => ({
                      attachments: s.attachments.filter((a) => a.public_id !== file.public_id),
                    }))
                  }
                >
                  <Trash2 size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
