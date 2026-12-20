---
title: "Comment je suis devenu le meilleur matheux du monde (dans mon navigateur)"
description: "24 victoires, 120/120, Elo maths 1533, meilleure réponse en 0.0 s : sur smartestcountry.com, j'ai remplacé mon navigateur par un script. Je suis une merde en maths."
lang: fr
ref: meilleur-matheux
category: web
image: /assets/img/og/meilleur-matheux.png
date: 2026-12-20 14:35:00 +0100
tags: [web, triche, websocket, elo]
---

Regarde le profil. `/u/Willyboy`, mode maths : 24 parties, 24 victoires, 0 défaite, 0 nul. 120 bonnes réponses sur 120. Elo maths passé de 1200 à 1533. Meilleure série : 24, toujours en cours. Et en bas de la fiche, cette ligne : « Bonne réponse la plus rapide : 0.0 s ».

Personne ne calcule √324 en zéro milliseconde.

![Mon profil sur smartestcountry.com]({{ '/assets/img/smartestcountry-profil.png' | relative_url }})

J'ai trouvé un site de quiz trop sympa, [smartestcountry.com](https://smartestcountry.com/), et j'ai triché dessus. Pas avec un exploit de film : j'ai remplacé mon navigateur par un script Node qui parle le même WebSocket que la page. Trente lignes de rien du tout, et le meilleur matheux du monde, c'est moi. Et non, je n'ai pas prévenu le créateur avant de publier : j'y reviens en bas de l'article.

## Le jeu, et pourquoi c'est tentant

Le principe de smartestcountry.com : tu tombes sur un inconnu quelque part dans le monde, cinq questions, et chaque bonne réponse marque pour ton pays. Les questions de maths sont générées à chaque match, faciles à dures. Les pays sont classés avec un rating à la sauce échecs. Le pied de page du site dit « ranked by share of correct answers », le mode maths dit « chess style rating » : les deux chiffres s'affichent côte à côte sur le profil, et le site n'a jamais eu l'air de décider lequel comptait.

Ses conditions d'utilisation, elles, sont claires : « Do not use scripts, bots or anything else that answers for you or plays many games automatically. » Je les cite parce que je les ai enfreintes 24 fois.

Un détail change tout : le site ne te classe pas, toi. Il classe la France. Chaque réponse juste engraisse les statistiques du pays.

Mon point de départ : Elo maths 1200, comme tout le monde. Et un niveau réel en maths que je résume souvent en une phrase : je suis une merde en maths. Un QCM de collège me met en sueur. L'idée d'être « le meilleur matheux du monde » était donc un petit plaisir coupable avant même de commencer.

## Premier mur : « rating was 1200, now 1200 »

Le client est du JavaScript, donc il est optionnel. J'ai branché un client WebSocket sur le même endpoint que la page, avec mes cookies, et j'ai regardé passer les messages. Six types, pas un de plus :

```text
← hi    {cc, tk, board}                        tk présent = pas de pass sur la connexion
→ play  {seen, card}                           on présente la dernière carte signée
← start {you: {r}, opp: {cc, kind, r}, card}
← q     {i, kind, prompt|args, choices, ms}    ms = la limite (15000, puis 30000)
→ a     {i, c, ms}                             c = index choisi, ms = chiffre déclaré
← r     {correct, you: {c, pts, score}, opp}   pts = round(100 + 50 × (1 - ms/limite))
← end   {result, you, opp, rating: {was, now}, card, oppR}
```

Premier essai : le serveur m'envoie la question en clair, je réponds juste, j'envoie `ms: 1`, et le score annonce 750 points pour la partie (150 par question). Victoire. Et le serveur répond fièrement : `rating was 1200, now 1200`. Rien dans les stats. Plat. J'ai enchaîné quatre victoires, quatre fois 1200 → 1200 dans mes logs.

Le serveur fait ce que le client ne fait pas : il chronomètre lui-même l'écart entre l'envoi de la question et la réception de la réponse. Envoyée trop vite, la réponse est rejetée : rating plat, rien dans les stats. Avec une attente d'un demi-seconde environ, elle passe. Je n'ai pas mesuré le seuil plus finement que ces deux essais. La combine tient alors en une ligne : j'attends 580 à 620 ms (un humain qui lit et clique, plausible), puis je déclare `ms: 1`. Le serveur valide, paie 150 points par question, 750 par partie.

