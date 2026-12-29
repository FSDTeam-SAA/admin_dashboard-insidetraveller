"use client";

import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDate, parseDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface DateInputProps {
  /** YYYY-MM-DD, or "" when empty */
  value: string;
  onChange: (value: string) => void;
  className?: string;
  "aria-label"?: string;
}

const mask = (text: string) => {
  const d = text.replace(/\D/g, "").slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("-");
};

// A native date input follows the browser's language, so it cannot guarantee DD-MM-YYYY.
// This one is a masked text field; the native input is only used for its calendar popup.
export function DateInput({ value, onChange, className, ...props }: DateInputProps) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(formatDate(value));
  const [lastValue, setLastValue] = useState(value);

  if (value !== lastValue) {
    setLastValue(value);
    if (parseDate(text) !== value) setText(formatDate(value));
  }

  const invalid = text.length === 10 && !parseDate(text);

  return (
    <div className="relative">
      <Input
        inputMode="numeric"
        placeholder="DD-MM-YYYY"
        className={cn("pr-9", className)}
        value={text}
        aria-invalid={invalid || undefined}
        aria-label={props["aria-label"]}
        onChange={(e) => {
          const next = mask(e.target.value);
          setText(next);
          onChange(parseDate(next));
        }}
      />
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pointer-events-none absolute bottom-0 right-2 h-full w-6 opacity-0"
      />
      <button
        type="button"
        aria-label="Open calendar"
        onClick={() => pickerRef.current?.showPicker()}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
      >
        <CalendarDays size={16} />
      </button>
    </div>
  );
}
