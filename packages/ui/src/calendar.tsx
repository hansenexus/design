import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cx, focusRing } from "./cx";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";
import { STATE_COPY, type StateLocale } from "./state-copy";

/** A span of days. `to` is missing while only the first end is picked. */
export type DateRange = { from: Date; to?: Date };

/** 1: weeks start on Monday (ISO, German and British use); 0: on Sunday. */
export type WeekStart = 0 | 1;

/** The Intl locale per copy locale. English is British: day before month, Monday first. */
export const DATE_LOCALES: Record<StateLocale, string> = { de: "de-DE", en: "en-GB" };

/** The calendar day of `date`, at local midnight. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return (
    !!a &&
    !!b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** The same day `months` later, clamped to the month's last day (31 Jan + 1 is 28/29 Feb). */
export function addMonths(date: Date, months: number): Date {
  const first = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), last));
}

const dayNumber = (date: Date) => startOfDay(date).getTime();

/** The 42 days (six weeks) a month view shows: always six rows, so the height never jumps. */
export function monthGrid(month: Date, weekStartsOn: WeekStart = 1): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));
}

/**
 * Where a key moves the focused day, or null for keys the grid does not handle. Arrows move
 * by day and week, Home and End to the week's ends, PageUp and PageDown by month (with Shift,
 * by year).
 */
export function calendarKeyTarget(
  date: Date,
  key: string,
  { weekStartsOn = 1, shiftKey = false }: { weekStartsOn?: WeekStart; shiftKey?: boolean } = {}
): Date | null {
  const weekday = (date.getDay() - weekStartsOn + 7) % 7;
  switch (key) {
    case "ArrowLeft":
      return addDays(date, -1);
    case "ArrowRight":
      return addDays(date, 1);
    case "ArrowUp":
      return addDays(date, -7);
    case "ArrowDown":
      return addDays(date, 7);
    case "Home":
      return addDays(date, -weekday);
    case "End":
      return addDays(date, 6 - weekday);
    case "PageUp":
      return addMonths(date, shiftKey ? -12 : -1);
    case "PageDown":
      return addMonths(date, shiftKey ? 12 : 1);
    default:
      return null;
  }
}

/**
 * The range after picking `date`: the first pick starts a range, the second closes it (either
 * direction), a pick on a closed range starts over.
 */
export function selectInRange(range: DateRange | null | undefined, date: Date): DateRange {
  const day = startOfDay(date);
  if (!range || range.to) return { from: day };
  return dayNumber(day) < dayNumber(range.from)
    ? { from: day, to: startOfDay(range.from) }
    : { from: startOfDay(range.from), to: day };
}

/** A day as the locale writes it in a field: 14.09.2026, 14 Sept 2026. */
export function formatDate(date: Date, locale: StateLocale = "en"): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], { dateStyle: "medium" }).format(date);
}

/** A range as the locale writes it (14.–18.09.2026); an open range ends in an ellipsis. */
export function formatDateRange(range: DateRange, locale: StateLocale = "en"): string {
  const format = new Intl.DateTimeFormat(DATE_LOCALES[locale], { dateStyle: "medium" });
  return range.to ? format.formatRange(range.from, range.to) : `${format.format(range.from)} – …`;
}

type Bounds = { min?: Date; max?: Date; isDateDisabled?: (date: Date) => boolean };

export function isDayDisabled(date: Date, { min, max, isDateDisabled }: Bounds): boolean {
  const n = dayNumber(date);
  if (min && n < dayNumber(min)) return true;
  if (max && n > dayNumber(max)) return true;
  return isDateDisabled?.(date) ?? false;
}

/** The parts `classNames` reaches; each also carries `data-slot="calendar-<part>"`. */
export type CalendarPart =
  | "root"
  | "header"
  | "nav"
  | "title"
  | "grid"
  | "weekday"
  | "week"
  | "cell"
  | "day";

/**
 * Toggles `date` in a set of days: removed when it is in, appended otherwise. The days come back
 * at local midnight; the input is not changed.
 */
