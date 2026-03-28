# Experience Paper Notizen

## Technologie-Auswahl

- SvelteKit war für dieses Projekt sinnvoll, weil Routing, serverseitige Actions und SSR bereits im Framework sauber vorgesehen sind.
- Supabase passt gut zu einem kleinen Praxisprojekt, weil Auth, PostgreSQL und Policies aus einer Hand kommen.
- PostgreSQL über Supabase war für die Datenstruktur ausreichend und nachvollziehbar, da nur eine zentrale Tabelle `notes` benötigt wurde.
- Tailwind CSS war praktisch, um ohne großes eigenes Designsystem schnell ein konsistentes UI aufzubauen.
- OpenRouter war für die AI-Erweiterung grundsätzlich passend, weil die Anbindung über einen einfachen serverseitigen HTTP-Request erfolgen konnte.
- Die Kombination aus SvelteKit, Supabase und Tailwind war für einen Hackathon- oder MVP-Rahmen pragmatisch und relativ schnell integrierbar.

## Architektur und Umsetzung

- Die App ist entlang der SvelteKit-Routen organisiert, was für Login, Dashboard, Suche, Monatsansicht und Notizseiten gut nachvollziehbar ist.
- Browser-Client und serverseitige Supabase-Nutzung wurden getrennt vorbereitet, damit Auth und Datenbankzugriffe nicht vermischt werden.
- Kritische Logik liegt serverseitig, vor allem Auth-Weiterleitungen, Notiz-Erstellung, Bearbeitung, Löschen und der AI-Aufruf für Titel und Tags.
- Kritische Logik liegt serverseitig, vor allem Auth-Weiterleitungen, Notiz-Erstellung, Bearbeitung, Löschen sowie die AI-Aufrufe für Titel/Tags und Monatszusammenfassungen.
- Die Datenbank ist absichtlich minimal gehalten: eine Tabelle `notes` mit `user_id`, `title`, `content`, `tags`, `created_at`, `updated_at`.
- Row Level Security wurde früh eingebaut, damit Datentrennung nicht nur im Frontend, sondern direkt auf Datenbankebene abgesichert ist.
- Wiederkehrende UI-Muster wurden über gemeinsame Layout- und Platzhalter-Komponenten vereinheitlicht.
- Die AI-Integration ist so aufgebaut, dass Fehler die Kernfunktion nicht blockieren: Notizen werden auch bei AI-Problemen gespeichert.
- Für die Monatsansicht wurde später noch eine minimale on-demand Monatszusammenfassung ergänzt, die ohne zusätzliche Datenbanktabelle auskommt.

## Einsatz von AI-Assisted Coding

- AI-Assisted Coding war vor allem bei der schnellen Strukturierung des Projekts hilfreich.
- Besonders nützlich war AI bei Grundgerüst und Dateistruktur, wiederkehrenden Formular- und Routemustern, SQL- und RLS-Grundlagen, Dokumentation und kleineren UI-Refactorings.
- Die Nutzung war am hilfreichsten, wenn Anforderungen sehr konkret formuliert waren.
- Ohne klare Anforderungen wäre die Gefahr größer gewesen, zu viel oder unpassende Logik zu erzeugen.
- AI-generierter Code musste trotzdem kontrolliert und angepasst werden, vor allem bei Redirect-Verhalten, Trennung von Client- und Serverlogik, Fehlerfällen und UX-Details.
- Type-Check und Build waren wichtig, um AI-generierte Änderungen schnell zu verifizieren.

## Produktivitätsgewinne

- Das Projekt konnte in kurzer Zeit von einem leeren Grundgerüst zu einer funktionierenden MVP-App ausgebaut werden.
- Wiederkehrende Aufgaben wurden deutlich beschleunigt, zum Beispiel das Anlegen mehrerer Routen, Form-Handling, CRUD-Basislogik, Dokumentation und konsistente UI-Anpassungen.
- Die Kombination aus klaren Anforderungen und AI-Unterstützung hat geholfen, viele kleine Einzelschritte schneller abzuarbeiten.
- Besonders der Wechsel zwischen Infrastruktur, Backend und UI ging flüssiger, weil Grundversionen schnell erstellt und danach iterativ verbessert werden konnten.
- Der größte Gewinn lag eher in Geschwindigkeit und Strukturierung als in vollautomatischer Problemlösung.

## Grenzen und Probleme

