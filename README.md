# Smart Notes App

## Projektüberblick

Dieses Repository enthält eine lauffähige Smart-Notes-Anwendung als Hackathon- bzw. Praxisprojekt.  
Die App deckt einen klaren MVP-Umfang ab:

- Benutzer können sich per Supabase Auth registrieren und anmelden
- Benutzer können eigene Notizen erstellen, bearbeiten, löschen und anzeigen
- Notizen können über Monat, Freitext, Tags und Datumsbereich gefiltert werden
- Beim Erstellen einer Notiz können Titel und Tags serverseitig automatisch unterstützt werden
- In der Monatsübersicht kann zusätzlich on demand eine serverseitige Monatszusammenfassung erzeugt werden

Der Fokus liegt auf einem nachvollziehbaren, lokal startbaren Projekt mit sauberer SvelteKit-Struktur, serverseitigen Actions und einer einfachen, aber abgesicherten Supabase-Integration.

## Tech Stack

- Frontend: SvelteKit
- Sprache im Code: TypeScript
- Styling: Tailwind CSS v4
- Authentifizierung: Supabase Auth
- Datenbank: PostgreSQL über Supabase
- AI-Anbindung: OpenRouter API
- Laufzeit: Node.js

## Features

- Login und Registrierung mit E-Mail und Passwort
- Geschützte Bereiche mit Redirect auf `/login`
- Dashboard mit den neuesten Notizen des eingeloggten Users
- Notiz erstellen
- Notiz bearbeiten
- Notiz löschen
- Monatsübersicht nach `created_at`
- Suche nach Titel, Inhalt, Tags und Datumsbereich
- Serverseitige AI-Unterstützung für Titel und Tags beim Erstellen
- Optionale serverseitige Monatszusammenfassung auf `/month`
- Serverseitiger Status-Button für OpenRouter-Quota/Usage auf `/notes/new`
- Fehlermeldung mit AI-Fehlercode und kurzer Erklärung nach fehlgeschlagener Generierung
- Responsive UI für mobile und Desktop-Nutzung

## MVP-Funktionen

Die aktuelle MVP-Version umfasst folgende Kernfunktionen:

1. Authentifizierung über Supabase
2. CRUD für Notizen
3. Schutz eigener Daten über Row Level Security
4. Dashboard mit Übersicht der neuesten Notizen
5. Monatsfilter für Notizen
6. Einfache Suche mit robusten Datenbank- und Serverfiltern
7. AI-unterstütztes Erstellen von Titeln und Tags
8. optionale Monatszusammenfassung für die aktuelle Auswahl auf `/month`

## AI-Erweiterung

Die AI-Erweiterung deckt aktuell zwei kleine, klar getrennte Anwendungsfälle ab.

Aktuelles Verhalten:

- Der Nutzer schreibt den Inhalt der Notiz
- Ein Titel ist optional
- Beim Speichern wird serverseitig `generateTitleAndTags(content)` aufgerufen
- Wenn kein Titel eingegeben wurde, wird ein Titel erzeugt
- Zusätzlich werden 3 bis 5 Tags generiert
- Manuell eingegebene Tags bleiben erhalten und werden mit generierten Tags zusammengeführt
- In der Monatsübersicht kann für den gewählten Monat zusätzlich ein kurzer Fließtext erzeugt werden, der die Kernthemen der dort enthaltenen Notizen zusammenfasst

Wichtige technische Punkte:

- Der API-Aufruf an OpenRouter erfolgt nur serverseitig
- Der API-Key wird nicht im Browser verwendet
- Wenn OpenRouter nicht konfiguriert ist oder die Antwort nicht brauchbar ist, verwendet die App lokale Fallback-Werte
- Das Speichern einer Notiz wird durch AI-Fehler nicht blockiert
- Die Monatszusammenfassung wird on demand erzeugt, nicht in der Datenbank gespeichert und fällt bei Problemen auf eine lokale Kurzfassung zurück
- Auf `/notes/new` gibt es einen serverseitig abgesicherten Status-Button, um Free-Tier, Credits und Usage des aktuellen OpenRouter-Keys einzusehen
- Nach dem Erstellen einer Notiz zeigt die Detailseite bei AI-Problemen den Fehlercode und eine kurze Erklärung an
- Auf `/month` wird bei einer fehlgeschlagenen Generierung ebenfalls ein Fehlercode mit kurzer Erklärung angezeigt

Praktische Beobachtung im aktuellen Projektstand:

- `openrouter/free` lieferte teilweise Antworten ohne nutzbaren `message.content`, obwohl der Request technisch erfolgreich war
- feste `:free`-Modelle lieferten teilweise `429`-Fehler durch Rate Limits auf Free-Tier- oder Provider-Ebene
- strukturiertere OpenRouter-Requests führten teilweise zu `404`, weil für `openrouter/free` kein kompatibler Endpoint gefunden wurde
- ein weiterer Versuch mit deaktiviertem Reasoning führte teilweise zu `400`, weil gewählte Free-Endpoints Reasoning verpflichtend verlangten
- dieselben Einschränkungen betreffen nicht nur Titel/Tags, sondern auch die neue Monatszusammenfassung
- deshalb ist die AI-Erweiterung funktional integriert, aber im kostenlosen Betrieb nicht durchgehend zuverlässig reproduzierbar

## Voraussetzungen

Für den lokalen Start werden folgende Dinge benötigt:

- Node.js ab Version 20
- npm
- ein Supabase-Projekt
- optional: ein OpenRouter API-Key für die AI-Funktion

Empfohlen:

- aktuelle Node-20-Version
- Zugriff auf den Supabase SQL Editor

## Setup-Schritte

### 1. Repository installieren

```sh
npm install
```

### 2. Umgebungsdatei anlegen

Im Projekt liegt eine `.env.example`.  
Kopiere sie nach `.env`.

Beispiel:

```sh
cp .env.example .env
```

Unter Windows alternativ einfach die Datei im Explorer kopieren.

### 3. Supabase-Werte eintragen

Trage in `.env` mindestens diese Werte ein:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Optional zusätzlich:

- `OPENROUTER_API_KEY`
- `OPENROUTER_BASE_URL`
- `OPENROUTER_MODEL`
- `OPENROUTER_TIMEOUT_MS`

Hinweis:

- Für die AI-Demo ist `OPENROUTER_API_KEY` sinnvoll, aber nicht zwingend. Ohne OpenRouter verwendet die App lokale Fallback-Werte für Titel und Tags.
- Für eine verlässliche Vorführung sollte nicht mit kostenlosen OpenRouter-Modellen geplant werden. Entweder müssen Credits vorhanden sein oder die Fallback-Logik wird offen als Teil des Projekts erklärt.

### 4. Datenbankstruktur in Supabase anlegen

Führe die SQL aus der Datei

- `supabase/migrations/20260327170000_create_notes.sql`

im Supabase SQL Editor aus.

Damit werden erzeugt:

- Tabelle `public.notes`
- Trigger für `updated_at`
- Indizes für Nutzer- und Tag-Abfragen
- Row Level Security Policies für eigene Notizen

### 5. Entwicklungsserver starten

```sh
npm run dev
```

Standardmäßig läuft die App danach unter:

- `http://localhost:5173`

### 6. Optional: Projektzustand prüfen

```sh
npm run check
npm run build
```

## Benötigte Environment Variables

Die folgenden Variablen sind in `.env.example` vorbereitet.

### Allgemein

- `PUBLIC_APP_NAME`  
  Zweck: Anzeigename der Anwendung
- `PUBLIC_APP_URL`  
  Zweck: Basis-URL der lokalen oder späteren Deployment-Instanz

### Supabase