export function toggleDay(days: readonly Date[] | null | undefined, date: Date): Date[] {
  const list = (days ?? []).map(startOfDay);
  return list.some((d) => isSameDay(d, date))
    ? list.filter((d) => !isSameDay(d, date))
    : [...list, startOfDay(date)];
}

/** What a day is, as the per-day hooks (`renderDay`, `dayProps`) see it. */
export type CalendarDayState = {
  /** Picked: the single day, either end of a range, or one of the multiple days. */
  selected: boolean;
  /** Out of min/max, `isDateDisabled` or the months; the day stays focusable. */
  disabled: boolean;
  today: boolean;
  /** Shown from the month before or after the one in view. */
  outside: boolean;
  /** The day's place in the shown range (range mode), else undefined. */
  range?: "start" | "middle" | "end";
};

/** What `dayProps` may add to one day button: classes, inline style, a title, data attributes. */
export type CalendarDayProps = {
  className?: string;
  style?: CSSProperties;
  title?: string;
  [data: `data-${string}`]: string | number | boolean | undefined;
};

/** The first of `date`'s month. */
export const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

/** The last day of `date`'s month. */
const monthEnd = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);

/** The months navigation may reach; either end open. */
export type MonthBounds = { startMonth?: Date; endMonth?: Date };

/** `month`'s first, moved into `startMonth`..`endMonth` when it lies outside. */
export function clampMonth(month: Date, { startMonth, endMonth }: MonthBounds): Date {
  const m = monthStart(month).getTime();
  if (startMonth && m < monthStart(startMonth).getTime()) return monthStart(startMonth);
  if (endMonth && m > monthStart(endMonth).getTime()) return monthStart(endMonth);
  return new Date(m);
}

/** True when `day` lies in a month before `startMonth` or after `endMonth`. */
export function isOutsideMonths(day: Date, { startMonth, endMonth }: MonthBounds): boolean {
  const n = dayNumber(day);
  return (
    (!!startMonth && n < monthStart(startMonth).getTime()) ||
    (!!endMonth && n > monthEnd(endMonth).getTime())
  );
}

type CalendarBaseProps = Omit<ComponentProps<"div">, "onSelect" | "defaultValue"> &
  Bounds &
  MonthBounds & {
    /** Copy language, month and weekday names. */
    locale?: StateLocale;
    /** Marked with aria-current="date"; defaults to now. Pass it for deterministic renders. */
    today?: Date;
    weekStartsOn?: WeekStart;
    /** The month shown; uncontrolled from `defaultMonth`, else the selection, else today. */
    month?: Date;
    defaultMonth?: Date;
    onMonthChange?: (month: Date) => void;
    /** Focus the active day on mount (DatePicker does this when it opens). */
    autoFocus?: boolean;
    /**
     * Span the container: the grid takes the full width, each day button its column. The row
     * height stays `--hn-calendar-cell` (default 2.25rem), set it on the Calendar or a parent.
     */
    fill?: boolean;
    /** Classes added to a part, after the defaults (they add, they do not replace). */
    classNames?: Partial<Record<CalendarPart, string>>;
    /**
     * The content of one day button, in place of the day number (design#271). The date stays the
     * button's name (aria-label); the content becomes its description (aria-describedby), so an
     * sr-only status inside is read after the date. Mark a visible number aria-hidden.
     */
    renderDay?: (day: Date, state: CalendarDayState) => ReactNode;
    /**
     * Classes, style, title and data attributes for one day button (design#271), merged onto it:
     * classes after the defaults and `classNames.day`; data attributes under the Calendar's own
     * (`data-slot`, `data-selected`, `data-today`, …), which win on a clash.
     */
    dayProps?: (day: Date, state: CalendarDayState) => CalendarDayProps | null | undefined;
  };

export type CalendarSingleProps = CalendarBaseProps & {
  mode?: "single";
  selected?: Date | null;
  onSelect?: (date: Date) => void;
};

export type CalendarRangeProps = CalendarBaseProps & {
  mode: "range";
  selected?: DateRange | null;
  onSelect?: (range: DateRange) => void;
};

