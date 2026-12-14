# @hansenexus/ui

The open hansenexus primitives: React components on [Radix](https://www.radix-ui.com/), styled only
through the semantic tokens of [`@hansenexus/tokens`](../tokens). Dark and light both ship; every
colour follows `data-mode`, `data-theme` and `data-density` on an ancestor.

Button, Badge, StatusBadge, Switch, Dialog, Menu, Tabs, Table, Meter, Sparkline, Kbd, Toast,
Tooltip, Input, Select, RailItem. Small charts: StatusDot, UsageBar, RingGauge and Sparkline (line or
area), and KpiCard (one number with its trend). For forms: Field, Label, FieldHelp, FieldError, Textarea,
Checkbox, RadioGroup and FormAlert. For layout: Card (CardHeader, CardTitle, CardDescription,
CardBody, CardFooter, CardSkeleton), Alert and Banner, Avatar, Separator, Accordion. For dates and
data: Popover, Calendar, DatePicker, Combobox and DataTable. Overlays and navigation: Sheet,
Breadcrumb, Pagination and the command palette (Command, CommandDialog, `useCommandShortcut`).
Controls: ContextMenu, Toggle, ToggleGroup, Slider and ScrollArea; Menu also has sub-menu
(`MenuSub*`) and radio (`MenuRadioGroup`, `MenuRadioItem`) parts. For
loading: Skeleton (block, text, circle), SkeletonGroup,
Spinner and the `useDelayedVisibility` hook. For the other states: EmptyState, ErrorState, Progress
and QueryState, with German and English default copy (`STATE_COPY`). Plus the brand: `HansenexusMark` and `HansenexusWordmark`
(`variant` lime, lime-deep, ink, paper or mono, which is `currentColor` and the default; `size` is
the height; named "hansenexus" unless `aria-label` or `aria-hidden` says otherwise). Usage rules in
[brand/README.md](../../brand/README.md).

```sh
bun add @hansenexus/ui @hansenexus/tokens react react-dom
```

## Styles

With Tailwind v4, let Tailwind see the package's classes by importing `source.css`:

```css
@import "tailwindcss";
@import "@hansenexus/tokens/tailwind.css";
@import "@hansenexus/ui/source.css";
```

`source.css` holds `@source "./dist"`, relative to the installed package, so it finds the classes
in any install layout (isolated store, hoisted workspace root, a Docker image built with
`bun install --linker hoisted`). Do not hand-write `@source "../node_modules/@hansenexus/ui/dist"`:
that path holds in one layout only, and Tailwind skips a missing `@source` without a warning, so a
build in another layout ships none of the kit's utilities (design#288).

Without Tailwind, import the prebuilt utilities (they include the token variables):

```css
@import "@hansenexus/ui/styles.css";
```

## Use

```tsx
import { Button, StatusBadge, Meter } from "@hansenexus/ui";

<Button variant="danger">Scale to 2</Button>
<StatusBadge status="crit">Refused</StatusBadge>
<Meter label="Memory" value={88} tone="warn" />
```

`className` is appended, not merged: to change a look, prefer a variant or wrap the component.

Button variants: `primary` (default), `accent` (a second brand action, `action.accent`, which a
theme pack sets; the core aliases primary), `secondary`, `outline` (secondary on the opaque card
fill, for buttons over rows, media or tinted panels), `ghost` and `danger`. `aria-pressed` on
`secondary`, `outline` or `ghost` shows the selected look (`action.selected*`), for an option
button or a rating (design#253). `link` (design#252) is inline text in `action.text`, underlined
on hover, with no fill, height, padding or minimum target, for a link inside copy; it keeps the
focus ring and goes with `asChild` on the app's link (the size sets only its type and icon size).
Never pass colour utilities (`bg-*`, `text-*`, `border-*`) in `className`: it is appended without
merging, so they race the variant on stylesheet order. Sizes: `xs` (24 px), `sm`
(32 px), `md` (36 px, default) and `lg` (48 px), plus the square `icon-xs`, `icon-sm`, `icon` and
`icon-lg` for a single icon, which need an `aria-label`. No size (outside `link`) goes below the density's minimum
target (`--hn-target`), so `xs` grows to 44 px under `data-density="touch"`. The pixel values are
the defaults of the mask tokens (design#243): `size.control-*` for height, `size.control-pad-*` for
inline padding, `text.control-*` for type, so a theme pack or `data-density` resizes them.

```tsx
<Button variant="outline" size="sm">Filter</Button>
<Button variant="ghost" size="icon-xs" aria-label="Machine actions"><EllipsisIcon /></Button>
<Button variant="accent" size="lg">Book a fitting</Button>
<Button variant="outline" aria-pressed={age === "50–69"} onClick={() => setAge("50–69")}>50–69</Button>
<Button variant="link" asChild><Link href="/termin/cancel"><XCircleIcon />Termin absagen</Link></Button>
```

### Small charts

```tsx
import { RingGauge, Sparkline, StatusDot, UsageBar } from "@hansenexus/ui";

<StatusDot status="ok" label="Online" />                  {/* role=img, the label is required */}
<UsageBar label="Disk /" value={78} />                    {/* ok, warn from 70, crit from 90 */}
<RingGauge label="CPU" value={34} caption="CPU" />        {/* centre text auto-sizes */}
<Sparkline values={cpu} area min={0} max={100} stretch color="var(--series-2)" label="CPU, last minute" />
```

- **Never colour alone.** StatusDot needs `label` (its accessible name and tooltip). UsageBar and
  RingGauge are `meter`s with `aria-valuetext`; RingGauge also shows the value in its centre.
- **Colour.** StatusDot, UsageBar and RingGauge use the status tokens; RingGauge and Sparkline also
  take `tone="action"` or a free `color` (any CSS colour, e.g. an app's series variable), which
  overrides `tone`. `usageTone(pct, thresholds)` gives the UsageBar tone for your own markup.
- **Sparkline** `area` adds a fading fill under the line; `min`/`max` fix the scale (values outside
  are capped); `stretch` fills the container's width with a crisp stroke.
- The UsageBar fill and the RingGauge arc animate over `duration.base`, not under reduced motion.

### KPI card

```tsx
import { KpiCard, KpiCardSkeleton } from "@hansenexus/ui";

<KpiCard label="Median merge time" value="38 min" delta="−12%" direction="down" good="down"
  period="vs last week" trend={mergeTimes} />
<KpiCardSkeleton label="Loading merge time" />   {/* sparkline={false} without a trend slot */}
```

- The shadcn dashboard-01 section card (decided in the kpi-card vote, design#187): label top left,
  the delta as a badge top right, the value large, the period and a small Sparkline on a footer rule.
- **Tone** comes from `direction` against `good` (default `up`): ok, crit, or muted when flat; the
  arrow carries the direction, so colour is never alone. `kpiTone()` gives the tone for your own
  markup.
- **Spoken delta.** The badge reads "up 12% vs last week" (`locale="de"`: "gestiegen um …");
  `kpiDeltaLabel()` builds it. Without `delta` there is no badge, without `period` and `trend` no
  footer.

### Loading

```tsx
import { Skeleton, SkeletonGroup, Spinner, useDelayedVisibility } from "@hansenexus/ui";

<SkeletonGroup label="Loading invoices">       {/* role=status, aria-busy="true" */}
  <Skeleton shape="circle" width={32} />
  <Skeleton shape="text" lines={2} />
  <Skeleton height={64} />
</SkeletonGroup>

<Spinner pending={isSaving} label="Saving" />  {/* keep it mounted, flip pending */}
const show = useDelayedVisibility(isSaving);   // your own pending indicator
```

Route skeletons show at once. A Spinner (or anything behind `useDelayedVisibility`) shows only
after `delay.pending` (200 ms), so fast work never flashes it, and then stays at least
`min-visible.pending` (400 ms). Skeletons pulse between `skeleton.base` and
`skeleton.highlight`; under `prefers-reduced-motion: reduce` neither pulses nor spins. The pulse is
the provisional style until the gallery vote (PRD hn-monorepo#2110, slice 5; see Variant votes).

### Empty, error, progress and QueryState

```tsx
import { EmptyState, ErrorState, Progress, QueryState } from "@hansenexus/ui";

const machines = useQuery(api.machines.list);            // undefined while loading
<QueryState query={machines} locale="de" isEmpty={(m) => m.length === 0}
  empty={<EmptyState variant="empty" locale="de" action={<Button>Maschine anlegen</Button>} />}>
  {(rows) => <MachineTable rows={rows} />}
</QueryState>

// app/[id]/error.tsx
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState error={error} onRetry={reset} locale="de" />;
}

<Progress value={40} label="Upload" showLabel />   {/* no value: indeterminate */}
```

- **Copy.** `STATE_COPY.de` and `STATE_COPY.en` are plain objects; `locale` picks one and every
  text prop (`title`, `description`, `retryLabel`, `label`, `loadedMessage`) overrides it. No i18n
  library: monorepo apps pass their `states.*` next-intl messages.
- **EmptyState** has two variants: `empty` (nothing exists yet) and `no-results` (the search or
  filter matched nothing). `illustration` is a slot and renders `aria-hidden` in `ink.muted`; fill
  it with a motif from [`@hansenexus/illustrations`](../illustrations), e.g.
  `illustration={<EmptyIllustration />}` from `@hansenexus/illustrations/empty`.
- **ErrorState** takes the same `illustration` slot (`@hansenexus/illustrations/error`) and shows the copy, the `digest` as a reference and a retry button when `onRetry` is
  set. The raw message and stack show only when `NODE_ENV === "development"` (or `dev`); anything
  else, including a browser without a bundler replacement, gets the production view.
- **Progress** is a `progressbar`: determinate with `value` (busy colour, ok once complete),
  indeterminate without; the pulse and the width transition stop under reduced motion.
- **QueryState** reads `undefined` as loading, `null` and `[]` as empty (or your `isEmpty`), an
  `error` prop as failed, and defaults to Skeleton, EmptyState and ErrorState. It imports no data
  library. The container is `aria-busy` while loading, and a polite live region announces when
  the data arrives ("Loaded") or the query fails; it stays silent when the data is already there.

### Forms

```tsx
import {
  Button,
  Checkbox,
  Field,
  FormAlert,
  Input,
  RadioGroup,
  RadioGroupItem,
  Spinner,
} from "@hansenexus/ui";

<form noValidate aria-busy={pending || undefined} onSubmit={submit}>
  {result === "invalid" && <FormAlert kind="invalid" locale="de" />}
  {result === "server-error" && <FormAlert kind="server-error" locale="de" />}
  <fieldset disabled={pending}>
    {" "}
    {/* pending: every control off */}
    <Field
      label="Maschinenname"
      help="Kleinbuchstaben und Bindestriche."
      error={errors.name}
      required
    >
      <Input mono name="name" />
    </Field>
    <Field label="Umgebung" error={errors.env} required>
      <RadioGroup name="env" orientation="horizontal">
        <RadioGroupItem value="production" label="Produktion" />
        <RadioGroupItem value="lab" label="Labor" />
      </RadioGroup>
    </Field>
    <Field label="Bereitschaft alarmieren" layout="inline">
      <Checkbox name="page" />
    </Field>
  </fieldset>
  <Button type="submit" disabled={pending}>
    {pending && <Spinner label={STATE_COPY.de.form.pending} />}
    {pending ? STATE_COPY.de.form.pending : "Maschine anlegen"}
  </Button>
</form>;
```

- **Field** takes one control and gives it `id`, `aria-labelledby` (the label), `aria-describedby`
  (help, then error, after any the control already has), `aria-invalid` while `error` is set,
  `aria-required` and `disabled`. It works for Input, Textarea, SelectTrigger, Checkbox, Switch
  and RadioGroup. `layout="inline"` puts the control before its label (Checkbox, Switch).
- **Errors** are never colour alone: FieldError and FormAlert carry the crit diamond, and their
  text is `status.crit`, which meets AA as text on every surface.
- **Pending** disables the `fieldset`: native controls and the Radix buttons inside switch off,
  and Label dims with them. Keep the Spinner mounted and flip `pending` (200 ms delay, 400 ms
  minimum).
- **Honest success.** Show FormAlert or a success toast only after the server answered. The
  `server-error` alert keeps the entered values and says nothing was changed.
- **Keyboard.** Checkbox toggles with Space; RadioGroup is one Tab stop, the arrow keys move and
  select.
- **Copy.** `STATE_COPY[locale].form` holds `invalid`, `pending` and `serverError`; the props
  override it.

### Layout

```tsx
import { Alert, Avatar, Banner, BetaBadge, BetaBanner, Card, CardBody, CardHeader, CardSkeleton, CardTitle } from "@hansenexus/ui";

{machine === undefined ? (
  <CardSkeleton avatar lines={2} locale="de" />             {/* role=status, aria-busy */}
) : (
  <Card pending={isRestarting}>                             {/* aria-busy; disabled = inert */}
    <CardHeader><CardTitle>{machine.name}</CardTitle></CardHeader>
    <CardBody>…</CardBody>
  </Card>
)}

<Banner tone="warning" dismissible locale="de">Wartung heute Abend.</Banner>
<Alert tone="critical" title="Scale refused" action={<Button variant="secondary">View audit</Button>} />
<Avatar name="Ada Lovelace" src={url} />                    {/* initials until the image loads */}
<Avatar name="Ada Lovelace" loading />                      {/* circle skeleton */}
<Avatar name="Frage" size={36} fallback={<HelpIcon />} fallbackClassName="bg-hn-surface-tint group-hover:bg-hn-action-primary" />
<h2>Reports <BetaBadge /></h2>                              {/* role=img, aria-label "Beta" */}
<BetaBanner locale="de" />                                  {/* role=status, "Beta-Funktion" */}
```

- **Card** is the frame; `disabled` dims it and makes it `inert`, `pending` sets `aria-busy`
  without moving anything. Put EmptyState or ErrorState in a CardBody for those states.
- **Alert** tones are info, success, warning and critical, each with its own glyph shape and a
  visually hidden tone word, so none rests on colour. Critical is `role=alert`, the rest
  `role=status`. `dismissible` adds a close button (uncontrolled, or controlled with `open` and
  `onDismiss`). **Banner** is the square, full-width layout for the top of a page or region.
- **BetaBadge** marks a feature in preview: a 20 px round wand on the warn tint (`Badge`
  `tone="warning"`), one `role=img` named and titled by `label`. **BetaBanner** is a warning
  Alert (`role=status`) with `title` and `description`; pass `layout="banner"` for the page-wide
  rule. Default copy is `BETA_COPY.de|en` (`locale`, default `en`); every string has a prop.
- **Avatar** is one `role=img` named by `name`; the image, the initials (`initials()`) or, with
  `loading`, a circle skeleton. `fallback` puts any node (an icon, a count) in place of the
  initials, still aria-hidden behind `name`; `fallbackClassName` styles that layer (background,
  ink, `group-hover:` states) and replaces its default ink. `size` takes a token or a px diameter.
- **Separator** is decorative unless `decorative={false}`; `tone="strong"` between groups.
- **Accordion** is Radix: Enter/Space toggle, arrows, Home and End move; disabled items are
  skipped. An `AccordionContent` without children shows the locale's empty copy.
- Default copy (tone words, "Dismiss", "Loading", the empty line) is `LAYOUT_COPY.de|en`; every
  string has a prop.

### Dates and data

```tsx
import { Combobox, DataTable, DatePicker, Field, Input } from "@hansenexus/ui";

<Field label="Wartungsfenster" error={errors.day}>
  <DatePicker locale="de" min={today} value={day} onValueChange={setDay} />
</Field>
<Field label="Zeitraum">
  <DatePicker mode="range" locale="de" value={range} onValueChange={setRange} />
</Field>

<Field label="Maschine">
  {/* options: undefined while the search runs; error when it failed */}
  <Combobox locale="de" options={hosts} error={hostsError} onRetry={refetch}
    onQueryChange={setSearch} filter={false} value={host} onValueChange={setHost} />
</Field>

<Input aria-label="Filter" value={query} onChange={(e) => setQuery(e.target.value)} />
<DataTable
  caption="Maschinen"
  locale="de"
  columns={[
    { id: "host", header: "Host", cell: (m) => m.host, sortValue: (m) => m.host, mono: true },
    { id: "cpu", header: "CPU %", cell: (m) => m.cpu, sortValue: (m) => m.cpu, align: "end" },
  ]}
  rows={machines}                       // undefined: loading
  error={error} onRetry={refetch}
  getRowId={(m) => m._id} getRowLabel={(m) => m.host}
  query={query} onClearFilters={() => setQuery("")}
  selectable selection={selected} onSelectionChange={setSelected}
  pending={bulkActionRunning}
/>
```

- **Calendar** is an ARIA grid with one Tab stop: the arrows move by day and week, Home/End to the
  week's ends, PageUp/PageDown by month (Shift: by year), Enter or Space picks. Each day is named
  by its full date, today carries `aria-current="date"`, picked days `aria-selected`. Days outside
  `min`/`max` or `isDateDisabled` stay focusable with `aria-disabled`, struck through. Weeks start
  on Monday (`weekStartsOn={0}` for Sunday). Values are local calendar days at midnight; pass
  `today` for renders that must not depend on the clock.
- **Calendar bounds and size** (design#254). Navigation stays within `startMonth`..`endMonth`,
  which default to the months of `min` and `max`: the previous/next buttons disable at the ends,
  the keys stop on the first and last day, and days in months outside are disabled. `fill` spans
  the container (full-width grid, each day button fills its column). The row height is the CSS
  variable `--hn-calendar-cell` (default 2.25rem, the day's width too without `fill`); set it on
  the Calendar or any parent, responsive classes work. Selected and today read the theme's
  `action.primary` tokens, so a theme pack recolours them. `classNames` adds classes per part
  (`root`, `header`, `nav`, `title`, `grid`, `weekday`, `week`, `cell`, `day`); they add to
  the defaults rather than replace them, and each part also carries `data-slot="calendar-<part>"`
  (the root is `calendar`). `monthStart`, `clampMonth` and `isOutsideMonths` are exported.

  ```tsx
  <Calendar
    locale="de"
    min={today}
    max={addMonths(today, 3)}
    fill
    className="[--hn-calendar-cell:2.5rem] sm:[--hn-calendar-cell:2.75rem]"
    selected={day}
    onSelect={setDay}
  />
  ```
- **Calendar per day** (design#271). `dayProps(day, state)` returns `className`, `style`,
  `title` and `data-*` attributes for one day button (classes after the defaults and
  `classNames.day`; the Calendar's own `data-slot`, `data-selected`, … win on a clash).
  `renderDay(day, state)` returns the button's content in place of the number; the full date
  stays its name (`aria-label`) and the content becomes its description (`aria-describedby`), so
  an `sr-only` status inside is read after the date; mark a visible number `aria-hidden`.
  Returning `null` keeps the plain number. `state` is `{ selected, disabled, today, outside,
  range? }`.
- **Calendar mode="multiple"** (design#282). `selected` is a `Date[]` (or null), `onSelect`
  gets the new array: a pick toggles the day (`toggleDay`), every picked day carries
  `aria-selected`, the grid `aria-multiselectable`. Disabled days are not picked; keys as in
  single mode.

  ```tsx
  <Calendar
    mode="multiple"
    selected={days}
    onSelect={setDays}
    min={today}
    isDateDisabled={isBlocked}
    dayProps={(d) => (isBlocked(d) ? { "data-blocked": "", className: "text-hn-status-crit" } : null)}
  />
  ```
- **DatePicker** reads like Select and opens the Calendar in a Popover; a single day closes it on
  pick, a range once both ends are set. `de` writes 14.09.2026 and 14.–18.09.2026, `en` is British
  English (14 Sept 2026). States: empty (placeholder), invalid (`aria-invalid` from Field), pending
  (busy, disabled, Spinner after 200 ms) and disabled.
- **Combobox** follows the ARIA combobox pattern: focus stays in the input, the arrows move the
  active option (`aria-activedescendant`), Enter picks, Escape closes, leaving the field restores
  the selection's label. `options={undefined}` shows the loading row, `error` an error row with
  retry (Enter retries too), an empty list says either "no options yet" or "nothing matches
  “query”". Pass `filter={false}` when the server filters.
- **DataTable** keeps the header in every state. Loading draws skeleton rows, empty and no-results
  use EmptyState (no-results offers `onClearFilters`), error uses ErrorState with the digest, and
  `pending` keeps the stale rows, sets `aria-busy`, locks sorting and selection, and dims after
  200 ms. Sortable headers are buttons with `aria-sort` on the sorted column; strings sort by the
  locale's collation with numbers in order (kran-2 before kran-10), empty values last. The header
  checkbox selects or clears the visible rows and goes indeterminate in between. The pure helpers
  (`sortRows`, `filterRows`, `nextSort`, `toggleAll`, `calendarKeyTarget`, `selectInRange`,
  `filterOptions`, `nextOptionIndex`) are exported for server-side use and tests.
- **Copy.** `STATE_COPY[locale].date`, `.combobox` and `.table`; `{query}` and `{row}` are filled
  by `fillCopy`.

### Charts

The chart base (design#179, the vote's `categorical`) on Recharts v3. The core entry carries the
Recharts-free half, so an app without charts never loads it; `@hansenexus/ui/chart` adds
`ChartTooltip` and `ChartLegend` (Recharts' own `Tooltip` and `Legend`, shadcn's names) and needs
`recharts` (an optional peer, `^3`).

```tsx
import {
  type ChartConfig,
  ChartContainer,
  ChartLegendContent,
  ChartTooltipContent,
  chartColor,
} from "@hansenexus/ui";
import { ChartTooltip } from "@hansenexus/ui/chart";
import { Bar, BarChart, ResponsiveContainer, XAxis } from "recharts";

const config = {
  carpentry: { label: "Carpentry" }, // chart.series-1
  roofing: { label: "Roofing" }, // chart.series-2
  failed: { label: "Failed", tone: "crit" }, // status.crit, takes no series hue
} satisfies ChartConfig;

<ChartContainer config={config}>
  <ResponsiveContainer height={200}>
    <BarChart data={weeks}>
      <XAxis dataKey="week" />
      <ChartTooltip content={<ChartTooltipContent unit="h" />} />
      {Object.keys(config).map((k) => (
        <Bar key={k} dataKey={k} stackId="t" fill={chartColor(k)} />
      ))}
    </BarChart>
  </ResponsiveContainer>
  <ChartLegendContent />
</ChartContainer>;
```

- **ChartConfig** maps a series key (a data field, or a slice name for a pie) to its label and,
  only when the series means a state, a `tone` (`ok`, `busy`, `warn`, `crit`). Untoned series take
  `chart.series-1` … `6` in config order (lime, sky, amber, plum, teal, coral; a seventh wraps);
  a toned one takes its `status.*` colour. Never a raw colour.
- **ChartContainer** sets `--chart-<key>` per series and hands the config to the tooltip and
  legend inside. Marks say `chartColor(key)` (`var(--chart-<key>)`); a key with characters outside
  `[\w-]` is slugged the same way on both sides.
- **ChartTooltipContent** is the floating card on `surface.raised`: the x label, then a swatch,
  label and value per series. `unit` is appended, `formatValue` replaces the formatting,
  `seriesBy="name"` reads a pie's slice name (and drops the heading), `hideLabel` drops it too.
- **ChartLegendContent** is one centred, wrapping row of square swatches in config order; `hide`
  leaves series out. Swatches are `aria-hidden`: the label carries the name, so colour is never the
  only cue. Keep amber and coral series away from warn and crit status UI, or tone the series.

### Chat Markdown

A chat message's Markdown (design#272), on its own entry so the core never loads
react-markdown: `@hansenexus/ui/markdown` needs `react-markdown` (`^10`) and `remark-gfm` (`^4`),
optional peers. Same props as the old `@hn-monorepo/ui` `ChatMarkdown`, so the swap is an import.

```tsx
import { ChatMarkdown } from "@hansenexus/ui/markdown";

<div className="rounded-hn-lg bg-hn-action-primary px-3 py-2 text-sm text-hn-action-primary-ink">
  <ChatMarkdown>{reply}</ChatMarkdown>
</div>;
```

- **No `.prose`**: the wrapper is `text-inherit`, so text, code tints, table borders and the link
  focus ring all take the bubble's own colour (`currentColor`).
- **Tight rhythm**: `leading-snug`, `my-1` on paragraphs and lists, `my-0.5` on items, disc and
  decimal lists at `pl-5`, `h1` at `text-base`, `h2` and `h3` at `text-sm`, all semibold; first and
  last block flush with the bubble's padding.
- **GFM**: tables (scroll sideways when wide), strikethrough, task lists, autolinks.
- **Links** open in a new tab with `rel="noopener noreferrer"`. Raw HTML in the source renders as
  text, and `javascript:` or `data:` targets are dropped.
- The registry item `chat-markdown` copies the same file and adds both packages.

### Overlays and navigation

```tsx
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
  CommandDialog, Pagination, Popover, PopoverContent, PopoverTitle, PopoverTrigger,
  Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger, useCommandShortcut,
} from "@hansenexus/ui";

<Sheet>
  <SheetTrigger asChild><Button variant="secondary">Details</Button></SheetTrigger>
  <SheetContent side="right" locale="de" pending={saving}>   {/* bottom sheet below 640 px */}
    <SheetHeader><SheetTitle>kran-04</SheetTitle></SheetHeader>
    <SheetBody>…</SheetBody>
  </SheetContent>
</Sheet>

<Popover>
  <PopoverTrigger asChild><Button variant="secondary">Snooze</Button></PopoverTrigger>
  <PopoverContent className="w-72 p-4" aria-labelledby="snooze"><PopoverTitle id="snooze">Snooze alerts</PopoverTitle>…</PopoverContent>
</Popover>

<Breadcrumb locale="de">
  <BreadcrumbList>
    <BreadcrumbItem><BreadcrumbLink href="/">Bestand</BreadcrumbLink></BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem><BreadcrumbPage>kran-04</BreadcrumbPage></BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>

<Pagination page={page} pageCount={12} pendingPage={requested} onPageChange={load} />

const [open, setOpen] = useState(false);
useCommandShortcut(() => setOpen((o) => !o));               // ⌘K / Ctrl+K
<CommandDialog open={open} onOpenChange={setOpen} groups={groups} onSelect={run}
  query={q} onQueryChange={setQ} filter={false} loading={searching} error={failed} onRetry={retry} />
```

- **Sheet** is a Radix Dialog from the right, left or bottom edge. A side sheet becomes a bottom
  sheet below 640 px (`bottomOnMobile`, on by default) with a grab handle. `pending` makes it
  `aria-busy` and undismissable (Escape, outside click and the close button are off), so it never
  closes before the server answered. The close button is named from `STATE_COPY[locale].overlay`.
- **Popover** is non-modal, anchored to its trigger, a `dialog` you name with `aria-labelledby`
  (PopoverTitle). It has no padding of its own (Combobox and DatePicker run edge to edge), so
  give free content `p-4`. Escape or an outside click closes it and focus returns to the trigger.
- **Breadcrumb** is a `nav` landmark ("Breadcrumb" / "Seitenpfad") around an `ol`; the current
  page is text with `aria-current="page"`; separators are hidden from assistive tech;
  BreadcrumbEllipsis is a button to put inside `MenuTrigger asChild` for the hidden levels. While
  the current page's name loads, put a text Skeleton in its item.
- **Pagination** shows first, last, the current page with `siblings` around it and an ellipsis per
  gap, always the same number of slots (`paginationRange`). **Loading between pages:** pass the
  requested page as `pendingPage` and move `page` only once its data arrived. The nav is
  `aria-busy`, the requested button shows the Spinner after 200 ms (then at least 400 ms), and
  `aria-current` stays on the page on screen, so it never claims a page that has not loaded. A
  polite live region says "Page 3 of 12" once it has. `href` renders links, `disabled` turns it
  off, fewer than two pages render nothing. Previous and next are icon-only below 640 px.
- **Command** is the palette body (inline) and **CommandDialog** the palette in a modal. The input
  is a `combobox` that owns a `listbox`; the arrow keys move the active option
  (`aria-activedescendant`, disabled items are skipped), Page Up/Down jump to the ends, Enter
  selects, Escape closes and focus goes back to where it was. States: `loading` shows skeleton rows
  until there is something to show, then keeps the results with a delayed Spinner; no results is
  claimed only after loading; `error` shows the crit diamond, the message and a retry. A polite
  live region says the result count. The default filter matches every word against the label and
  `keywords`, ignoring case and accents; `filter={false}` for server-side search.
- **Copy.** `STATE_COPY[locale].overlay`, `.navigation` and `.command`; `{page}`, `{count}` and
  `{query}` are filled by `fillCopy`.

### Controls

```tsx
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger,
  Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuSub, MenuSubContent, MenuSubTrigger,
  MenuTrigger, ScrollArea, Slider, Toggle, ToggleGroup, ToggleGroupItem,
} from "@hansenexus/ui";

<Menu>
  <MenuTrigger asChild><Button variant="secondary">View</Button></MenuTrigger>
  <MenuContent>
    <MenuRadioGroup value={density} onValueChange={setDensity}>
      <MenuRadioItem value="compact">Compact</MenuRadioItem>
      <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
    </MenuRadioGroup>
    <MenuSub>
      <MenuSubTrigger>Move to quay</MenuSubTrigger>
      <MenuSubContent><MenuItem>Quay 3</MenuItem></MenuSubContent>
    </MenuSub>
  </MenuContent>
</Menu>

<ContextMenu>
  <ContextMenuTrigger asChild><MachineCard host="kran-04" /></ContextMenuTrigger>
  <ContextMenuContent><ContextMenuItem>Open terminal</ContextMenuItem></ContextMenuContent>
</ContextMenu>

<Toggle variant="outline" pressed={muted} onPressedChange={setMuted}><Bell />Mute</Toggle>
<ToggleGroup type="single" variant="outline" value={view} onValueChange={setView} aria-label="View">
  <ToggleGroupItem value="map">Map</ToggleGroupItem>
  <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
</ToggleGroup>
<Slider value={band} onValueChange={setBand} thumbLabels={["Minimum", "Maximum"]} />
<ScrollArea className="h-64">{rows}</ScrollArea>
```

- **Menu** sub-menus open on hover or ArrowRight and close on ArrowLeft or Escape; the trigger row
  carries a chevron. A checked `MenuRadioItem` shows a lime dot where `MenuCheckboxItem` shows its
  check. `MENU_STYLES` holds the shared look.
- **ContextMenu** opens at the pointer on a right click, a long press, Shift+F10 or the
  context-menu key, with the same surface, rows, check, radio and sub-menu parts as Menu
  (`ContextMenu*` for each `Menu*`). The trigger is the area; wrap an element with `asChild`.
- **Toggle** is a two-state button (`aria-pressed`), ghost or outline, `sm` or `md`; pressed is the
  tint surface. An icon-only toggle needs `aria-label`.
- **ToggleGroup** with `type="single"` is a `radiogroup` of at most one on; `type="multiple"` a
  row of pressed buttons. Tab enters it, the arrow keys move, disabled items are skipped. The
  group's `variant` and `size` reach every item; outline joins them into one segmented row.
- **Slider** draws one thumb per entry of `value`; two make a range. The arrow keys step, Page
  Up/Down step by ten, Home/End jump. `aria-label` or `aria-labelledby` name a single thumb,
  `thumbLabels` each thumb of a range.
- **ScrollArea** keeps native scrolling (wheel, touch, keyboard) and draws thin bars in
  `line.strong`; `scrollbars` picks vertical, horizontal or both, and Radix's `type` when they
  show (`hover` by default). In a grid or flex row, give the column `min-w-0` so wide content
  scrolls instead of widening it.

## shadcn registry

The same sources ship as a shadcn registry (`registry.json`; built items in `dist/r/`, also in the
npm package under `@hansenexus/ui/registry/*`). Each item depends on `@hansenexus/tokens`, which adds
the token import to your CSS.

**Version stamp.** Every file an item copies in starts with `"hn-registry: <item>@<version>";`, and
every item in `r/<item>.json` and `r/registry.json` carries the same version as `meta.version`. The
version is this package's (`@hansenexus/ui`), so one release moves every item. `/design outdated` (the
skill in hansenexus/skills) reads the stamps in a consumer repo and lists each one behind
`meta.version`; keep the stamp line when you edit a copied file, it is how the block is found. It is
an (inert) directive rather than a comment because `shadcn add` drops a file's leading comments.

**Hosted.** The kit-gallery image serves `dist/r` next to the gallery, at
`https://design.ts.hansenexus.dev/r/{name}.json` (`no-cache`), on the Headscale mesh only (#237,
hn-infra#768): the Ingress admits 100.64.0.0/10 and nothing else, so there are no credentials and
no headers. Run the shadcn CLI on a mesh device (mac-mini, hn-air, hn-desk, hn-agent); no CI job
reads `/r`. The entry is `REGISTRIES` in `scripts/registry.ts`, and the build writes it to
`dist/r/components.json` (served at `/r/components.json`), so a consumer copies it verbatim:

```json
{
  "registries": {
    "@hansenexus": {
      "url": "https://design.ts.hansenexus.dev/r/{name}.json"
    }
  }
}
```

A consumer that still has the old `design.hansenexus.dev` entry with `CF-Access-Client-*` headers
replaces it with this one.

```sh
bunx shadcn@latest add @hansenexus/button @hansenexus/status-badge
```

**Outdated.** `scripts/outdated.ts` is the check behind `/design outdated`: it finds every stamped
file under a consumer repo, reads the registry from the repo's `components.json` (or the default
above), fetches `/r/registry.json` (with the entry's headers, if a consumer set any) and lists each
block whose stamp is behind `meta.version`, with the registry version next to it. Exit 1 when
something is behind, 2 when a header variable is unset (named, never printed) or the fetch fails
(e.g. off the mesh).

```sh
bun run outdated -- ~/repos/some-app                         # on a mesh device
bun run outdated -- ~/repos/some-app --registry dist/r      # against a local build
bun run outdated -- ~/repos/some-app --json                  # every block with its state
```

## Rules the components keep

- Colour only through semantic tokens. Tailwind's own palette is removed from the build
  (`src/no-palette.css`), and the repo ratchet fails CI on a raw colour outside `packages/tokens`.
- Lime is a flat fill with dark text (`action.primary`) or text (`action.text`). No glow, gradient,
  coloured shadow or sheen; overlays use the one `shadow.lift` through `elevation.overlay`.
- Shape comes from the recipes of @hansenexus/tokens (design#143), never a hardcoded value:
  line width from `border.width` (bare `border`), lift from `shadow-hn-raised|overlay|panel`,
  control shape from `rounded-hn-control-box|dot|bar|chip`, motifs from
  `bg-(image:--hn-motif-hatch)`. The mask (design#243): corners per family from
  `rounded-hn-control-button|item|field|card|overlay|dialog`, the frame of cards, overlays and
  dialogs from `border-(length:--hn-border-frame)`, control height, padding and type from
  `h-hn-control-*`, `px-hn-control-pad-*`, `h-hn-field`, `px-hn-field-pad` and `text-hn-control-*`. A theme pack changes them; atoms never fork. Avatar and the
  circle skeleton stay round in every theme: they are identity shapes, not controls.
- Structure beyond the recipes comes from skins (design#143). A molecule, organism or template
  wrapped in `skinnable(slot, Base)` (`src/skin.tsx`) renders the active pack's skin for that
  slot, else itself. Slots so far: `card` and `card.header|title|description|body|footer`,
  `empty-state`, `error-state`, `alert`, and `shell` from @hansenexus/shell. A slot's props are
  typed: each file adds its slots to `SkinSlots` by declaration merging, so a pack's `skins` only
  accepts slots that exist, with their props. A skin gets the props plus `Base`, to wrap or to
  replace. Atoms have no slot.

  ```tsx
  import { cx, ThemePack, type ThemePackDefinition } from "@hansenexus/ui";

  const pack: ThemePackDefinition = {
    id: "fachwerk",
    skins: {
      "card.header": ({ Base, className, ...props }) => (
        <Base {...props} className={cx("border-b-2 border-hn-line-strong", className)} />
      ),
    },
  };

  <html data-theme={pack.id}>
    <ThemePack pack={pack}>{app}</ThemePack>
  </html>;
  ```
- Status is never colour alone: StatusGlyph draws ok dot, busy ring, warn triangle, crit diamond,
  off hollow circle, unknown dashed circle. Off and unknown labels use `ink.muted`.
- Targets follow the density: 24 px minimum on desktop, 44 px under `data-density="touch"`.
  Table rows use the density's row height (36 px compact).
- Transitions use the token durations and switch off under `prefers-reduced-motion`.

## Screenshot baselines

`screenshots/baselines/` holds the kit gallery (`gallery/`, every primitive in its states), the
loading scene (Skeleton and Spinner), the states, illustrations, school (the school family of `@hansenexus/illustrations`, design#132), forms, layout, data, overlays, navigation and controls scenes (plus the controls scene with its context menu open) and each overlay at 390 and 1280 px, dark and light. Pixels depend on the OS and browser build, so
`scripts/screenshots.sh` runs Playwright inside the pinned `mcr.microsoft.com/playwright` image,
the same one CI uses. It needs Docker. `screenshots/interaction.spec.ts` drives the live palette, sheet,
popover, pager, context menu, toggles and sliders in the same run (keyboard, focus return, `aria-current` after load).
Every scene carries a top nav linking all the others; the baselines load their scene with
`&bare=1`, which leaves the nav out of the frame.

The motion scene (`?scene=motion`) has no pixel baseline, since it is motion. It reads
`semantic/motion.json` and the `duration` tokens of `semantic/scale.json` directly and shows each
group as its easing curve plus a block that crosses its track over the token's duration; Replay
plays a group again. Scripted flows play there as a timeline (play, pause, scrub, jump to a step).
A flow is a hand-written step list in `gallery/motion.ts`: each step is a label, a hold in ms and
the whole state the stage renders, so a scrub is a lookup. The interaction spec drives both.

```sh
bun run build                 # tokens dist is needed by the gallery
bun run screenshots           # compare (from packages/ui)
bun run screenshots:update    # rewrite after an intended change; review the PNG diff
bun run gallery -- --serve    # look at it: http://127.0.0.1:4410/gallery/?scene=kit&mode=light
bun run gallery -- --out /tmp/kit-site   # the static site the hosted gallery serves (see the root README)
```

## App screens (`@hansenexus/ui/workbench`)

The screen-fixture contract (design#148): an app exports its pure-UI screens plus fixture data
with `defineScreens` from `@hansenexus/ui/workbench`, and the gallery's `screens` scene renders
them under every theme pack. Types and three small helpers, no runtime weight; not a registry
item. The rules, `apps.json` and how a private app's screens reach the hosted gallery are in
[workbench/README.md](../../workbench/README.md).

The toolbar's **Pack → Direction** pickers, **Compare** (a checklist of themes) and **Matrix**
(the page per compared theme, light/dark × 1280/390) put packs side by side (design#149). Each
pack direction also has a live copy `<id>@live`, built from `main` by `scripts/live.ts`, so a
theme-pack branch compares the candidate with what ships; see workbench/README.md.

## Variant votes

Design-system alternatives are compared in the gallery, not in the monorepo variant preview
(`dec_2026-09-26_global-frontend-state-contract`). A category is a folder
`gallery/variants/<category>/`: `category.tsx` holds the fixtures, and each `<variant>.tsx` is one
alternative drawn in all of them. The vote scene shows them side by side, columns at 1280 px and a
swipe row per fixture at 390 px, in dark and light:

```sh
bun run gallery -- --serve    # http://127.0.0.1:4410/gallery/?scene=vote&category=skeleton-style
bun run variants              # list categories, open or decided; fails on an inconsistent board
bun run decide skeleton-style pulse --rationale "why the owner chose it"
```

`decide` writes `decisions/<category>.json` (`winner`, `date`, `rationale`, `considered`) and
deletes the losing variant files, so a decided category keeps only its winner. Only the owner
decides: a lane prepares the board and stops at "Awaiting decision". Adopting the winner into the
primitive is a separate change.

The board records the decision without the CLI (#76): an open category has a "Decide for …"
control on each variant card with a rationale field (`gallery/decide.ts`). On the local server
(`--serve`, 127.0.0.1) it POSTs to `/api/decide`, which runs the same `decide()` in that checkout,
rebuilds the bundle and reloads the board decided; the owner then commits and opens the PR. An
empty rationale, an unknown variant or a decided category comes back as `decide()`'s own error. On
the hosted site (design.hansenexus.dev, a static build, nothing writes) the control opens a
prefilled issue in hansenexus/design ("decide <category> <winner>", rationale and the command in
the body) for an agent to run. Decided categories show no control, and agents never press it.

| Category             | Winner                      | Decided    | In the kit                                                                                                                                       |
| -------------------- | --------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `skeleton-style`     | pulse                       | 2026-09-27 | `Skeleton` pulses by default; reduced motion holds it on skeleton.base                                                                           |
| `illustration-style` | geometric                   | 2026-09-27 | All eight motifs of [`@hansenexus/illustrations`](../illustrations); the gallery's `states` scene fills the EmptyState/ErrorState slot with them |
| `shell-layout`       | floating-panels (glass off) | 2026-09-29 | [`@hansenexus/shell`](../shell), flat; the gallery's `shell` scene and the board's winner mount the package                                      |

`shell-layout` (level `template`) was the first vote of `@hansenexus/shell`
(`dec_2026-09-29_global-design-shell-gallery-atomic`). It compared rail + collapsible sidebar
(kommandant's shell today), 3-pane with context pane, command-first minimal chrome and floating
panels; floating panels won and shipped as `@hansenexus/shell` (#64), which the winner's board
column now draws. It draws the app in a fixed-size screen, every theme at 1280 × 800
and 390 × 844, scaled to its cell; the screen sets its own `data-theme`, so the four themes share
one board. "Open alone" (`&variant=<id>&fixture=<id>`) shows one screen at full size. The web
stays flat (`dec_2026-09-25_kommandant-visual-flat-lime-only`): the winner was chosen with its glass
toggle off (flat: inset, `shadow.lift`, no blur). The toggle stays on the board for comparison
(`&glass=on` starts it on), but glass does not ship without a ruling that supersedes the flat one. A category's `level`
shows on the board and in the gallery's level nav; a fixture's `columns` caps the variants per row
at 1280 px.

The vote scenes
have layout checks (`screenshots/vote.spec.ts`) but no pixel baselines, since a board is temporary.

## Release

Push a `ui-v<version>` tag matching `package.json`. The `release-ui` workflow builds, runs the
contrast check and the tests, and publishes to npm with provenance over OIDC trusted publishing.
`dist/index.js` is bundled with the production JSX runtime (`react/jsx-runtime`); the build and
the `dist` tests fail if it contains `jsx-dev-runtime` or `jsxDEV` (fixed in 0.2.1, design#27).
`@hansenexus/tokens` ships separately on its own `tokens-v<version>` tag (`release.yml`).

## Licence

MIT, except the hansenexus name, mark and wordmark (`brand-geometry`, `HansenexusMark`,
`HansenexusWordmark`): trademarks, not covered by the MIT licence. See
[TRADEMARK.md](../../TRADEMARK.md).