- `PUBLIC_SUPABASE_URL`  
  Zweck: URL des Supabase-Projekts
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY`  
  Zweck: öffentlicher Key für Browser und SSR-Setup
- `PUBLIC_SUPABASE_ANON_KEY`  
  Zweck: Legacy-Fallback, aktuell nicht bevorzugt

### OpenRouter

- `OPENROUTER_API_KEY`  
  Zweck: serverseitiger API-Key für AI-Aufrufe; ohne diesen Wert nutzt die App Fallback-Logik statt OpenRouter
- `OPENROUTER_BASE_URL`  
  Zweck: Basis-URL der OpenRouter API
- `OPENROUTER_MODEL`  
  Zweck: Modellkennung für Titel- und Tag-Generierung
- `OPENROUTER_TIMEOUT_MS`  
  Zweck: optionaler Timeout für OpenRouter-Requests in Millisekunden; längere Werte helfen nur bei langsamen Antworten, nicht bei Rate Limits oder unbrauchbaren Modellantworten
- `OPENROUTER_STATUS_ALLOWED_EMAILS`  
  Zweck: optionale kommagetrennte Allowlist für den OpenRouter-Status-Endpoint außerhalb der lokalen Entwicklung

## Startbefehle

### Entwicklungsserver

```sh
npm run dev
```

### Type-Check

```sh
npm run check
```

### Produktionsbuild

```sh
npm run build
```

### Lokale Vorschau des Builds

```sh
npm run preview
```

## Supabase-Hinweise

### Auth

- Die App verwendet Supabase SSR für Auth und Session-Verwaltung
- Geschützte Routen werden serverseitig abgesichert
- Nicht eingeloggte Nutzer werden auf `/login` umgeleitet

### Datenbank

- Die zentrale Tabelle ist `public.notes`
- Jede Notiz gehört genau zu einem User über `user_id`
- `tags` werden als `text[]` gespeichert
- `created_at` und `updated_at` werden automatisch gesetzt

### Sicherheit

- Row Level Security ist aktiviert
- Nutzer dürfen nur eigene Notizen lesen, anlegen, ändern und löschen
- Die App filtert serverseitig zusätzlich nach `user_id`

### Lokaler Start mit Supabase

Für einen funktionierenden lokalen Start braucht die App kein lokales Supabase-Docker-Setup.  
Ein normales gehostetes Supabase-Projekt reicht aus, solange:

- die Umgebungsvariablen gesetzt sind
- die SQL für die Tabelle `notes` ausgeführt wurde

## Kurze Beschreibung der Architektur

Die Anwendung folgt einer einfachen, für SvelteKit typischen Trennung:

### `src/routes`

Hier liegen die Seiten und Serverlogik pro Route.

Beispiele:

- `src/routes/login` für Auth-Formulare und Actions
- `src/routes/dashboard` für die Übersicht
- `src/routes/notes/new` für das Erstellen
- `src/routes/notes/[id]` für Bearbeiten und Löschen
- `src/routes/month` für Monatsfilter
- `src/routes/month` für Monatsfilter und on-demand Monatszusammenfassung
- `src/routes/search` für Suchfilter

### `src/lib/server`

Hier liegt serverseitige Logik, die nicht in den Browser gelangen soll.

Wichtige Dateien:

- `src/lib/server/notes.ts`  
  gemeinsame Hilfsfunktionen für Notiz-Formulare und Notizdaten
- `src/lib/server/ai.ts`  
  OpenRouter-Anbindung, Retry-/Kompatibilitätslogik und Fallback-Logik für Titel, Tags und Monatszusammenfassungen

### `src/lib/supabase`

Hier liegt die gemeinsame Supabase-Konfiguration für Browser und Server.

- Browser-Client getrennt von serverseitiger Nutzung
- Konfiguration über Environment Variables
- SSR- und Request-Client-Helfer in `src/lib/supabase/server.ts`

### Datenfluss

Der typische Ablauf beim Erstellen einer Notiz ist:

1. Formular auf `/notes/new`
2. POST an eine serverseitige SvelteKit Action
3. Validierung auf dem Server
4. optionaler AI-Aufruf auf dem Server
5. Speichern in Supabase
6. Redirect auf die Detailseite der neuen Notiz
7. bei AI-Problemen Anzeige eines Fehlercodes mit kurzer Erklärung

Für die Monatszusammenfassung ist der Ablauf ähnlich:

1. Filterauswahl auf `/month`
2. Klick auf `Generate summary`
3. serverseitige Action lädt nur die Notizen des aktuellen Users für den gewählten Monat
4. optionaler AI-Aufruf auf dem Server
5. Anzeige der erzeugten Zusammenfassung oder eines lokalen Fallbacks mit Fehlerhinweis

## Bekannte Einschränkungen

- Es gibt aktuell keine automatisierten Tests
- `src/lib/types/database.ts` ist noch kein vollständig generierter Supabase-Type-Export
- Die Suche verwendet bewusst einfache Filter statt PostgreSQL Full-Text Search
- Die AI-Unterstützung ist aktuell nur in den Erstellungsflow integriert, nicht in das spätere Bearbeiten
- Die Monatszusammenfassung wird nicht gespeichert, sondern bei Bedarf neu erzeugt
- Wenn OpenRouter nicht verfügbar ist, wird auf lokale Fallback-Werte gewechselt
- Bei kostenlosen OpenRouter-Modellen wurden im Projekt mehrere konkrete Fehlerbilder beobachtet:
  - `openrouter/free` lieferte teils keine brauchbare Antwort für den JSON-Flow
  - feste `:free`-Modelle liefen teils in `429`-Rate-Limits
  - strengere strukturierte Requests führten teils zu `404`
  - Reasoning-Einstellungen führten teils zu `400`
- Dadurch ist die AI-Integration technisch vorhanden, aber im Free-Tier nicht verlässlich genug für eine risikofreie Live-Demo
- Es gibt noch keinen dedizierten Passwort-Reset-Flow
- Das Projekt nutzt aktuell `@sveltejs/adapter-auto`; für ein echtes Deployment muss später ein passender Adapter gewählt werden

## Sinnvolle Reihenfolge für einen lokalen Start

Wenn ein Dozent das Projekt lokal starten möchte, ist diese Reihenfolge sinnvoll:

1. `npm install`
2. `.env.example` nach `.env` kopieren
3. Supabase-URL und Publishable Key eintragen
4. SQL aus `supabase/migrations/20260327170000_create_notes.sql` in Supabase ausführen
5. optional OpenRouter API-Key eintragen
6. `npm run dev`
7. im Browser einen Account registrieren oder anmelden

Damit ist die Anwendung lokal testbar.
