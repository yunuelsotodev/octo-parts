"use client";

import { useState } from "react";
import { cn } from "cn";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import {
  formatDateKeyLong,
  getTodayDateKey,
  isDateKey,
  parseDateKey,
  toDateKey,
} from "@/shared/lib/date-only";
import { Button } from "@/shared/ui/button";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  allowClear?: boolean;
  id?: string;
}

const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const monthYearFormatter = new Intl.DateTimeFormat("es-MX", {
  month: "long",
  year: "numeric",
});

const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

export function EasyDatePicker({
  value,
  onChange,
  placeholder = "Seleccionar fecha",
  invalid = false,
  allowClear = false,
  id,
}: Props) {
  const selectedDate = isDateKey(value) ? parseDateKey(value) : null;
  const today = new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    selectedDate?.getFullYear() ?? today.getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState(
    selectedDate?.getMonth() ?? today.getMonth(),
  );

  const togglePicker = () => {
    if (!open) {
      const base = selectedDate ?? new Date();
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
    }
    setOpen((current) => !current);
  };

  const moveMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1, 12);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const moveYear = (delta: number) => {
    setViewYear((current) => current + delta);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekDay = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const todayKey = getTodayDateKey();
  const cells: Array<string | null> = [
    ...Array.from({ length: firstWeekDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) =>
      toDateKey(new Date(viewYear, viewMonth, index + 1, 12)),
    ),
  ];

  const monthLabel = capitalize(
    monthYearFormatter.format(new Date(viewYear, viewMonth, 1, 12)),
  );

  return (
    <div className="flex flex-col gap-2">
      <Button
        id={id}
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        onClick={togglePicker}
        className={cn(
          "h-11 w-full justify-between px-3 text-left text-base font-normal",
          invalid && "border-destructive ring-3 ring-destructive/20",
          !value && "text-muted-foreground",
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarDays className="size-4 shrink-0" />
          <span className="truncate">
            {selectedDate ? formatDateKeyLong(value) : placeholder}
          </span>
        </span>
        <span className="shrink-0 text-xs font-medium text-muted-foreground">
          {open ? "Cerrar" : "Elegir"}
        </span>
      </Button>

      {open ? (
        <div className="rounded-xl border border-border bg-popover p-3 shadow-md">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10"
                aria-label="Año anterior"
                onClick={() => moveYear(-1)}
              >
                <ChevronsLeft />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10"
                aria-label="Mes anterior"
                onClick={() => moveMonth(-1)}
              >
                <ChevronLeft />
              </Button>
            </div>

            <span className="text-center text-base font-semibold">
              {monthLabel}
            </span>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10"
                aria-label="Mes siguiente"
                onClick={() => moveMonth(1)}
              >
                <ChevronRight />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10"
                aria-label="Año siguiente"
                onClick={() => moveYear(1)}
              >
                <ChevronsRight />
              </Button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
            {weekDays.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((dateKey, index) => {
              if (!dateKey) {
                return <span key={`empty-${index}`} />;
              }

              const day = Number(dateKey.slice(-2));
              const isSelected = dateKey === value;
              const isToday = dateKey === todayKey;

              return (
                <Button
                  key={dateKey}
                  type="button"
                  variant={isSelected ? "default" : "ghost"}
                  className={cn(
                    "h-10 w-full rounded-lg p-0 text-base font-medium",
                    isToday &&
                      !isSelected &&
                      "border border-primary text-primary",
                  )}
                  aria-label={formatDateKeyLong(dateKey)}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onChange(dateKey);
                    setOpen(false);
                  }}
                >
                  {day}
                </Button>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                onChange(getTodayDateKey());
                setOpen(false);
              }}
            >
              Hoy
            </Button>
            <div className="flex items-center gap-2">
              {allowClear ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                >
                  Limpiar
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
              >
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
