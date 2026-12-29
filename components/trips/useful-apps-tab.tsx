"use client";

import { useState } from "react";
import {
  ArrowRightLeft,
  Briefcase,
  Calculator,
  ChevronDown,
  Languages,
  Pencil,
  Plus,
  Shield,
  Trash2,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UpdateForm } from "@/components/trips/trip-form-page";
import type { TripForm, UsefulApp, UsefulAppCategory } from "@/lib/trip-form";
import { cn } from "@/lib/utils";

const APP_CATEGORIES = [
  { name: "Currency Exchange", icon: ArrowRightLeft, color: "text-amber-500 bg-amber-50" },
  { name: "Cost of Living", icon: Calculator, color: "text-blue-500 bg-blue-50" },
  { name: "Restaurant Guides", icon: Utensils, color: "text-rose-500 bg-rose-50" },
  { name: "Travel Essentials", icon: Briefcase, color: "text-green-500 bg-green-50" },
  { name: "Language Translation", icon: Languages, color: "text-purple-500 bg-purple-50" },
  { name: "Travel Insurance", icon: Shield, color: "text-amber-600 bg-amber-50" },
];

export function UsefulAppsTab({ form, update }: { form: TripForm; update: UpdateForm }) {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [editingApp, setEditingApp] = useState<{
    categoryName: string;
    appIdx: number | null;
    app: UsefulApp;
  } | null>(null);

  const setUsefulApps = (change: (apps: UsefulAppCategory[]) => UsefulAppCategory[]) =>
    update((prev) => ({ usefulApps: change(prev.usefulApps) }));

  return (
    <>
      {form.usefulApps.map((cat) => {
        const meta = APP_CATEGORIES.find((c) => c.name === cat.categoryName);
        const Icon = meta?.icon ?? ArrowRightLeft;
        const expanded = expandedCategory === cat.categoryName;
        return (
          <div key={cat.categoryName} className="border rounded-xl overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setExpandedCategory(expanded ? null : cat.categoryName)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <span className={cn("p-2 rounded-md", meta?.color)}>
                  <Icon size={16} />
                </span>
                <span className="font-medium text-sm">{cat.categoryName}</span>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                  {cat.apps.length}
                </span>
              </div>
              <ChevronDown
                size={18}
                className={cn("text-gray-500 transition-transform", expanded && "rotate-180")}
              />
            </button>

            {expanded && (
              <div className="border-t px-4 py-3 space-y-2 bg-gray-50/40">
                {cat.apps.map((app, appIdx) => (
                  <div key={appIdx} className="flex items-center justify-between bg-white border rounded-lg px-3 py-2 text-sm">
                    <span>{app.appName}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingApp({
                            categoryName: cat.categoryName,
                            appIdx,
                            app: { ...app },
                          })
                        }
                        className="text-gray-500 hover:text-[#D4A646]"
                        aria-label="Edit app"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUsefulApps((prev) =>
                            prev.map((c) =>
                              c.categoryName === cat.categoryName
                                ? { ...c, apps: c.apps.filter((_, i) => i !== appIdx) }
                                : c
                            )
                          );
                        }}
                        className="text-red-500 hover:text-red-600"
                        aria-label="Delete app"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex justify-end pt-1">
                  <Button
                    size="sm"
                    type="button"
                    onClick={() =>
                      setEditingApp({
                        categoryName: cat.categoryName,
                        appIdx: null,
                        app: { appName: "", iosLink: "", androidLink: "", websiteLink: "" },
                      })
                    }
                    className="bg-[#313847] text-white hover:bg-[#3f4d60] gap-1 h-9 px-3"
                  >
                    <Plus size={14} /> Add New app
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {editingApp && (
        <AppFormModal
          value={editingApp.app}
          onChange={(app) => setEditingApp({ ...editingApp, app })}
          onCancel={() => setEditingApp(null)}
          onSave={() => {
            setUsefulApps((prev) =>
              prev.map((c) => {
                if (c.categoryName !== editingApp.categoryName) return c;
                const apps = [...c.apps];
                if (editingApp.appIdx === null) {
                  apps.push(editingApp.app);
                } else {
                  apps[editingApp.appIdx] = editingApp.app;
                }
                return { ...c, apps };
              })
            );
            setEditingApp(null);
          }}
        />
      )}
    </>
  );
}

function AppFormModal({
  value,
  onChange,
  onCancel,
  onSave,
}: {
  value: UsefulApp;
  onChange: (v: UsefulApp) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onClick={onCancel}>
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">App Name*</Label>
          <Input
            className="h-10"
            placeholder="Brazil rial x Nigeria Naira"
            value={value.appName}
            onChange={(e) => onChange({ ...value, appName: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label className="text-sm">iOS Link</Label>
            <Input
              className="h-10"
              placeholder="https://www.apple.com/app-store/"
              value={value.iosLink}
              onChange={(e) => onChange({ ...value, iosLink: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm">Android Link</Label>
            <Input
              className="h-10"
              placeholder="https://play.google.com/store/games"
              value={value.androidLink}
              onChange={(e) => onChange({ ...value, androidLink: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm">Website Link</Label>
            <Input
              className="h-10"
              placeholder="https://play.google.com/store/games"
              value={value.websiteLink}
              onChange={(e) => onChange({ ...value, websiteLink: e.target.value })}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onCancel} className="h-10 px-4">
            Cancel
          </Button>
          <Button
            onClick={onSave}
            disabled={!value.appName}
            className="bg-[#313847] text-white hover:bg-[#3f4d60] gap-1 h-10 px-4"
          >
            <Plus size={14} /> Save App
          </Button>
        </div>
      </div>
    </div>
  );
}
