---
layout: post
title: "SSRF : le hop de trop"
category: web
---

Le SSRF, c'est le bug que tout le monde connaît et que personne ne corrige vraiment. Le scénario de base est trivial : une appli accepte une URL, va la chercher côté serveur, et te laisse lui faire viser `127.0.0.1` ou le metadata service du cloud. La première ligne de défense que tout le monde écrit, c'est une liste noire. Et c'est précisément là que ça devient intéressant.

## La liste noire ne marche pas

Un filtre naïf ressemble à ça :

```python
def is_safe(url):
    host = urlparse(url).hostname
    return host not in ("localhost", "127.0.0.1", "0.0.0.0", "169.254.169.254")
```

Tout ce qui suit passe sans transpirer.

### Les IP, c'est juste des nombres

Le parseur de la libc accepte à peu près tout ce qui ressemble de près ou de loin à une IPv4 :

```
http://2130706433/          # 127.0.0.1 en décimal
http://0x7f000001/          # en hexa
http://0177.0.0.1/          # en octal
http://127.1/               # les zéros à droite sont optionnels
http://127.0.0.1.nip.io/    # un domaine qui résout vers ce que tu veux
```

Et l'IPv6 :

```
http://[::1]/
http://[::ffff:127.0.0.1]/
http://[0:0:0:0:0:ffff:7f00:1]/
```

Le filtre compare des chaînes. Le client HTTP, lui, compare des adresses. Il suffit que les deux ne soient pas d'accord sur la représentation.

### Redirections et rebinding DNS

Deux techniques qui ne dépendent ni de l'encodage ni du parseur :

- **Redirection ouverte.** Le validateur voit `https://ta-vrai-domaine.tld/redirect?to=…` et laisse passer. Le serveur suit le `302` et se retrouve sur `http://10.0.0.5:8080/admin`. Le contrôle a eu lieu avant le saut, pas après.
- **DNS rebinding.** Un domaine avec un TTL de zéro qui répond d'abord l'IP publique de l'attaquant pour passer la validation, puis `127.0.0.1` au moment de la vraie requête. Les services type `1u.ms` ou `rbndr.us` existent pour ça. Si le code résout le nom lui-même pour vérifier puis laisse la lib HTTP le résoudre une deuxième fois, tu as gagné.

### Le parsing différentiel

C'est la famille que je préfère : quand deux bibliothèques lisent la même URL et n'en comprennent pas la même chose.

```
http://attacker.tld@127.0.0.1/
http://127.0.0.1\@attacker.tld/
http://127.0.0.1#@attacker.tld/
http://127.0.0.1%2f@attacker.tld/
```

Le `@` sépare le userinfo de l'hôte, sauf pour celui qui ne le sait pas. Le backslash est un séparateur pour certains parseurs WHATWG et un caractère quelconque pour d'autres. Le fragment `#` coupe l'URL pour l'un et pas pour l'autre. Le grand classique reste de faire valider l'URL par le front ou par un `urlparse` en Python, puis de la passer telle quelle à `curl`, à `requests` ou à `axios` sans re-vérifier l'hôte.

### D'autres schémas que HTTP

Une fois que tu contrôles l'URL, tu n'es plus limité à HTTP. `gopher://` permet d'envoyer des octets bruts sur n'importe quel port TCP et de lire la réponse :

```
gopher://127.0.0.1:6379/_*1%0d%0a$8%0d%0aflushall%0d%0a*3%0d%0a...
```

Avec ça, un Redis interne sans auth se laisse écrire une clé dans le crontab ou dans le répertoire web. Même chose pour du FastCGI sur le port 9000 ou un SMTP interne. `file://` lit des fichiers locaux quand le client HTTP suit le schéma. `dict://` et `ftp://` servent parfois à sonder un réseau interne.

### Le cloud

Le metadata service reste la cible qui fait pop les bounties les plus gras :

```
http://169.254.169.254/latest/meta-data/iam/security-credentials/
http://metadata.google.internal/computeMetadata/v1/   # en-tête Metadata-Flavor: Google requis
http://100.100.100.200/latest/meta-data/               # Alibaba
```

Sur AWS, IMDSv2 exige d'abord un `PUT` pour récupérer un token puis un `GET` avec l'en-tête `X-aws-ec2-metadata-token`. Un SSRF simple ne suffit plus, mais un SSRF qui contrôle les en-têtes ou le corps de la requête (gopher) reste une arme.

## Ce qui fonctionne vraiment

La liste noire d'hôtes est un pansement. Les seules défenses qui tiennent :

1. **Allowlist stricte** des domaines que le serveur a le droit de viser, avec un port et un schéma imposés. C'est contraignant, c'est le prix.
2. **Résolution unique.** Si une URL est validée, résoudre le nom, vérifier l'IP, et faire la requête sur *cette* IP avec un en-tête `Host` forcé. Ne donner jamais le nom à la lib HTTP après validation.
3. **Interdire les redirections**, ou les re-valider à chaque saut.
4. **Sortie réseau filtrée.** Un service qui ne doit joindre qu'internet n'a aucune raison d'atteindre `10.0.0.0/8`, `169.254.0.0/16` ou le loopback. Un proxy sortant avec allowlist règle le problème à la racine.
5. **IMDSv2 obligatoire**, et pas de rôle IAM sur les instances qui n'en ont pas besoin.

Le point à retenir : tu valides des noms ou des chaînes, et le CPU compare des adresses. Tant que ce décalage existe quelque part dans la chaîne, le SSRF est de retour.
