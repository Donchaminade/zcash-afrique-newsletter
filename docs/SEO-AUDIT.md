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
