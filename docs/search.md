# Suchlogik

Die Suche ist bewusst einfach und robust aufgebaut.

## Aktuelles Verhalten

- Es werden immer nur Notizen des aktuell eingeloggten Users berücksichtigt.
- Die Datenbank filtert zuerst auf `user_id` und optional auf den Datumsbereich über `created_at`.
- Danach werden die bereits eingegrenzten Ergebnisse serverseitig weiter gefiltert.
- `Freitext` durchsucht Titel, Inhalt und Tags.
- `Tag` filtert zusätzlich gezielt nach Tags.
- Die Ergebnisse bleiben nach `created_at` absteigend sortiert.

## Warum so umgesetzt?

- Für das Hackathon-Grundgerüst ist diese Lösung leicht verständlich und stabil.
- Die Filterlogik ist ohne zusätzliche Suchbibliotheken sofort einsetzbar.
- Später kann die Suche bei Bedarf auf PostgreSQL Full-Text Search oder eine AI-gestützte Suche erweitert werden, ohne die Route komplett neu zu denken.

## Hinweise

- Der Datumsbereich arbeitet aktuell auf Basis von `created_at`.
- Die Tag-Suche ist bewusst tolerant und vergleicht nicht case-sensitiv.
- In der Ergebnisliste wird ein gekürzter Ausschnitt angezeigt, die eigentliche Suche arbeitet aber auf dem vollständigen Notizinhalt.
