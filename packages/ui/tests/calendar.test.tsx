// hansenexus/design#254: Calendar fills its container, navigation stays within startMonth..endMonth
// (the months of min/max by default), and the parts take classes. Interactive cases render for
// real in happy-dom (tests/dom.ts, the bunfig.toml preload).
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { addMonths, Calendar, clampMonth, isOutsideMonths, monthStart, STATE_COPY } from "../src";

const day = (m: number, d: number, y = 2026) => new Date(y, m - 1, d);
const ymd = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
const TODAY = day(11, 30);
const MAX = addMonths(TODAY, 3); // 28 Feb 2027, clamped from the 30th

describe("month bounds (pure)", () => {
  test("clampMonth moves a month into startMonth..endMonth, either end open", () => {
    const bounds = { startMonth: day(11, 30), endMonth: day(2, 28, 2027) };
    expect(ymd(clampMonth(day(9, 14), bounds))).toBe("2026-11-1");
    expect(ymd(clampMonth(day(5, 2, 2027), bounds))).toBe("2027-2-1");
    expect(ymd(clampMonth(day(1, 15, 2027), bounds))).toBe("2027-1-1");
    expect(ymd(clampMonth(day(1, 15, 2020), {}))).toBe("2020-1-1");
    expect(ymd(monthStart(day(9, 14)))).toBe("2026-9-1");
  });

  test("isOutsideMonths: by whole months, not by day", () => {
    const bounds = { startMonth: day(11, 30), endMonth: day(2, 1, 2027) };
    expect(isOutsideMonths(day(11, 1), bounds)).toBe(false);
    expect(isOutsideMonths(day(10, 31), bounds)).toBe(true);
    expect(isOutsideMonths(day(2, 28, 2027), bounds)).toBe(false);
    expect(isOutsideMonths(day(3, 1, 2027), bounds)).toBe(true);
    expect(isOutsideMonths(day(1, 1, 1999), {})).toBe(false);
  });
});

