---
title: "Five Guys, le Pentagone et moi : comment un pseudo de fast-food a fini dans un tweet du DC3"
description: "À 17 ans, j'ai été élu chercheur du mois du Department of Defense sur HackerOne. L'histoire d'un pseudo de hamburger, de beaucoup de tryhard, et d'un tableau de stats qu'il faut savoir lire."
lang: fr
ref: fiveguys-pentagone
image: /assets/img/og/fiveguys-pentagone.png
category: bug-bounty
date: 2026-12-19 21:00:00 +0100
tags: [hackerone, dod, psychologie]
---

En mai 2021, j'ai 17 ans, je suis au lycée, et je vois passer ce tweet du DC3, le centre de cyberdéfense de l'armée américaine :

![Le tweet du DC3 VDP du 3 mai 2021]({{ '/assets/img/fiveguys-tweet.png' | relative_url }})

Traduction : « Le chercheur du mois d'avril 2021 du programme VDP du Department of Defense est fiveguyslover. Il a soumis 18 rapports, dont un contournement d'authentification d'administration de sévérité critique qui, s'il avait été exploité, aurait pu mener à la prise de contrôle complète du système ! »

Lisez le pseudo à voix haute. Voilà.

Le ministère de la Défense des États-Unis remercie officiellement un mec qui s'appelle Five Guys Lover.

C'est pas l'histoire que vous croyez. Pas « un génie de 17 ans pirate le Pentagone ». Plutôt l'inverse : un ado qui lance des outils gratuits de GitHub, qui tape beaucoup au hasard mais avec méthode, qui ne comprend même pas complètement ce qu'il a trouvé, et à qui un programme officiel file un titre quand même.

## Le pseudo : de frenchvlad à fiveguyslover

Mes premiers rapports, en mars 2021, étaient signés `frenchvlad`. C'était le pseudo dans les payloads de test : `alert(/frenchvlad/)` s'affichait quand ça marchait. Un pseudo de hacker classique : un peu sombre, un peu sérieux.

Et j'ai changé pour `fiveguyslover`.

![De frenchvlad à fiveguyslover]({{ '/assets/img/fiveguys-pseudo.gif' | relative_url }})

Pourquoi ? Parce que j'adore Five Guys, tout simplement. Et parce que je voulais un pseudo pas sérieux. J'aime bien jouer le pitre, faire le con, et laisser mes compétences parler à ma place. Un nom qui annonce « prends-moi pas au sérieux », quand il envoie un rapport critique au ministère de la Défense, c'est le plus beau pied de nez que je connaisse.

Il y a une vraie psychologie derrière : un pseudo, c'est un masque. Si ton nom a l'air ridicule, personne ne pourra te ridiculiser à ta place. Et le milieu de la sécu est tellement occupé à se prendre au sérieux, avec ses handles en `0x` et ses bios « offensive security researcher », qu'un `fiveguyslover` débarque comme un cheval de Troie. Rigolo dehors. Très sérieux dedans.

Quand l'agent du programme m'a demandé sous quel nom me citer pour le tweet, j'ai répondu du tac au tac : « can you use fiveguyslover? ». Et deux minutes après, ma vraie question :

> « Est-ce qu'on gagne un prix quand on est chercheur du mois ? Un t-shirt par exemple, ou un badge ? »
>
> « À ce jour, non. Le seul prix, c'est d'être automatiquement en lice pour le chercheur de l'année (et là, il y a un pack de goodies). »

Voilà. Le DoD, c'est pas Amazon.

## Ce que j'ai vraiment fait

Cocher la case honnête : ma méthode en 2021, c'était celle d'un skid assumé. Zéro expérience, zéro technique secrète. Une tonne de temps, un ordinateur, et le programme du DoD sur HackerOne à portée de clic.

Le schéma :

1. **Récon.** `assetfinder`, `waybackurls`, et tout un tas d'outils partagés sur GitHub pour sortir des sous-domaines. Tu prends le périmètre, tu tournes, tu recoupes, tu gardes ce qui vit.
2. **La liste.** Des centaines de domaines et de pages. Tu ouvres, tu regardes, tu soupçonnes.
3. **Le tryhard.** Et là, vraiment, j'ai saisi le truc. Soirées, nuits. Pas en « hackant » de façon spectaculaire : en testant tout, tout le temps, et en notant tout.

