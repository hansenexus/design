import { writeFileSync } from "node:fs";

const OUT = new URL("./", import.meta.url).pathname;
const LOGO_REMOTE = "https://hansenexus.dev/logo-mark.png";
// Die Logo-Datei liegt in hansenexus/hn-monorepo (apps/hansenexus/public/logo-mark.png), nicht in
// diesem Repo. Die Vorschau lädt daher die deployte Fassung; SIGNATURE_LOGO überschreibt das, etwa
// mit einer file://-URL auf einen lokalen Checkout, um eine noch nicht deployte Datei zu prüfen.
const LOGO_LOCAL = process.env.SIGNATURE_LOGO ?? LOGO_REMOTE;

/* ---------- contrast helpers (WCAG 2.1) ---------- */
const lum = (hex) => {
  const [r, g, b] = hex
    .replace("#", "")
    .match(/../g)
    .map((h) => {
      const c = Number.parseInt(h, 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/* ---------- themes ---------- */
const LIGHT = {
  key: "hell",
  card: "#ffffff",
  border: "#e1e4e8",
  name: "#0f172a",
  meta: "#4b5563",
  legal: "#6b7280",
  accent: "#2e7d00", // dunkleres Grün: als Text auf Weiß lesbar
  mark: "#2e7d00",
  rule: "#e5e7eb",
  bandBg: "#0f172a",
  bandName: "#ffffff",
  bandAccent: "#5ddb1f",
  bandLink: "#ffffff",
  footBg: "#f8fafc",
  btnBg: "#2e7d00",
  btnText: "#ffffff",
};

const DARK = {
  key: "dunkel",
  card: "#0f172a",
  border: "#22314a",
  name: "#ffffff",
  meta: "#cbd5e1",
  legal: "#94a3b8",
  accent: "#5ddb1f", // helleres Grün: auf dunkler Karte lesbar
  mark: "#5ddb1f",
  rule: "#22314a",
  bandBg: "#050b16",
  bandName: "#ffffff",
  bandAccent: "#5ddb1f",
  bandLink: "#ffffff",
  footBg: "#0b1322",
  btnBg: "#5ddb1f",
  btnText: "#06210a",
};

/* ---------- shared copy ---------- */
// Die Mobilnummer steht nicht in diesem öffentlichen Repo. SIGNATURE_TEL="+49 …" setzen, um sie
// einzubauen; ohne die Variable fehlt die Telefonzeile, so wie in den committeten Dateien.
const TEL = process.env.SIGNATURE_TEL?.trim() || "";
const telLink = (color) =>
  TEL
    ? `<a href="tel:${TEL.replace(/[^+\d]/g, "")}" style="color:${color};text-decoration:none;">${TEL}</a>`
    : "";

const D = {
  name: "Lennard Finsterbusch",
  role: "Geschäftsführer",
  company: "hansenexus GmbH",
  street: "Eidelstedter Weg 2",
  city: "20255 Hamburg",
  mail: "lennard.finsterbusch@hansenexus.de",
  web: "hansenexus.dev",
  webHref: "https://hansenexus.dev",
  bookHref: "https://hansenexus.dev/buchen",
  legal: "hansenexus GmbH · Sitz Hamburg · Amtsgericht Hamburg HRB 188746 · USt-IdNr. DE426335661",
};

const SANS = "Roboto,'Helvetica Neue',Arial,sans-serif";
const MONO = "'IBM Plex Mono','SF Mono',Menlo,Consolas,monospace";

/* ---------- variants ---------- */
const variantA = (
  t,
  logo
) => `<table cellpadding="0" cellspacing="0" border="0" role="presentation" bgcolor="${t.card}" style="border-collapse:collapse;background-color:${t.card};border:1px solid ${t.border};max-width:480px;margin:0;">
  <tr>
    <td style="padding:20px 22px;">

      <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
        <tr>
          <td valign="middle" style="padding:0 16px 0 0;">
            <img src="${logo}" width="52" height="40" alt="hansenexus" style="display:block;border:0;width:52px;height:40px;" />
          </td>
          <td valign="middle" style="border-left:2px solid ${t.accent};padding:2px 0 2px 16px;">
            <div style="font-family:${SANS};font-size:16px;line-height:21px;font-weight:700;color:${t.name};letter-spacing:-0.2px;">${D.name}</div>
            <div style="font-family:${SANS};font-size:13px;line-height:19px;color:${t.meta};">${D.role} · ${D.company}</div>
          </td>
        </tr>
      </table>

      <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%" style="border-collapse:collapse;">
        <tr><td style="border-top:1px solid ${t.rule};padding:14px 0 0 0;font-family:${SANS};font-size:13px;line-height:22px;color:${t.meta};">
          ${D.street} · ${D.city}<br />
          ${TEL ? `${telLink(t.meta)} · ` : ""}<a href="mailto:${D.mail}" style="color:${t.meta};text-decoration:none;">${D.mail}</a><br />
          <a href="${D.webHref}" style="color:${t.accent};text-decoration:none;font-weight:700;">${D.web}</a>
        </td></tr>
        <tr><td style="padding:14px 0 0 0;font-family:${SANS};font-size:11px;line-height:17px;color:${t.legal};">${D.legal}</td></tr>
      </table>

    </td>
  </tr>
</table>`;

const row = (t, label, inner) => `        <tr>
          <td width="56" valign="top" style="padding:0 0 5px 0;font-family:${MONO};font-size:10px;line-height:18px;color:${t.accent};letter-spacing:1.4px;">${label}</td>
          <td style="padding:0 0 5px 0;font-family:${SANS};font-size:13px;line-height:18px;color:${t.meta};">${inner}</td>
        </tr>`;

const variantB = (
  t,
  logo
) => `<table cellpadding="0" cellspacing="0" border="0" role="presentation" bgcolor="${t.card}" style="border-collapse:collapse;background-color:${t.card};max-width:500px;margin:0;">
  <tr>
    <td width="3" bgcolor="${t.accent}" style="width:3px;background-color:${t.accent};font-size:0;line-height:0;">&nbsp;</td>
    <td style="padding:18px 20px 18px 18px;">

      <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
        <tr>
          <td valign="middle" style="padding:0 10px 0 0;">
            <img src="${logo}" width="34" height="26" alt="hansenexus" style="display:block;border:0;width:34px;height:26px;" />
          </td>
          <td valign="middle" style="font-family:${MONO};font-size:13px;line-height:26px;font-weight:600;color:${t.name};letter-spacing:0.5px;">hansenexus</td>
        </tr>
      </table>

      <div style="font-family:${SANS};font-size:17px;line-height:24px;font-weight:700;color:${t.name};letter-spacing:-0.3px;padding-top:12px;">${D.name}</div>
      <div style="font-family:${SANS};font-size:13px;line-height:20px;color:${t.meta};padding-bottom:14px;">${D.role}, ${D.company}</div>

      <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
${row(t, "WEB", `<a href="${D.webHref}" style="color:${t.name};text-decoration:none;font-weight:600;">${D.web}</a>`)}
${row(t, "MAIL", `<a href="mailto:${D.mail}" style="color:${t.meta};text-decoration:none;">${D.mail}</a>`)}
${TEL ? `${row(t, "TEL", telLink(t.meta))}\n` : ""}${row(t, "POST", `${D.street}, ${D.city}`)}
      </table>

      <div style="font-family:${SANS};font-size:11px;line-height:17px;color:${t.legal};padding-top:14px;">${D.legal}</div>

    </td>
  </tr>
</table>`;

const variantC = (
  t,
  logo
) => `<table cellpadding="0" cellspacing="0" border="0" role="presentation" bgcolor="${t.card}" style="border-collapse:collapse;background-color:${t.card};border:1px solid ${t.border};max-width:500px;margin:0;">
  <tr>
    <td bgcolor="${t.bandBg}" style="background-color:${t.bandBg};padding:16px 20px;">
      <table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%" style="border-collapse:collapse;">
        <tr>
          <td valign="middle" width="42" style="padding:0 14px 0 0;">
            <img src="${logo}" width="42" height="32" alt="hansenexus" style="display:block;border:0;width:42px;height:32px;" />
          </td>
          <td valign="middle">
            <div style="font-family:${SANS};font-size:16px;line-height:20px;font-weight:700;color:${t.bandName};letter-spacing:-0.2px;">${D.name}</div>
            <div style="font-family:${MONO};font-size:11px;line-height:18px;color:${t.bandAccent};letter-spacing:1px;">GESCHÄFTSFÜHRER</div>
          </td>
          <td valign="middle" align="right">
            <a href="${D.webHref}" style="font-family:${MONO};font-size:12px;line-height:18px;color:${t.bandLink};text-decoration:none;font-weight:600;">${D.web}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
  <tr>
    <td bgcolor="${t.card}" style="background-color:${t.card};padding:16px 20px 14px 20px;font-family:${SANS};font-size:13px;line-height:22px;color:${t.meta};">
      ${D.street} · ${D.city}<br />
      ${TEL ? `${telLink(t.meta)} &nbsp;·&nbsp; ` : ""}<a href="mailto:${D.mail}" style="color:${t.meta};text-decoration:none;">${D.mail}</a>
    </td>
  </tr>
  <tr>
    <td bgcolor="${t.card}" style="background-color:${t.card};padding:0 20px 18px 20px;">
      <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
        <tr><td bgcolor="${t.btnBg}" style="background-color:${t.btnBg};padding:9px 18px;">
          <a href="${D.bookHref}" style="font-family:${SANS};font-size:13px;line-height:16px;font-weight:700;color:${t.btnText};text-decoration:none;display:inline-block;">Termin buchen &rarr;</a>
        </td></tr>
      </table>
    </td>
  </tr>
  <tr>
    <td bgcolor="${t.footBg}" style="background-color:${t.footBg};border-top:1px solid ${t.rule};padding:10px 20px;font-family:${SANS};font-size:11px;line-height:17px;color:${t.legal};">${D.legal}</td>
  </tr>
</table>`;

const VARIANTS = [
  {
    id: "A",
    slug: "kompakt",
    name: "Kompakt",
    fn: variantA,
    blurb:
      "Logo + grüne Kante, Trennlinie, ruhiger Kontaktblock. Direkter Nachfolger deiner alten Signatur.",
  },
  {
    id: "B",
    slug: "linie",
    name: "Linie",
    fn: variantB,
    blurb: "Durchgehende grüne Kante links, Kontaktzeilen mit Mono-Labels WEB / MAIL / TEL / POST.",
  },
  {
    id: "C",
    slug: "signal",
    name: "Signal",
    fn: variantC,
    blurb: "Farbiger Kopfbalken, Website oben rechts, CTA-Button zu /buchen. Für Erstkontakt.",
  },
];

/* ---------- emit signature files ---------- */
const built = [];
for (const v of VARIANTS) {
  for (const t of [LIGHT, DARK]) {
    const ship = v.fn(t, LOGO_REMOTE);
    const local = v.fn(t, LOGO_LOCAL);
    const file = `signature-${v.id.toLowerCase()}-${v.slug}-${t.key}.html`;
    writeFileSync(OUT + file, `${ship}\n`);
    built.push({ ...v, theme: t, file, ship, local });
  }
}

/* ---------- contrast report ---------- */
console.log("\nKontrast (WCAG, Ziel: Text ≥4.5, groß/fett ≥3.0)");
for (const t of [LIGHT, DARK]) {
  console.log(`\n  ${t.key.toUpperCase()} — Karte ${t.card}`);
  for (const [label, fg] of [
    ["Name", t.name],
    ["Kontakttext", t.meta],
    ["Rechtszeile", t.legal],
    ["Akzent/Link", t.accent],
  ]) {
    const r = ratio(fg, t.card);
    console.log(
      `    ${label.padEnd(13)} ${fg}  ${r.toFixed(2)}:1  ${r >= 4.5 ? "PASS" : r >= 3 ? "pass(groß)" : "FAIL"}`
    );
  }
  const rb = ratio(t.btnText, t.btnBg);
  console.log(
    `    ${"Button".padEnd(13)} ${t.btnText} auf ${t.btnBg}  ${rb.toFixed(2)}:1  ${rb >= 4.5 ? "PASS" : "FAIL"}`
  );
  const rn = ratio(t.bandName, t.bandBg);
  const ra = ratio(t.bandAccent, t.bandBg);
  console.log(
    `    ${"Balken-Name".padEnd(13)} ${rn.toFixed(2)}:1 · Balken-Akzent ${ra.toFixed(2)}:1`
  );
}

/* ---------- preview ---------- */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const stages = VARIANTS.map((v) => {
  const light = built.find((b) => b.id === v.id && b.theme.key === "hell");
  const dark = built.find((b) => b.id === v.id && b.theme.key === "dunkel");
  return `  <section class="card">
    <div class="head"><span class="tag">${v.id}</span><h2>${v.name}</h2></div>
    <p class="blurb">${v.blurb}</p>
    <div class="grid">
      <div class="col">
        <div class="colhead">Hell fixiert <span>— gerendert im dunklen Client</span></div>
        <div class="stage sim-dark">${light.local}</div>
        <div class="colhead alt">…und im hellen Client</div>
        <div class="stage sim-light">${light.local}</div>
      </div>
      <div class="col">
        <div class="colhead">Dunkel fixiert <span>— gerendert im dunklen Client</span></div>
        <div class="stage sim-dark">${dark.local}</div>
        <div class="colhead alt">…und im hellen Client</div>
        <div class="stage sim-light">${dark.local}</div>
      </div>
    </div>
    <details><summary>HTML — ${v.name}, hell fixiert (${light.file})</summary><pre>${esc(light.ship)}</pre></details>
    <details><summary>HTML — ${v.name}, dunkel fixiert (${dark.file})</summary><pre>${esc(dark.ship)}</pre></details>
  </section>`;
}).join("\n");

const page = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>hansenexus — Signatur, dunkelmodus-fest</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin:0; padding:32px 20px 72px; background:#f4f5f7;
         font-family:Roboto,"Helvetica Neue",Arial,sans-serif; color:#0f172a; }
  .wrap { max-width:1180px; margin:0 auto; }
  h1 { font-size:22px; letter-spacing:-0.4px; margin:0 0 6px; }
  .sub { font-size:14px; color:#6b7280; margin:0 0 14px; line-height:1.6; max-width:78ch; }
  .sub code { background:#e8eaed; padding:1px 5px; border-radius:3px; font-size:12px; }
  .warn { background:#fff8e1; border:1px solid #ffe08a; border-radius:8px; padding:12px 16px;
          font-size:13px; line-height:1.6; color:#6b4e00; margin:0 0 30px; max-width:78ch; }
  .warn code { background:#ffefc0; padding:1px 5px; border-radius:3px; font-size:12px; }
  .card { background:#fff; border:1px solid #e1e4e8; border-radius:10px; margin-bottom:28px; overflow:hidden; }
  .head { display:flex; align-items:baseline; gap:10px; padding:16px 20px 0; }
  .tag { background:#42c501; color:#fff; font-weight:700; font-size:12px; width:22px; height:22px;
         border-radius:5px; display:inline-flex; align-items:center; justify-content:center; flex:0 0 auto; }
  .head h2 { font-size:17px; margin:0; letter-spacing:-0.2px; }
  .blurb { padding:8px 20px 0; font-size:13.5px; line-height:1.6; color:#4b5563; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:0 20px; padding:16px 20px 4px; }
  /* ohne min-width:0 wachsen die Spalten auf die Breite der Signatur-Tabelle
     (Grid-Items haben min-width:auto) und die ganze Seite scrollt seitlich weg */
  .col { min-width:0; }
  @media (max-width:1100px) { .grid { grid-template-columns:1fr; } }
  .colhead { font-size:11px; font-weight:700; letter-spacing:0.6px; text-transform:uppercase;
             color:#0f172a; padding:0 0 8px; }
  .colhead.alt { padding-top:14px; }
  .colhead span { font-weight:400; text-transform:none; letter-spacing:0; color:#9ca3af; }
  .stage { padding:20px; border-radius:8px; overflow-x:auto; }
  .sim-dark { background:#1c1c1e; }
  .sim-light { background:#ffffff; border:1px solid #edf0f2; }
  details { border-top:1px solid #eceff2; }
  summary { cursor:pointer; padding:12px 20px; font-size:13px; font-weight:600; color:#374151;
            user-select:none; list-style:none; }
  summary::-webkit-details-marker { display:none; }
  summary::before { content:"▸ "; color:#42c501; }
  details[open] summary::before { content:"▾ "; }
  pre { margin:0; padding:16px 20px 22px; background:#0f172a; color:#d7e2ea;
        font-family:"IBM Plex Mono","SF Mono",Menlo,Consolas,monospace; font-size:11.5px;
        line-height:1.65; overflow-x:auto; white-space:pre; }
  .note { font-size:12.5px; color:#6b7280; line-height:1.7; padding:0 2px; max-width:82ch; }
  .note b { color:#0f172a; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Signatur — dunkelmodus-fest</h1>
  <p class="sub">
    Jede Signatur bringt jetzt ihren <b>eigenen Hintergrund</b> mit (<code>bgcolor</code> + <code>background-color</code>).
    Damit ist das Client-Theme egal — links die hell fixierte, rechts die dunkel fixierte Fassung,
    jeweils einmal auf dunklem und einmal auf hellem Client-Hintergrund gerendert.
    Das Logo ist neu freigestellt (kein schwarzer Kasten mehr).
  </p>
  <p class="warn">
    <b>Logo:</b> diese Vorschau lädt <code>${LOGO_LOCAL}</code>. Die Datei liegt in hansenexus/hn-monorepo
    unter <code>apps/hansenexus/public/logo-mark.png</code>; Änderungen daran wirken im Mail-Client erst
    nach einem Deploy der hansenexus-App.
  </p>

${stages}

  <p class="note">
    <b>Warum kein <code>@media (prefers-color-scheme)</code>:</b> das bräuchte einen <code>&lt;style&gt;</code>-Block,
    den Spark, Gmail und Outlook aus Signatur-Fragmenten teils entfernen. Ein fest gesetzter Karten-Hintergrund
    funktioniert dagegen überall — auch im Word-Renderer von Outlook.<br />
    <b>Rest-Risiko:</b> Gmail auf Android und Outlook.com invertieren im Dunkelmodus teilweise selbst nach.
    Die hell fixierte Karte kann dort abgedunkelt werden — Text und Hintergrund werden dabei gemeinsam
    umgerechnet, sie bleibt also lesbar.
  </p>
</div>
</body>
</html>
`;

writeFileSync(`${OUT}signature-preview.html`, page);
console.log(`\n${built.length} Signaturen + signature-preview.html geschrieben`);
