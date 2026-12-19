---
title: "Tout est une expression : la beauté du JS dans les XSS"
description: "Oublie DOM, reflected, stored : ici on parle payloads. Des fonctions qu'on appelle de dix façons, des chaînes qui sortent de nulle part, et une payload de 2021 qui a eu raison d'un WAF de CloudFront."
lang: fr
ref: xss-exotique
image: /assets/img/og/xss-exotique.png
category: web
date: 2026-12-19 20:00:00 +0100
tags: [xss, js, psychologie]
---

Quand on parle de JavaScript, les gens soupirent. Les types chelous, `NaN`, `[object Object]`, les égalités à trois barres et les semi-colons qu'on oublie. Le langage préféré de ceux qui n'aiment pas les langages.

Moi je trouve que c'est le plus beau terrain de jeu du web pour qui aime les payloads XSS. Pas parce qu'il serait « sale ». Parce qu'il ne dit jamais non. Tu peux appeler une fonction de dix façons différentes, fabriquer une chaîne sans jamais écrire une lettre, faire passer `alert` en contrebande sous forme de code Unicode, et le moteur exécutera tout ça sans broncher, avec le sourire.

Ici, on ne parle pas DOM, reflected ou stored. On parle payload. Et que de payload.

## 1. Tout est une expression : `(alert)(123)`

En JavaScript, une fonction n'est pas une cérémonie, c'est une valeur. Comme `3` ou « coucou ». Et tout ce qui vaut une fonction peut être appelé, même entouré de parenthèses.

```js
alert(123)        // la forme que tout le monde connaît
(alert)(123)      // la même, avec des parenthèses autour
(0, alert)(123)   // opérateur virgule : il évalue et renvoie alert
[alert][0](123)   // une fonction rangée dans un tableau
alert?.(123)      // appel optionnel, avec le ?.
```

Toutes ces lignes appellent la même fonction et affichent `123`.

Pourquoi c'est joli ? Parce qu'un filtre paresseux cherche `alert(` dans la chaîne. Dans `(alert)(123)`, il n'y a plus `alert(` : il y a `alert)` d'un côté, `(123)` de l'autre. Le filtre passe à côté, le navigateur ne voit rien de bizarre et exécute.

