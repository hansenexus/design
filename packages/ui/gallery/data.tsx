// The data scene: KpiCard (design#187), DatePicker and Calendar, Combobox in each list state and
// DataTable in each state of the contract, German and English side by side.
// Screenshot baselines are taken from this page (screenshots/kit.spec.ts). Every date is fixed
// (TODAY), so the baselines never depend on the day they are taken.
// Names are an invented estate: no real hostnames, IPs or people in a public repo.

import { EmptyIllustration } from "@hansenexus/illustrations/empty";
import { type ReactNode, useState } from "react";
import {
  addMonths,
  Calendar,
  type CalendarDayState,
  Combobox,
  type ComboboxOption,
  DataTable,
  type DataTableColumn,
  type DataTableSort,
  DatePicker,
  type DateRange,
  EmptyState,
  Field,
  Input,
  KpiCard,
  type KpiCardProps,
  KpiCardSkeleton,
  StatusBadge,
  type StatusBadgeProps,
} from "../src";

const TODAY = new Date(2026, 8, 14);
const day = (d: number) => new Date(2026, 8, d);

// design#271: a booking calendar's availability per day, the shape of a booking wizard's
// AvailabilityCalendar. Weekends are closed; the level is invented from the day number.
type Level = "many" | "few" | "full";
const LEVEL_LABEL: Record<Level, string> = {
  many: "Viele frei",
  few: "Wenig frei",
  full: "Ausgebucht",
};
const LEVEL_BAR: Record<Level, string> = {
  many: "bg-hn-status-ok",
  few: "bg-hn-status-warn",
  full: "bg-hn-line-strong",
};
const levelOf = (d: Date): Level | undefined => {
  if (d.getDay() === 0 || d.getDay() === 6 || d.getMonth() !== 8 || d < TODAY) return undefined;
  return d.getDate() % 7 === 3 ? "full" : d.getDate() % 3 === 0 ? "few" : "many";
};
const dayKey = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

function AvailabilityDay(d: Date, { selected }: CalendarDayState) {
  const level = levelOf(d);
  return (
    <>
      <span aria-hidden className={level === "full" ? "line-through" : undefined}>
        {d.getDate()}
      </span>
      {level && (
        <>
          <span
            aria-hidden
            className={`mt-1 h-1 w-4 rounded-full ${selected ? "bg-hn-action-primary-ink" : LEVEL_BAR[level]}`}
          />
          <span className="sr-only">{LEVEL_LABEL[level]}</span>
        </>
      )}
    </>
  );
}

function availabilityDayProps(d: Date, { selected, outside }: CalendarDayState) {
  const level = levelOf(d);
  return {
    "data-day": dayKey(d),
    "data-level": level ?? "closed",
    className: outside
      ? "invisible"
      : selected
        ? undefined
        : level === "full"
          ? "[background:repeating-linear-gradient(135deg,transparent_0_6px,var(--hn-line-subtle)_6px_7px)]"
          : level
            ? "bg-hn-surface-tint"
            : undefined,
  };
}

// design#282: days already blocked, marked through dayProps and disabled.
const BLOCKED = [day(17), day(24)];
const isBlocked = (d: Date) => BLOCKED.some((b) => b.getTime() === d.getTime());

function Spec({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section
      className={
        wide ? "flex min-w-0 flex-col gap-3.5 lg:col-span-2" : "flex min-w-0 flex-col gap-3.5"
      }
    >
      <h2 className="m-0 font-hn-mono text-[13px] font-medium text-hn-ink-muted">{title}</h2>
      {children}
    </section>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-hn-lg border border-hn-line-subtle bg-hn-surface-card p-4">
      {children}
    </div>
  );
}

type Machine = {
  id: string;
  host: string;
  status: StatusBadgeProps["status"];
  quay: string;
  cpu: number | null;
  seen: Date;
};

const at = (d: number, h: number, m: number) => new Date(2026, 8, d, h, m);