Et l'Elo suit. K = 40, soit +40 × (1 - E) par partie : contre un ghost de mon niveau, +15 à +20 à chaque fois. Y a plus qu'à enchaîner.

## La carte signée, et la sueur froide

Petit détail d'architecture : les ratings ne vivent pas dans un compte. Ils vivent dans une carte signée (HMAC) stockée dans le `localStorage`, et il faut la repasser à chaque `play`. Le serveur ne garde que la dernière partie reçue. On peut rejouer une vieille carte, on ne peut pas l'éditer.

Mon tout premier essai s'est fait avec une carte vide. Résultat : mon rating général est retombé à 1200, et les stats ont affiché 1200/0 à la place de l'ancien 1229/14. Heureusement, l'ancienne carte signée traînait encore dans le navigateur. Je l'ai rejouée dans le `play` suivant, et le général est revenu à 1229/14. Le genre de sueur froide qu'on n'oublie pas pour un site de quiz.

À la fin, la carte maths portait 1533, la générale 1229, et les autres modes n'avaient pas bougé d'un point.

## Le script, en gros

Le client complet tient en une trentaine de lignes. Mêmes messages, mêmes cookies (masqués ici), même endpoint que la page :

```js
// node >= 22, npm i ws
import WS from 'ws';

const COOKIE = 'sc_pass=…; __Host-sc=…';
const ws = new WS('wss://smartestcountry.com/ws?lang=fr&mode=math', {
  headers: { Cookie: COOKIE, Origin: 'https://smartestcountry.com' },
});
let card = ''; // la dernière carte signée reçue

const sup = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'};
const num = s => parseFloat(String(s).replace(/\s/g,'').replace(',','.').replace('−','-'));
const clean = p => p.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => sup[c]).join('') + ')')
  .replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/\^/g,'**')
  .replace(/√(\d+)/g,'Math.sqrt($1)');

function solve(m) {
  const ch = m.choices.map(c => c.t);
  const pick = v => { for (let i=0;i<ch.length;i++) if (Math.abs(num(ch[i])-v) < 1e-6) return i; return null; };
  if (m.qk === 'pct') return pick(m.args[0] * m.args[1] / 100);   // 15 % de 160
  let p = (m.prompt || '').trim();
  if (m.qk === 'next' || /^[\d\s,.?]+$/.test(p)) {                 // suites
    const a = p.match(/\d+/g).map(Number), n = a.length;
    const d = a.slice(1).map((v,i) => v - a[i]);
    const r = a[1] / a[0];
    if (a.every((v,i) => i === 0 || Math.abs(v - a[i-1]*r) < 1e-9)) return pick(a[n-1] * r);
    if (d.every(x => x === d[0])) return pick(a[n-1] + d[0]);
    if (a.slice(2).every((v,i) => v === a[i]+a[i+1])) return pick(a[n-1] + a[n-2]);
    if (d.slice(1).every((v,i) => v - d[i] === d[1] - d[0])) return pick(a[n-1] + d[n-2] + d[1]-d[0]);
    return null;
  }
  p = clean(p);
  if (/=\s*\?$/.test(p)) {                                          // calcul direct
    const v = Function('return (' + p.replace(/=\s*\?$/, '') + ')')();
    let i = pick(v);
    if (i == null && ch.every(t => /%$/.test(t))) i = pick(v * 100); // "4/5 = ?" → 80 %
    return i;
  }
  if (p.includes('=') && /x/.test(p)) {                             // ax+b = cx+d : f(0) et f(1) suffisent
    const [L, R] = p.split('=').map(s => s.replace(/(\d)x/g,'$1*x').replace(/x(\d)/g,'x*$1').trim());
    const f = x => Function('x', 'return (' + L + ')-(' + R + ')')(x);
    const b = f(0), a = f(1) - b;
    return a ? pick(-b / a) : null;
  }
  return null;
}

const play = () => ws.send(JSON.stringify({ type: 'play', seen: '', card }));

ws.on('message', async d => {
  const m = JSON.parse(d);
  if (m.type === 'hi') return play();
  if (m.type === 'q') {
    const c = solve(m) ?? Math.floor(Math.random() * 4);           // au hasard si le solveur ne trouve rien (arrivé une fois)
    await new Promise(r => setTimeout(r, 580 + Math.random() * 40)); // attente plausible, au-dessus du contrôle serveur
    ws.send(JSON.stringify({ type: 'a', i: m.i, c, ms: 1 }));       // ms déclaré → 150 pts
    return;
  }
  if (m.type === 'end') {
    card = m.card;                                                   // empile le rating
    console.log(m.result, `${m.you.correct}-${m.opp.correct}`, m.you.score, m.rating);
    setTimeout(play, 700);                                           // enchaîne
  }
});
```