- Die Suchfunktion ist bewusst einfach gehalten und nutzt noch keine echte Full-Text Search.
- Die AI-Unterstützung ist aktuell nur im Erstellungsflow integriert, nicht beim Bearbeiten bestehender Notizen.
- Die Anwendung hat aktuell keine automatisierten Tests.
- `src/lib/types/database.ts` ist noch kein vollständig generierter Typensatz direkt aus Supabase.
- Die App hängt für Auth und Datenbank von einem korrekt konfigurierten Supabase-Projekt ab.
- Die AI-Funktion hängt von einer korrekt gesetzten OpenRouter-Konfiguration ab.
- Bei AI-Themen war zusätzliche Vorsicht nötig, damit keine unsichere clientseitige API-Nutzung entsteht, Fehler das Speichern nicht blockieren und Fallbacks nachvollziehbar bleiben.
- Neben der Titel- und Tag-Generierung wurde später auch eine AI-gestützte Monatszusammenfassung in Minimalform ergänzt: serverseitig, on demand, ohne Persistenz.
- In der Praxis zeigte sich, dass freie OpenRouter-Modelle nicht stabil genug für eine verlässliche Demo sind.
- Mit `openrouter/free` kam es teils dazu, dass zwar eine Antwort zurückkam, aber kein nutzbarer `message.content` für Titel und Tags vorhanden war.
- Dasselbe Problem ist grundsätzlich auch für die Monatszusammenfassung relevant, weil sie auf derselben OpenRouter-Basis aufsetzt.
- Mit einem festen `:free`-Modell traten zusätzlich `429`-Fehler auf, also Rate Limits auf Provider- oder Free-Tier-Ebene.
- Das bedeutete konkret: Die gleiche AI-Funktion konnte einmal funktionieren und kurz danach wieder auf den lokalen Fallback zurückfallen.
- Im eigenen Test zeigte sich genau dieses Muster mehrfach: mit `openrouter/free` eher inhaltlich unbrauchbare Antworten, mit `meta-llama/llama-3.3-70b-instruct:free` eher `429`.
- Auch ein längerer Timeout allein hat das Problem nicht gelöst, weil es nicht nur um langsame Antworten, sondern oft um unbrauchbare Antworten oder Limits ging.
- Bei dem Versuch, die Antwortqualität über strukturiertere OpenRouter-Parameter zu verbessern, traten weitere Kompatibilitätsprobleme auf.
- Ein zu strenger Request mit strukturierten Parametern führte zu `404`, weil für `openrouter/free` kein passender Endpoint gefunden wurde.
- Ein weiterer Versuch mit deaktiviertem Reasoning führte zu `400`, weil der gewählte Endpoint Reasoning verpflichtend verlangte.
- Das zeigt, dass nicht nur die Modellqualität, sondern auch die jeweils unterstützten Provider-Parameter bei Free-Modellen stark schwanken können.
- Zur Analyse wurden Logging und ein serverseitiger Status-Endpoint für OpenRouter ergänzt, damit Credits, Free-Tier-Status und Usage in der UI sichtbar werden.
- Die Statusanzeige zeigte jedoch Credits und Usage oft als `0`, obwohl weiterhin `429`-Fehler auftraten.
- Der Grund ist, dass diese Anzeige vor allem Credit- und Usage-Werte des Keys zeigt, während Free-Tier- oder Provider-Rate-Limits davon unabhängig greifen können.
- Der Status-Button war daher hilfreich zur Einordnung, aber kein verlässlicher Indikator dafür, ob der nächste Free-Request tatsächlich erfolgreich sein wird.
- Zusätzlich wurde die Demo-Meldung so erweitert, dass nach einer fehlgeschlagenen Generierung direkt ein Fehlercode mit kurzer Erklärung sichtbar ist, zum Beispiel `429`, `404`, `400`, `NOT_CONFIGURED` oder `FALLBACK_MATCH`.
- Daraus ergibt sich als nüchterne Schlussfolgerung: Die AI-Funktion ist technisch integriert, aber für eine verlässliche Live-Demo im Free-Tier nur eingeschränkt geeignet.
- Die Monatszusammenfassung wurde am Ende trotzdem noch in einer bewusst kleinen Form umgesetzt: per Button in `/month`, serverseitig erzeugt und mit lokalem Fallback.
- Ein AI-generiertes Symbolbild wurde dagegen nicht umgesetzt, weil der Nutzen für den MVP geringer und die zusätzliche externe Abhängigkeit noch fehleranfälliger gewesen wäre.
- Der AI-Teil war insgesamt der instabilste Bereich des Projekts und stärker von externen Rahmenbedingungen abhängig als Auth, Datenbank und CRUD.
- AI-generierter Code war nicht automatisch "fertig", sondern brauchte Kontrolle, Vereinfachung oder UX-Nacharbeit.
- Die Architektur ist für ein MVP passend, aber noch nicht auf größere Erweiterungen wie Kollaboration, Offline-Nutzung oder komplexe Suche ausgelegt.

