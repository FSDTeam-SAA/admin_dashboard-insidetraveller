import { countDays, listDays, toIsoDay } from "./dates";
import { plainTextLength } from "./rich-text";

export const DESCRIPTION_MAX_LENGTH = 2000; // keep in sync with the API's Trip model
export const GUIDE_MAX_LENGTH = 5000;

export const APP_CATEGORY_NAMES = [
  "Currency Exchange",
  "Cost of Living",
  "Restaurant Guides",
  "Travel Essentials",
  "Language Translation",
  "Travel Insurance",
];

export interface TripAsset {
  public_id: string;
  url: string;
  filename?: string;
}

export interface TimeSlot {
  /** Local identity, never sent to the API */
  key: string;
  _id?: string;
  activityTime: string;
  activityTitle: string;
  supplier: string;
  description: string;
  attachments: TripAsset[];
}

export interface CityCuriosity {
  cityName: string;
  description: string;
}

export interface CountryGuide {
  quickFacts: { currency: string; language: string; religion: string; government: string };
  historyAndCulture: string;
  cityCuriosities: CityCuriosity[];
}

export interface UsefulApp {
  appName: string;
  iosLink: string;
  androidLink: string;
  websiteLink: string;
}

export interface UsefulAppCategory {
  categoryName: string;
  apps: UsefulApp[];
}

export interface TripForm {
  name: string;
  /** "" is a row where no country has been picked yet */
  countries: string[];
  startDate: string;
  endDate: string;
  departureTime: string;
  travelers: string[];
  heroImage: TripAsset | null;
  /** Time slots by day index. Kept even if the date range is shortened while editing. */
  slotsByDay: TimeSlot[][];
  /** By country name */
  guides: Record<string, CountryGuide>;
  usefulApps: UsefulAppCategory[];
}

/** A trip as returned by GET /trips/:id */
export interface Trip {
  _id: string;
  name?: string;
  status: "Draft" | "Ongoing" | "End";
  countries?: string[];
  startDate?: string | null;
  endDate?: string | null;
  departureTime?: string | null;
  travelers?: { _id: string; name?: string }[];
  heroImage?: TripAsset;
  itinerary?: {
    dayNumber: number;
    date: string;
    timeSlots: (Partial<Omit<TimeSlot, "supplier" | "key">> & {
      supplier?: { _id: string; name?: string } | string | null;
    })[];
  }[];
  countryGuides?: (Partial<CountryGuide> & { country: string })[];
  usefulApps?: UsefulAppCategory[];
}

let slotCount = 0;
export const newSlot = (slot: Partial<TimeSlot> = {}): TimeSlot => ({
  activityTime: "10:30",
  activityTitle: "",
  supplier: "",
  description: "",
  attachments: [],
  ...slot,
  key: `slot-${++slotCount}`,
});

export const emptyGuide = (): CountryGuide => ({
  quickFacts: { currency: "", language: "", religion: "", government: "" },
  historyAndCulture: "",
  cityCuriosities: [],
});

export const toTripForm = (trip?: Trip): TripForm => {
  const slotsByDay: TimeSlot[][] = [];
  trip?.itinerary?.forEach((day) => {
    slotsByDay[day.dayNumber - 1] = day.timeSlots.map((s) =>
      newSlot({
        _id: s._id,
        activityTime: s.activityTime ?? "",
        activityTitle: s.activityTitle ?? "",
        supplier: (typeof s.supplier === "string" ? s.supplier : s.supplier?._id) ?? "",
        description: s.description ?? "",
        attachments: s.attachments ?? [],
      })
    );
  });

  const guides: TripForm["guides"] = {};
  trip?.countryGuides?.forEach(({ country, ...guide }) => {
    const empty = emptyGuide();
    guides[country] = {
      quickFacts: { ...empty.quickFacts, ...guide.quickFacts },
      historyAndCulture: guide.historyAndCulture ?? "",
      cityCuriosities: guide.cityCuriosities ?? [],
    };
  });

  return {
    name: trip?.name ?? "",
    countries: trip?.countries?.length ? trip.countries : ["", "", ""],
    startDate: toIsoDay(trip?.startDate),
    endDate: toIsoDay(trip?.endDate),
    departureTime: trip?.departureTime ?? "",
    travelers: trip?.travelers?.map((t) => t._id) ?? [],
    heroImage: trip?.heroImage?.url ? trip.heroImage : null,
    slotsByDay: Array.from(slotsByDay, (slots) => slots ?? []),
    guides,
    usefulApps: APP_CATEGORY_NAMES.map((categoryName) => ({
      categoryName,
      apps: trip?.usefulApps?.find((c) => c.categoryName === categoryName)?.apps ?? [],
    })),
  };
};

export const selectedCountries = (form: TripForm) => form.countries.filter(Boolean);

export const toTripPayload = (form: TripForm) => {
  const days = listDays(form.startDate, form.endDate);
  return {
    name: form.name.trim(),
    countries: selectedCountries(form),
    startDate: form.startDate || null,
    endDate: form.endDate || null,
    departureTime: form.departureTime || null,
    travelers: form.travelers,
    heroImage: form.heroImage && {
      public_id: form.heroImage.public_id,
      url: form.heroImage.url,
    },
    // Left out while the dates are incomplete, so the saved activities are not wiped
    itinerary: days.length
      ? days.map((date, i) => ({
          dayNumber: i + 1,
          date,
          timeSlots: (form.slotsByDay[i] ?? []).map(({ _id, ...s }, order) => ({
            ...(_id ? { _id } : {}),
            activityTime: s.activityTime,
            activityTitle: s.activityTitle.trim(),
            supplier: s.supplier || undefined,
            description: s.description,
            attachments: s.attachments,
            order,
          })),
        }))
      : undefined,
    countryGuides: selectedCountries(form)
      .filter((country) => form.guides[country])
      .map((country) => ({ country, ...form.guides[country] })),
    usefulApps: form.usefulApps.filter((c) => c.apps.length > 0),
  };
};

export type TripPayload = ReturnType<typeof toTripPayload> & { isDraft: boolean };

/** Returns the first problem that prevents publishing, or null. */
export const validateTrip = (form: TripForm): string | null => {
  if (!form.name.trim()) return "Please enter the trip name";
  if (!selectedCountries(form).length) return "Please select at least one country";
  if (!form.startDate || !form.endDate) return "Please enter valid start and end dates (DD-MM-YYYY)";
  if (countDays(form.startDate, form.endDate) < 1) return "The end date cannot be before the start date";

  const days = listDays(form.startDate, form.endDate);
  if (!days.length) return "A trip cannot be longer than one year";

  for (let i = 0; i < days.length; i++) {
    for (const slot of form.slotsByDay[i] ?? []) {
      if (!slot.activityTitle.trim()) return `Day ${i + 1}: every activity needs a title`;
      if (!slot.activityTime) return `Day ${i + 1}: every activity needs a time`;
      if (plainTextLength(slot.description) > DESCRIPTION_MAX_LENGTH) {
        return `Day ${i + 1}: a description is longer than ${DESCRIPTION_MAX_LENGTH} characters`;
      }
    }
  }
  return null;
};
