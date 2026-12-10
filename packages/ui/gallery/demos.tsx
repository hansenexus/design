// One small demo per registry item, for the item pages and their "used by" list (#59). Each is
// the item's everyday use, so a card that replays it shows what a change to one of its
// dependencies does there. Overlays stay closed behind their trigger, so a page of cards never
// covers itself; the toast renders in a viewport inside its card.
// tests/graph.test.ts fails when a registry item has no demo here.
// Names are an invented estate: no real hostnames, IPs or people in a public repo.

import { EmptyIllustration } from "@hansenexus/illustrations/empty";
import { type ReactNode, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  ActionContextMenu,
  Alert,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogConsequence,
  AlertDialogConsequences,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Avatar,
  Badge,
  BetaBadge,
  BetaBanner,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Calendar,
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  Command,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  cx,
  DataTable,
  type DataTableColumn,
  DatePicker,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  EmptyState,
  ErrorState,
  Field,
  FormAlert,
  focusRing,
  HansenexusMark,
  HansenexusWordmark,
  Input,
  Kbd,
  KpiCard,
  LAYOUT_COPY,
  Label,
  MARK,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Meter,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Progress,
  QueryState,
  RadioGroup,
  RadioGroupItem,
  RailItem,
  RingGauge,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  Slider,
  Sparkline,
  Spinner,
  STATE_COPY,
  StatusBadge,
  StatusDot,
  StatusGlyph,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ThemePack,
  type ThemePackDefinition,
  Toast,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  UsageBar,
  useDelayedVisibility,
  useMotionMs,
} from "../src";
import { ChatMarkdown } from "../src/markdown/index";
import { ChartCard } from "./charts";
import { Bell, More, Restart, Server } from "./icons";
import { DemoShell } from "./shell";
import { HOURS_BY_TRADE } from "./variants/chart-base/category";

const TODAY = new Date(2026, 8, 14);
const HOSTS = ["kran-01", "kran-02", "pegel"];

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-hn-lg border border-hn-line-subtle bg-hn-surface-card p-4">
      {children}
    </div>
  );
}

/** A pending indicator that shows after the delay token and holds for the minimum. */
function DelayedDot() {
  const visible = useDelayedVisibility(true);
  return (
    <span className="font-hn-mono text-[13px] text-hn-ink-body">
      {visible ? "pending: shown" : "pending: held back"}
    </span>
  );
}

/** The pending timings at the toolbar's speed and motion, as MotionProvider hands them to timers. */
function MotionReadout() {
  const timing = useMotionMs();
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-hn-mono text-[13px] text-hn-ink-body">
      <dt className="text-hn-ink-muted">delay.pending</dt>
      <dd className="m-0">{timing.delay.pending} ms</dd>
      <dt className="text-hn-ink-muted">min-visible.pending</dt>
      <dd className="m-0">{timing["min-visible"].pending} ms</dd>
    </dl>
  );
}

/** A spinner that shows after its delay, the way a button's pending state renders it. */
function SavingButton() {
  return (
    <Button variant="secondary" disabled>
      <Spinner label="Saving" />
      Saving
    </Button>
  );
}

type Row = { id: string; host: string; cpu: number };
const ROWS: Row[] = [
  { id: "m1", host: "kran-01", cpu: 21 },
  { id: "m2", host: "kran-02", cpu: 88 },
  { id: "m3", host: "pegel", cpu: 34 },
];
const COLUMNS: DataTableColumn<Row>[] = [
  { id: "host", header: "Host", cell: (r) => r.host, sortValue: (r) => r.host, mono: true },
  { id: "cpu", header: "CPU %", cell: (r) => r.cpu, sortValue: (r) => r.cpu, align: "end" },
];

function LivePager() {
  const [page, setPage] = useState(2);
  return <Pagination page={page} pageCount={8} onPageChange={setPage} />;
}

/** A one-slot pack: its card.header skin rules the header off and keeps Base for the rest. */
const RULED_HEADER: ThemePackDefinition = {
  id: "demo-ruled",
  skins: {
    "card.header": ({ Base, className, ...props }) => (
      <Base {...props} className={cx("border-b border-hn-line-strong pb-3", className)} />
    ),
  },
};

function hosts(rows: string[]) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0 font-hn-mono text-sm text-hn-ink-primary">
      {rows.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ul>
  );
}

