# Paper Final

## Zweck dieses Dokuments

Dieses Dokument ist als direkte Grundlage für ein späteres Experience Paper gedacht.  
Es kann entweder:

- direkt als inhaltliche Basis verwendet werden
- oder als Prompt in ChatGPT eingefügt werden, damit daraus ein zusammenhängender Text für Word erstellt wird

Wichtig:

- Es sollen keine Fakten erfunden werden.
- Unsichere oder nicht umgesetzte Dinge sollen nicht ausgeschmückt werden.
- Probleme und Grenzen sollen ehrlich benannt werden.

---

## Prompt-Vorlage für ChatGPT

Kopiere den folgenden Block in ChatGPT:

```text
Schreibe mir auf Basis der folgenden Projektdaten ein zusammenhängendes Experience Paper auf Deutsch.

Wichtige Anforderungen an den Text:
- sachlich, ehrlich und reflektiert schreiben
- nicht marketinghaft
- keine Fakten erfinden
- Probleme und Grenzen offen benennen
- eher wie ein Hochschul-Reflexionsbericht als wie Werbetext
- Stil: gut lesbar, klar strukturiert, persönlich reflektiert, aber nicht umgangssprachlich
- wenn sinnvoll, mit Zwischenüberschriften arbeiten

Der Text soll insbesondere diese Punkte behandeln:
- Technologie-Auswahl
- Architektur und Umsetzung
- Einsatz von AI-Assisted Coding
- Produktivitätsgewinne
- Grenzen und Probleme
- persönliche Lernerkenntnisse

Zusätzlich soll der Text sichtbar machen:
- was das Ziel des Projekts war
- welche Anforderungen umgesetzt wurden
- welche AI-Funktionen tatsächlich integriert wurden
- warum die AI-Integration im Free-Tier nicht stabil genug für eine verlässliche Live-Demo war
- wie mit Fallbacks und Fehlermeldungen umgegangen wurde

Bitte schreibe einen vollständigen Fließtext, der für ein Experience Paper geeignet ist.

Hier sind die Fakten und Notizen, auf denen der Text basieren soll:

[HIER DEN INHALT AUS DEM ABSCHNITT "Projektgrundlage" EINFÜGEN]
```

---

## Projektgrundlage

### 1. Projektkontext

- Projektname: Smart Notes App
- Projekttyp: Hackathon-/Praxisprojekt
- Ziel: eine kleine, aber saubere Notiz-App mit Auth, geschützten Daten, Such- und Filterfunktionen und einer AI-Erweiterung für den Notiz-Flow
- Fokus: funktionierender MVP statt komplexer Produktarchitektur

### 2. Ursprüngliche technische Vorgaben

- Frontend: SvelteKit
- Backend-Service: Supabase
- Datenbank: PostgreSQL über Supabase
- Styling: Tailwind CSS
- AI: OpenRouter API
- Sprache im Code und in Kommentaren: Englisch
- README und Dokumentation: Deutsch

### 3. Ziel des Projekts

Die Anwendung sollte ein sauberes Grundgerüst für eine Smart Notes App liefern und anschließend schrittweise erweitert werden.  
Wichtig war dabei:

- klare Ordnerstruktur
- idiomatische Nutzung von SvelteKit
- serverseitige Logik für Auth und Datenzugriffe
- sinnvolle Absicherung über Supabase und Row Level Security
- eine kleine AI-Erweiterung, die das Projekt intelligenter macht, ohne die Kernfunktion zu gefährden

### 4. Umgesetzte Kernfunktionen

- Login und Registrierung mit E-Mail und Passwort über Supabase Auth
- geschützte Routen:
  - `/dashboard`
  - `/notes/new`
  - `/notes/[id]`
  - `/month`
  - `/search`
- Redirects für nicht eingeloggte Nutzer auf `/login`
- Dashboard mit den neuesten Notizen des eingeloggten Users
- Notizen erstellen
- Notizen bearbeiten
- Notizen löschen
- Monatsübersicht mit Filterung über `created_at`
- Suche nach:
  - Titel
  - Inhalt
  - Tags
  - Datumsbereich
- responsive UI für Desktop und Mobile
- on-demand Monatszusammenfassung in der Monatsansicht

### 5. Datenmodell

Es wurde bewusst ein kleines, klares Datenmodell umgesetzt:

- Tabelle: `notes`
- Felder:
  - `id`
  - `user_id`
  - `title`
  - `content`
  - `tags`
  - `created_at`
  - `updated_at`

Wichtige technische Punkte:

- `tags` werden als `text[]` gespeichert
- `updated_at` wird per Trigger gepflegt
- Row Level Security ist aktiviert
- Nutzer dürfen nur eigene Notizen lesen, anlegen, ändern und löschen

### 6. Architektur

Die Architektur ist für ein MVP bewusst einfach gehalten:

