# Des Cendres au Sang · console de campagne

Console de meneur pour *Des Cendres au Sang*, campagne Dune en trois actes (Système Mélange, ou Les Agents de Dune).
Édition autonome : elle fonctionne sans compte claude.ai et sans connexion internet. Il suffit d’ouvrir `index.html` (double-clic), depuis un dossier, une clé USB, GitHub Pages, itch.io ou La Scénariothèque.

> Ce dépôt contient tous les secrets du scénario. Joueurs, passez votre chemin.

Version 1.2 : Acte I, *Le Poids du Nom*, et Acte II, *Le Prix de l’Épice*. La campagne commence par la séance zéro : la table crée sa Maison dans la Forge (https://reremigno.github.io/Dune_forge_planetologie/), puis colle le code obtenu dans la console. Le monde natal, la devise, la vocation, les Domaines, les Traits et le fief tenu sont repris, et la devise apparaît sur l’écran et les téléphones des joueurs. Les deux intermèdes, Le Lion et le Loup et Le Pavillon, se lisent sur le téléphone de chaque joueur. L’Acte III viendra dans une version suivante.

## Contenu du dossier

| Élément | Rôle |
|---|---|
| `index.html` | La console du MJ (onglets Cabinet, Tableau en cours, La Maison, Archives, Registre, Maisonnée, Atlas, Visages, Puissances) |
| `index.html#agents` | L’écran des Agents, à ouvrir sur le vidéoprojecteur |
| `fiche.html` | La fiche d’agent vierge, en couleur, à imprimer |
| `app.js`, `style.css` | Le programme et la mise en page |
| `base-locale.js` | La base de cette édition, enregistrée dans le navigateur, avec ses migrations de version en version |
| `data/donnees.js` | Les textes et données de la campagne, embarqués pour fonctionner sans serveur (`data/*.json` en sont la version lisible) |
| `fonts/`, `lib/` | Les polices (Cinzel, EB Garamond, licence OFL) et le générateur de QR codes, inclus pour fonctionner hors ligne |
| `img/` | Les illustrations, en fichiers séparés |
| `livres/` | Les livres en PDF, et leurs pages en images pour la lecture dans la console |

## Pendant la partie

- Ouvrez `index.html` : c’est la console du MJ. Le Cabinet règle le système de règles, le guidage (Débutant ou Expérimenté) et le thème.
- **Ouvrir l’écran des Agents** ouvre l’écran des joueurs : faites glisser la fenêtre sur le vidéoprojecteur. Les deux fenêtres restent synchronisées dans le même navigateur.
- Sans base partagée, les téléphones ne suivent pas la partie en direct : après chaque Tableau, montrez-leur le **QR de mise à jour** (Cabinet).

## Sauvegarder

Cabinet › Sauvegarde de la campagne › **Sauvegarder (.json)**. **Restaurer** recharge un fichier ; **Repartir de zéro** efface la partie de ce navigateur.

## Publier

- **GitHub Pages** : *Settings › Pages*, branche `main`, dossier `/ (root)`.
- **itch.io** : projet de type HTML, archive .zip avec `index.html` à la racine, « This file will be played in the browser ».
- **La Scénariothèque** : l’archive .zip en pièce jointe du scénario.

---

Auteur : Aurélien Cador · Édition : Claude.ai · Illustrations : Muse. Système Mélange, variante maison à usage personnel dérivée de *Dune : Aventures dans l’Imperium* (Modiphius, Arkhane Asylum Publishing). Univers Dune de Frank Herbert. Création de fan, non officielle ; aucun logo officiel.
