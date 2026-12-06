# Technische SEO für Chasan Travels

Die Website verwendet durchgängig Chasan Travels als Hauptnamen. In `src/consts.ts` stehen außerdem
die alternativen Namen ChasanTravels und chasantravels.de sowie der Autor Chasan Moustafa.
Die deutschen und englischen Startseitentitel, Beschreibungen und Einführungstexte nennen Marke
und Autor. Die Meta-Texte beschreiben einen Reiseblog mit wechselnden Reisezielen.

## Strukturierte Daten und Metadaten

`BaseHead.astro` erzeugt genau einen JSON-LD-Graphen pro HTML-Seite. Die beiden Startseiten
beschreiben dieselbe WebSite mit der Kennung `https://chasantravels.de/#website`, den
alternativen Namen, der Domain-Startseite als URL und den Sprachen de und en.
Der Publisher ist die Person Chasan Moustafa mit der gemeinsamen Kennung
`https://chasantravels.de/#author`. Diese Person wird auch auf den übrigen Seiten beschrieben
und verweist auf die vorhandene deutsche Seite „Über mich“. Zusätzliche Autorenangaben werden
aus dem Namen allein nicht abgeleitet.

Jeder über `BlogPost.astro` gerenderte Beitrag erhält ein BlogPosting mit seinem eigentlichen Titel,
der Beschreibung, Sprache, Canonical-URL und der Kennung des Autors. `pubDate` liefert
`datePublished`, `updatedDate` liefert nur dann `dateModified`, wenn das Feld vorhanden ist.
Ein vorhandenes Titelbild wird als absolute URL einer mit Astro erzeugten WebP-Datei ausgegeben.
Ohne Titelbild entfällt `image`. Beide Sprachfassungen behalten ihre jeweilige Canonical-URL und
Artikelkennung. Sie verweisen auf dieselbe Website und denselben Autor.

JSON-LD wird mit `src/lib/seo.ts` serialisiert. Kleiner- und Größerzeichen, Ampersands und die
Unicode-Zeilentrenner U+2028 und U+2029 werden als JSON-Unicode-Escapes ausgegeben. Dadurch können
auch Titel mit einem schließenden Script-Tag das HTML-Script-Element nicht beenden.

Open Graph verwendet die Canonical-URL für `og:url`, Chasan Travels für `og:site_name` und
`article` für Beiträge. Andere Seiten verwenden `website`. Die Open-Graph-Locale ist
`de_DE` beziehungsweise `en_CA`, passend zur bisherigen englischen Sprachfassung.
Die Sprachverweise verwenden die sprachübergreifend passenden Kürzel `de` und `en`.

## Übersetzungen

Jede Seite hat einen selbstreferenzierenden hreflang-Verweis. Für tatsächlich vorhandene
Übersetzungen kommen der gegenseitige hreflang-Verweis und `og:locale:alternate` hinzu.
Die festen zweisprachigen Seiten sind in `src/lib/i18n.ts` hinterlegt. Artikelübersetzungen
werden automatisch aus den sichtbaren Beiträgen derselben Content Collection ermittelt.
Im Produktionsbuild zählen ausschließlich veröffentlichte Beiträge, in der lokalen Entwicklung
auch Entwürfe. Neue Artikelübersetzungen benötigen keinen manuellen Eintrag mehr in einer Pfadliste.

## Produktionsadressen und Crawling

`astro.config.mjs` verwendet die öffentliche Basisadresse aus `SITE_URL` oder den Standardwert
aus `src/consts.ts`. Die Beispielkonfiguration und der GitHub-Workflow verwenden ebenfalls
`https://chasantravels.de`. Die bestehende Freigabebedingung des Deployments bleibt an die
Repository-Variable gebunden.

Die vorhandene Astro-Sitemap-Integration erzeugt `/sitemap-index.xml` und die untergeordneten
Sitemaps aus den gebauten Seiten. Entwürfe und die Fehlerseite werden nicht aufgenommen.
`src/pages/robots.txt.ts` erzeugt `/robots.txt`, erlaubt das Crawling und nennt die absolute
Adresse des Sitemap-Index. Ein privater Entwurf wird über den Veröffentlichungsfilter geschützt.

## Prüfungen

Nach Änderungen ausführen

```sh
pnpm verify
node scripts/verify-seo.mjs
```

Der erste Befehl prüft Formatierung, Astro-Typen und den Produktionsbuild. Der zweite liest
alle erzeugten HTML-Dateien und prüft eindeutige Metadaten, parsebares JSON-LD, gemeinsame
Identitäten, Beitragsdaten gegen die Markdown-Quelldaten, Bilddateien, Canonicals, gegenseitige
und selbstreferenzierende Sprachverweise sowie Sitemap und robots.txt. Ein Angriffstext mit
`</script>` wird zusätzlich durch die JSON-LD-Serialisierung geprüft und verlustfrei zurückgelesen.

Bei einem anderen Build-Ziel

```sh
node scripts/verify-seo.mjs https://staging.example.org
```

Prüfergebnis vom 6. Dezember 2026

- `pnpm verify` erfolgreich, mit 0 Fehlern, 0 Warnungen und 0 Hinweisen bei der Astro-Prüfung.
- 29 erzeugte HTML-Seiten und die zugehörigen Metadaten erfolgreich untersucht.
- 16 BlogPosting-Graphen aus acht veröffentlichten Geschichten in zwei Sprachen geprüft.
- 13 gegenseitige Sprachpaare sowie selbstreferenzierende Verweise auf allen HTML-Seiten geprüft.
- WebSite auf beiden Startseiten, Person-Kennungen und die gemeinsamen Autorenverweise geprüft.
- Sitemap, robots.txt und alle strukturierten Bildadressen zeigen auf die Produktionsdomain.
  Die referenzierten Bilddateien liegen im Build-Verzeichnis.
- Der lokale Granville-Entwurf ist im Produktionsbuild und in der Sitemap nicht enthalten.
- Die veröffentlichten Artikel enthalten zurzeit kein `updatedDate`. Entsprechend wurde
  die Abwesenheit von `dateModified` geprüft. Das optionale Feld wird beim Befüllen automatisch
  aus dem vorhandenen Datum erzeugt.
- Die lokale HTML-Prüfung umfasst keine Search-Console-Abfrage oder externe Google-Validierung.

## Manuelle Schritte nach der Veröffentlichung

1. In Google Search Console die Domain-Property chasantravels.de bestätigen oder die bestehende
   Property verwenden. Den Sitemap-Index `https://chasantravels.de/sitemap-index.xml` einreichen.
2. Die Startseite und einen deutschen sowie englischen Artikel mit der URL-Prüfung untersuchen.
   Die tatsächliche Canonical-Auswahl und Indexierbarkeit prüfen und bei Bedarf Indexierung anfordern.
3. Artikel mit Googles Rich Results Test und den WebSite-/Person-Graphen mit dem Schema Markup
   Validator kontrollieren. Der HTML-Prüflauf ersetzt diese externen Prüfungen nicht.
4. Nach dem erneuten Crawling die Darstellung der Marke und die Sprachfassungen in Search Console
   beobachten. Google bestimmt Seitennamen, Suchdarstellung und Indexierung selbst.

Grundlagen

- [Google zu Website-Namen und alternateName](https://developers.google.com/search/docs/appearance/site-names)
- [Google zu Article und BlogPosting](https://developers.google.com/search/docs/appearance/structured-data/article)
- [Google zu hreflang](https://developers.google.com/search/docs/specialty/international/localized-versions)