![Cinq façons d'appeler la même fonction]({{ '/assets/img/xss-formes.gif' | relative_url }})

Et comme un appel accepte n'importe quelle expression en argument, tu peux mettre ce que tu veux dans les parenthèses : un nombre, une regex, un tableau, le résultat d'un autre appel.

## 2. Les chaînes, ça se fabrique

`eval` prend une chaîne et l'exécute. La chaîne, elle, tu peux la sortir de nulle part.

```js
(eval)(atob('YWxlcnQoZG9jdW1lbnQuZG9tYWluKQ=='))
// -> alert(document.domain)

(eval)(String.fromCharCode(97,108,101,114,116,40,49,41))
// -> alert(1)
```

`atob`, c'est du base64 décodé par le navigateur, présent depuis toujours. `String.fromCharCode` prend un code par lettre. Dans les deux cas, aucune trace du mot « alert » dans la payload.

Et il y a encore plus étrange : les littéraux de gabarit. Un tag collé devant un backtick, c'est un appel de fonction.

```js
alert`1`
// -> affiche 1
```

La fonction reçoit un tableau `["1"]`, `alert` le convertit en chaîne, et hop. Pas de parenthèses du tout.

Dernier tour de magie, et c'est peut-être mon préféré parce qu'il est d'une simplicité bête : dans un identifiant JavaScript, `\u0061` vaut la lettre `a`. Donc ça :

```js
\u0061lert(1)
// -> alert(1), sans qu'aucune lettre de "alert" n'apparaisse telle quelle
```

Ton filtre cherche des mots. JavaScript, lui, lit des codepoints. Tu peux écrire `alert` sans jamais écrire `alert`. (Clin d'œil à l'article GBK : deux lecteurs, deux alphabets, le même texte.)

## 3. La payload de 2021 : le WAF, le parseur, et le charabia

En 2021, je tombe sur le site français d'une grande marque de boissons, via son programme de divulgation. Le paramètre de recherche `q` renvoie ce qu'on tape dans la page. Classique. Sauf que le site est derrière le WAF de CloudFront, et que le WAF avale tout ce qui ressemble à du XSS.

La payload qui est passée :

```
<|x</ <script>alert(document.domain)
```

Envoyée encodée en URL dans `q`, ça donne à peu près `q=<|x<%2f <script>alert(document.domain)`. Le rapport a été triagé, passé en P2 (le composant AEM était partagé entre plusieurs sites), puis reclassé « informational » quatorze mois plus tard. Le statut, c'est la politique du programme. Le payload, lui, reste à moi.

![La payload de 2021 face au WAF de CloudFront]({{ '/assets/img/xss-payload.gif' | relative_url }})

Ce qu'elle raconte, c'est deux lecteurs différents devant le même texte :

- `<|x` : après un `<`, le parseur HTML attend une lettre pour commencer une balise. `|` n'en est pas une, donc c'est du texte, point.
- `</ ` : après un `</`, même combat, un espace n'est pas un nom de balise. Le navigateur laisse filer, c'est encore du texte.
- `<script>` : là, oui. C'est une vraie ouverture de script.

Les deux premiers morceaux sont du camouflage pour la grammaire du WAF. Le troisième est une balise pour celle du navigateur. Le WAF a vu du charabia malformé, le navigateur a vu un script, et `alert(document.domain)` est parti.

Ce que j'en garde : un WAF n'est pas un bouclier, c'est un lecteur pressé. Il ne lit pas ce que le navigateur va lire. Il lit ce qu'il croit que le navigateur va lire.

## 4. Pourquoi je trouve ça beau

Parce que JavaScript et la sécurité racontent deux choses de nous.

Un langage comme C ou Java est méfiant : il te demande des types, des déclarations, des permissions. JavaScript part du principe que tu sais ce que tu fais. Il interprète, il déplie les fonctions passées en argument, il transforme un tableau en chaîne sans prévenir. C'est un optimiste.

Le WAF, lui, est un sceptique. Il regarde passer les chaînes et décide si elles trichent.

Et les deux se trompent pareil : ils projettent leur propre lecture sur le texte de l'autre. C'est très humain, ça. On entend ce qu'on s'attend à entendre. Le navigateur obéit à sa grammaire, le WAF coche sa liste, et entre les deux on croit qu'une chaîne a un seul sens.

La beauté du JS dans les XSS, c'est ça : un langage qui n'a peur de rien. Le jour où tu comprends que `(alert)(123)` et `alert(123)` sont la même phrase, tu arrêtes de chercher des mots dans une payload. Tu commences à écrire. Et écrire une phrase que tout le monde comprend sauf le filtre, c'est exactement ce que fait un écrivain.

JavaScript n'est pas chiant. Il est juste toujours d'accord avec toi, quoi que tu écrives. C'est ce qui le rend génial, et c'est exactement ce qui le rend dangereux.

**Pour aller plus loin**

- [MDN : Functions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions)
- [MDN : Template literals (tagged templates)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals)
- [MDN : Lexical grammar (identifiants et échappements Unicode)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar)
- [MDN : Window.atob()](https://developer.mozilla.org/en-US/docs/Web/API/Window/atob)
- [HTML Living Standard : tokenization (le parseur HTML)](https://html.spec.whatwg.org/multipage/parsing.html#tokenization)
- [PortSwigger : XSS cheat sheet](https://portswigger.net/web-security/cross-site-scripting/cheat-sheet)
- [OWASP : XSS Filter Evasion Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/XSS_Filter_Evasion_Cheat_Sheet.html)