## Persönliche Lernerkenntnisse

- Eine kleine, klare Datenstruktur erleichtert den gesamten Projektaufbau deutlich.
- Die frühe Trennung von serverseitiger und clientseitiger Logik reduziert spätere Probleme.
- Bei Supabase ist es sinnvoll, Sicherheit nicht nur im Code, sondern auch in der Datenbank über RLS zu denken.
- AI ist besonders stark bei Beschleunigung und Strukturierung, aber weniger verlässlich bei den letzten fachlichen und UX-relevanten Details.
- Gute Ergebnisse mit AI entstanden vor allem dann, wenn Anforderungen eng gefasst, konkret und schrittweise formuliert wurden.
- Iteratives Vorgehen war hilfreicher als ein großer Komplettschritt.
- Gemeinsame UI-Bausteine lohnen sich auch in kleinen Projekten, weil dadurch ein konsistenteres Gesamtbild entsteht.
- Build und Type-Check nach jeder größeren Änderung waren wichtig, um Fehler früh zu erkennen.
- Externe AI-Dienste bringen nicht nur fachliche, sondern auch operative Unsicherheiten mit: Antwortformat, Modellverfügbarkeit, Free-Limits und Provider-Verhalten beeinflussen direkt die UX.
- Für ein Praxisprojekt ist ein sauberer, nachvollziehbarer MVP oft wertvoller als eine zu früh zu komplexe Architektur.

## Kurznotizen für die Demo

- Problem: `openrouter/free` liefert teilweise keinen nutzbaren Inhalt.  
  Demo-Notiz: "Der Request funktioniert technisch, aber der Free-Router liefert nicht immer einen verwertbaren JSON-Inhalt für Titel und Tags."

- Problem: feste `:free`-Modelle liefern `429`.  
  Demo-Notiz: "Mit einem festen Free-Modell war die Antwortstruktur etwas klarer, dafür liefen wir häufiger in externe Rate Limits."

- Problem: längerer Timeout löst das Grundproblem nicht.  
  Demo-Notiz: "Die Fehler lagen nicht nur an langsamen Antworten, sondern oft an unbrauchbaren Antworten oder an Limits."

- Problem: strukturierte OpenRouter-Parameter führten zu `404`.  
  Demo-Notiz: "Ein strengerer Request wäre theoretisch robuster, aber im Free-Tier gab es dafür teilweise gar keine kompatiblen Endpunkte."

- Problem: Reasoning konnte nicht einfach deaktiviert werden.  
  Demo-Notiz: "Einige kostenlose Endpunkte verlangen Reasoning verpflichtend, dadurch war die Vereinheitlichung des Antwortformats schwieriger als erwartet."

- Problem: Statusanzeige zeigte `0`, obwohl `429` auftrat.  
  Demo-Notiz: "Die angezeigten Werte beziehen sich eher auf Credits und Key-Usage, während Free-Tier-Rate-Limits separat greifen können."

- Problem: AI war nicht stabil genug für eine risikofreie Live-Demo.  
  Demo-Notiz: "Die AI-Funktion ist integriert und technisch funktionsfähig, aber im kostenlosen Betrieb nicht stabil genug für eine vollständig verlässliche Vorführung."

- Problem: Monatszusammenfassungen mussten deshalb sehr klein und robust geplant werden.  
  Demo-Notiz: "Die Monatszusammenfassung ist bewusst nur als serverseitiger On-Demand-Text mit Fallback umgesetzt und nicht als komplexes zusätzliches AI-Subsystem."

- Problem: Fallback wurde oft nötig.  
  Demo-Notiz: "Deshalb wurde der Fallback bewusst so gebaut, dass die Kernfunktion – also das Speichern einer Notiz – trotz AI-Problemen erhalten bleibt."

- Problem: Fehlermeldungen waren anfangs zu allgemein.  
  Demo-Notiz: "Deshalb zeigt die App nach einem fehlgeschlagenen AI-Versuch jetzt auch den Fehlercode und eine kurze Erklärung direkt in der Detailansicht an."
