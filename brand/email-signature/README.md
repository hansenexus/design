# E-Mail-Signatur

Signatur für Lennard Finsterbusch (Geschäftsführer). Gewählt: **Variante B "Linie", dunkel fixiert** —
`signature-b-linie-dunkel.html`. Die helle Fassung liegt als `signature-b-linie-hell.html` daneben,
falls jemand mit hellem Client eine passendere Version braucht.

## Telefonnummer

Dieses Repo ist öffentlich, die Mobilnummer steht deshalb nicht darin. Die committeten Dateien haben
keine TEL-Zeile. Für die Fassung, die in den Mail-Client kommt, lokal mit Nummer bauen und die Datei
nicht committen:

```bash
SIGNATURE_TEL="+49 …" bun brand/email-signature/build-signatures.mjs
```

Danach `git checkout brand/email-signature/` setzt die committeten Dateien zurück.

## Einbau in Spark

Einstellungen → Signaturen → neue Signatur → Quelltext-Ansicht → Inhalt der HTML-Datei einfügen.
Den äußeren `<div data-spark-custom-html="true">`-Wrapper setzt Spark selbst; er gehört nicht in die Datei.

## Regenerieren

```bash
bun brand/email-signature/build-signatures.mjs   # oder: node brand/email-signature/build-signatures.mjs
```

Baut alle drei Varianten (A Kompakt, B Linie, C Signal) je hell und dunkel plus eine
`signature-preview.html`, die jede Fassung auf hellem **und** dunklem Client-Hintergrund zeigt und die
Kontrastwerte auf stdout ausgibt. Committet sind nur die beiden gewählten Dateien — der Rest ist
Wegwerf-Output und per [`.gitignore`](.gitignore) ausgeschlossen.

Die Vorschau lädt das Logo von `https://hansenexus.dev/logo-mark.png`. Für eine noch nicht deployte
Datei `SIGNATURE_LOGO=file:///…/logo-mark.png` setzen.

## Warum das so gebaut ist

**Eigener Hintergrund statt Theme-Erkennung.** Jede Signatur setzt `bgcolor` *und* `background-color`
auf der äußersten Tabelle. Ohne das erbt sie im Dunkelmodus den dunklen Hintergrund des Clients,
während die gesetzten Textfarben dunkel bleiben — genau der Fehler der Vorgänger-Signatur (dunkelgrauer
Text auf dunkelgrauem Grund in Spark). `@media (prefers-color-scheme: dark)` wäre die elegantere
Lösung, braucht aber einen `<style>`-Block; Spark, Gmail und Outlook entfernen den aus
Signatur-Fragmenten teilweise.

**Zwei Grüntöne.** Das Logo-Grün `#42c501` erreicht auf Weiß nur 2,2:1 und ist als Fließtext
unlesbar. Deshalb `#2e7d00` auf hellen Karten (5,2:1) und `#5ddb1f` auf dunklen (9,9:1). Die
Logo-Grafik behält `#42c501` — für Logos gilt die Textkontrast-Schwelle nicht.

**Eigene Logo-Datei.** Die Logo-Dateien liegen in hansenexus/hn-monorepo, nicht in diesem Repo.
`apps/hansenexus/public/logo.png` meldet zwar einen Alpha-Kanal, ist aber
flächig opak schwarz und erzeugt auf jedem Untergrund einen schwarzen Kasten. Für die Signatur gibt es
deshalb `apps/hansenexus/public/logo-mark.png` — echt freigestellt, aus `logo.svg` gerendert:

```bash
# im hn-monorepo-Checkout
magick -background none -density 600 apps/hansenexus/public/logo.svg \
  -resize 600x apps/hansenexus/public/logo-mark.png
```

SVG scheidet aus: Gmail und Outlook entfernen es. Die Signatur referenziert das PNG absolut über
`https://hansenexus.dev/logo-mark.png` — Änderungen an der Datei wirken erst nach einem Deploy der
hansenexus-App, weil `public/` ins Image gebaut wird.

**Tabellen-Markup, Inline-Styles.** Kein Flexbox, kein Grid, kein externes CSS — Outlook rendert mit
der Word-Engine.

## Rechtliches

Die Fußzeile trägt die Pflichtangaben für Geschäftsbriefe nach § 35a GmbHG (Firma, Sitz,
Registergericht, HRB-Nummer) plus die USt-IdNr. Die Steuernummer gehört bewusst **nicht** hinein —
sie ist die Finanzamt-Nummer, öffentlich ist die USt-IdNr.
