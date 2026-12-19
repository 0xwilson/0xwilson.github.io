# 0xwilson.github.io

Blog perso de Wilson — bilingue FR / EN, thème maison dans le style PaperMod (Hugo), Jekyll natif GitHub Pages (zéro CI).

> « Cybersécurité, psychologie, finance, IA, et tout ce qui me passe par la tête. »

## Structure

```
_config.yml          config du site (titre, url, permalink, description)
_data/i18n.yml       toutes les chaînes d'interface FR + EN
_layouts/            default (shell), home (liste + filtres), post, page, themes
_includes/           head, header (nav + switch langue + theme + hamburger), footer, date, readingtime
assets/css/style.css thème (variables CSS light/dark, responsive)
assets/js/blog.js    theme toggle, menu mobile, filtre par thème, barre de lecture
assets/img/          visuels des articles (gifs/png)
assets/favicon.svg
index.html           accueil FR   -> /            (filtre : /?tag=web)
en/index.html        accueil EN   -> /en/         (filtre : /en/?tag=web)
themes.html          thèmes FR    -> /themes/
en/themes.html       thèmes EN    -> /en/themes/
about.md             à propos FR  -> /about/
en/about.md          à propos EN  -> /en/about/
404.html             page 404
_posts/              les articles (FR et EN)
```

## Publier un article (paire FR + EN)

Le fichier FR va dans `_posts/` :

```markdown
---
title: "Titre français"
description: "Une phrase de résumé affichée sur l'accueil (optionnel)."
lang: fr
ref: mon-slug
date: 2026-12-20 10:00:00 +0100
tags: [web, ssrf]
---

Le contenu en markdown.
```

La version EN va aussi dans `_posts/`, avec **le même `ref`** et un permalink explicite :

```markdown
---
title: "English title"
description: "One-line summary for the post list (optional)."
lang: en
ref: mon-slug
permalink: /en/posts/mon-slug/
date: 2026-12-20 10:00:00 +0100
tags: [web, ssrf]
---

Content in markdown.
```

Règles :

- `ref` identique sur les deux versions : c'est ce qui relie l'article FR à sa traduction (le bouton EN/FR en haut pointe vers la bonne page).
- URL FR : `/posts/<slug-du-fichier>/`. URL EN : celle du `permalink` — `permalink: /en/posts/<même-slug>/`.
- `lang` vaut `fr` ou `en`, et l'article n'apparaît que sur l'accueil de sa langue.
- Les `tags` alimentent les filtres de l'accueil, la page Thèmes et les liens cliquables sous le titre des articles. Utilise des tags simples (sans espace ni accent), réutilise-les d'un article à l'autre.
- Pas besoin de `layout:` : les posts prennent `post` par défaut (`_config.yml`).
- Le nom de fichier suit `AAAA-MM-JJ-slug.md`. La date dans le front matter fixe l'ordre d'affichage.
- L'article précédent / suivant est calculé automatiquement dans la même langue.

## Fonctionnalités du thème

- Accueil : **filtre par thème** (chips avec compteurs, JS côté client, l'état est dans l'URL `?tag=xxx`, donc partageable). Cliquer un tag sous un article renvoie vers l'accueil pré-filtré.
- Page **Thèmes** (`/themes/`, `/en/themes/`) : tous les articles rangés par tag, générée automatiquement à partir de `site.posts`.
- **Menu responsive** : liens classiques sur desktop, bouton hamburger + panneau déroulant sous 720px.
- Mode sombre mémorisé (`localStorage`), suit `prefers-color-scheme` par défaut.
- **Barre de progression de lecture** en haut des articles.
- **Navigation précédent / suivant** en bas d'article, dans la langue de l'article.
- Footer : GitHub, HackerOne, RSS.
- Page 404 perso.
- Switch de langue dans le header : traduction si `ref` correspond, sinon accueil de l'autre langue.

## Local

Pas de Ruby/Jekyll installé sur la machine : on travaille en poussant, GitHub Pages rebuild en ~1 min.

```bash
git add -A && git commit -m "post: ..." && git push
```

## Notes

- Pour changer le titre du site, l'url ou la description par défaut : `_config.yml` (`title`, `url`, `description`).
- Pour changer la tagline et tous les textes d'interface : `_data/i18n.yml`.
- Les compteurs de la page Thèmes et le singulier/pluriel sont gérés dans `_layouts/themes.html`.