Le genre de bugs que j'ai sortis sur ce programme :

- **XML injection.** Le classique de l'époque : un paramètre XML qui va chercher une URL externe. Et là, mon meilleur ami de l'époque : le Burp Collaborator. Tu colles ton URL dans la payload, tu regardes ton collaborator, et si un ping arrive, ça veut dire que le serveur du DoD est venu faire une requête chez toi. Chaque ping, j'avais le cœur qui ratait un battement. C'est le moment le plus jouissif du bug bounty : le serveur le plus puissant que tu ne verras jamais vient frapper à ta porte.
- **SSRF.** Même famille de frisson, même collaborator. Le serveur part chez toi, tu le vois passer, tu ne sais pas ce qu'il a vu en route, mais tu sais qu'il est venu.
- **XSS.** Réfléchi, du classique, avec des payloads maison. Tiens, le `(alert)(1)` dont je parlais dans l'article sur le JS, c'était celui-là : planqué dans un `onerror`, sur un des sites.
- **CSS injection.** Et là, je suis encore un peu ému. Sisi, c'est passé. Une injection CSS qui fait fuiter des attributs via les sélecteurs, sur un site du gouvernement. C'est le bug que personne ne prend au sérieux et qui est d'une élégance folle.
- **Des pages non prévues pour le public.** Et pas mal. Des interfaces d'admin, des trucs sensibles en libre accès. C'est le bug le moins sexy du monde, et le plus flippant quand tu imagines ce qu'il y a dessus.

Et puis le plus gros.

## Le bypass qui m'a eu le titre

Le rapport qui a tout déclenché, c'est un contournement d'authentification d'administration. Critical. Mon PoC tient en trois étapes :

1. Tu vas sur une page du site.
2. Tu crées un fichier HTML avec un formulaire qui envoie deux champs cachés en POST vers une page d'administration.
3. Tu ouvres ton fichier, tu cliques, tu retournes sur la page, tu rafraîchis… et tu es dans l'admin.

Voilà. Deux champs cachés, un POST, un refresh. Le rapport s'appelle « Administration Authentication Bypass on [site masqué] », il a été classé Critical, corrigé, et il est public sur HackerOne depuis le 20 avril 2021.

Et le plus honnête dans tout ça : sur le moment, je n'avais pas toute l'explication en tête. Je savais que ça marchait, j'avais le PoC, j'avais la vidéo. C'est peut-être ça que je retiens le plus : **on n'a pas besoin de tout comprendre pour trouver.** Une intuition qu'un truc cloche, un test, une preuve. La compréhension vient après. Aujourd'hui, je sais très bien pourquoi ça me connectait, et le bug, lui, était déjà corrigé entre-temps.

## Le tableau de chasse

Le 3 mai 2021, le DC3 publie le tweet. Le 4 mai, Code and Dagger, une newsletter sécu américaine, le reprend dans un article sur Hack the Pentagon : « Looking at you, fiveguyslover… ». En quelques heures, des gens que je ne connais pas écrivent mon pseudo dans la même phrase que le ministère de la Défense.

Ma réaction franche ? J'étais content. Vraiment. Et aussi un peu surpris, parce que sur le moment, je n'avais pas réalisé un truc en regardant les chiffres de mon profil :

![Le tableau de chasse]({{ '/assets/img/fiveguys-stats.png' | relative_url }})

46 sur 50, ce n'est pas « 46e sur 50 ». C'est 46 rapports valides sur 50 envoyés. Un winrate de 92 %. 270 de réputation, 8 mercis reçus.

Au début, j'ai regardé les petits chiffres. 270 de réputation, 8 thanks, ça paraissait maigre pour des nuits blanches sur Burp, du récon et des payloads. Le piège de la gamification : on te donne un score, un classement, un compteur de mercis, et ton cerveau les traite comme une mesure de ta valeur.

