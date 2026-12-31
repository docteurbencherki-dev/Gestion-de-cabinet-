import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock } from 'lucide-react';
import {
  formatTimeValue,
  formatWorkingHoursRange,
  getWorkingHoursList,
  getWorkingMinutesForHour,
  isTimeWithinWorkingHours,
  padTimeUnit,
  parseTimeValue,
  selectWorkingHour,
  selectWorkingMinute,
} from '../lib/workingHoursTime';

export interface WorkingHoursTimePickerTheme {
  subBorder: string;
  cardBorder: string;
  focusBorder: string;
  solidBtnClass: string;
  softBg: string;
  hoverSoftBg: string;
  accentText: string;
  accentHighlight: string;
}

interface WorkingHoursTimePickerProps {
  value: string;
  startHour: number;
  endHour: number;
  onChange: (nextTime: string) => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  theme: WorkingHoursTimePickerTheme;
  ariaLabel?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
}

const POPOVER_ESTIMATED_HEIGHT = 292;
const POPOVER_MIN_WIDTH = 156;
const POPOVER_MAX_WIDTH = 184;
const VIEWPORT_MARGIN = 8;
const TRIGGER_GAP = 6;

export const WorkingHoursTimePicker: React.FC<WorkingHoursTimePickerProps> = ({
  value,
  startHour,
  endHour,
  onChange,
  isOpen,
  onOpenChange,
  theme,
  ariaLabel = 'Heure',
}) => {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const hoursListRef = useRef<HTMLDivElement | null>(null);
  const minutesListRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const hours = useMemo(() => getWorkingHoursList(startHour, endHour), [startHour, endHour]);
  const parsed = useMemo(() => parseTimeValue(value), [value]);
  const isOutOfRange = useMemo(
    () => Boolean(parsed && !isTimeWithinWorkingHours(value, startHour, endHour)),
    [parsed, value, startHour, endHour],
  );

  const activeHour = parsed && hours.includes(parsed.hour) ? parsed.hour : null;
  const displayedMinutes = useMemo(() => {
    const referenceHour = activeHour !== null ? activeHour : hours[0];
    return referenceHour !== undefined
      ? getWorkingMinutesForHour(referenceHour, startHour, endHour)
      : [];
  }, [activeHour, hours, startHour, endHour]);

  const activeMinute =
    parsed && activeHour !== null && displayedMinutes.includes(parsed.minute)
      ? parsed.minute
      : null;

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const width = Math.max(POPOVER_MIN_WIDTH, Math.min(Math.round(rect.width), POPOVER_MAX_WIDTH));
    const measuredHeight = popoverRef.current?.offsetHeight || POPOVER_ESTIMATED_HEIGHT;

    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - VIEWPORT_MARGIN;

    let top: number;
    if (spaceBelow >= measuredHeight + TRIGGER_GAP || spaceBelow >= spaceAbove) {
      top = Math.min(
        rect.bottom + TRIGGER_GAP,
        window.innerHeight - measuredHeight - VIEWPORT_MARGIN,
      );
    } else {
      top = Math.max(VIEWPORT_MARGIN, rect.top - measuredHeight - TRIGGER_GAP);
    }

    const alignedLeft = rect.right - width;
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(alignedLeft, window.innerWidth - width - VIEWPORT_MARGIN),
    );

    setCoords({ top, left, width });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) {
      setCoords(null);
      return;
    }
    updatePosition();
  }, [isOpen, updatePosition, isOutOfRange, displayedMinutes.length]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      onOpenChange(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = (event: Event) => {
      const target = event.target as Node | null;
      if (target && popoverRef.current?.contains(target)) {
        return;
      }
      updatePosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, onOpenChange, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      const hoursContainer = hoursListRef.current;
      if (hoursContainer) {
        if (activeHour !== null) {
          const btn = hoursContainer.querySelector<HTMLButtonElement>(
            `[data-hour="${activeHour}"]`,
          );
          if (btn) {
            hoursContainer.scrollTop =
              btn.offsetTop - hoursContainer.clientHeight / 2 + btn.offsetHeight / 2;
          }
        } else {
          hoursContainer.scrollTop = 0;
        }
      }

      const minutesContainer = minutesListRef.current;
      if (minutesContainer) {
        if (activeMinute !== null) {
          const btn = minutesContainer.querySelector<HTMLButtonElement>(
            `[data-minute="${activeMinute}"]`,
          );
          if (btn) {
            minutesContainer.scrollTop =
              btn.offsetTop - minutesContainer.clientHeight / 2 + btn.offsetHeight / 2;
          }
        } else {
          minutesContainer.scrollTop = 0;
        }
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen]);

  const displayLabel = parsed ? formatTimeValue(parsed.hour, parsed.minute) : '--:--';
  const rangeLabel = useMemo(
    () => formatWorkingHoursRange(startHour, endHour),
    [startHour, endHour],
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-testid="appointment-time-trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => onOpenChange(!isOpen)}
        className={`w-full px-3 py-2.5 bg-white/95 rounded-xl border ${
          isOpen ? theme.cardBorder : theme.subBorder
        } font-bold outline-none ${theme.focusBorder} text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer`}
      >
        <span
          dir="ltr"
          className={`tabular-nums ${parsed ? 'text-slate-800' : 'text-slate-400'}`}
        >
          {displayLabel}
        </span>
        <Clock size={16} className="text-slate-600 shrink-0" />
      </button>

      {isOpen &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Choisir une heure"
            data-testid="appointment-time-popover"
            dir="ltr"
            style={{ top: coords.top, left: coords.left, width: coords.width }}
            className={`fixed z-[700] bg-white rounded-2xl border ${theme.cardBorder} shadow-[0_18px_40px_rgba(15,23,42,0.22)] overflow-hidden flex flex-col select-none`}
          >
            <div
              data-testid="time-picker-range"
              className={`px-2.5 py-1.5 ${theme.softBg} border-b ${theme.subBorder} text-center text-[11px] font-black tracking-wide ${theme.accentText} tabular-nums`}
            >
              {rangeLabel}
            </div>

            {isOutOfRange && parsed && (
              <div className="px-2 py-1 bg-amber-50 border-b border-amber-200 text-center text-[10px] font-bold text-amber-800 tabular-nums">
                Actuelle : {formatTimeValue(parsed.hour, parsed.minute)} (hors horaire)
              </div>
            )}

            <div className="grid grid-cols-2 divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/70">
              <div className="py-1 text-center text-[10px] font-black uppercase tracking-wider text-slate-500">
                Heure
              </div>
              <div className="py-1 text-center text-[10px] font-black uppercase tracking-wider text-slate-500">
                Min
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-slate-100 h-48">
              <div
                ref={hoursListRef}
                data-testid="time-picker-hours"
                className="relative overflow-y-auto custom-scrollbar p-1 space-y-0.5"
              >
                {hours.map((hour) => {
                  const padded = padTimeUnit(hour);
                  const isSelected = activeHour === hour;
                  return (
                    <button
                      key={hour}
                      type="button"
                      data-hour={hour}
                      data-testid={`time-picker-hour-${padded}`}
                      aria-pressed={isSelected}
                      onClick={() => onChange(selectWorkingHour(value, hour, startHour, endHour))}
                      className={`w-full py-1.5 rounded-lg text-xs font-black tabular-nums transition-colors cursor-pointer ${
                        isSelected
                          ? `${theme.solidBtnClass} shadow-sm`
                          : `text-slate-700 ${theme.hoverSoftBg}`
                      }`}
                    >
                      {padded}
                    </button>
                  );
                })}
              </div>

              <div
                ref={minutesListRef}
                data-testid="time-picker-minutes"
                className="relative overflow-y-auto custom-scrollbar p-1 space-y-0.5"
              >
                {displayedMinutes.map((minute) => {
                  const padded = padTimeUnit(minute);
                  const isSelected = activeMinute === minute;
                  return (
                    <button
                      key={minute}
                      type="button"
                      data-minute={minute}
                      data-testid={`time-picker-minute-${padded}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        onChange(selectWorkingMinute(value, minute, startHour, endHour));
                        onOpenChange(false);
                      }}
                      className={`w-full py-1.5 rounded-lg text-xs font-black tabular-nums transition-colors cursor-pointer ${
                        isSelected
                          ? `${theme.solidBtnClass} shadow-sm`
                          : `text-slate-700 ${theme.hoverSoftBg}`
                      }`}
                    >
                      {padded}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 border-t border-slate-100 bg-slate-50/80">
              <button
                type="button"
                disabled={!parsed}
                onClick={() => {
                  onChange('');
                  onOpenChange(false);
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
                  parsed
                    ? 'text-slate-600 hover:bg-slate-200/70 cursor-pointer'
                    : 'text-slate-300 cursor-not-allowed'
                }`}
              >
                Effacer
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${theme.solidBtnClass} cursor-pointer`}
              >
                OK
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