/** Separate days, each pick toggles one (design#282). */
export type CalendarMultipleProps = CalendarBaseProps & {
  mode: "multiple";
  selected?: readonly Date[] | null;
  /** The new set after a pick: the old days in their order, the picked one added or removed. */
  onSelect?: (days: Date[]) => void;
};

export type CalendarProps = CalendarSingleProps | CalendarRangeProps | CalendarMultipleProps;

/**
 * A month grid for one day, a range or a set of days, keyboard first: one Tab stop, the arrows,
 * Home/End and PageUp/PageDown move the focused day (across months), Enter or Space picks it (in
 * multiple mode, toggles it). It is an ARIA
 * grid with the full date as each day's name, aria-selected on the picked days and
 * aria-current on today. Disabled days stay focusable (aria-disabled) so the arrows never trap.
 * Dates are local calendar days (midnight); times are dropped. Navigation stays within
 * `startMonth`..`endMonth`, which default to the months of `min` and `max`: the
 * previous/next buttons disable at the ends and the keys stop there.
 */
export function Calendar(props: CalendarProps) {
  const {
    mode = "single",
    selected,
    onSelect,
    locale = "en",
    today: todayProp,
    weekStartsOn = 1,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    autoFocus = false,
    min,
    max,
    isDateDisabled,
    startMonth = min,
    endMonth = max,
    fill = false,
    classNames = {},
    renderDay,
    dayProps,
    className,
    ...rest
  } = props;
  const months: MonthBounds = { startMonth, endMonth };
  const copy = STATE_COPY[locale].date;
  const today = startOfDay(todayProp ?? new Date());
  const range = mode === "range" ? (selected as DateRange | null | undefined) : undefined;
  const single = mode === "single" ? (selected as Date | null | undefined) : undefined;
  const multiple =
    mode === "multiple" ? ((selected as readonly Date[] | null | undefined) ?? []) : undefined;
  const anchor = single ?? range?.from ?? multiple?.[0] ?? null;

  const [ownMonth, setOwnMonth] = useState(() =>
    clampMonth(defaultMonth ?? anchor ?? today, months)
  );
  const month = monthStart(monthProp ?? ownMonth);
  const [focusDay, setFocusDay] = useState(() =>
    anchor && anchor.getMonth() === month.getMonth() ? startOfDay(anchor) : null
  );
  const [preview, setPreview] = useState<Date | null>(null);
  const moved = useRef(false);
  const grid = useRef<HTMLTableElement>(null);
  const baseId = useId();
  const titleId = `${baseId}-title`;

  // The roving tab stop: the focused day while it is in view, else the selection, today or the 1st.
  const inView = (d: Date | null | undefined): d is Date =>
    !!d && d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear();
  const active = inView(focusDay)
    ? focusDay
    : inView(anchor)
      ? startOfDay(anchor)
      : inView(today)
        ? today
        : month;

  const setMonth = (next: Date) => {
    const m = clampMonth(next, months);
    setOwnMonth(m);
    onMonthChange?.(m);
  };

  const focusActive = () =>
    grid.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();

  // biome-ignore lint/correctness/useExhaustiveDependencies: focus follows the active day
  useEffect(() => {
    if (moved.current) {
      moved.current = false;
      focusActive();
    }
  }, [active.getTime()]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: autoFocus acts once, on mount
  useEffect(() => {
    if (autoFocus) focusActive();
  }, []);

  const bounds = { min, max, isDateDisabled };
  const dayDisabled = (day: Date) => isDayDisabled(day, bounds) || isOutsideMonths(day, months);
  // Keys stop at the first day of startMonth and the last of endMonth.
  const clampDay = (day: Date) => {
    if (startMonth && dayNumber(day) < monthStart(startMonth).getTime())
      return monthStart(startMonth);
    if (endMonth && dayNumber(day) > monthEnd(endMonth).getTime()) return monthEnd(endMonth);
    return day;
  };
  const atStart = !!startMonth && month.getTime() <= monthStart(startMonth).getTime();
  const atEnd = !!endMonth && month.getTime() >= monthStart(endMonth).getTime();

  const pick = (day: Date) => {
    if (dayDisabled(day)) return;
    setFocusDay(day);
    if (!inView(day)) setMonth(day);
    if (mode === "range") (onSelect as CalendarRangeProps["onSelect"])?.(selectInRange(range, day));
    else if (mode === "multiple")
      (onSelect as CalendarMultipleProps["onSelect"])?.(toggleDay(multiple, day));
    else (onSelect as CalendarSingleProps["onSelect"])?.(startOfDay(day));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const key = calendarKeyTarget(active, event.key, {
      weekStartsOn,
      shiftKey: event.shiftKey,
    });
    if (!key) return;
    event.preventDefault();
    const target = clampDay(key);
    if (isSameDay(target, active)) return;
    moved.current = true;
    setFocusDay(target);
    if (range && !range.to) setPreview(target);
    if (!inView(target)) setMonth(target);
  };

  const step = (by: number) => {
    setFocusDay(clampDay(addMonths(active, by)));
    setMonth(addMonths(month, by));
  };

  const names = useMemo(() => {
    const tag = DATE_LOCALES[locale];
    return {
      title: new Intl.DateTimeFormat(tag, { month: "long", year: "numeric" }),
      day: new Intl.DateTimeFormat(tag, { dateStyle: "full" }),
      short: new Intl.DateTimeFormat(tag, { weekday: "short" }),
      long: new Intl.DateTimeFormat(tag, { weekday: "long" }),
    };
  }, [locale]);

  // 1 Jan 2024 was a Monday, 31 Dec 2023 a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, i + weekStartsOn));
  const days = monthGrid(month, weekStartsOn);
  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7));

  const rangeEnd = range?.to ?? (range && preview ? preview : undefined);
  const [lo = Number.NaN, hi = Number.NaN] =
    range && rangeEnd ? [range.from, rangeEnd].map(dayNumber).sort((a, b) => a - b) : [];

  const navButton = cx(
    "inline-flex size-8 min-h-hn-target cursor-pointer items-center justify-center rounded-hn-md text-hn-ink-body hover:bg-hn-surface-raised hover:text-hn-ink-primary",
    "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-hn-ink-body",
    focusRing,
    classNames.nav
  );

  return (
    <div
      data-mode={mode}
      data-slot="calendar"
      data-fill={fill ? "" : undefined}
      className={cx(
        fill ? "flex w-full" : "inline-flex",
        "flex-col gap-2 p-3 font-hn-sans",
        classNames.root,
        className
      )}
      {...rest}
    >
      <div
        data-slot="calendar-header"
        className={cx("flex items-center justify-between gap-2", classNames.header)}
      >
        <button
          type="button"
          data-slot="calendar-nav"
          aria-label={copy.previousMonth}
          disabled={atStart}
          className={navButton}
          onClick={() => step(-1)}
        >
          <ChevronLeftIcon />
        </button>
        <div
          id={titleId}
          data-slot="calendar-title"
          aria-live="polite"
          className={cx("text-sm font-semibold text-hn-ink-primary capitalize", classNames.title)}
        >
          {names.title.format(month)}
        </div>
        <button
          type="button"
          data-slot="calendar-nav"
          aria-label={copy.nextMonth}
          disabled={atEnd}
          className={navButton}
          onClick={() => step(1)}
        >
          <ChevronRightIcon />
        </button>
      </div>
      {/* The APG date grid: native table semantics under role="grid", one roving tab stop. */}
      <table
        ref={grid}
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the APG date grid
        role="grid"
        aria-labelledby={titleId}
        aria-multiselectable={mode === "single" ? undefined : true}
        onKeyDown={onKeyDown}
        onMouseLeave={() => setPreview(null)}
        data-slot="calendar-grid"
        className={cx("border-collapse", fill && "w-full table-fixed", classNames.grid)}
      >
        <thead>
          <tr>
            {weekdays.map((d) => (
              <th
                key={d.getDay()}
                scope="col"
                abbr={names.long.format(d)}
                data-slot="calendar-weekday"
                className={cx(
                  "h-8 p-0 text-center text-[11.5px] font-medium text-hn-ink-muted",
                  !fill && "w-[var(--hn-calendar-cell,2.25rem)]",
                  classNames.weekday
                )}
              >
                {names.short.format(d)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]?.getTime()} data-slot="calendar-week" className={classNames.week}>
              {week.map((day) => {
                const n = dayNumber(day);
                const outside = !inView(day);
                const disabled = dayDisabled(day);
                const isStart = n === lo;
                const isEnd = n === hi;
                const between = n > lo && n < hi;
                const picked = range
                  ? (isSameDay(day, range.from) || isSameDay(day, range.to)) && !outside
                  : multiple
                    ? multiple.some((d) => isSameDay(d, day)) && !outside
                    : isSameDay(day, single) && !outside;
                const inRange = range ? (isStart || isEnd || between) && !outside : false;
                const isToday = isSameDay(day, today);
                const rangePart = inRange
                  ? isStart
                    ? "start"
                    : isEnd
                      ? "end"
                      : "middle"
                  : undefined;
                const state: CalendarDayState = {
                  selected: picked,
                  disabled,
                  today: isToday,
                  outside,
                  range: rangePart,
                };
                const content = renderDay?.(day, state);
                const hasContent = content !== undefined && content !== null;
                const descId = `${baseId}-${n}`;
                const { className: extraClass, ...extra } = dayProps?.(day, state) ?? {};
                return (
                  // biome-ignore lint/a11y/useFocusableInteractive: the day button inside takes focus
                  <td
                    key={n}
                    // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: APG date grid cell
                    role="gridcell"
                    aria-selected={range ? inRange && !!range.to : picked}
                    data-slot="calendar-cell"
                    className={cx(
                      "p-0 text-center",
                      inRange && "bg-hn-surface-tint",
                      inRange && isStart && "rounded-l-hn-md",
                      inRange && isEnd && "rounded-r-hn-md",
                      classNames.cell
                    )}
                  >
                    <button
                      {...extra}
                      type="button"
                      data-slot="calendar-day"
                      tabIndex={isSameDay(day, active) ? 0 : -1}
                      aria-label={names.day.format(day)}
                      aria-describedby={hasContent ? descId : undefined}
                      aria-current={isToday ? "date" : undefined}
                      aria-disabled={disabled || undefined}
                      data-outside={outside ? "" : undefined}
                      data-today={isToday ? "" : undefined}
                      data-selected={picked ? "" : undefined}
                      data-range={rangePart}
                      onClick={() => pick(day)}
                      onMouseEnter={() => (range && !range.to ? setPreview(day) : undefined)}
                      className={cx(
                        "relative inline-flex h-[var(--hn-calendar-cell,2.25rem)] min-h-hn-target cursor-pointer items-center justify-center rounded-hn-md text-[13px] text-hn-ink-body tabular-nums",
                        fill ? "w-full" : "w-[var(--hn-calendar-cell,2.25rem)]",
                        "hover:bg-hn-surface-raised hover:text-hn-ink-primary",
                        "data-outside:text-hn-ink-muted data-outside:opacity-60",
                        "data-today:font-semibold data-today:text-hn-ink-primary data-today:underline data-today:decoration-hn-action-text data-today:decoration-2 data-today:underline-offset-4",
                        "data-selected:bg-hn-action-primary data-selected:font-semibold data-selected:text-hn-action-primary-ink data-selected:no-underline data-selected:hover:bg-hn-action-primary-hover",
                        "aria-disabled:cursor-not-allowed aria-disabled:line-through aria-disabled:opacity-40 aria-disabled:hover:bg-transparent",
                        focusRing,
                        classNames.day,
                        extraClass
                      )}
                    >
                      {hasContent ? (
                        <span
                          id={descId}
                          data-slot="calendar-day-content"
                          className="flex size-full flex-col items-center justify-center"
                        >
                          {content}
                        </span>
                      ) : (
                        day.getDate()
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
