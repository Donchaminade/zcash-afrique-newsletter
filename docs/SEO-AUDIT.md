# Audit SEO — Zcash Afrique Newsletters

## Pages publiques

- `/` expose un `h1` unique, une description de mission et les liens communautaires.
- `lang="fr"` est défini sur `<html>`.
- Title, description et OpenGraph sont renseignés dans le layout racine.
- `sitemap.xml` liste la page d'accueil.
- `robots.txt` autorise `/` et bloque `/dashboard`, `/campaigns`, `/contacts`, `/segments`, `/media`, `/settings`, `/users`, `/logs`, `/api`, `/unsubscribe` et `/login`.

## Accessibilité

- Navigation principale et mobile avec `aria-label`.
- Boutons d'icônes (menu, déconnexion) avec `aria-label`.
- Images de médias avec attribut `alt`.
- Structure sémantique : `header`, `nav`, `main`, `h1`/`h2`.

## Points d'attention

- Les routes privées ne doivent pas être indexées : c'est le cas via `robots.txt`.
- En production, définir `APP_URL` pour des URL canoniques HTTPS dans le sitemap et les emails.
- Les pages de connexion et de désinscription restent hors index.

## PWA (refonte Zcash)

- `/manifest.webmanifest`, `/sw.js`, `/offline.html`, `/icons/*` et `/logo-zcash-afrique.*` sont publics et ne figurent pas dans les règles `disallow` de `robots.txt`.
- Le manifeste déclare `start_url: /dashboard` (route privée, déjà exclue de l'indexation) ; cela n'affecte pas l'indexation de la page d'accueil.
- Icônes : favicon PNG 32, icônes 192/512, maskable 512 et apple-touch-icon 180, toutes aux couleurs Zcash (`#F4B728` / `#111214`).
- `theme-color` `#111214` et métadonnées Apple Web App (`Zcash Mail`) déclarées dans le layout racine.