- SvelteKit-Routen strukturieren Seiten und Serverlogik
- Supabase wird sauber zwischen Browser und Server getrennt verwendet
- kritische Logik liegt serverseitig:
  - Auth-Weiterleitungen
  - Notiz-Erstellung
  - Notiz-Bearbeitung
  - Notiz-Löschen
  - AI-Aufruf
- wiederkehrende UI-Muster wurden über gemeinsame Komponenten und gemeinsame CSS-/Tailwind-Strukturen vereinheitlicht

Wichtige Bereiche im Projekt:

- `src/routes`
  - Seiten und serverseitige Route-Logik
- `src/lib/server`
  - serverseitige Helfer für Notizen und AI
- `src/lib/supabase`
  - Supabase-Konfiguration für Browser und Server

### 7. AI-Integration: fachliche Anforderung

Im Rahmen der AI-Integration sollte mindestens ein intelligentes Feature umgesetzt werden.

Tatsächlich umgesetzt wurden:

- automatische Titelgenerierung beim Erstellen einer Notiz, wenn kein Titel eingegeben wurde
- automatische Generierung von 3 bis 5 Tags auf Basis des Inhalts
- eine on-demand erzeugte Monatszusammenfassung auf `/month`, die serverseitig einen kurzen Fließtext über die Notizen des gewählten Monats erstellt

Nicht final umgesetzt bzw. wieder zurückgestellt wurden:

- AI-generiertes Symbolbild
- semantische Suche
- AI-Chat / RAG

### 8. Tatsächliches Verhalten der AI-Funktion

Beim Erstellen einer Notiz läuft serverseitig eine Funktion `generateTitleAndTags(content)`.

Geplantes Verhalten:

- Nutzer schreibt Inhalt
- Titel kann leer bleiben
- beim Speichern wird aus dem Inhalt automatisch ein Titel erzeugt
- zusätzlich werden Tags generiert
- wenn der Nutzer selbst einen Titel eingibt, wird dieser nicht überschrieben

Wichtige technische Eigenschaften:

- der OpenRouter-Aufruf läuft nur serverseitig
- der API-Key wird nicht im Browser genutzt
- AI-Fehler blockieren das Speichern nicht
- wenn AI fehlschlägt, wird mit lokalen Fallback-Werten gespeichert
- nach dem Speichern kann die Detailseite zusätzlich einen Fehlercode mit kurzer Erklärung anzeigen

Zusätzlich wurde in der Monatsansicht eine zweite, kleine AI-Funktion ergänzt:

- Der Nutzer wählt Monat und Jahr
- per Button kann eine Monatszusammenfassung erzeugt werden
- serverseitig werden nur die eigenen Notizen des gewählten Monats geladen
- daraus wird ein kurzer Fließtext erzeugt
- wenn OpenRouter fehlschlägt, wird stattdessen eine lokale Fallback-Zusammenfassung angezeigt
- die Monatszusammenfassung wird nicht in der Datenbank gespeichert, sondern nur on demand berechnet

### 9. Tatsächliche Probleme bei der AI-Integration

Die AI-Funktion war technisch integriert, aber im Free-Tier nicht stabil genug für eine verlässliche Live-Demo.

Beobachtete Fehlerbilder:

- mit `openrouter/free` kam teils zwar eine Antwort zurück, aber ohne nutzbaren `message.content`
- dadurch fiel die App auf lokale Fallbacks zurück
- mit `meta-llama/llama-3.3-70b-instruct:free` traten mehrfach `429`-Fehler auf
- ein längerer Timeout hat das Problem nicht gelöst
- dieselben externen Probleme betreffen grundsätzlich auch die Monatszusammenfassung, weil beide Funktionen auf derselben OpenRouter-Anbindung aufbauen

Spätere technische Versuche zur Verbesserung:

- strukturiertere OpenRouter-Requests
- Retry-Logik
- besseres Logging
- Status-Button in der UI zur Abfrage von Free-Tier-/Usage-Informationen
- UI-Hinweis mit Fehlercode und kurzer Erklärung nach fehlgeschlagener AI-Generierung
- Monatszusammenfassung mit demselben Muster aus serverseitigem Request, Fehlercode und lokalem Fallback

Weitere Probleme:

- ein zu strenger strukturierter Request führte zu `404`, weil für `openrouter/free` kein kompatibler Endpoint gefunden wurde
- ein weiterer Versuch mit deaktiviertem Reasoning führte zu `400`, weil ein gewählter Endpoint Reasoning verpflichtend verlangte
- die Statusanzeige zeigte Credits und Usage oft als `0`, obwohl `429`-Fehler auftraten
- daraus wurde klar, dass Credit-/Usage-Anzeigen und Free-Tier-/Provider-Rate-Limits nicht dasselbe sind

Nüchterne Schlussfolgerung:

- Die AI-Funktion ist technisch implementiert.
- Die kostenlose OpenRouter-Nutzung war aber nicht stabil genug für eine risikofreie Live-Demo.
- Der Fallback war deshalb ein wichtiger Teil der Robustheit der Anwendung.

### 10. UX- und UI-Arbeit