const MACHINES: Machine[] = [
  { id: "m1", host: "kran-01", status: "ok", quay: "Nordkai", cpu: 21, seen: at(14, 15, 12) },
  { id: "m2", host: "kran-02", status: "warn", quay: "Nordkai", cpu: 88, seen: at(14, 15, 11) },
  { id: "m3", host: "kran-10", status: "ok", quay: "Südkai", cpu: 34, seen: at(14, 15, 9) },
  { id: "m4", host: "pegel", status: "crit", quay: "Südkai", cpu: null, seen: at(13, 22, 40) },
  {
    id: "m5",
    host: "speicher-web",
    status: "busy",
    quay: "Speicher",
    cpu: 57,
    seen: at(14, 15, 12),
  },
  { id: "m6", host: "lotsen-api", status: "off", quay: "Speicher", cpu: null, seen: at(12, 8, 3) },
];

const time = (d: Date) =>
  `${d.getDate() === TODAY.getDate() ? "" : `${d.getDate()}.09. `}${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const COLUMNS: DataTableColumn<Machine>[] = [
  { id: "host", header: "Host", cell: (m) => m.host, sortValue: (m) => m.host, mono: true },
  {
    id: "status",
    header: "Status",
    cell: (m) => <StatusBadge status={m.status} />,
    sortValue: (m) => m.status,
  },
  { id: "quay", header: "Quay", cell: (m) => m.quay, filterValue: (m) => m.quay, muted: true },
  {
    id: "cpu",
    header: "CPU %",
    cell: (m) => m.cpu ?? "–",
    sortValue: (m) => m.cpu,
    align: "end",
    mono: true,
  },
  {
    id: "seen",
    header: "Last seen",
    cell: (m) => time(m.seen),
    sortValue: (m) => m.seen,
    mono: true,
    muted: true,
  },
];

/** A few columns for the small state tables. */
const SLIM = COLUMNS.filter((c) => c.id !== "status" && c.id !== "seen");

const FAILURE = Object.assign(new Error("upstream timeout fleet-api"), { digest: "3318004127" });

/** The live table: a filter input over a sorted, selectable table, all local state. */
function MachinesTable() {
  const [query, setQuery] = useState("kai");
  const [sort, setSort] = useState<DataTableSort | null>({ id: "cpu", direction: "desc" });
  const [selection, setSelection] = useState<Set<string>>(() => new Set(["m2", "m4"]));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          aria-label="Filter machines"
          placeholder="Filter machines"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-64"
        />
        <span className="font-hn-mono text-xs text-hn-ink-muted" data-selected-count="">
          {selection.size} selected
        </span>
      </div>
      <DataTable
        caption="Machines"
        columns={COLUMNS}
        rows={MACHINES}
        getRowId={(m) => m.id}
        getRowLabel={(m) => m.host}
        query={query}
        onClearFilters={() => setQuery("")}
        sort={sort}
        onSortChange={setSort}
        selectable
        selection={selection}
        onSelectionChange={setSelection}
      />
    </div>
  );
}

const HOSTS: ComboboxOption[] = MACHINES.map((m) => ({
  value: m.id,
  label: m.host,
  description: m.quay,
  disabled: m.status === "off",
}));

/** Room under an open Combobox, so its list never covers the next row. */
function ComboStage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex h-[360px] min-w-0 flex-col gap-2">
      <span className="font-hn-mono text-xs text-hn-ink-muted">{title}</span>
      {children}
    </div>
  );
}

type Kpi = Omit<KpiCardProps, "className">;

/** kommandant: the estate cockpit's top row, rising, flat, falling-and-good, rising-and-bad. */
const ESTATE: Kpi[] = [
  {
    label: "Active lanes",
    value: "7",
    delta: "+2",
    direction: "up",
    period: "vs yesterday",
    trend: [12, 14, 13, 17, 16, 19, 22, 21, 24, 27],
  },
  {
    label: "CI pass rate",
    value: "96.4%",
    delta: "+0.1%",
    direction: "flat",
    period: "vs last week",
    trend: [96, 95.8, 96.2, 96.1, 95.9, 96.3, 96.2, 96.4, 96.3, 96.4],
  },
  {
    label: "Median merge time",
    value: "38 min",
    delta: "−12%",
    direction: "down",
    good: "down",
    period: "vs last week",
    trend: [52, 49, 50, 46, 44, 45, 41, 39, 40, 38],
  },
  {
    label: "Open incidents",
    value: "3",
    delta: "+2",
    direction: "up",
    good: "down",
    period: "vs last 24 h",
    trend: [1, 1, 2, 1, 1, 2, 1, 2, 3, 3],
  },
];

/** fachwerk: the craft business's month at a glance; the middle card has no trend. */
const MONTH: Kpi[] = [
  {
    label: "Umsatz Oktober",
    value: "48.230 €",
    delta: "+8,1 %",
    direction: "up",
    period: "ggü. September",
    trend: [31, 34, 33, 38, 36, 41, 40, 44, 46, 48],
    locale: "de",
  },
  {
    label: "Offene Angebote",
    value: "14",
    delta: "−3",
    direction: "down",
    period: "seit Montag",
    locale: "de",
  },
  {
    label: "Überfällige Rechnungen",
    value: "6.940 €",
    delta: "+1.210 €",
    direction: "up",
    good: "down",
    period: "ggü. Vormonat",
    trend: [3.1, 3.4, 3.2, 4.0, 4.4, 4.9, 5.2, 5.6, 6.1, 6.9],
    locale: "de",
  },
];

const LONG: Kpi = {
  label: "Mean time between failures across the whole crane fleet",
  value: "1,284.6 h",
  delta: "+212.4 h",
  direction: "up",
  period: "vs the previous quarter",
  trend: [12, 14, 13, 17, 16, 19, 22, 21, 24, 27],
};

/** Open comboboxes stay below their input in the full-page screenshots. */
const OPEN = { open: true, avoidCollisions: false } as const;

export function Data() {
  const [single, setSingle] = useState<Date | null>(day(18));
  const [range, setRange] = useState<DateRange | null>({ from: day(21), to: day(25) });
  const [booked, setBooked] = useState<Date | null>(day(22));
  const [slot, setSlot] = useState<Date | null>(day(16));
  const [blockDays, setBlockDays] = useState<Date[]>([day(15), day(22), day(23)]);
  return (
    <main className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-10 sm:px-10">
      <header className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-hn-ink-muted">@hansenexus/ui</span>
        <h1 className="m-0 font-hn-display text-[32px] leading-tight font-semibold tracking-[-0.02em] sm:text-[44px]">
          Dates and data
        </h1>
      </header>
      <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
        <Spec title="KpiCard: dashboard row, up, flat, down-and-good, up-and-bad" wide>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-3">
            {ESTATE.map((kpi) => (
              <KpiCard key={String(kpi.label)} {...kpi} />
            ))}
          </div>
        </Spec>
        <Spec title="KpiCard: month at a glance (de), one without a trend">
          <div className="flex flex-col gap-3">
            {MONTH.map((kpi) => (
              <KpiCard key={String(kpi.label)} {...kpi} />
            ))}
          </div>
        </Spec>
        <Spec title="KpiCard: long label and value, narrow (180 px), loading">
          <div className="flex flex-col gap-3">
            <KpiCard {...LONG} />
            <div className="w-[180px]">
              <KpiCard {...(ESTATE[2] ?? LONG)} />
            </div>
            <KpiCardSkeleton label="Loading active lanes" />
            <KpiCardSkeleton sparkline={false} locale="de" />
          </div>
        </Spec>
        <Spec title="Calendar: single (de), weekends and past days off">
          <Card>
            <Calendar
              locale="de"
              today={TODAY}
              selected={single}
              onSelect={setSingle}
              min={TODAY}
              isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
            />
          </Card>
        </Spec>
        <Spec title="Calendar: range (en)">
          <Card>
            <Calendar mode="range" today={TODAY} selected={range} onSelect={setRange} />
          </Card>
        </Spec>
        <Spec title="Calendar: fill, 40/44 px rows, bounded to today .. +3 months (de)" wide>
          <Card>
            <Calendar
              locale="de"
              today={TODAY}
              selected={booked}
              onSelect={setBooked}
              min={TODAY}
              max={addMonths(TODAY, 3)}
              fill
              className="[--hn-calendar-cell:2.5rem] sm:[--hn-calendar-cell:2.75rem]"
            />
          </Card>
        </Spec>
        <Spec title="Calendar: renderDay + dayProps, availability per day (de)" wide>
          <Card>
            <Calendar
              locale="de"
              today={TODAY}
              selected={slot}
              onSelect={setSlot}
              min={TODAY}
              startMonth={TODAY}
              endMonth={TODAY}
              isDateDisabled={(d) => levelOf(d) === undefined || levelOf(d) === "full"}
              fill
              className="[--hn-calendar-cell:3.5rem]"
              classNames={{ day: "flex-col font-semibold" }}
              renderDay={AvailabilityDay}
              dayProps={availabilityDayProps}
            />
          </Card>
        </Spec>
        <Spec title="Calendar: multiple (de), past and blocked days off, blocked marked">
          <Card>
            <Calendar
              mode="multiple"
              locale="de"
              today={TODAY}
              selected={blockDays}
              onSelect={setBlockDays}
              min={TODAY}
              isDateDisabled={isBlocked}
              dayProps={(d) =>
                isBlocked(d)
                  ? { "data-blocked": "", className: "bg-hn-surface-tint text-hn-status-crit" }
                  : null
              }
            />
          </Card>
        </Spec>
        <Spec title="DatePicker: empty, day, range, invalid, pending, disabled" wide>
          <Card>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Wartungsfenster" help="Ein Werktag ab heute.">
                <DatePicker locale="de" today={TODAY} min={TODAY} />
              </Field>
              <Field label="Maintenance day">
                <DatePicker today={TODAY} defaultValue={day(18)} />
              </Field>
              <Field label="Zeitraum">
                <DatePicker
                  mode="range"
                  locale="de"
                  today={TODAY}
                  defaultValue={{ from: day(21), to: day(25) }}
                />
              </Field>
              <Field label="Drain on" error="Pick a day after the freeze ends." required>
                <DatePicker today={TODAY} defaultValue={day(9)} />
              </Field>
              <Field label="Liefertermin" help="Die freien Tage werden geladen.">
                <DatePicker locale="de" today={TODAY} pending />
              </Field>
              <Field label="Backup day (offline)" disabled>
                <DatePicker today={TODAY} defaultValue={day(30)} />
              </Field>
            </div>
          </Card>
        </Spec>
        <Spec title="Combobox: options, loading, no-results (de), error" wide>
          <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            <ComboStage title="options, one disabled">
              <Combobox aria-label="Machine" options={HOSTS} defaultValue="m3" {...OPEN} />
            </ComboStage>
            <ComboStage title="loading">
              <Combobox aria-label="Machine" options={undefined} defaultQuery="kran" {...OPEN} />
            </ComboStage>
            <ComboStage title="no-results (de)">
              <Combobox
                aria-label="Maschine"
                locale="de"
                options={HOSTS}
                defaultQuery="hafen"
                {...OPEN}
              />
            </ComboStage>
            <ComboStage title="error">
              <Combobox
                aria-label="Machine"
                options={undefined}
                error={FAILURE}
                onRetry={() => {}}
                {...OPEN}
              />
            </ComboStage>
          </div>
        </Spec>
        <Spec title="DataTable: filtered, sorted by CPU, two selected" wide>
          <MachinesTable />
        </Spec>
        <Spec title="DataTable: loading">
          <DataTable columns={SLIM} rows={undefined} getRowId={(m) => m.id} loadingRows={3} />
        </Spec>
        <Spec title="DataTable: pending (a refetch on shown rows)">
          <DataTable columns={SLIM} rows={MACHINES.slice(0, 3)} getRowId={(m) => m.id} pending />
        </Spec>
        <Spec title="DataTable: empty (de)">
          <DataTable
            columns={SLIM}
            rows={[]}
            getRowId={(m) => m.id}
            locale="de"
            empty={
              <EmptyState
                locale="de"
                titleAs="p"
                illustration={<EmptyIllustration width={96} height={72} />}
              />
            }
          />
        </Spec>
        <Spec title="DataTable: no-results, error">
          <div className="flex flex-col gap-4">
            <DataTable
              columns={SLIM}
              rows={MACHINES}
              getRowId={(m) => m.id}
              query="leuchtturm"
              onClearFilters={() => {}}
            />
            <DataTable
              columns={SLIM}
              rows={MACHINES}
              getRowId={(m) => m.id}
              error={FAILURE}
              onRetry={() => {}}
            />
          </div>
        </Spec>
      </div>
    </main>
  );
}
