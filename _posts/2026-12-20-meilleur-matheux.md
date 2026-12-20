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

J'ai trouvé un site de quiz trop sympa, [smartestcountry.com](https://smartestcountry.com/), et j'ai triché dessus. Pas avec un exploit de film : j'ai remplacé mon navigateur par un script Node qui parle le même WebSocket que la page. Trente lignes de rien du tout, et le meilleur matheux du monde, c'est moi.

## Le jeu, et pourquoi c'est tentant

Le principe de smartestcountry.com : tu tombes sur un inconnu quelque part dans le monde, cinq questions, et chaque bonne réponse marque pour ton pays. Les questions de maths sont générées à chaque match, faciles à dures. Les pays sont classés avec un rating à la sauce échecs. Le pied de page du site dit d'ailleurs l'inverse, « ranked by share of correct answers », et les deux chiffres s'affichent côte à côte sur le profil : personne n'a réussi à trancher, à part moi.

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

Le serveur fait ce que le client ne fait pas : il chronomètre lui-même l'écart entre l'envoi de la question et la réception de la réponse. Rejeté à 400 ms réels, accepté à 550. Le seuil est donc autour de 500 ms. La combine tient alors en une ligne : j'attends 580 à 620 ms (un humain qui lit et clique, plausible), puis je déclare `ms: 1`. Le serveur valide, paie 150 points par question, 750 par partie.

Et l'Elo suit. K = 40, soit +40 × (1 - E) par partie : contre un ghost de mon niveau, +15 à +20 à chaque fois. Y a plus qu'à enchaîner.

## La carte signée, et la sueur froide

Petit détail d'architecture : les ratings ne vivent pas dans un compte. Ils vivent dans une carte signée (HMAC) stockée dans le `localStorage`, et il faut la repasser à chaque `play`. Le serveur ne garde que la dernière partie reçue. On peut rejouer une vieille carte, on ne peut pas l'éditer.

Mon tout premier essai s'est fait avec une carte vide. Résultat : mon rating général est retombé à 1200, et les stats ont affiché 1200/0 à la place de l'ancien 1229/14. Heureusement, l'ancienne carte signée traînait encore dans le navigateur. Je l'ai rejouée dans le `play` suivant, et le général est revenu à 1229/14. Le genre de sueur froide qu'on n'oublie pas pour un site de quiz.

À la fin, la carte maths portait 1533, la générale 1229, et les autres modes n'avaient pas bougé d'un point.

## Le script, en gros

Le client complet tient en une trentaine de lignes. Mêmes messages, mêmes cookies (caviardés ici), même endpoint que la page :

