# 0xwilson.github.io

Blog perso cybersécurité — bilingue FR / EN, thème maison dans le style PaperMod (Hugo), Jekyll natif GitHub Pages (zéro CI).

## Structure

```
_config.yml          config du site (titre, url, permalink)
_data/i18n.yml       toutes les chaînes d'interface FR + EN
_layouts/            default (shell), home (liste), post, page
_includes/           head, header (nav + switch langue + theme), footer, date, readingtime
assets/css/style.css thème (variables CSS light/dark)
assets/favicon.svg
index.html           accueil FR  -> /
en/index.html        accueil EN  -> /en/
about.md             à propos FR -> /about/
en/about.md          à propos EN -> /en/about/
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
- Pas besoin de `layout:` : les posts prennent `post` par défaut (`_config.yml`).
- Pas de version EN encore ? Ne mets pas `ref`, le bouton EN emmènera simplement sur `/en/`.
- Le nom de fichier suit `AAAA-MM-JJ-slug.md`. La date dans le front matter fixe l'ordre d'affichage.

## Local

Pas de Ruby/Jekyll installé sur la machine : on travaille en poussant, GitHub Pages rebuild en ~1 min.

```bash
git add -A && git commit -m "post: ..." && git push
```

## Notes

- Le switch de thème (sombre/clair) est mémorisé dans `localStorage`, suit `prefers-color-scheme` par défaut.
- Le lien « EN/FR » se trouve dans `_includes/header.html`, logique : traduction si `ref` correspond, sinon accueil de l'autre langue.
- Pour changer le titre du site ou le nom de domaine : `_config.yml` (`title`, `url`).
- `blog/` n'est pas utilisé — dossier vide à ignorer/supprimer.