Die Anwendung wurde im Verlauf mehrmals leicht überarbeitet, damit sie sauberer und konsistenter wirkt:

- einheitlichere Karten
- konsistentere Buttons
- bessere Formularabstände
- responsiveres Layout
- klarere Navigation
- Empty States und Statushinweise

Das Ziel war kein ausgefallenes Design, sondern gute Nutzbarkeit für einen MVP.

### 11. Einsatz von AI-Assisted Coding

AI-Assisted Coding wurde während des Projekts aktiv genutzt.

Hilfreich war es vor allem bei:

- Projektgerüst und Struktur
- wiederkehrenden Formularen und Routen
- SQL und RLS-Grundlagen
- Dokumentation
- UI-Refactorings

Wichtige Reflexion dazu:

- AI war hilfreich als Beschleuniger und Strukturierungshilfe
- gute Ergebnisse entstanden vor allem bei klaren, konkreten Anforderungen
- AI-generierter Code musste trotzdem geprüft, vereinfacht und angepasst werden
- Type-Check und Build waren wichtig, um Fehler nach Änderungen sofort zu erkennen

### 12. Produktivitätsgewinne

- schneller Aufbau eines funktionierenden MVP aus einem leeren Projektordner
- rasches Anlegen mehrerer Seiten und Flows
- schnellere Iterationen zwischen Backend, UI und Dokumentation
- gute Unterstützung bei Boilerplate-nahen Aufgaben

Aber:

- AI hat nicht automatisch die schwierigsten Probleme gelöst
- gerade an den Rändern, also bei Provider-Verhalten, Fehlerfällen und UX, war weiterhin manuelle Bewertung nötig

### 13. Grenzen und bekannte Einschränkungen

- keine automatisierten Tests
- einfache Suche statt Full-Text Search
- AI für Titel und Tags nur im Erstellungsflow, nicht beim Bearbeiten
- Monatszusammenfassungen werden nicht persistent gespeichert
- Datenbanktypen noch nicht vollständig direkt aus Supabase generiert
- kein Passwort-Reset-Flow
- Deployment noch nicht final auf eine konkrete Zielplattform angepasst
- zusätzliche AI-Features wie Symbolbild, semantische Suche oder AI-Chat wurden zugunsten von Stabilität vorerst zurückgestellt

### 14. Persönliche Lernerkenntnisse

- Eine kleine und klare Datenstruktur erleichtert das gesamte Projekt deutlich.
- Die Trennung von Client- und Serverlogik ist früh wichtig.
- RLS in Supabase ist für echte Datentrennung sehr wertvoll.
- AI ist stark für Geschwindigkeit und Struktur, aber deutlich schwächer bei Stabilität, Randfällen und externen Integrationen.
- Externe AI-Dienste bringen operative Unsicherheiten mit, die direkt die UX beeinflussen können.
- Für ein Praxisprojekt ist ein nachvollziehbarer, sauberer MVP oft wertvoller als zu viele halb stabile Zusatzfeatures.

---

## Optional: kürzere Prompt-Version

Falls du nicht das ganze Dokument in ChatGPT einfügen willst, kannst du stattdessen diesen kompakten Prompt nutzen:

```text
Schreibe mir auf Deutsch ein ehrliches, reflektiertes Experience Paper über mein Praxisprojekt "Smart Notes App".

Rahmen:
- SvelteKit, Supabase, PostgreSQL, Tailwind CSS, OpenRouter
- Notiz-App mit Login, Dashboard, CRUD, Monatsübersicht, Suche
- AI-Funktionen: automatische Generierung von Titel und Tags beim Erstellen einer Notiz sowie eine on-demand Monatszusammenfassung

Wichtig:
- keine Fakten erfinden
- sachlich und nachvollziehbar schreiben
- Probleme offen benennen
- Fokus auf Technologie-Auswahl, Architektur, AI-Assisted Coding, Produktivitätsgewinne, Grenzen/Probleme und persönliche Lernerkenntnisse

Wichtige Fakten:
- Auth und Datenzugriffe laufen serverseitig sauber über SvelteKit und Supabase
- Daten sind über Row Level Security abgesichert
- AI-Aufruf läuft nur serverseitig
- bei AI-Fehlern wird die Notiz trotzdem gespeichert
- kostenlose OpenRouter-Modelle waren in der Praxis instabil:
  - `openrouter/free` lieferte teils keinen brauchbaren Inhalt
  - feste `:free`-Modelle führten teils zu `429`
  - strengere strukturierte Requests führten teils zu `404`
  - Reasoning-Einstellungen führten teils zu `400`
- nach fehlgeschlagener AI-Generierung zeigt die App in der Detailansicht beziehungsweise in der Monatsansicht einen Fehlercode mit kurzer Erklärung
- daraus folgt: AI technisch integriert, aber im Free-Tier nicht verlässlich genug für eine risikofreie Live-Demo

Bitte schreibe daraus einen zusammenhängenden Hochschul-Reflexionstext in gutem Deutsch.
```