/** The demo of each registry item, by name. */
export const DEMOS: Record<string, () => ReactNode> = {
  tokens: () => (
    <div className="flex flex-wrap gap-2">
      {["bg-hn-surface-page", "bg-hn-surface-card", "bg-hn-surface-raised", "bg-hn-accent"].map(
        (bg) => (
          <span
            key={bg}
            className={`h-10 w-16 rounded-hn-md border border-hn-line-subtle ${bg}`}
            title={bg}
          />
        )
      )}
    </div>
  ),
  skin: () => (
    <div className="grid gap-3 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>No pack</CardTitle>
        </CardHeader>
        <CardBody>The base card.</CardBody>
      </Card>
      <ThemePack pack={RULED_HEADER}>
        <Card>
          <CardHeader>
            <CardTitle>Skinned header</CardTitle>
          </CardHeader>
          <CardBody>The pack's card.header skin wraps Base.</CardBody>
        </Card>
      </ThemePack>
    </div>
  ),
  cx: () => (
    <button
      type="button"
      className={cx(
        "rounded-hn-md border border-hn-line-strong px-3 py-1.5 text-sm text-hn-ink-primary",
        focusRing
      )}
    >
      Tab here: the shared focus ring
    </button>
  ),
  icons: () => (
    <div className="flex items-center gap-3 text-hn-ink-primary">
      <Server />
      <Bell />
      <Restart />
      <More />
    </div>
  ),
  "status-glyph": () => (
    <div className="flex items-center gap-3">
      {(["ok", "busy", "warn", "crit", "off", "unknown"] as const).map((s) => (
        <StatusGlyph key={s} status={s} />
      ))}
    </div>
  ),
  badge: () => (
    <div className="flex gap-2">
      <Badge>3 pods</Badge>
      <Badge tone="accent">new</Badge>
    </div>
  ),
  button: () => (
    <div className="flex flex-wrap gap-2">
      <Button>Approve</Button>
      <Button variant="secondary">Poll now</Button>
      <Button variant="outline">Filter</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Scale to 2</Button>
    </div>
  ),
  dialog: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">Open dialog</Button>
      </DialogTrigger>
      <DialogContent aria-describedby="demo-dialog-desc">
        <DialogHeader>
          <DialogTitle>Scale speicher-web to 2 replicas</DialogTitle>
          <DialogDescription id="demo-dialog-desc">Ticket tk_51c1, valid 60 s.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="danger">Scale to 2</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  "alert-dialog": () => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="danger">Delete kran-03</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete kran-03?</AlertDialogTitle>
          <AlertDialogDescription>
            kran-03 leaves the cluster and its disks are wiped. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogConsequences label="What happens">
          <AlertDialogConsequence>2 volumes, 48 GB, are erased</AlertDialogConsequence>
        </AlertDialogConsequences>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Delete kran-03</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  "brand-geometry": () => (
    <svg
      viewBox={`0 0 ${MARK.width} ${MARK.height}`}
      width={64}
      aria-label="MARK polygons"
      className="text-hn-ink-primary"
    >
      {MARK.polygons.map((points) => (
        <polygon key={points} points={points} fill="currentColor" />
      ))}
    </svg>
  ),
  "hansenexus-mark": () => <HansenexusMark size={40} />,
  "hansenexus-wordmark": () => <HansenexusWordmark size={24} className="max-w-full" />,
  input: () => <Input placeholder="Search machines" aria-label="Search machines" />,
  kbd: () => (
    <div className="flex gap-2">
      <Kbd>⌘K</Kbd>
      <Kbd>esc</Kbd>
    </div>
  ),
  "kpi-card": () => (
    <div className="max-w-72">
      <KpiCard
        label="Active lanes"
        value="7"
        delta="+2"
        direction="up"
        period="vs yesterday"
        trend={[12, 14, 13, 17, 16, 19, 22, 21, 24, 27]}
      />
    </div>
  ),
  menu: () => (
    <Menu modal={false}>
      <MenuTrigger asChild>
        <Button variant="secondary" aria-label="Machine actions">
          <More />
        </Button>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuItem>Open terminal</MenuItem>
        <MenuItem variant="danger">Restart machine</MenuItem>
      </MenuContent>
    </Menu>
  ),
  "context-menu": () => (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-20 items-center justify-center rounded-hn-lg border border-dashed border-hn-line-strong font-hn-mono text-sm text-hn-ink-body select-none">
        kran-04 · right-click
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Open terminal</ContextMenuItem>
        <ContextMenuItem variant="danger">Restart machine</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  "action-context-menu": () => (
    <ActionContextMenu
      actions={[
        { id: "restart", label: "Restart", icon: Restart, handler: () => {} },
        "separator",
        {
          id: "remove",
          label: "Remove from cluster",
          destructive: true,
          handler: () => {},
          confirm: {
            title: "Remove kran-04?",
            description: "kran-04 leaves the cluster; its pods move to kran-01.",
            confirmLabel: "Remove kran-04",
          },
        },
      ]}
    >
      <div className="flex h-20 items-center justify-center rounded-hn-lg border border-dashed border-hn-line-strong font-hn-mono text-sm text-hn-ink-body select-none">
        kran-04 · right-click
      </div>
    </ActionContextMenu>
  ),
  "scroll-area": () => (
    <ScrollArea type="always" className="h-24 rounded-hn-md border border-hn-line-subtle">
      <div className="p-3">{hosts([...HOSTS, "lotsen-api", "speicher-web", "zoll-gateway"])}</div>
    </ScrollArea>
  ),
  slider: () => <Slider defaultValue={[25, 75]} thumbLabels={["Minimum", "Maximum"]} />,
  toggle: () => (
    <Toggle variant="outline" defaultPressed>
      <Bell />
      Mute alerts
    </Toggle>
  ),
  "toggle-group": () => (
    <ToggleGroup type="single" variant="outline" defaultValue="grid" aria-label="View">
      <ToggleGroupItem value="map">Map</ToggleGroupItem>
      <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
      <ToggleGroupItem value="list">List</ToggleGroupItem>
    </ToggleGroup>
  ),
  meter: () => <Meter label="Memory" value={88} tone="warn" />,
  "rail-item": () => (
    <nav aria-label="Rail" className="flex max-w-[240px] flex-col gap-2">
      <RailItem href="#machines" icon={<Server />} active>
        Machines
      </RailItem>
      <RailItem href="#alerts" icon={<Bell />} trailing="2">
        Alerts
      </RailItem>
    </nav>
  ),
  select: () => (
    <Select defaultValue="compact">
      <SelectTrigger aria-label="Density" className="max-w-60">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="compact">Compact</SelectItem>
        <SelectItem value="comfortable">Comfortable</SelectItem>
      </SelectContent>
    </Select>
  ),
  sparkline: () => (
    <div className="flex flex-col gap-3">
      <Sparkline
        values={[30, 33, 41, 38, 35, 31, 36, 34, 37, 40]}
        width={240}
        height={40}
        label="Requests per minute, rising"
      />
      <Sparkline
        values={[12, 18, 25, 22, 40, 61, 48, 55, 72, 66]}
        width={240}
        height={40}
        tone="action"
        area
        min={0}
        max={100}
        label="CPU over the last minute, peaking at 72%"
      />
    </div>
  ),
  "status-dot": () => (
    <ul className="m-0 flex list-none flex-col gap-2 p-0 font-hn-sans text-sm text-hn-ink-primary">
      <li className="flex items-center gap-2">
        <StatusDot status="ok" label="Online" /> hn-hub
      </li>
      <li className="flex items-center gap-2">
        <StatusDot status="crit" label="Offline" /> hn-jetson
      </li>
    </ul>
  ),
  "usage-bar": () => (
    <div className="flex max-w-60 flex-col gap-3">
      <UsageBar label="Disk /" value={42} />
      <UsageBar label="Disk /data" value={78} />
      <UsageBar label="Disk /var" value={95} />
    </div>
  ),
  "ring-gauge": () => (
    <div className="flex gap-4">
      <RingGauge label="CPU" value={34} size={74} caption="CPU" />
      <RingGauge label="GPU" value={100} size={74} tone="warn" caption="GPU" />
    </div>
  ),
  "status-badge": () => (
    <div className="flex gap-2">
      <StatusBadge status="ok" />
      <StatusBadge status="crit">Refused</StatusBadge>
    </div>
  ),
  switch: () => <Switch label="Motion" defaultChecked />,
  table: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Host</TableHead>
          <TableHead>CPU %</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ROWS.map((r) => (
          <TableRow key={r.id}>
            <TableCell mono>{r.host}</TableCell>
            <TableCell mono muted>
              {r.cpu}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
  stepper: () => (
    <Stepper
      steps={[
        { id: "host", label: "Host", status: "done" },
        { id: "keys", label: "Keys", status: "error" },
        { id: "roles", label: "Roles", status: "current" },
        { id: "review", label: "Review", status: "open" },
      ]}
      onStepSelect={() => {}}
    />
  ),
  tabs: () => (
    <Tabs defaultValue="grid">
      <TabsList aria-label="Estate view">
        <TabsTrigger value="map">Map</TabsTrigger>
        <TabsTrigger value="grid">Grid</TabsTrigger>
      </TabsList>
      <TabsContent value="map">The harbour map.</TabsContent>
      <TabsContent value="grid" className="text-sm text-hn-ink-body">
        Machines as cards.
      </TabsContent>
    </Tabs>
  ),
  toast: () => (
    <ToastProvider>
      <div className="relative min-h-[96px]">
        <Toast open duration={Number.POSITIVE_INFINITY} status="ok">
          <ToastTitle>speicher-web restarted</ToastTitle>
          <ToastDescription>Rollout finished in 42 s.</ToastDescription>
        </Toast>
        <ToastViewport className="static w-full max-w-[392px] p-0" />
      </div>
    </ToastProvider>
  ),
  tooltip: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="secondary">Hover for the tooltip</Button>
        </TooltipTrigger>
        <TooltipContent>Ask every agent for a fresh report</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
  "delayed-visibility": () => <DelayedDot />,
  motion: () => <MotionReadout />,
  skeleton: () => (
    <div className="flex items-start gap-4">
      <Skeleton shape="circle" width={40} />
      <Skeleton shape="text" lines={2} className="flex-1 text-sm" />
    </div>
  ),
  spinner: () => <SavingButton />,
  "state-copy": () => (
    <dl className="m-0 grid grid-cols-[3rem_1fr] gap-1 text-[13px]">
      <dt className="font-hn-mono text-hn-ink-muted">en</dt>
      <dd className="m-0 text-hn-ink-body">{STATE_COPY.en.empty.title}</dd>
      <dt className="font-hn-mono text-hn-ink-muted">de</dt>
      <dd className="m-0 text-hn-ink-body">{STATE_COPY.de.empty.title}</dd>
    </dl>
  ),
  "empty-state": () => (
    <Frame>
      <EmptyState
        titleAs="h3"
        illustration={<EmptyIllustration width={96} height={72} />}
        action={<Button>Add a machine</Button>}
      />
    </Frame>
  ),
  "error-state": () => (
    <Frame>
      <ErrorState titleAs="h3" dev={false} digest="2961537040" onRetry={() => {}} />
    </Frame>
  ),
  progress: () => <Progress value={40} label="Upload manifest.tar" showLabel />,
  "query-state": () => (
    <Frame>
      <QueryState query={HOSTS} onRetry={() => {}}>
        {hosts}
      </QueryState>
    </Frame>
  ),
  label: () => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="demo-label" required>
        Machine name
      </Label>
      <Input id="demo-label" mono defaultValue="kran-04" />
    </div>
  ),
  field: () => (
    <Field label="Machine name" help="Lowercase letters, digits and dashes." required>
      <Input mono defaultValue="kran-04" />
    </Field>
  ),
  "form-alert": () => <FormAlert kind="invalid" />,
  textarea: () => <Textarea aria-label="Notes" rows={2} defaultValue="Quay 4, crane controller." />,
  checkbox: () => <Checkbox label="Drain first" defaultChecked />,
  "radio-group": () => (
    <RadioGroup defaultValue="compact" aria-label="Density">
      <RadioGroupItem value="compact" label="Compact" />
      <RadioGroupItem value="comfortable" label="Comfortable" />
    </RadioGroup>
  ),
  "layout-copy": () => (
    <div className="flex flex-wrap gap-2 text-[13px] text-hn-ink-body">
      {Object.values(LAYOUT_COPY.en.tone).map((t) => (
        <Badge key={t}>{t}</Badge>
      ))}
    </div>
  ),
  card: () => (
    <Card>
      <CardHeader>
        <CardTitle>kran-01</CardTitle>
        <CardDescription>Quay 3, crane controller</CardDescription>
      </CardHeader>
      <CardBody className="text-[13px]">2 replicas</CardBody>
    </Card>
  ),
  alert: () => (
    <Alert tone="warning" title="Disk at 88 %">
      pegel has room for about two days of logs.
    </Alert>
  ),
  "beta-badge": () => (
    <div className="flex flex-col gap-3">
      <span className="flex items-center gap-2 text-sm font-semibold text-hn-ink-primary">
        Reports <BetaBadge />
      </span>
      <BetaBanner />
    </div>
  ),
  avatar: () => (
    <div className="flex items-center gap-3">
      <Avatar name="Ada Lovelace" />
      <Avatar name="Grace Hopper" loading />
    </div>
  ),
  separator: () => (
    <div className="flex h-6 items-center gap-3 text-sm text-hn-ink-body">
      <span>12 up</span>
      <Separator orientation="vertical" />
      <span>1 down</span>
    </div>
  ),
  accordion: () => (
    <Accordion type="single" collapsible defaultValue="pods">
      <AccordionItem value="pods">
        <AccordionTrigger meta="3 pods">speicher-web</AccordionTrigger>
        <AccordionContent>speicher-web-7f3a, -51c0, -22ab</AccordionContent>
      </AccordionItem>
      <AccordionItem value="events">
        <AccordionTrigger>Events</AccordionTrigger>
        <AccordionContent>Scaled to 3, 15:12.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  popover: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="secondary">
          <Bell />
          Snooze
        </Button>
      </PopoverTrigger>
      <PopoverContent className="flex w-64 flex-col gap-2 p-4 text-sm">
        <PopoverTitle>Snooze alerts</PopoverTitle>
        <span className="text-hn-ink-body">For one hour.</span>
      </PopoverContent>
    </Popover>
  ),
  calendar: () => <Calendar today={TODAY} selected={new Date(2026, 8, 18)} onSelect={() => {}} />,
  "date-picker": () => (
    <Field label="Maintenance day">
      <DatePicker today={TODAY} defaultValue={new Date(2026, 8, 18)} />
    </Field>
  ),
  combobox: () => (
    <Combobox
      aria-label="Machine"
      options={HOSTS.map((h) => ({ value: h, label: h }))}
      defaultValue="kran-02"
    />
  ),
  "data-table": () => <DataTable columns={COLUMNS} rows={ROWS} getRowId={(r) => r.id} />,
  chart: () => <ChartCard spec={HOURS_BY_TRADE} height={160} />,
  "chat-markdown": () => (
    <div className="max-w-[320px] rounded-hn-lg bg-hn-action-primary px-3 py-2 text-sm text-hn-action-primary-ink">
      <ChatMarkdown>
        {
          "**Samstag** 9–13 Uhr\n\n- Hörtest kostenlos\n- Anpassung ab 40 €\n\n[Termin buchen](https://example.com/termin)"
        }
      </ChatMarkdown>
    </div>
  ),
  sheet: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="secondary">Open sheet</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>kran-01</SheetTitle>
          <SheetDescription>Production, quay 1.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <StatusBadge status="ok" className="self-start" />
        </SheetBody>
      </SheetContent>
    </Sheet>
  ),
  breadcrumb: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#estate" onClick={(e) => e.preventDefault()}>
            Estate
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>speicher-web</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  pagination: () => <LivePager />,
  shell: () => (
    <div className="h-[560px] overflow-hidden rounded-hn-lg border border-hn-line-subtle">
      <DemoShell />
    </div>
  ),
  command: () => (
    <Command
      groups={[
        {
          id: "machines",
          heading: "Machines",
          items: HOSTS.map((h) => ({ id: h, label: h, icon: <Server /> })),
        },
      ]}
    />
  ),
};

/** An item's demo, or a note for an item without one (the test keeps that list empty). */
export function Demo({ item }: { item: string }) {
  const demo = DEMOS[item];
  return demo ? (
    demo()
  ) : (
    <span className="text-[13px] text-hn-ink-muted">No demo for {item} yet.</span>
  );
}
