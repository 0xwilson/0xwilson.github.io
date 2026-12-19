---
title: "GBK et autres malentendus : l'exotisme d'une SQLi"
description: "Quand une base entend autre chose que ce que tu as écrit : un quote qui devient un caractère chinois, une injection qui dort, et quatre façons de finir sur la machine."
lang: fr
ref: sqli-exotique
image: /assets/img/og/sqli-exotique.png
category: web
date: 2026-12-19 19:00:00 +0100
tags: [sqli, psychologie]
---

Quand on m'a proposé d'écrire sur les SQLi, j'ai failli dire non. Le grand classique : une quote, un `OR 1=1`, sqlmap qui ronronne, un dump de base. Tout le monde connaît la chanson.

Sauf que la SQLi, c'est comme les langues : on croit que c'est simple parce qu'on baragouine tous la même phrase. Puis tu regardes de près, et tu trouves les accents, les faux amis, les phrases qui veulent dire l'inverse selon qui les lit.

Une base de données, c'est l'interlocuteur le plus littéral que tu croiseras jamais. Elle ne devine pas ce que tu voulais dire. Elle exécute ce que tu as écrit. Tout est là : ce que tu crois avoir écrit, et ce qu'elle a entendu.

Accroche-toi, on part en voyage. Cinq trucs exotiques, pas plus.

## 1. GBK, ou la quote qui devient un caractère chinois

Retour au début des années 2000, sur le web chinois. Les sites tournent sur des CMS maison, les connexions MySQL sont souvent en GBK, un encodage chinois sur deux octets. Et là, quelqu'un a une idée : et si on avalait l'échappement ?

Rappel express : pour te protéger, le code échappe les quotes avec un backslash. La quote (`0x27`) devient `\'`, soit `0x5C 0x27`. En UTF-8, tout le monde est d'accord : c'est une quote échappée, il ne passe rien.

En GBK, non. Les caractères chinois font souvent deux octets, et le second peut valoir `0x5C`. Il y a 118 caractères GBK comme ça. Si ton octet d'avant est `0xBF` :

```
avant échappement :  BF 27
après addslashes  :  BF 5C 27
relu en GBK       :  縗  '
```

Les deux premiers octets forment un seul caractère chinois, 縗. Et la quote, qui devait être neutralisée, se retrouve toute seule, vivante, prête à causer à la base.

![Le tour de passe-passe GBK]({{ '/assets/img/sqli-gbk.gif' | relative_url }})

Le payload, pour l'anecdote, tient dans un paramètre d'URL : `%bf%27 OR 1=1-- -`.

Les conditions : une connexion en GBK (`SET NAMES gbk`) et un échappement applicatif qui ne connaît pas l'encodage, du genre `addslashes`. Chris Shiflett avait documenté le truc en 2006. Les requêtes préparées ont tué la fée, mais le même malentendu existe dans d'autres encodages à deux octets (Big5, Shift-JIS).

Ce que j'aime, c'est ce que ça raconte : le bug n'est pas dans la quote. Il est dans le désaccord entre deux systèmes sur ce que sont les octets. L'un écrit un caractère, l'autre lit un backslash. Un malentendu, au sens le plus littéral.

## 2. L'injection qui dort (second-order)

Le réflexe de base, c'est de filtrer à l'entrée. On oublie que la donnée ne reste pas à l'entrée : elle va dans la base, elle ressort plus tard, et c'est là qu'on la colle dans une autre requête.