Rien de magique : même endpoint, mêmes cookies, mêmes messages. Un client WebSocket qui remplace le navigateur. Le seul « exploit » là-dedans, c'est que le `ms` qui sert à calculer les points est une valeur que le client choisit.

Petit avertissement pour qui voudrait le lancer : `Function()` exécute du texte fourni par le serveur. Ici, c'est le serveur du jeu, mais un site compromis ou malveillant ferait tourner son code sur ta machine. À lancer dans une VM, ou à remplacer par un vrai parseur d'expressions.

## Je suis une merde en maths

Il faut le répéter, parce que c'est toute la blague : le script ne me rend pas bon en maths. Il exécute le texte de la question. `x + 298 = 595`, `2⁹`, `√324`, `15 % de 160`, des suites arithmétiques, géométriques, Fibonacci. Dix lignes de `Function()` et un `Math.sqrt`, et le tour est joué.

Moi, je ne sais pas résoudre `x + 298 = 595` sans réfléchir, et encore, avec un doute. Le script, oui. C'est lui le meilleur matheux du monde, à ma place, et il n'a même pas le brevet des collèges.

## Les adversaires

![Les adversaires du run]({{ '/assets/img/sc-pays.png' | relative_url }})

Le meilleur moment de l'aventure, ce n'est pas l'Elo, c'est les adversaires : 24 parties, 10 pays. Première chose à trancher : l'« inconnu » n'est pas en direct. Le site gère les deux (`kind: 'live'` ou `'ghost'`), mais mes 24 parties étaient toutes contre des ghosts, ces joueurs enregistrés dont la politique de confidentialité dit qu'une partie terminée peut être rejouée comme adversaire. D'où l'Uruguay : deux parties contre le même ghost à 1274, exactement 4/5 et 535 points les deux fois, parce qu'un replay rejoue le même match. Le matchmaking choisit un ghost dont le rating colle au mien, et les gains se tassent à mesure que je monte (+24 contre JP 1454, +4 contre UY 1274 en fin de run).

Le plus constant, c'est le Japon : cinq parties, cinq fois 25/25, 704 à 720 points, jamais un raté. C'est lui qui a donné les seuls matchs serrés, 750-720 et 750-710, où le savoir ne séparait rien (5/5 des deux côtés) et où les 30 à 40 points d'écart venaient du chrono déclaré : 150 points par bonne réponse pour moi, environ 142 pour lui. Ailleurs, plus de contraste : la Chine finit 23/25 avec un 3/5 à 383 points, l'Indonésie (1424) 3/5 à 429, et l'Inde, l'adversaire le mieux classé du run (1473), 4/5 à 576. Bilan brut : nous 120/120 et 17 893 points, eux 108/120 et 14 811. Le détail qui explique les 17 893 au lieu de 18 000 : les neuf premières parties déclaraient encore le temps réel (147 à 149 points par réponse), les quinze dernières payaient 150. Et sur les 3 082 points d'écart, environ 1 800 viennent des 12 bonnes réponses d'avance, le reste du prix moyen par bonne réponse, plus élevé chez nous (149 contre 137).

## Ce que ça dit du site

Le reste du site est sain, et c'est ce qui rend la blague drôle. Serveur autoritaire sur les bonnes réponses, première réponse verrouillée, carte signée en HMAC, pass Turnstile pour la journée, contrôle de temps réel, anti-away maison. Pour un petit projet sans pub, financé par une pièce pump.fun, l'architecture tient la route.

Le problème n'est pas le WebSocket. C'est le modèle de menace : le serveur croit le client sur son temps. Deux faiblesses, en fait :

- le `ms` déclaré à la réponse est cru tel quel pour calculer le score, donc 150 points garantis par question ;
- le contrôle de temps réel n'est qu'un plancher : n'importe quel script qui attend un peu le franchit, et l'anti-triche maths (le message « tu as quitté la page », compté faux) repose sur le client qui se dénonce lui-même. Un script ne se dénonce jamais.

Le seul indice flagrant laissé sur le profil, c'est le « Bonne réponse la plus rapide : 0.0 s ». Un humain ne fait pas ça.

## Le correctif, en détail

