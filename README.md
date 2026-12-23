# Des Cendres au Sang · console de campagne

Console de meneur pour *Des Cendres au Sang*, campagne Dune en trois actes (Système Mélange, ou Les Agents de Dune).
Édition autonome : elle fonctionne sans compte claude.ai et sans connexion internet. Il suffit d’ouvrir `index.html` (double-clic), depuis un dossier, une clé USB, GitHub Pages, itch.io ou La Scénariothèque.

> Ce dépôt contient tous les secrets du scénario. Joueurs, passez votre chemin.

Version 3.12 : les trois actes, *Le Poids du Nom*, *Le Prix de l’Épice* et *L’Eau des Morts*. La campagne commence par la séance zéro, dans la console elle-même : la table crée le monde natal et la Maison en cinq étapes, la fiche s’affiche en direct sur l’écran partagé, et le sceau applique tout (Domaines, Traits, vocation, fief tenu, devise sur l’écran et les téléphones). Après le Prologue, la scène d’introduction *La Hayate* apprend les règles en six leçons, une par agent : la navette familiale est sabotée en vol, et la table finit par décider si les deux héritiers voyageront encore ensemble. Les deux intermèdes, Le Lion et le Loup et Le Pavillon, se lisent sur le téléphone de chaque joueur.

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

- Ouvrez `index.html` et choisissez « Je mène la partie » : ce navigateur s’en souvient. Un joueur qui ouvre la même adresse choisit « Je suis joueur » et ne voit que l’écran des Agents. Le Cabinet règle le système de règles, le guidage (Débutant ou Expérimenté) et le thème.
- **Ouvrir l’écran des Agents** ouvre l’écran des joueurs : faites glisser la fenêtre sur le vidéoprojecteur. Les deux fenêtres restent synchronisées dans le même navigateur.
- **Téléphones en direct** (Cabinet › Ouvrir le direct) : chaque joueur scanne une seule fois le **QR de son agent** (Maisonnée). Son téléphone ouvre une fiche que lui seul voit (vidéo, secrets, atouts, complications, seuils), puis suit la partie : Maison, carte, écran partagé et dossier. Rien à installer, aucun compte.
- Le direct passe par trois relais publics gratuits (protocole MQTT : Eclipse, HiveMQ, EMQX), prévus pour des essais et sans garantie. Tout part chiffré (AES 256) et la clé n’est que dans les QR : ne les diffusez pas hors de la table. Chaque agent a sa propre clé. La console du MJ doit rester ouverte. Chaque MJ a ses propres clés, gardées dans son navigateur et absentes du fichier de sauvegarde : sur un autre ordinateur, les joueurs rescannent une fois.
- **Sans réseau, ou sans le direct** : le **QR de mise à jour** (Cabinet) emporte la Maison, la carte et les derniers éléments montrés ; le QR de l’agent est alors à rescanner après chaque Tableau.
- **Boîte Les Agents de Dune** (Cabinet) : si vous jouez avec, le pilote affiche un encart « Sur la table » qui nomme les cartes et les plans à sortir. Sans la boîte, l’encart disparaît.
- **Plans interactifs** : dans six Tableaux (Manufactures, Concession, Désert profond, Veine du Sud, Seuil, raid), un plan avec des pions à glisser, le ver qui approche et la tempête. L’œil le projette aux joueurs, qui voient les pions bouger. Ces deux plans sont des dessins originaux.
- **Modifier un texte** (mode Expérimenté) : un crayon suit chaque texte modifiable. Entrée enregistre, Échap annule, et l’on peut rétablir le texte d’origine.
- **Plein écran** : l’icône en coin de la carte et des plans ; Échap pour en sortir.
- Sur le téléphone, une barre en bas donne l’écran partagé, la fiche personnelle (après lecture du QR de l’agent), la Maison, l’Atlas, les Visages et les règles.
- Cabinet › **Textes à lire** : version resserrée pour la lecture à voix haute, ou texte intégral.

## Sauvegarder

Cabinet › Sauvegarde de la campagne › **Sauvegarder (.json)**. **Restaurer** recharge un fichier ; **Repartir de zéro** efface la partie de ce navigateur.

## Publier

- **GitHub Pages** : *Settings › Pages*, branche `main`, dossier `/ (root)`.
- **itch.io** : projet de type HTML, archive .zip avec `index.html` à la racine, « This file will be played in the browser ».
- **La Scénariothèque** : l’archive .zip en pièce jointe du scénario.

---

Auteur : Aurélien Cador · Édition : Claude.ai · Illustrations : Muse. Système Mélange, variante maison à usage personnel dérivée de *Dune : Aventures dans l’Imperium* (Modiphius, Arkhane Asylum Publishing). Univers Dune de Frank Herbert. Création de fan, non officielle ; aucun logo officiel.
