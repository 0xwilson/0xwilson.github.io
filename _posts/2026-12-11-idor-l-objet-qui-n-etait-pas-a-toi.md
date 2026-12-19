---
layout: post
title: "IDOR : l'objet qui n'était pas à toi"
category: web
---

L'IDOR — *Insecure Direct Object Reference* — est probablement le bug le plus rentable au raté : zéro outillage, zéro payload exotique, juste un identifiant qu'on change à la main. Et il est toujours là, en 2026, dans des API correctement authentifiées, avec du HTTPS partout et du code propre. Parce que le problème n'est pas dans la route, il est dans la vérification.

## Le motif

Un handler classique. L'utilisateur est authentifié, le token est valide, tout va bien :

```python
@app.get("/api/invoices/<int:invoice_id>")
def get_invoice(invoice_id):
    user = current_user()  # renvoie 401 si pas connecté
    return Invoice.find(invoice_id).to_json()
```

On vérifie *que* le demandeur est connecté. On ne vérifie pas que *cette facture* lui appartient. Le token a fait son travail — il a juste été utilisé à la place du contrôle d'autorisation. C'est ce qu'on appelle BOLA dans la taxonomie OWASP API.

Avec deux comptes — un à toi, un à ta cible — tu t'assois sur la plateforme, tu ouvres une facture à toi, et tu incrémentes l'ID. Si les identifiants sont séquentiels, une boucle de dix lignes te sort tout le chiffre d'affaires de la boîte.

## UUID n'est pas une correction

Le premier réflexe des équipes, c'est de passer à des UUID. Ça change la donne contre la découverte, pas contre le bug. Un UUID fuit vite : dans un export, un lien partagé, un webhook mal signé, une réponse d'API un peu trop bavarde qui liste les objets d'un autre. Et une fois que tu as l'UUID, le manque de contrôle est toujours là. L'ID non devinable est une défense en profondeur, pas une autorisation.

## Où ça se cache

Les endroits que je regarde systématiquement :

- **Les méthodes HTTP alternatives.** Le contrôle est peut-être sur `GET`, pas sur `DELETE`, `PATCH` ou `PUT`. Une suppression d'objet qui ne vérifie pas le propriétaire casse plus fort qu'une simple lecture.
- **Les anciennes versions.** `/api/v2/orders/42` est peut-être protégé, `/api/v1/orders/42` est toujours en ligne. Le legacy, c'est le plat de résistance.
- **Les identifiants imbriqués.** `GET /projects/12/members/5` : on vérifie que tu as accès au projet 12, mais pas que le membre 5 en fait partie — ou l'inverse, on vérifie l'accès au membre sans vérifier le projet. Les deux paramètres sont des points d'entrée.
- **Les actions en masse.** Un endpoint qui prend une liste d'IDs en corps de requête. Le développeur vérifie le premier, ou compte sur le fait que « normalement le front n'envoie que les tiens ».
- **Les fichiers.** `/attachments/download/1337` : le nom du fichier n'est pas une autorisation, même quand il est hashé.
- **Le statut de la réponse.** Un `404` pour un objet qui existe mais ne t'appartient pas, c'est propre. Un `403` te dit que l'objet existe ; c'est déjà une fuite d'énumération, et parfois un pas vers un autre bug.

## Les signaux qui doivent te faire tilter

- Des identifiants purement numériques dans une URL d'API, surtout avec des endpoints voisins qui, eux, restreignent par utilisateur.
- Un objet qui contient d'autres objets avec leurs propres IDs : chaque ID est une porte.
- Une appli multi-tenant avec un id de tenant dans le token *et* un id de ressource dans le chemin. Quelqu'un, quelque part, a oublié de comparer les deux.
- Un header `X-User-Id`, `X-Org-Id` ou `X-Tenant` accepté tel quel. Si le serveur fait confiance à l'en-tête au lieu de le dériver du token, tu es à une requête d'être quelqu'un d'autre.

## Le contrôle, cette fois au bon endroit

La seule structure qui tient, c'est de rendre l'ID impossible à abuser parce que la requête ne peut pas le sortir du périmètre de l'utilisateur :

```python
@app.get("/api/invoices/<int:invoice_id>")
def get_invoice(invoice_id):
    user = current_user()
    # filtre par propriétaire dans la requête elle-même
    invoice = Invoice.find_by(id=invoice_id, owner_id=user.id)
    if invoice is None:
        abort(404)  # pas 403 : on ne confirme pas l'existence
    return invoice.to_json()
```

Pour de vraies garanties, on centralise le contrôle — middleware, policy, ou Postgres RLS — plutôt que de le réécrire à chaque handler et d'en oublier un sur trois.

Un IDOR, ça se corrige en dix minutes et ça se rate pendant des années. Le correctif coûte moins cher que le bounty.