Sauf que le vrai chiffre, c'est le 46/50. Quarante-six fois sur cinquante, un analyste du DoD a lu mon rapport, rejoué mon PoC, et répondu « validé ». Un truc a été corrigé. Un winrate de 92 % avant mes 18 ans, sur le programme du ministère de la Défense américain. Franchement, ça fait un beau winrate.

Côté psycho, c'est de l'ancrage, mais à l'envers : on choisit le chiffre qui fait le plus mal, ou qui brille le plus, au lieu de celui qui raconte le mieux ce qu'on a fait. Le 8 thanks, on le lit comme un bulletin ; le 46/50, c'est 92 % de réussite. Il suffit de savoir dans quel sens lire.

Ce que le tableau ne mesure pas : les nuits blanches qui t'ont appris le métier. La confiance que tu as prise. Le fait que, cinq ans plus tard, tu peux encore raconter comment tu as trouvé une XML injection, et pourquoi ça fait un truc. Et ce moment précis où le collaborator affiche une ligne : quelqu'un, quelque part, est venu. Ça, c'est un truc que je ne peux pas expliquer avec un chiffre.

## Les codes, et pourquoi je les ai cassés exprès

En 2021, j'avais 17 ans, et je me sentais un peu comme un imposteur. Sur le programme du DoD, les chercheurs devant moi au classement sont des adultes, des profils LinkedIn « Security Engineer », des mecs qui font ça depuis dix ans. Moi, j'ai un pseudo de burger et un bagage de lycéen.

Sauf que le programme n'en a rien à faire. Le triage ne regarde ni ton âge, ni ton pseudo, ni ton CV. Il regarde ton rapport : est-ce que c'est reproductible, est-ce que le PoC tient debout. Que tu aies 17 ans ou 40, un pseudo de burger ou un `0xdead`, tu rejoues le PoC, tu es validé.

C'est le seul endroit que je connaisse où on te juge sur ce que tu trouves, pas sur ce que tu parais. C'est pour ça que c'était beau de le faire avec un pseudo aussi niais que le mien.

Et c'est pour ça que je trouve que le milieu se trompe avec la légende du hacker. Le mythe, c'est le génie solitaire dans le noir qui trouve en un éclair. La réalité, c'est ce que je viens de raconter : du récon avec des outils que tout le monde a, des heures, beaucoup d'heures, un peu de chance, du tryhard, et des pings dans un collaborator.

## Ce qui reste

Mon compte HackerOne existe toujours ([fiveguyslover](https://hackerone.com/fiveguyslover?type=user)), avec ses vieux rapports publics et la trace de ce mois de mai 2021.

Je ne sais pas si j'aurai un jour une autre occasion de foutre une usine de hamburgers à côté du Pentagone dans la même phrase. Je l'ai fait une fois, ça valait le coup.

Si tu dois retenir un truc de cette histoire, que ce ne soit pas « il a été chercheur du mois du DoD à 17 ans ». C'est plutôt : un ado avec des outils gratuits, un pseudo ridicule et aucun titre sérieux a trouvé une faille critique chez un des plus gros systèmes du monde. Pas parce qu'il était exceptionnel. Parce qu'il a essayé beaucoup, qu'il a écrit des rapports propres, et qu'il n'a pas eu peur d'envoyer.

Le vrai titre, ce n'est pas une ligne de stats. C'est le tweet. Et le tweet, il s'appelle Five Guys Lover.

**Pour aller plus loin**

- [Le tweet du DC3 VDP (3 mai 2021)](https://twitter.com/DC3VDP/status/1389209564302790658)
- [Code and Dagger, 4 mai 2021](https://codeanddagger.com/news/2021/5/4/can-you-hack-a-pentagon-refridgerator-hack-the-pentagon-expands)
- [Mon profil HackerOne](https://hackerone.com/fiveguyslover?type=user)
- [Rapport #1146600 : Administration Authentication Bypass (disclosed)](https://hackerone.com/reports/1146600)
- [Rapport #1150799 : XML Injection / External Service Interaction (disclosed)](https://hackerone.com/reports/1150799)
- [Le programme VDP du DoD sur HackerOne](https://hackerone.com/deptofdefense)