describe("Calendar markup", () => {
  test("default: inline, cells sized by --hn-calendar-cell (2.25rem), no data-fill", () => {
    const html = renderToStaticMarkup(<Calendar today={TODAY} />);
    expect(html).toContain('data-slot="calendar"');
    expect(html).not.toContain("data-fill");
    expect(html).toMatch(/class="inline-flex flex-col/);
    expect(html).toContain("w-[var(--hn-calendar-cell,2.25rem)]");
    expect(html).toContain("h-[var(--hn-calendar-cell,2.25rem)]");
    expect(html).not.toContain("table-fixed");
  });

  test("fill: full width, fixed table, day buttons span their column, height from the variable", () => {
    const html = renderToStaticMarkup(
      <Calendar today={TODAY} fill className="[--hn-calendar-cell:2.5rem]" />
    );
    expect(html).toContain('data-fill=""');
    expect(html).toMatch(/class="flex w-full flex-col[^"]*\[--hn-calendar-cell:2\.5rem\]"/);
    expect(html).toMatch(/data-slot="calendar-grid" class="border-collapse w-full table-fixed"/);
    expect(html).not.toContain("w-[var(--hn-calendar-cell,2.25rem)]");
    expect(html.match(/h-\[var\(--hn-calendar-cell,2\.25rem\)\][^"]* w-full/g)).toHaveLength(42);
  });

  test("classNames land on their part, after the defaults; each part has a data-slot", () => {
    const html = renderToStaticMarkup(
      <Calendar
        today={TODAY}
        classNames={{
          root: "p-root",
          header: "p-header",
          nav: "p-nav",
          title: "p-title",
          grid: "p-grid",
          weekday: "p-weekday",
          week: "p-week",
          cell: "p-cell",
          day: "p-day",
        }}
      />
    );
    const slot = (name: string) =>
      html.match(new RegExp(`data-slot="${name}"[^>]*class="([^"]*)"`))?.[1] ?? "";
    expect(slot("calendar")).toMatch(/ p-root$/);
    expect(slot("calendar-header")).toMatch(/ p-header$/);
    expect(slot("calendar-nav")).toMatch(/ p-nav$/);
    expect(slot("calendar-title")).toMatch(/ p-title$/);
    expect(slot("calendar-grid")).toMatch(/ p-grid$/);
    expect(slot("calendar-weekday")).toMatch(/ p-weekday$/);
    expect(slot("calendar-week")).toBe("p-week");
    expect(slot("calendar-cell")).toMatch(/ p-cell$/);
    expect(slot("calendar-day")).toMatch(/ p-day$/);
    expect(html.match(/p-day/g)).toHaveLength(42);
    expect(html.match(/"p-week"/g)).toHaveLength(6);
    expect(html.match(/p-nav/g)).toHaveLength(2);
  });

  test("min/max bound the months: prev disabled in min's month, next in max's", () => {
    const first = renderToStaticMarkup(
      <Calendar locale="de" today={TODAY} min={TODAY} max={MAX} />
    );
    expect(first).toMatch(
      new RegExp(`aria-label="${STATE_COPY.de.date.previousMonth}" disabled=""`)
    );
    expect(first).not.toMatch(
      new RegExp(`aria-label="${STATE_COPY.de.date.nextMonth}" disabled=""`)
    );
    const last = renderToStaticMarkup(
      <Calendar locale="de" today={TODAY} min={TODAY} max={MAX} defaultMonth={day(6, 1, 2027)} />
    );
    expect(last).toContain(">Februar 2027<");
    expect(last).toMatch(new RegExp(`aria-label="${STATE_COPY.de.date.nextMonth}" disabled=""`));
    // March days shown after February are outside endMonth, so disabled.
    expect(last).toMatch(/aria-label="Montag, 1\. März 2027" aria-disabled="true"/);
  });

  test("explicit startMonth/endMonth win over min/max; without either nothing is bounded", () => {
    const html = renderToStaticMarkup(
      <Calendar
        locale="de"
        today={TODAY}
        min={TODAY}
        startMonth={day(9, 1)}
        endMonth={day(9, 1)}
        defaultMonth={day(9, 1)}
      />
    );
    expect(html).toContain(">September 2026<");
    expect(html.match(/disabled=""/g)).toHaveLength(2);
    const open = renderToStaticMarkup(<Calendar today={TODAY} />);
    expect(open).not.toContain('disabled=""');
  });
});

describe("Calendar navigation (happy-dom)", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const title = () => host.querySelector('[data-slot="calendar-title"]')?.textContent;
  const nav = (label: string) =>
    host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  const copy = STATE_COPY.de.date;

  test("next stops at max's month, previous at min's; both disabled at their end", () => {
    const months: string[] = [];
    act(() =>
      root.render(
        <Calendar
          locale="de"
          today={TODAY}
          min={TODAY}
          max={MAX}
          onMonthChange={(m) => months.push(ymd(m))}
        />
      )
    );
    expect(title()).toBe("November 2026");
    expect(nav(copy.previousMonth)?.disabled).toBe(true);
    for (let i = 0; i < 5; i++) act(() => nav(copy.nextMonth)?.click());
    expect(title()).toBe("Februar 2027");
    expect(nav(copy.nextMonth)?.disabled).toBe(true);
    expect(months).toEqual(["2026-12-1", "2027-1-1", "2027-2-1"]);
    for (let i = 0; i < 5; i++) act(() => nav(copy.previousMonth)?.click());
    expect(title()).toBe("November 2026");
  });

  test("keys stop at the bounds: PageUp in the first month, PageDown in the last", () => {
    act(() => root.render(<Calendar locale="de" today={TODAY} min={TODAY} max={MAX} autoFocus />));
    const grid = host.querySelector<HTMLTableElement>('[role="grid"]');
    const press = (key: string, shiftKey = false) =>
      act(() => {
        grid?.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true }));
      });
    const focused = () => host.querySelector('button[tabindex="0"]')?.getAttribute("aria-label");
    press("ArrowLeft"); // 29 Nov: still November, a disabled but focusable day
    expect(focused()).toBe("Sonntag, 29. November 2026");
    press("PageUp"); // October is out of bounds: the 1st of November instead
    expect(title()).toBe("November 2026");
    expect(focused()).toBe("Sonntag, 1. November 2026");
    press("ArrowLeft");
    expect(focused()).toBe("Sonntag, 1. November 2026");
    press("PageDown", true); // a year on, clamped to the last day of February
    expect(title()).toBe("Februar 2027");
    expect(focused()).toBe("Sonntag, 28. Februar 2027");
    press("ArrowRight");
    expect(title()).toBe("Februar 2027");
    expect(focused()).toBe("Sonntag, 28. Februar 2027");
  });

  test("a day outside the months is not picked", () => {
    const picks: string[] = [];
    act(() =>
      root.render(
        <Calendar
          locale="de"
          today={TODAY}
          startMonth={day(11, 1)}
          endMonth={day(11, 1)}
          onSelect={(d) => picks.push(ymd(d))}
        />
      )
    );
    const button = (label: string) =>
      host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    act(() => button("Dienstag, 1. Dezember 2026")?.click());
    act(() => button("Freitag, 27. November 2026")?.click());
    expect(picks).toEqual(["2026-11-27"]);
    expect(title()).toBe("November 2026");
  });
});
