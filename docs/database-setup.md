# Datenbank-Setup

## Zweck

Die Smart Notes App verwendet eine zentrale Tabelle `notes` im Schema `public`.
Jede Notiz gehört genau zu einem Benutzer aus `auth.users`.

## SQL ausführen

Die vollständige SQL liegt in:

- `supabase/migrations/20260327170000_create_notes.sql`

Du kannst den Inhalt direkt im Supabase SQL Editor ausführen oder später als Migration verwenden.

## Tabellenstruktur

### `public.notes`

- `id`: UUID als Primärschlüssel, wird automatisch mit `gen_random_uuid()` erzeugt
- `user_id`: verweist auf `auth.users.id`, wird standardmäßig mit `auth.uid()` befüllt
- `title`: Titel der Notiz, Default ist `Untitled note`
- `content`: Inhalt der Notiz, Default ist leerer Text
- `tags`: Schlagwörter als `text[]`, Default ist ein leeres Array
- `created_at`: Zeitstempel für die Erstellung
- `updated_at`: Zeitstempel für die letzte Änderung

## Automatisches `updated_at`

Eine Trigger-Funktion `public.set_updated_at()` setzt `updated_at` bei jedem Update automatisch neu.
Dadurch muss der Zeitstempel nicht im Anwendungscode manuell gepflegt werden.

## Row Level Security

RLS ist für `public.notes` aktiviert.

Es gibt vier Policies:

- Benutzer dürfen nur ihre eigenen Notizen lesen
- Benutzer dürfen nur eigene Notizen erstellen
- Benutzer dürfen nur eigene Notizen aktualisieren
- Benutzer dürfen nur eigene Notizen löschen

Die Zuordnung erfolgt immer über `auth.uid() = user_id`.

## Hinweise

- Die SQL ist absichtlich minimal und direkt für den Start nutzbar.
- Für spätere Suche auf Tags ist bereits ein GIN-Index auf `tags` enthalten.
- Die TypeScript-Datei `src/lib/types/database.ts` wurde passend zum aktuellen Schema aktualisiert.
