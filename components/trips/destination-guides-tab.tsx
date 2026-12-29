"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import type { UpdateForm } from "@/components/trips/trip-form-page";
import { findCountry } from "@/lib/countries";
import {
  emptyGuide,
  GUIDE_MAX_LENGTH,
  selectedCountries,
  type CityCuriosity,
  type CountryGuide,
  type TripForm,
} from "@/lib/trip-form";
import { cn } from "@/lib/utils";

const QUICK_FACTS = ["currency", "language", "religion", "government"] as const;

export function DestinationGuidesTab({ form, update }: { form: TripForm; update: UpdateForm }) {
  const countries = selectedCountries(form);
  const [picked, setPicked] = useState("");
  const active = countries.includes(picked) ? picked : countries[0];

  if (!active) {
    return (
      <p className="py-8 text-center text-sm text-gray-400">
        Select the trip countries on the Itinerary tab first.
      </p>
    );
  }

  const guide = form.guides[active] ?? emptyGuide();
  const updateGuide = (change: (guide: CountryGuide) => Partial<CountryGuide>) =>
    update((prev) => {
      const current = prev.guides[active] ?? emptyGuide();
      return { guides: { ...prev.guides, [active]: { ...current, ...change(current) } } };
    });
  const updateCity = (idx: number, change: Partial<CityCuriosity>) =>
    updateGuide((g) => ({
      cityCuriosities: g.cityCuriosities.map((c, i) => (i === idx ? { ...c, ...change } : c)),
    }));

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {countries.map((name, idx) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === active}
            onClick={() => setPicked(name)}
            className="text-left space-y-1.5 w-full"
          >
            <span className="text-sm font-medium">Country {idx + 1}</span>
            <span
              className={cn(
                "border rounded-lg h-12 flex items-center gap-2 px-3 bg-white",
                name === active && "border-[#D4A646] ring-2 ring-[#D4A646]/30"
              )}
            >
              <span className="text-2xl">{findCountry(name)?.flag}</span>
              <span className="font-medium">{name}</span>
            </span>
          </button>
        ))}
      </div>

      {/* The key gives every country its own editors */}
      <div key={active} className="border-2 border-[#D4A646] rounded-xl p-5 space-y-6 bg-white">
        <div className="space-y-3">
          <h3 className="font-semibold">Quick Facts</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {QUICK_FACTS.map((field) => (
              <div key={field} className="space-y-1">
                <Label className="text-xs capitalize">{field}</Label>
                <Input
                  className="h-10"
                  placeholder={field[0].toUpperCase() + field.slice(1)}
                  value={guide.quickFacts[field] ?? ""}
                  onChange={(e) =>
                    updateGuide((g) => ({ quickFacts: { ...g.quickFacts, [field]: e.target.value } }))
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">History &amp; Culture</h3>
          <RichTextEditor
            value={guide.historyAndCulture}
            onChange={(historyAndCulture) => updateGuide(() => ({ historyAndCulture }))}
            placeholder="History and culture of the country"
            minHeight={120}
            maxLength={GUIDE_MAX_LENGTH}
          />
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold">City Curiosities</h3>
          {guide.cityCuriosities.map((city, idx) => (
            <div key={idx} className="space-y-2 border rounded-lg p-3 bg-gray-50/40">
              <div className="flex items-center justify-between">
                <Label className="text-xs">City Name</Label>
                <button
                  type="button"
                  aria-label="Remove city"
                  onClick={() =>
                    updateGuide((g) => ({
                      cityCuriosities: g.cityCuriosities.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-red-500 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <Input
                className="h-10"
                placeholder="Lisbon"
                value={city.cityName ?? ""}
                onChange={(e) => updateCity(idx, { cityName: e.target.value })}
              />
              <RichTextEditor
                value={city.description ?? ""}
                onChange={(description) => updateCity(idx, { description })}
                placeholder="Curiosities about the city"
                minHeight={80}
                maxLength={GUIDE_MAX_LENGTH}
              />
            </div>
          ))}
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() =>
                updateGuide((g) => ({
                  cityCuriosities: [...g.cityCuriosities, { cityName: "", description: "" }],
                }))
              }
              className="bg-[#313847] text-white hover:bg-[#3f4d60] h-9 px-4"
            >
              Add City
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
