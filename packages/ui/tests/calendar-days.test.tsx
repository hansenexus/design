// hansenexus/design#271: per-day content and attributes (renderDay, dayProps).
// hansenexus/design#282: mode="multiple", a set of separate days, each pick toggles one.
// Interactive cases render for real in happy-dom (tests/dom.ts, the bunfig.toml preload).
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { Calendar, type CalendarDayState, toggleDay } from "../src";

const day = (m: number, d: number, y = 2026) => new Date(y, m - 1, d);
const ymd = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
const TODAY = day(11, 30);

describe("toggleDay (pure)", () => {
  test("adds a day not in the set, removes one that is, keeps the order, drops times", () => {
    const set = [day(11, 3), day(11, 1)];
    expect(toggleDay(set, new Date(2026, 10, 5, 15, 30)).map(ymd)).toEqual([
      "2026-11-3",
      "2026-11-1",
      "2026-11-5",
    ]);
    expect(toggleDay(set, new Date(2026, 10, 3, 9)).map(ymd)).toEqual(["2026-11-1"]);
    expect(toggleDay(null, day(11, 9)).map(ymd)).toEqual(["2026-11-9"]);
    expect(set.map(ymd)).toEqual(["2026-11-3", "2026-11-1"]);
  });
});

describe("per-day hooks (design#271)", () => {
  test("dayProps adds classes after the defaults, data attributes and style to one day", () => {
    const html = renderToStaticMarkup(
      <Calendar
        locale="de"
        today={TODAY}
        defaultMonth={day(11, 1)}
        classNames={{ day: "p-day" }}
        dayProps={(d) =>
          d.getDate() === 12 && d.getMonth() === 10
            ? { className: "is-full", "data-day": ymd(d), "data-level": "full", title: "voll" }
            : { "data-day": ymd(d) }
        }
      />
    );
    const button = html.match(/<button[^>]*data-day="2026-11-12"[^>]*>/)?.[0] ?? "";
    expect(button).toContain('data-level="full"');
    expect(button).toContain('title="voll"');
    expect(button).toMatch(/class="[^"]* p-day is-full"/);
    expect(button).toContain('data-slot="calendar-day"');
    expect(html.match(/data-day="/g)).toHaveLength(42);
    expect(html.match(/is-full/g)).toHaveLength(1);
  });

  test("the Calendar's own data attributes win over dayProps on a clash", () => {
    const html = renderToStaticMarkup(
      <Calendar
        today={TODAY}
        selected={day(11, 18)}
        dayProps={() => ({ "data-slot": "mine", "data-selected": "nope" })}
      />
    );
    expect(html).not.toContain('data-slot="mine"');
    expect(html).not.toContain('data-selected="nope"');
    expect(html).toMatch(/data-selected=""[^>]*>18</);
  });

  test("both hooks see the state: selected, disabled, today, outside, range", () => {
    const seen = new Map<string, CalendarDayState>();
    const record = (d: Date, state: CalendarDayState) => {
      seen.set(ymd(d), state);
      return undefined;
    };
    renderToStaticMarkup(
      <Calendar
        mode="range"
        today={TODAY}
        defaultMonth={day(11, 1)}
        selected={{ from: day(11, 10), to: day(11, 12) }}
        isDateDisabled={(d) => d.getDay() === 0}
        dayProps={record}
      />
    );
    expect(seen.size).toBe(42);
    expect(seen.get("2026-11-10")).toEqual({
      selected: true,
      disabled: false,
      today: false,
      outside: false,
      range: "start",
    });
    expect(seen.get("2026-11-11")?.range).toBe("middle");
    expect(seen.get("2026-11-11")?.selected).toBe(false);
    expect(seen.get("2026-11-12")?.range).toBe("end");
    expect(seen.get("2026-11-30")?.today).toBe(true);
    expect(seen.get("2026-11-29")?.disabled).toBe(true);
    expect(seen.get("2026-12-1")?.outside).toBe(true);
    expect(seen.get("2026-11-20")?.range).toBeUndefined();

    const rendered: string[] = [];
    renderToStaticMarkup(
      <Calendar
        today={TODAY}
        selected={day(11, 18)}
        renderDay={(d, s) => {
          if (s.selected) rendered.push(ymd(d));
          return null;
        }}
      />
    );
    expect(rendered).toEqual(["2026-11-18"]);
  });

  test("renderDay replaces the number; the date stays the name, the content describes it", () => {
    const html = renderToStaticMarkup(
      <Calendar
        locale="de"
        today={TODAY}
        defaultMonth={day(11, 1)}
        renderDay={(d) =>
          d.getDate() === 12 && d.getMonth() === 10 ? (
            <>
              <span aria-hidden>{d.getDate()}</span>
              <span className="bar" aria-hidden />
              <span className="sr-only">Wenig frei</span>
            </>
          ) : null
        }
      />
    );
    const button =
      html.match(
        /<button[^>]*aria-label="Donnerstag, 12\. November 2026"[^>]*>.*?<\/button>/
      )?.[0] ?? "";
    const described = button.match(/aria-describedby="([^"]+)"/)?.[1] ?? "none";
    expect(button).toContain(`<span id="${described}" data-slot="calendar-day-content"`);
    expect(button).toContain('<span class="sr-only">Wenig frei</span>');
    // A null renderDay keeps the plain number and no description.
    expect(html).toMatch(/aria-label="Freitag, 13\. November 2026"[^>]*>13<\/button>/);
    expect(html.match(/aria-describedby=/g)).toHaveLength(1);
  });

  test("without the hooks the markup is unchanged: number only, no description", () => {
    const html = renderToStaticMarkup(<Calendar today={TODAY} />);
    expect(html).not.toContain("aria-describedby");
    expect(html).not.toContain("calendar-day-content");
  });
});

describe("mode multiple (design#282)", () => {
  test("markup: aria-multiselectable, aria-selected and data-selected on every picked day", () => {
    const html = renderToStaticMarkup(
      <Calendar
        mode="multiple"
        locale="de"
        today={TODAY}
        selected={[day(11, 3), day(11, 17), day(11, 5)]}
      />
    );
    expect(html).toContain('data-mode="multiple"');
    expect(html).toContain('aria-multiselectable="true"');
    expect(html.match(/aria-selected="true"/g)).toHaveLength(3);
    expect(html.match(/data-selected=""/g)).toHaveLength(3);
    expect(html).toMatch(
      /aria-selected="true"[^>]*><button[^>]*aria-label="Dienstag, 17\. November/
    );
  });

  test("starts on the first selected day's month; null and [] select nothing", () => {
    const html = renderToStaticMarkup(
      <Calendar mode="multiple" locale="de" today={TODAY} selected={[day(2, 3, 2027)]} />
    );
    expect(html).toContain(">Februar 2027<");
    for (const selected of [null, []]) {
      const none = renderToStaticMarkup(
        <Calendar mode="multiple" today={TODAY} selected={selected} />
      );
      expect(none).not.toContain('aria-selected="true"');
    }
  });

  test("single mode keeps no aria-multiselectable", () => {
    expect(renderToStaticMarkup(<Calendar today={TODAY} />)).not.toContain("aria-multiselectable");
  });
});

describe("mode multiple, interactive (happy-dom)", () => {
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

  const button = (label: string) =>
    host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  const picked = () =>
    [...host.querySelectorAll('[role="gridcell"][aria-selected="true"] button')].map(
      (b) => b.getAttribute("aria-label") ?? ""
    );

  function Multi({ log, disabled }: { log: string[][]; disabled?: (d: Date) => boolean }) {
    const [days, setDays] = useState<Date[] | null>(null);
    return (
      <Calendar
        mode="multiple"
        locale="de"
        today={TODAY}
        min={TODAY}
        isDateDisabled={disabled}
        selected={days}
        onSelect={(next) => {
          log.push(next.map(ymd));
          setDays(next);
        }}
      />
    );
  }

  test("a click toggles the day in the set; onSelect gets the whole new set", () => {
    const log: string[][] = [];
    act(() => root.render(<Multi log={log} />));
    act(() => button("Montag, 30. November 2026")?.click());
    act(() => button("Dienstag, 1. Dezember 2026")?.click()); // outside the month: opens December
    expect(host.querySelector('[data-slot="calendar-title"]')?.textContent).toBe("Dezember 2026");
    act(() => button("Donnerstag, 3. Dezember 2026")?.click());
    act(() => button("Dienstag, 1. Dezember 2026")?.click()); // off again
    expect(log).toEqual([
      ["2026-11-30"],
      ["2026-11-30", "2026-12-1"],
      ["2026-11-30", "2026-12-1", "2026-12-3"],
      ["2026-11-30", "2026-12-3"],
    ]);
    expect(picked()).toEqual(["Donnerstag, 3. Dezember 2026"]);
  });

  test("disabled days are not picked, and stay focusable", () => {
    const log: string[][] = [];
    const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
    act(() => root.render(<Multi log={log} disabled={weekend} />));
    act(() => button("Sonntag, 29. November 2026")?.click()); // before min
    act(() => button("Samstag, 5. Dezember 2026")?.click()); // weekend
    expect(log).toEqual([]);
    expect(button("Sonntag, 29. November 2026")?.getAttribute("aria-disabled")).toBe("true");
  });

  test("keyboard: arrows move the one tab stop, Enter and Space toggle the focused day", () => {
    const log: string[][] = [];
    act(() => root.render(<Multi log={log} />));
    const grid = host.querySelector<HTMLTableElement>('[role="grid"]');
    const press = (key: string) =>
      act(() => {
        grid?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      });
    const focused = () => host.querySelector<HTMLButtonElement>('button[tabindex="0"]');
    expect(focused()?.getAttribute("aria-label")).toBe("Montag, 30. November 2026");
    press("ArrowRight");
    expect(focused()?.getAttribute("aria-label")).toBe("Dienstag, 1. Dezember 2026");
    expect(document.activeElement).toBe(focused());
    // Enter and Space activate a native button: a click.
    act(() => focused()?.click());
    press("ArrowDown");
    expect(focused()?.getAttribute("aria-label")).toBe("Dienstag, 8. Dezember 2026");
    act(() => focused()?.click());
    act(() => focused()?.click());
    expect(log).toEqual([["2026-12-1"], ["2026-12-1", "2026-12-8"], ["2026-12-1"]]);
    expect(host.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
    expect(picked()).toEqual(["Dienstag, 1. Dezember 2026"]);
  });
});
