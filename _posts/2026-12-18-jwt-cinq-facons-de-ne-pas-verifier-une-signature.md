---
layout: post
title: "JWT : cinq façons de ne pas vérifier une signature"
category: crypto
---

Les JWT devaient simplifier l'auth entre services. En pratique, ils ont inventé une nouvelle catégorie de bugs : des parseurs qui se contredisent, des algorithmes négociables, et des secrets partagés qui ne sont pas des secrets. Voici les cinq erreurs que je vois encore passer en revue, avec le payload qui va avec.

## 1. `alg: none`

Le plus vieux, et il continue de marcher. Quand le header du token dit `"alg": "none"`, le JWT n'est plus signé. Une bibliothèque distraite le lit, se dit « pas d'algorithme, pas besoin de vérifier » et accepte un token forgé.

```
eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxIiwicm9sZSI6ImFkbWluIn0.
```

Note le point final : une signature vide. Rien à casser, tu fabriques juste un token avec le rôle que tu veux.

## 2. Confusion RS256 → HS256

Le JWT contient son propre algorithme dans son header. Le serveur a configuré une clé publique RSA pour vérifier les tokens en RS256, mais le code lit l'algorithme *dans le token* et s'adapte. Tu fais alors signer en HS256 en utilisant la clé publique — qui est, comme son nom l'indique, publique — comme secret HMAC. La lib vérifie avec la même clé, la signature passe, et tu es admin.

```
# La clé publique est dans /.well-known/jwks.json ou sur n'importe quelle page
jwt_tool token.jwt -X k -pk public.pem
```

La correction est bête : imposer l'algorithme côté serveur et ignorer le header. Le header `alg` ne s'utilise jamais pour *décider* de la vérification.

## 3. Le secret qui n'en est pas un

Quand HS256 est utilisé avec une clé faible, les modes 16500 et 16501 de hashcat la cassent à la vitesse de l'éclair :

```bash
hashcat -m 16500 token.jwt ~/wordlists/rockyou.txt
```

Passe encore le mot de passe par défaut. Passe encore le nom de la boîte. Mais je vois régulièrement `secret`, `changeme` ou `your-256-bit-secret` en production, et une fois le secret connu, tu signes n'importe quoi : plus besoin d'autre chose.

## 4. `kid` et `jku` : quand le serveur va chercher sa clé lui-même

Le header `kid` (key ID) sert au serveur à choisir la bonne clé. Si il sert de chemin ou de requête SQL, c'est un dossier ouvert :

```
{"alg":"HS256","kid":"../../../../dev/null"}
{"alg":"HS256","kid":"' UNION SELECT 'secret'--"}
```

Avec `/dev/null`, la clé de vérification devient le fichier vide ; le secret est la chaîne vide, que tu connais. Et `jku` ou `x5u` font encore plus fort : ils pointent le serveur vers une URL qui contient ton propre JWK. Si le serveur suit l'URL, tu fournis la clé et ta signature, le tour est joué.

## 5. Les claims qu'on ne vérifie jamais

Même avec une signature valide, un JWT peut être accepté hors contexte si personne ne regarde :

- **`exp` ignoré.** Un token volé reste valable indéfiniment.
- **`aud` non contrôlé.** Le token émis pour l'appli A est accepté par l'API B, qui partage le même secret.
- **`iss` non contrôlé.** Même chose dans l'autre sens : un émetteur tiers peut fabriquer des tokens pour ton audience.
- **Rôle lu dans le token.** Un token émis avant un changement de droits continue de dire « admin » jusqu'à expiration. Si les rôles vivent dans le token, il faut garder les durées de vie courtes — et refuser les tokens après une révocation.

## La checklist qui tient

1. L'algorithme est fixé côté serveur, le header `alg` est ignoré.
2. RS256 ou ES256 avec une paire de clés, et une clé de taille correcte. Pas de HS256 à secret partagé entre trois services.
3. `exp`, `nbf`, `aud`, `iss` sont tous validés, avec la tolérance d'horloge la plus petite possible.
4. `kid` est mappé sur une liste finie de clés connues, jamais concaténé dans un chemin ou une requête.
5. `jku` et `x5u` sont désactivés, ou limités à des hôtes de confiance.
6. Les tokens vivent peu, et une révocation existe pour les cas graves.

Un JWT signé ne dit pas « c'est légitime ». Il dit seulement « la personne qui a la clé a produit ce contenu ». Toute la sécurité est dans la réponse à : qui d'autre a la clé, et qui a le droit de l'utiliser.
