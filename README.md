# 0xwilson.github.io

Blog perso de Wilson — bilingue FR / EN, thème maison dans le style PaperMod (Hugo), Jekyll natif GitHub Pages (zéro CI).

> « Cybersécurité, psychologie, finance, IA, et tout ce qui me passe par la tête. »

## Structure

```
_config.yml          config du site (titre, url, permalink, description)
_data/i18n.yml       toutes les chaînes d'interface FR + EN
_data/categories.yml la liste ordonnée des catégories (id + libellés fr/en)
_layouts/            default, home (liste + filtres), post, page, categories
_includes/           head, header (nav + switch langue + theme + hamburger), footer, date, readingtime
assets/css/style.css thème (variables CSS light/dark, responsive)
assets/js/blog.js    theme toggle, menu mobile, filtre par catégorie, barre de lecture
assets/img/          visuels des articles (gifs/png)
assets/img/og/       images Open Graph 1200x630 (1 par article FR/EN + accueil)
assets/favicon.svg   icone SVG (prompt ">_" orange sur fond sombre)
favicon.ico          icone multi-tailles à la racine (16/32/48)
site.webmanifest     manifest PWA (icones 192/512, theme sombre)
assets/img/apple-touch-icon.png, favicon-32.png, icon-192.png, icon-512.png
index.html           accueil FR   -> /            (filtre : /?cat=web)
en/index.html        accueil EN   -> /en/         (filtre : /en/?cat=web)
categories.html      catégories FR -> /categories/
en/categories.html   catégories EN -> /en/categories/
themes.html          ancienne URL /themes/ -> redirige vers /categories/
about.md             à propos FR  -> /about/
en/about.md          à propos EN  -> /en/about/
404.html             page 404
_posts/              les articles (FR et EN)
```

## Catégories et tags

Chaque article a **une seule catégorie principale** (`category:` dans le front matter) et des **tags** libres (mots-clés affichés sous le titre, non filtrants).

- La catégorie doit être un des `id` définis dans `_data/categories.yml` : `web`, `bug-bounty`, `science`.
- Pour créer une catégorie : ajouter dans `_data/categories.yml` :

```yaml
- id: crypto
  fr: "Crypto"
  en: "Crypto"
```

- L'ordre de la liste est celui des filtres de l'accueil et des blocs de la page Catégories.
- Un article dont la catégorie n'est pas dans la liste reste visible dans « Tous » mais n'a pas de filtre dédié.

## Publier un article (paire FR + EN)

Le fichier FR va dans `_posts/` :

```markdown
---
title: "Titre français"
description: "Une phrase de résumé affichée sur l'accueil (optionnel)."
lang: fr
ref: mon-slug
category: web
date: 2026-12-20 10:00:00 +0100
tags: [ssrf, psychologie]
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
category: web
permalink: /en/posts/mon-slug/
date: 2026-12-20 10:00:00 +0100
tags: [ssrf, psychology]
---

Content in markdown.
```

Règles :

- `ref` identique sur les deux versions : c'est ce qui relie l'article FR à sa traduction (le bouton EN/FR en haut pointe vers la bonne page).
- `category` : un seul id de `_data/categories.yml`.
- `tags` : libres, simples (sans espace ni accent), pour l'affichage.
- URL FR : `/posts/<slug-du-fichier>/`. URL EN : celle du `permalink` — `permalink: /en/posts/<même-slug>/`.
- `lang` vaut `fr` ou `en`, et l'article n'apparaît que sur l'accueil de sa langue.
- Pas besoin de `layout:` : les posts prennent `post` par défaut (`_config.yml`).
- Le nom de fichier suit `AAAA-MM-JJ-slug.md`. La date dans le front matter fixe l'ordre d'affichage.
- L'article précédent / suivant est calculé automatiquement dans la même langue.

## Fonctionnalités du thème

- Accueil : **filtre par catégorie** (chips avec compteurs, JS côté client, l'état est dans l'URL `?cat=web`, donc partageable). La catégorie affichée sous chaque titre est cliquable et renvoie vers l'accueil pré-filtré.
- Accueil : **carte « Dernier article »** en tête (l'article le plus récent, visible seulement sur « Tous » et page 1), puis la liste des articles **paginée côté client** (`PER_PAGE = 3` dans `assets/js/blog.js`), avec boutons Précédent / Suivant, indicateur `Page 1 / 2` et paramètres d'URL `?cat=web&page=2`. L'article vedette est retiré de la liste pour éviter le doublon.
- Les cartes de l'accueil n'affichent pas la date de publication (seule la page article la montre) : catégorie, temps de lecture et tags.
- Page **Catégories** (`/categories/`, `/en/categories/`) : tous les articles rangés par catégorie, générée automatiquement à partir de `site.posts`.
- **Menu responsive** : liens classiques sur desktop, bouton hamburger + panneau déroulant sous 720px.
- Mode sombre mémorisé (`localStorage`), suit `prefers-color-scheme` par défaut.
- **Barre de progression de lecture** en haut des articles.
- **Navigation précédent / suivant** en bas d'article, dans la langue de l'article.
- Footer : GitHub, HackerOne, RSS.
- Page 404 perso.
- Switch de langue dans le header : traduction si `ref` correspond, sinon accueil de l'autre langue.
- **Métadonnées** : `jekyll-seo-tag` + `theme-color` clair/sombre, `color-scheme`, `hreflang` fr/en (d'après `ref`), `og:locale:alternate`, icônes complètes (ico + svg + png + apple-touch + manifest).
- **Images Open Graph 1200x630** dans `assets/img/og/`, une par article FR et EN (`<ref>.png`, `<ref>-en.png`) plus `home.png` / `home-en.png`. Elles sont référencées par `image:` dans le front matter des posts et des pages (générées au script, à refaire si un titre change).

## Local

Pas de Ruby/Jekyll installé sur la machine : on travaille en poussant, GitHub Pages rebuild en ~1 min.

```bash
git add -A && git commit -m "post: ..." && git push
```

## Notes

- Pour changer le titre du site, l'url ou la description par défaut : `_config.yml` (`title`, `url`, `description`).
- Pour changer la tagline et tous les textes d'interface : `_data/i18n.yml`.
- Le compteur singulier/pluriel de la page Catégories est géré dans `_layouts/categories.html`.