```js
// node >= 22, npm i ws
import WS from 'ws';

const COOKIE = 'sc_pass=2f445a…; __Host-sc=198d4f…';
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
    const c = solve(m) ?? Math.floor(Math.random() * 4);           // le ?? a servi 1 fois
    await new Promise(r => setTimeout(r, 580 + Math.random() * 40)); // > seuil serveur (~500 ms)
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

## Je suis une merde en maths

Il faut le répéter, parce que c'est toute la blague : le script ne me rend pas bon en maths. Il exécute le texte de la question. `x + 298 = 595`, `2⁹`, `√324`, `15 % de 160`, des suites arithmétiques, géométriques, Fibonacci. Dix lignes de `Function()` et un `Math.sqrt`, et le tour est joué.

Moi, je ne sais pas résoudre `x + 298 = 595` sans réfléchir, et encore, avec un doute. Le script, oui. C'est lui le meilleur matheux du monde, à ma place, et il n'a même pas le brevet des collèges.

## Les adversaires

Le meilleur moment de l'aventure, ce n'est pas l'Elo. C'est les autres joueurs. 24 parties, 10 pays, des ghosts qu'on ne choisit pas et que le matchmaking ajuste à mon rating au fur et à mesure.

![Les adversaires du run]({{ '/assets/img/sc-pays.png' | relative_url }})

Le Japon est l'adversaire le plus constant, et de loin : cinq parties, cinq fois 25/25, une moyenne de 710 points, et un écart de 16 points entre sa pire et sa meilleure performance (704 à 720). Jamais un raté, jamais un coup de mou. C'est la machine. C'est aussi lui qui a offert les seuls matchs serrés : JP 1332 a fait 710 points, notre meilleur total adverse du run face à nos 750, et JP 1291 a fait 720, notre plus petite marge. Même parfaits, les Japonais perdaient de 30 à 45 points. On n'a pas gagné au savoir, on a gagné au chrono déclaré : 150 points par bonne réponse pour nous, environ 142 pour eux.

La Chine a le même volume de parties, avec un trou d'air énorme. 23/25 au total, et un match contre Chine 1219 qui finit à 3/5 et 383 points, dont deux questions ratées. Les quatre autres Chinois ont fait 5/5. Le seul pays à s'être réellement craqué.

L'Indonésie, l'adversaire le mieux classé du run (1424), a fini avec le pire score : 3/5, 429 points. Le rating ne fait pas la performance.

L'Uruguay, c'est le plus drôle : deux parties, les deux contre le même ghost à 1274, exactement 4/5 et 535 points les deux fois. Même score, même nombre de bonnes réponses, à l'identique. Normal : c'est une rediffusion. Un ghost rejoue le match enregistré.

Et l'Inde, l'Elo le plus haut affronté (1473), 4/5 et 576 points. Solide, pas parfait.

Le bilan brut : nous 120/120 (100 %), eux 108/120 (90 %). L'écart de connaissance est minuscule. L'écart de score, 3 082 points (17 893 contre 14 811), vient presque entièrement des 150 points par bonne réponse contre environ 142 pour eux.

## Ce que ça dit du site

Le reste du site est sain, et c'est ce qui rend la blague drôle. Serveur autoritaire sur les bonnes réponses, première réponse verrouillée, carte signée en HMAC, pass Turnstile pour la journée, contrôle de temps réel, anti-away maison. Pour un petit projet sans pub, financé par une pièce pump.fun, l'architecture tient la route.

Le problème n'est pas le WebSocket. C'est le modèle de menace : le serveur croit le client sur son temps. Deux faiblesses, en fait :

- le `ms` déclaré à la réponse est cru tel quel pour calculer le score, donc 150 points garantis par question ;
- le contrôle de temps réel n'est qu'un plancher vers 500 ms : n'importe quel script qui attend 600 ms le franchit sans problème, et l'anti-triche maths (le message « tu as quitté la page », compté faux) repose sur le client qui se dénonce lui-même. Un script ne se dénonce jamais.

Le fix tient en trois lignes : calculer le score sur l'horloge du serveur, ignorer ou borner le `ms` déclaré, rejeter les temps impossibles. Le seul indice flagrant laissé sur le profil, c'est le « Bonne réponse la plus rapide : 0.0 s ». Un humain ne fait pas ça.

## Bilan

Le truc honnête, c'est que 1533 vit sur une carte signée dans mon navigateur, pas sur un compte serveur. Ce qui est réellement allé au serveur, c'est 120 bonnes réponses sur 120, 24 victoires, 17 893 points et un paquet de chiffres dans les stats de la France.

Alors oui, sur le papier, je suis devenu le meilleur matheux du monde avec un script de trente lignes et 600 millisecondes d'attente. Sur le papier seulement. Le titre est sur mon profil, l'Elo est dans mon `localStorage`, et moi, je suis toujours une merde en maths.

**Sources**

- [smartestcountry.com](https://smartestcountry.com/), le jeu et ses modes
- [app.js](https://smartestcountry.com/app.js), client WebSocket, protocole, carte signée, calcul du score
- [i18n/en.json](https://smartestcountry.com/i18n/en.json), textes des modes, du rating et de l'anti-away
- Profil `/u/Willyboy` sur smartestcountry.com (capture du 20 décembre 2026)
- Mes journaux de session du 20 décembre 2026 : 24 parties classées en mode maths, relevés de rating, scores et pays adverses