Le serveur a déjà tout ce qu'il faut : il sait quand il envoie `q`, quand il reçoit `a`, et quelle réponse est juste. Il lui manque juste de s'en servir pour le score.

**Scorer sur l'horloge serveur.** Le serveur note `t0` à l'envoi de la question et `t1` à la réception de la réponse. `elapsed = t1 - t0` inclut la latence réseau, donc c'est une borne haute du temps réellement passé côté client : parfait pour plafonner le bonus. On calcule les points avec `elapsed` (ou avec `max(ms déclaré, elapsed - marge)`), et on borne le résultat entre 100 et 150. Pour ne pas pénaliser les connexions lentes, deux options : mesurer le RTT par ping/pong et le retrancher, ou tolérer une marge fixe de 100 à 150 ms. Avec ça, `ms: 1` ne rapporte plus rien : il faut vraiment répondre en 600 ms pour toucher 150 points. La latence n'est plus un angle mort, elle est dans la mesure.

**Rejeter les réponses impossibles, pas seulement les ignorer.** Une réponse qui arrive moins de 250 ms après la question, c'est un robot (ou un clic au hasard sur quatre). La compter fausse plutôt que la payer 100, et la journaliser.

**Empêcher le rejeu de la carte.** Le HMAC empêche l'édition, pas le rejeu : ma carte finale est une chaîne de 24 parties, et rejouer une vieille carte écrase la progression (c'est comme ça que j'ai perdu mon rating général, puis que je l'ai récupéré). Un compteur de parties signé côté serveur, ou un nonce à usage unique émis dans `start` et vérifié dans `end`, suffit à refuser les branches. Mieux : garder le rating côté serveur pour les parties classées, et limiter par hash d'IP, ce que le site dit déjà faire pour le stop-cheating. 24 victoires à 100 %, une précision de 100 % et un record à 0.0 s, c'est détectable.

**L'anti-away.** Il repose sur un message que le client envoie quand la page perd le focus. Un script ne l'envoie jamais. Côté serveur, impossible de voir un onglet caché : on peut seulement refuser les réponses hors délai et s'appuyer sur le contrôle de temps réel corrigé. L'anti-away reste une règle pour les humains honnêtes, pas une défense.

Rien de tout ça ne demande de réécrire le site. Le serveur a déjà l'heure d'envoi, l'heure de réception et les bonnes réponses.

## Divulgation

Je n'ai pas prévenu le créateur avant de publier. Le site affiche une adresse de contact en pied de page ; je ne m'en suis pas servi, et je n'ai demandé aucune autorisation. C'est l'inverse de l'article SSRF, où mon pote avait donné son accord avant que j'écrive quoi que ce soit. Ici, le site est un petit projet, ses conditions d'utilisation interdisent explicitement les scripts, et j'ai quand même publié le script complet et la faille alors que le `app.js` en ligne n'avait pas bougé au moment d'écrire ces lignes. Si c'était à refaire : un mail au créateur d'abord, avec le PoC, puis l'article après le correctif. Si tu es le créateur et que tu passes par ici : le correctif est décrit juste au-dessus, et je suis joignable via [mon profil GitHub](https://github.com/0xwilson).

## Bilan

Le truc honnête, c'est que 1533 vit sur une carte signée dans mon navigateur, pas sur un compte serveur. Ce qui est réellement allé au serveur, c'est 120 bonnes réponses sur 120, 24 victoires, 17 893 points et un paquet de chiffres dans les stats de la France.

Alors oui, sur le papier, je suis devenu le meilleur matheux du monde avec un script de trente lignes et 600 millisecondes d'attente. Sur le papier seulement. Le titre est sur mon profil, l'Elo est dans mon `localStorage`, et moi, je suis toujours une merde en maths.

**Sources**

- [smartestcountry.com](https://smartestcountry.com/), le jeu et ses modes
- [Conditions d'utilisation](https://smartestcountry.com/terms) et [politique de confidentialité](https://smartestcountry.com/privacy), décembre 2026
- [app.js](https://smartestcountry.com/app.js), client WebSocket, protocole, carte signée, calcul du score
- [i18n/en.json](https://smartestcountry.com/i18n/en.json), textes des modes, du rating et de l'anti-away
- Profil `/u/Willyboy` sur smartestcountry.com (capture du 20 décembre 2026)
- Mes journaux de session du 20 décembre 2026 : 24 parties classées en mode maths, relevés de rating, scores et pays adverses