Le classique : tu t'inscris avec un pseudo du genre `bob'-- -`, ça passe crème parce que le formulaire d'inscription utilise une requête préparée. Trois semaines plus tard, l'admin ouvre sa page d'export qui, elle, construit son SQL en concaténant les pseudos. Bam. L'injection n'a jamais eu lieu là où tu regardais. Elle dormait.

Côté psycho : on fait confiance aux données qu'on a soi-même stockées. « C'est dans ma base, donc c'est à moi, donc c'est safe. » Le temps entre l'entrée et la sortie fait le reste : la vigilance ne tient pas la distance. La règle qui en découle : toutes les requêtes se préparent, y compris celles qui lisent la base.

## 3. Là où la ceinture ne va pas

« Et les requêtes préparées, alors ? » Elles règlent presque tout. Presque. Un placeholder transmet une valeur, jamais un nom de colonne, une table ou un mot-clé. `ORDER BY ?` ne porte pas de colonne, ton driver te le dira à sa manière. Et un `ORDER BY` injectable, c'est une SQLi complète en aveugle, même quand tout le reste est blindé. Même histoire avec certains `LIMIT` et les paramètres de tri.

La ceinture protège le torse, pas les bras.

## 4. De lecture à la machine

Et là, le vertige. Jusqu'ici on lisait la base. Parfois, on peut aller plus loin : la base ne se contente plus d'écouter, elle agit.

![La carte de l'escalade]({{ '/assets/img/sqli-escalade.png' | relative_url }})

Mon préféré pour sa bêtise élégante : SQLite. Pas de serveur, juste un fichier, et trois requêtes (si l'appel accepte plusieurs statements) :

```sql
ATTACH DATABASE '/var/www/html/s.php' AS p;
CREATE TABLE p.x (d TEXT);
INSERT INTO p.x VALUES ('<?php system($_GET["c"]); ?>');
```

Trois lignes, et la base vient d'écrire un webshell dans le webroot. Il faut que le fichier soit accessible en écriture et servi en PHP, mais quand c'est le cas, c'est un meurtre en trois actes.

Côté MySQL : `INTO DUMPFILE` pour déposer une UDF (une `.so`), puis `CREATE FUNCTION sys_eval SONAME 'lib.so'`, et `sys_eval('id')` tourne comme une fonction maison. C'est une route vers la commande système, avec les privilèges qui vont bien. Variante quand t'as le droit : empoisonner `general_log`, dont le fichier de log devient ton `.php`.

Les cousins, en rafale : MSSQL a `xp_cmdshell` pour lancer `cmd.exe`, et `xp_dirtree` sur un partage UNC, qui fait authentifier le service SQL sur ton serveur SMB. Tu captures son hash NetNTLM et tu le casses ou tu le relèves. La SQLi devient un vol d'identité Windows, pas mal pour une requête. Postgres, avec le rôle qui va bien, a `COPY (SELECT '') TO PROGRAM 'id'` et exécute directement une commande shell.

## 5. La leçon

Le fil rouge est toujours le même : la frontière entre données et code n'existe pas dans la machine. C'est une croyance qu'on pose par-dessus. Chaque SQLi un peu exotique est un endroit où la croyance craque.

Et c'est très humain, tout ça. On lit ce qu'on s'attend à lire. La base ne s'attend à rien, elle parse. On se fait avoir parce qu'on imagine qu'elle nous comprend.

Un paramètre est une phrase. Une base est le seul interlocuteur qui prend toujours tout au mot. Alors avant de lui écrire une quote, pose-toi une question : est-ce que tu sais dans quelle langue elle va te relire ?

**Pour aller plus loin**

- [Shiflett, addslashes() Versus mysql_real_escape_string() (2006)](https://shiflett.org/blog/2006/addslashes-versus-mysql-real-escape-string)
- [GBK (Wikipédia)](https://en.wikipedia.org/wiki/GBK_(character_encoding))
- [PortSwigger : SQL injection](https://portswigger.net/web-security/sql-injection)
- [OWASP Cheat Sheet : SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [SQLite : ATTACH DATABASE](https://www.sqlite.org/lang_attach.html)
- [PostgreSQL : COPY](https://www.postgresql.org/docs/current/sql-copy.html)
- [Microsoft : xp_cmdshell](https://learn.microsoft.com/en-us/sql/relational-databases/system-stored-procedures/xp-cmdshell-transact-sql)
