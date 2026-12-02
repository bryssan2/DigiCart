# DigiCart - Notes de développement

## État initial

- Dépôt : pas encore un dépôt Git initialisé dans l'environnement inspecté.
- Stack : aucune stack applicative détectée.
- Fichiers existants au démarrage : `.mcp.json` et `.github/copilot-instructions.md`.
- Contexte testé : la racine ne contient ni `package.json`, ni route, ni composants, ni styles applicatifs.

## Décision de l'étape 2

Comme aucun projet frontend existant n'est disponible, cette étape utilise une base HTML/CSS/JavaScript statique et sans dépendance.

Cette base permet de livrer et tester immédiatement un design system isolé sans inventer une migration ou une infrastructure inutile. Elle ne constitue pas encore une page produit.

## Commandes

- Build : aucun build requis pour cette étape.
- Aucun serveur de développement n'est installé dans l'environnement.
- La prévisualisation a été servie temporairement par `HttpListener` PowerShell pour les tests, puis arrêtée.

## Structure créée

- `index.html` : accueil général narratif (étape 6).
- `pages/style-guide.html` : laboratoire de style isolé, conservé hors de l'accueil.
- `styles/tokens.css` : couleurs, typographies, espacements, rayons, ombres, bordures, mouvement.
- `styles/components.css` : composants UI et composants collage.
- `styles/lab.css` : mise en page du laboratoire.
- `scripts/lab.js` : sélection interactive accessible des cartes.
- `styles/home.css` et `scripts/home.js` : présentation, animations et commandes propres à l'accueil.
- `pages/` : routes futures.
- `components/ui/` : composants d'interface réutilisables.
- `components/collage/` : éléments visuels réutilisables.
- `cards/data/` : données des futurs modèles.
- `cards/renderers/` : rendus des futurs modèles.
- `animations/` : modes de révélation futurs.
- `creation/` : données temporaires de personnalisation futures.
- `payments/` : adaptateurs de paiement futurs.
- `publishing/` : liens et expiration futurs.
- `sharing/` : copie et partage futurs.
- `export/` : export image futur.
- `storage/` : stockage photo futur.

## Connexions

- GitHub : non vérifié.
- Netlify : déjà évoqué par le propriétaire, mais aucune configuration locale présente.
- Backend / base de données : migration Supabase et fonctions Edge ajoutées localement; rien n'est déployé.
- Stockage photo : bucket privé décrit dans la migration; il n'existe pas encore côté projet distant.
- Paiement Jeko : adaptateur et webhook ajoutés localement; configuration distante et secrets absents, aucun paiement réel.
- Export image : rendu PNG côté navigateur ajouté; non validé sur appareils/navigateurs réels.

## Palette

La palette de départ est conservée comme base et testée visuellement dans le laboratoire. Les choix principaux restent :

| Rôle | Couleur | Ratio approximatif sur blanc cassé |
|---|---|---|
| Noir encre | `#171717` | 17.6:1 |
| Papier | `#F5F0E6` | 1.15:1 si utilisé comme texte |
| Blanc cassé | `#FFFDF8` | 1.04:1 pour le noir |
| Rose vif | `#F43F8C` | 3.6:1 sur blanc cassé |
| Orange | `#FF6B35` | 2.9:1 sur blanc cassé |
| Jaune moutarde | `#E8B923` | 1.7:1 sur blanc cassé |
| Bleu cobalt | `#3155D9` | 5.7:1 sur blanc cassé |
| Vert lime | `#B7D93D` | 1.2:1 sur noir |

Le rose, l'orange et le jaune ne sont pas utilisés comme fond de texte courant. Le noir sur jaune et vert a été privilégié. Le bleu cobalt peut servir de surface avec texte blanc. Le rose, l'orange et le jaune servent d'accents, bordures ou surfaces décoratives.

Les ratios doivent être recalculés avec l'outil final dès que les polices, tailles et états seront figés.

## Typographies

Trois associations sont présentées côte à côte dans le laboratoire :

1. Anton + Permanent Marker + DM Sans.
2. Bebas Neue + Caveat Brush + DM Sans.
3. Anton + Caveat Brush + DM Sans.

La police de page reste à validation. Les associations chargées depuis Google Fonts sont une proposition visuelle; elles doivent être hébergées localement avant un déploiement public si les performances ou la disponibilité du réseau l'exigent.

## Décisions provisoires

- Aucun compte utilisateur.
- Anniversaire est la seule catégorie créable.
- L'interface ne doit pas afficher de fausses données de paiement.
- Les images de référence jointes sont utilisées comme inspiration; aucun asset des références n'est promu comme définitif.
- Le laboratoire ne contient aucune page fonctionnelle du parcours produit.

## Risques

- Le projet est vierge : les routes, le backend et le déploiement n'ont pas de base réelle.
- La page laboratoire est volontairement statique, donc la réutilisation dans un framework futur devra être adaptée.
- Les polices externes peuvent échouer hors ligne.
- Les références visuelles jointes ne sont pas intégrées comme assets permanents dans cette étape.

## Tests prévus lors de cette étape

- Chargement sur un serveur local.
- Vérification sans scroll horizontal.
- Vérification des composants au clavier.
- Vérification de `prefers-reduced-motion`.
- Vérification des trois associations typographiques.

## Tests réalisés

- Vérification statique du fichier HTML, des styles et du script.
- Prévisualisation HTTP locale démarrée avec le serveur PowerShell intégré à Windows.
- Résultats HTTP : `/` `200`, `/styles/lab.css` `200`, `/scripts/lab.js` `200`.
- Python et Node ne sont pas disponibles dans cet environnement; aucun runtime supplémentaire n'a été installé.
- Aucun test navigateur, mobile réel ou capture visuelle n'a encore été effectué.

## Étape 3 - expérience destinataire

- Page isolée : `pages/recipient-test.html`.
- Paramètres : `fixture=photo|no-photo|long-message`, `model=pop-party|type-explosion|birthday-magazine|retro-mixtape|memory-book|doodle-love`, `reveal=gift`.
- `motion=off` affiche directement la carte. Les modes de révélation non `gift` sont signalés et affichent la carte sans animation.
- Les données de démonstration sont dans `cards/data/recipient-fixtures.js`; le mouvement du cadeau est indépendant dans `animations/gift-reveal.js`.
- L'animation dure environ 1,74 s : le geste du ruban démarre, le couvercle s'élève, puis lueur et confettis apparaissent; la carte reste ensuite à l'écran.
- Le ruban est activable au toucher, au clic et au clavier (Entrée/Espace). « Passer l'animation » révèle la carte; « Revoir l'animation » réinitialise le cadeau.
- `prefers-reduced-motion` et `motion=off` permettent de lire la carte directement.
- Le son synthétique est désactivé par défaut et ne joue qu'après activation du contrôle et interaction. Il est omis si Web Audio n'est pas disponible.
- L'illustration photo est un SVG local fictif. Le bouton de téléchargement reste désactivé : export non raccordé.
- Le logo d'accueil officiel n'étant pas fourni, l'en-tête utilise uniquement le mot-symbole texte DigiCart comme lien.
- Cette page de test partage la racine `index.html` avec le laboratoire de l'étape 2; aucun accueil produit n'existe encore.
- Limites : aucun service serveur, paiement ou partage n'est raccordé; test sur appareil Android modeste restant à faire.

### Vérifications étape 3

- HTTP local : la page et ses cinq ressources directes répondent `200`.
- Navigateur : parcours invitation → ruban → carte vérifié; bouton « Passer l'animation » et remise à zéro via « Revoir l'animation » vérifiés.
- `prefers-reduced-motion: reduce` : la carte apparaît sans attendre l'animation.
- Mode `motion=off`, jeu sans photo et jeu long affichent les contenus attendus; le bouton de téléchargement reste désactivé.
- Largeur navigateur 360 px : `scrollWidth` égal à la largeur de contenu après correction du débordement horizontal; message long visible sur toute sa hauteur.
- Aucun appareil Android physique, test hors ligne ou audition du son n'a été validé.

### Ajustement de la révélation (storytelling)

- Le parcours reste en deux gestes : « Ouvrir ma carte », puis tirer/toucher le ruban.
- Après ouverture du cadeau, la carte apparaît entière; le titre tombe avec un léger rebond; la photo oscille horizontalement; le texte apparaît avec un effet machine à écrire.
- Durée de la séquence complète : environ 4,8 à 5 s, le texte étant révélé en 450 à 1 650 ms selon sa longueur. L'état final arrête les effets et laisse la carte stable.
- Le typewriter garde le texte complet accessible aux lecteurs d'écran; sa copie visuelle est décorative. « Passer », `motion=off` et reduced-motion montrent le texte complet sans animation.
- « Pour toi, [prénom]. », le microtexte « Le son est facultatif. » et le rappel « Cette carte est disponible pendant 30 jours. » suivent les textes de référence.
- Le contrôle audio alterne entre « Activer le son » et « Couper le son ». Les modes skip, `motion=off` et reduced-motion aboutissent directement à l'état de lecture.
- Vérification navigateur : arrivée de la carte, animation du titre, animation photo, progression du texte sur le message long (491 caractères), puis état final avec le texte complet.
- Vérification à 360 px : largeur de page sans débordement horizontal; carte et message restent visibles.
- Réduction de mouvement testée : tous les caractères apparaissent immédiatement. Le bouton de rejeu réinitialise aussi la progression.
- Le message demeure sélectionnable et lisible; l'export reste désactivé.

## Étape 4 - mode Birthday Cake

- Mode indépendant activé par `reveal=cake`; `reveal=gift` conserve l'expérience Gift Box. Les liens de test permettent de basculer entre les deux modes en conservant le modèle et le jeu de données.
- Fichiers ajoutés : `animations/cake-reveal.js` et `styles/cake-reveal.css`. `pages/recipient-test.html` reçoit le gâteau et ses commandes; `scripts/recipient.js` choisit le mode selon le paramètre.
- Le gâteau est un SVG/CSS léger avec trois bougies, flammes animées, fumée et étincelles; aucune musique.
- Le bouton tactile « Souffler les bougies » est le chemin principal. Le micro ne demande aucune autorisation au chargement : uniquement après le bouton facultatif, et seulement en contexte sécurisé (`isSecureContext`).
- Micro refusé, absent, navigateur non compatible ou HTTPS requis : message explicite; le bouton tactile reste utilisable. La piste audio est arrêtée après détection, expiration, réinitialisation ou extinction tactile.
- L'extinction déclenche fumée puis étincelles; la révélation de la carte réutilise la séquence visuelle déjà en place, sans modifier `animations/gift-reveal.js` ni le design system.
- Commandes passer/revoir, option sonore sans musique, reduced-motion et état final de lecture sont conservés.

### Vérifications étape 4

- Micro accepté : flux audio synthétique de test fourni après clic explicite; détection du souffle simulée et carte révélée. Appel micro avant le tap : zéro.
- Micro refusé (`NotAllowedError`) : notice dédiée; bouton tactile a éteint les bougies et révélé la carte.
- Micro indisponible : notice dédiée; bouton tactile a éteint les bougies et révélé la carte.
- Contexte non sécurisé : demande micro bloquée avec explication; bouton tactile toujours opérationnel.
- Bouton principal, passer l'animation et rejeu vérifiés; `prefers-reduced-motion` donne immédiatement un état de lecture complet.
- Gift Box vérifié après ajout du mode cake : seul le cadeau s'affiche en mode `gift`, le ruban mène toujours à la carte; `animations/gift-reveal.js` inchangé.
- La page et ressources locales cake, gift, contrôleur destinataire et typewriter répondent HTTP `200`.
- Limite : les cas autorisé/refusé sont simulés dans le navigateur; aucun test avec un vrai micro ni appareil Android n'a été effectué.

## Étape 5 - mode Magical Card

- Mode indépendant sélectionné par `reveal=magical-card`; Gift Box et Birthday Cake gardent leurs contrôleurs et leur parcours. Le contenu destinataire reste séparé de l'animation et reçoit le prénom, le message, la photo facultative et le modèle par paramètres/données.
- Fichiers ajoutés : `animations/magical-card-reveal.js` et `styles/magical-card-reveal.css`. `pages/recipient-test.html` contient la couverture et les volets; `scripts/recipient.js` orchestre la sélection des trois modes et les états de lecture.
- La couverture papier/collage s'ouvre en une séquence CSS de 1,75 s : retrait de la couverture, déploiement échelonné des quatre volets, puis stabilisation de la carte. Pas de 3D temps réel.
- « Passer l’animation », « Revoir l’animation », `motion=off` et `prefers-reduced-motion` aboutissent à des états cohérents. Le mode Magical Card n'émet pas de son automatiquement; le contrôle sonore facultatif reste désactivé par défaut.
- Le message long s'étend naturellement et reste lisible; aucune largeur horizontale non voulue n'est apparue à 360 px. La page conserve un défilement vertical naturel lorsque le message est long.
- La carte Magical utilise une composition collage commune avec label et accent du modèle; les six rendus artistiques distincts ne sont pas encore intégrés dans cette scène.

### Matrice initiale de compatibilité

Chaque modèle reste à tester avec les trois jeux de données dans Magical Card. Aucun modèle n'est déclaré incompatible à ce stade.

| Modèle | Avec photo | Sans photo | Message long | Statut |
|---|---|---|---|---|
| POP PARTY | À tester | À tester | À tester | À valider |
| TYPE EXPLOSION | À tester | À tester | À tester | À valider |
| BIRTHDAY MAGAZINE | À tester | À tester | À tester | À valider |
| RETRO MIXTAPE | À tester | À tester | À tester | À valider |
| MEMORY BOOK | À tester | À tester | À tester | À valider |
| DOODLE LOVE | À tester | À tester | À tester | À valider |

### Vérifications étape 5

- Parcours Magical Card vérifié en animation, passer, rejeu, message long (491 caractères), avec photo et sans photo. État final : carte visible, couverture retirée et commande de rejeu disponible.
- `prefers-reduced-motion` et `motion=off` vérifiés : carte complète immédiatement visible, animations désactivées. À 360 px, `scrollWidth` égale `clientWidth` (345 px dans la fenêtre navigateur).
- Gift Box, Birthday Cake et Magical Card testés après intégration avec une seule scène de révélation visible à la fois; chaque mode mène à la carte. Aucun `pageerror`; le téléchargement reste désactivé.
- Vérification visuelle navigateur effectuée sur Magical Card mobile. Limites : aucun appareil Android physique n'a été testé; la matrice des six modèles et leurs trois fixtures reste à compléter, et les formes graphiques propres à chaque modèle ne sont pas encore rendues dans cette scène.

## Étape 6 - accueil général

- L'accueil du storytelling « Une pensée prend forme » remplace la page labo à la racine; le laboratoire validé est préservé dans `pages/style-guide.html`. Les références visuelles partagées ont guidé le collage éditorial asymétrique; aucune image de référence n'est copiée comme asset.
- Les six scènes racontent l'intention, les raisons d'envoyer une carte, les six modèles, la personnalisation, le passage au lien puis le CTA. La page Anniversaire reste l'unique catégorie montrée; aucune catégorie future n'est liée.
- Les six aperçus miniatures ont des compositions CSS/SVG correspondant aux descriptions réelles des modèles. Ce sont des aperçus éditoriaux, pas les rendus finaux exportables ni une sélection fonctionnelle.
- Une animation légère par scène : contour et fragments du hero, notes qui convergent, modèles qui se posent, prénom/message/photo dans l'ordre, carte qui rejoint le téléphone avant l'apparition du lien, puis composition finale stable. Pas de séquence épinglée, parallaxe ou animation continue.
- Mobile : navigation complète conservée; galerie des modèles à défilement natif avec commandes explicites; les mouvements sont simplifiés. Le mouvement se désactive avec `prefers-reduced-motion`, y compris si le réglage change pendant la visite.
- Les CTA de création pointent temporairement vers l'ancre des modèles anniversaire : le parcours de création n'existe pas encore dans l'application. « Pas de compte à créer » est affiché conformément à la décision produit et à l'absence de compte dans le MVP; cela ne constitue pas un test de production.
- Le prix présenté est `700 FCFA par carte`. Aucun paiement n'est implémenté ou déclaré connecté.

### Vérifications étape 6

- Navigateur : six scènes et six modèles présents; navigation principale et CTA ancrés vers des sections existantes; aucune catégorie future ni lien d'ancre cassé.
- Viewports vérifiés : 320, 360, 768, 1024 et 1280 px. La largeur défilable de la page égale sa largeur client dans chaque cas; la navigation demeure visible. La galerie est défilable sur mobile/tablette et entièrement présentée sur grand écran.
- Commande « modèles suivants » testée : la galerie mobile se déplace d'une carte; modèle de début et modèle de fin présents.
- `prefers-reduced-motion` testé : défilement natif et éléments visuels visibles sans transformation animée. Aucun `pageerror`.
- Aperçus du hero, des six modèles et de la personnalisation contrôlés visuellement sur mobile. Le texte de la carte reste dégagé de l'emplacement photo facultatif après ajustement.
- Limites : le parcours de création, le paiement et le partage ne sont pas raccordés; les CTA amènent au catalogue illustratif. Aucun appareil Android physique, réseau lent ou déploiement de production n'a été testé.

### Ajustements éditoriaux et hero

- Retour rédaction : les aperçus de modèles affichent désormais uniquement leur nom; les compteurs de scène et le texte d'aide sous la galerie ont été retirés. L'accroche finale ne comporte plus de surtitre.
- Les formulations de photo précisent l'option sans « si tu veux » (« avec ou sans photo », « photo en option »). Le catalogue dit « Des univers différents : à toi de choisir celui qui lui ressemble »; le repère final est « 6 modèles · 700 FCFA par carte ».
- Évaluation hero : ne pas ajouter de grande photo générique ni disperser plusieurs cartes autour du titre. Le storytelling demande une carte encore vierge et trois fragments, tandis qu'aucune photo de marque ou photo produit validée n'est disponible; une grande image ferait croire à un modèle déjà choisi et diluerait l'intention. La piste recommandée est de garder la carte vierge centrale et les fragments séparés; envisager une image seulement lorsqu'un asset DigiCart original et pertinent sera fourni.
- Vérification après retouches : aucun numéro de scène, surtitre final, texte d'aide de galerie ou ancienne formulation relevés; les six cartes affichent uniquement leur nom sous le visuel. À 360 px, pas de débordement horizontal et aucune erreur navigateur.
- Ajustement visuel : espacement de 15 px ajouté entre les aperçus et les noms des modèles. À la demande du propriétaire, le grain papier des fonds hero et CTA final est retiré; ceux-ci utilisent le papier beige uni. Le demi-teinte demeure uniquement dans POP PARTY et dans le cadre photo décoratif, où il fait partie du traitement d'image du modèle.
- Vérification après retouche : 15 px mesurés entre les visuels et les titres sur desktop et mobile; fonds généraux sans image de texture; aucun débordement à 360 px ni erreur navigateur.
- Interaction demandée : au survol avec un pointeur, chaque modèle se soulève de 6 px en 240 ms puis revient à sa position. L'effet ne dépend pas du touch et est désactivé avec `prefers-reduced-motion`.
- Vérification navigateur : survol mesuré à `translateY(-6px)`; transition CSS de 240 ms; sous `prefers-reduced-motion`, aucune transformation. Aucun débordement mobile ni erreur navigateur.
- Nouvelle séquence hero : repère → titre → texte → CTA principal → CTA secondaire → carte qui se dessine → fragments successifs. Le contrôleur attend deux frames avant d'ouvrir la séquence afin que son état initial soit rendu.
- Les CTA se soulèvent et grandissent légèrement au survol; au toucher, ils s'enfoncent brièvement. La carte hero, les notes, le cadre, les aperçus de personnalisation et la carte/téléphone du partage ont des retours de mouvement discrets au survol, sans comportement de faux bouton.
- `prefers-reduced-motion` annule les apparitions différées et les états de survol, tout en gardant visibles les éléments.
- Contrôle statique effectué sur les sélecteurs, délais et fallback reduced-motion. Vérification navigateur non terminée : la page locale ouverte n'était pas accessible aux outils de pilotage (page ID introuvable).

## Étape 7 - page Anniversaire et modèles 1 et 2

- Ajout de `pages/birthday.html` avec sa propre identité festive, son entrée narrative et six emplacements alimentés par `cards/data/birthday-models.js`.
- Fichiers clés : `styles/birthday.css`, `scripts/birthday.js`, `index.html`, `pages/recipient-test.html`, `cards/data/recipient-fixtures.js`, `scripts/recipient.js`, `styles/recipient.css` et `styles/magical-card-reveal.css`.
- POP PARTY et TYPE EXPLOSION sont les seuls modèles actifs et disposent chacun d’une composition distincte; les quatre autres noms officiels restent visibles avec « Aperçu en préparation », sans rendu inventé ni action.
- La source unique de données modèle alimente la galerie et la page destinataire. Les aperçus utilisent des graphismes CSS et l’illustration locale de démonstration; aucune image jointe comme référence n’est copiée.
- Les CTA des deux modèles ouverts le mènent à `pages/recipient-test.html` avec `model`, `fixture=photo` et `reveal=gift`. Cette page reste une démonstration avec données fictives, pas un vrai formulaire de personnalisation; export, paiement et partage restent non raccordés.
- Les rendus POP PARTY et TYPE EXPLOSION sont séparés dans les scènes Gift Box, Birthday Cake et Magical Card. Les trois modes de révélation fonctionnent indépendamment du modèle; les quatre rendus encore en préparation signalent explicitement leur composition de démonstration générique s’ils sont appelés manuellement.
- L’entrée des cartes de la hero se joue une fois puis s’arrête; la page conserve le défilement naturel et désactive animations et défilement fluide avec `prefers-reduced-motion`.
- Navigation de l’accueil reliée à la page Anniversaire; aucune catégorie future n’est ajoutée.
- Vérifications navigateur : la page charge ses scripts et affiche six modèles dont deux liens actifs; la hero est centrée au lieu d’un agencement texte/image en deux colonnes. Les deux modèles ont été ouverts dans Gift Box, Birthday Cake et Magical Card avec `motion=off`; chaque combinaison affiche une seule scène de révélation et le rendu attendu, sans avertissement de compatibilité. Les compositions sans photo ont aussi été contrôlées pour POP PARTY et TYPE EXPLOSION.
- Liens de navigation de l’accueil et ressources locales contrôlés. Les scripts sont exécutés dans le navigateur; aucun runtime Node.js n’est installé pour `node --check`.
- Contrastes calculés : texte courant `#36332F` sur papier `#F5F0E6` = 11,06:1; encre sur rose = 5,07:1; encre sur orange = 6,32:1; blanc cassé sur cobalt = 6,02:1. Les surfaces colorées du bouton modèle gardent donc un texte encre; le CTA cobalt emploie du blanc cassé.
- Réduction de mouvement contrôlée dans les règles CSS, pas mesurée dans un navigateur. Les viewports mobiles, l’échelle de gris et un appareil Android physique restent à valider.
- Limites : la personnalisation réelle et les rendus des modèles 3 à 6 ne font pas partie de cette étape; l’illustration présente dans POP PARTY est un portrait illustratif fictif.

## Étape 8 - modèles BIRTHDAY MAGAZINE et RETRO MIXTAPE

- Seuls les deux objets de données des modèles 03 et 04 changent dans `cards/data/birthday-models.js`; modèles 01 et 02 et leurs rendus existants sont conservés sans retouche.
- Les deux nouvelles fiches deviennent actives dans la galerie. BIRTHDAY MAGAZINE utilise une composition couverture (masthead, prénom de une, bandeaux éditoriaux, filets et photo en demi-teinte); sans photo, les blocs et la hiérarchie typographique préservent la couverture.
- RETRO MIXTAPE est une cassette dessinée en SVG, avec étiquette manuscrite et bobines. Le message est distribué en pistes numérotées avec durées décoratives fictives; les pistes se révèlent une à une et alimentent une barre de lecture. Les bobines tournent légèrement durant la lecture, puis s’arrêtent.
- Le texte accessible du message complet reste présent pour les lecteurs d’écran; numéros/durées et barre de lecture sont visuels. Aucun artiste ou titre de chanson réel n’est utilisé.
- Les deux compositions sont branchées sur Gift Box, Birthday Cake et Magical Card; les modes de révélation partagés restent inchangés. Les aperçus de galerie et rendus destinataire utilisent du CSS, du SVG original local et le portrait de démonstration existant.
- Provisoire : le portrait fourni est illustratif et générique. Assets finaux à fournir/valider avant production : portrait(s) originaux avec droits d’utilisation pour la couverture et la pochette (si photo par défaut souhaitée), illustration finale de cassette si un dessin de marque est préféré au SVG temporaire, validation des textes de couverture/étiquette et polices locales sous licence. L’utilisateur peut ensuite fournir sa propre photo dans le vrai parcours de personnalisation, non encore connecté.
- Vérifications étape 8 : les quatre modèles visibles de la galerie ont été contrôlés; le titre « PRÉNOM » de BIRTHDAY MAGAZINE est lisible et les aperçus restent distincts.
- BIRTHDAY MAGAZINE et RETRO MIXTAPE ont été ouverts dans Gift Box, Birthday Cake et Magical Card. Les cartes et commandes se chargent; le message complet reste présent et la tracklist Retro MixTape affiche numéros, durées fictives et cassette SVG. Les scénarios avec et sans photo ont été contrôlés; la photo est maintenant une petite pochette superposée à la cassette.
- Correction de mise en page : les styles propres aux modèles 03/04 empêchaient le titre de revenir dans la carte après sa révélation. Les titres sont désormais dans le flux normal; les bandeaux et éléments de magazine évitent de masquer le prénom et le message, y compris sans photo.
- Réduction de mouvement émulée dans le navigateur : les bobines restent immobiles. À 320, 360 et 390 px, les pages testées n’ont pas de débordement horizontal; le titre demeure dans la carte.
- Limites : les images d’illustration restent temporaires; portraits originaux, droits, cassette finale éventuelle et licences des polices restent à fournir/valider. Personnalisation réelle, paiement, téléchargement et partage ne sont pas raccordés. Runtime Node.js absent; aucun contrôle `node --check` possible.

## Étape 9 - MEMORY BOOK et DOODLE LOVE

- Les modèles 05 et 06 sont actifs dans `cards/data/birthday-models.js`. Les quatre premières entrées du registre n'ont pas été changées.
- MEMORY BOOK a une composition scrapbook avec papier quadrillé, polaroid, pellicule, ruban, timbre et note. Sans photo, un faux tirage illustré, les notes et les autocollants occupent l'espace; le message reste dans le flux et se lit sans grand espacement artificiel.
- DOODLE LOVE a une composition papier beige, scotch jaune, éclat cobalt, message manuscrit et 12 dessins SVG natifs provisoires. Les tracés se dessinent à l'ouverture; `prefers-reduced-motion` retire l'animation.
- Les deux modèles sont branchés sur Gift Box, Birthday Cake et Magical Card. Leurs éléments de composition restent contenus par le rendu du modèle; aucune association de révélation incohérente n'a été trouvée.
- La galerie présente six modèles actifs et utilise les aperçus distincts des compositions déjà définies. Les quatre premiers rendus n'ont pas reçu de nouvelles règles de composition.

### Doodles à remplacer - spécifications de livraison

- Fournir 12 dessins originaux, un par ID ci-dessous, en SVG vectoriel avec `viewBox="0 0 100 100"`, fond transparent, proportions carrées et tracés simples. Prévoir des traits noirs ou cobalt de 3 à 4 unités, `stroke-linecap` et `stroke-linejoin` arrondis; éviter filtres, polices incorporées, scripts et images matricielles intégrées.
- Les SVG sont actuellement dessinés depuis `cards/data/doodle-slots.js`; intégrer les nouveaux tracés dans l'entrée `paths` de l'ID correspondant. Le rendu les monte dans `[data-doodle-layer]` via `cards/renderers/doodle-love.js`. Garder les IDs et `data-replaceable-doodle`; ne pas remplacer le rendu par un sprite ou un asset distant.
- Les fichiers remis peuvent être nommés `doodle-01-star.svg` à `doodle-12-streamer.svg`. Une illustration par fichier, un seul sujet principal, espace de respiration autour du dessin; l'intégration finale restera inline dans le registre.
- Emplacements relatifs au canevas de la carte, dans `styles/doodle-love.css` :
  - `01-star` : haut 14 %, gauche 7 %; `02-heart` : haut 18 %, droite 7 %.
  - `03-headphones` : haut 45 %, droite 5 %; `04-arrow` : haut 35 %, gauche 5 %.
  - `05-balloon` : bas 8 %, gauche 8 %; `06-cake` : bas 7 %, droite 12 %.
  - `07-spark` : haut 7 %, gauche 42 %; `08-confetti` : bas 8 %, droite 27 %.
  - `09-flower` : haut 59 %, gauche 11 %; `10-swoop` : haut 68 %, droite 14 %.
  - `11-star-small` : haut 69 %, gauche 41 %; `12-streamer` : haut 8 %, droite 20 %.
- Assets finaux encore attendus : les 12 doodles dessinés par le propriétaire. Le portrait local de démonstration demeure provisoire; il faudra fournir/valider des photos originales avec droits d'utilisation avant une mise en production. Les polices externes ne sont pas encore hébergées localement.

### Vérifications étape 9

- La galerie affiche six noms et six aperçus; ses six emplacements de dessin sont présents dans DOODLE LOVE. Les aperçus ont été examinés en niveaux de gris et restent différenciés par leur composition, pas seulement leur couleur.
- MEMORY BOOK et DOODLE LOVE : 12 combinaisons vérifiées avec `motion=off` (2 modèles × photo/absence de photo × 3 modes). Les cartes et contenus sont présents; MEMORY BOOK remplace la photo manquante; DOODLE LOVE garde une composition complète sans photo.
- Doodle Love : tracé CSS observé pendant Magical Card (`doodle-trace`); avec `prefers-reduced-motion`, la carte s'ouvre sans animation. Les 12 SVG sont montés dans la galerie et les trois scènes destinataires.
- Viewports de 311 px et 1280 px contrôlés; aucun débordement horizontal ne subsiste. Un espacement excessif sur écran étroit a été corrigé pour les deux nouveaux modèles, sans toucher aux modèles précédents.
- Limites : les vérifications ont été faites dans le navigateur intégré et avec fixtures fictives; aucun appareil Android réel, photo utilisateur, paiement, publication, export ou partage n'a été testé. Les visuels Doodle Love et le portrait restent provisoires.

## Étape 10 - parcours de création expéditeur

- Ajout du parcours en cinq étapes dans `pages/create-card.html`, `styles/create-card.css` et `scripts/create-card.js` : modèle, personnalisation, mode de révélation, aperçu et validation. Les six cartes et leurs modes compatibles proviennent du registre des modèles; le modèle peut être changé en revenant à l'étape 1, sans perdre les champs.
- Les CTA du catalogue Anniversaire ouvrent le parcours avec le modèle choisi. Les boutons de sélection exposent aussi leur état initial et sélectionné avec `aria-pressed`.
- Les trois champs obligatoires sont validés avant de continuer. Les quatre tonalités (Touchant, Drôle, Complice, Simple) affichent huit propositions chacune; toute suggestion peut être modifiée.
- Les photos JPEG, PNG et WebP sont limitées à 10 Mo avant traitement, redimensionnées jusqu'à 1600 px et compressées côté client en JPEG jusqu'à 1 Mo. L'ajout, le remplacement, la suppression, le chargement, l'erreur explicite et la conservation de la photo précédente en cas d'échec sont gérés. La photo et les autres données restent en mémoire dans l'onglet; aucun brouillon durable n'est enregistré.
- L'aperçu utilise le rendu réel de `pages/recipient-test.html` en mode `creatorPreview=1`; il ne charge pas de contenu de démonstration et reçoit les modifications par `postMessage`. `scripts/recipient.js`, `styles/recipient.css` et `animations/typewriter.js` ont été adaptés pour actualiser les modèles, notamment la tracklist RETRO MIXTAPE, sans réinitialiser inutilement le contrôleur.
- La validation finale affiche `700 FCFA`. Le bouton confirme uniquement le récapitulatif : aucun paiement, débit ni publication n'est lancé.

### Vérifications étape 10

- Dans le navigateur : les six modèles s'affichent; le modèle initial et le changement de modèle mettent correctement à jour `aria-pressed`. Les quatre panneaux de suggestions contiennent chacun exactement huit boutons; les champs destinataire, expéditeur et message sont obligatoires.
- Le passage jusqu'à l'aperçu et au récapitulatif a été vérifié avec des saisies réelles de test. L'iframe destinataire charge le modèle et le mode choisis sans fixture; retour aux étapes précédentes conserve les trois champs.
- Photo PNG de test : compression réussie à 1 Ko; remplacement par une seconde image réussi; un fichier au format refusé affiche une erreur claire tout en conservant la photo précédente. Un fichier de 10 Mo + 1 octet est refusé avec le message de limite. L'ajout, la suppression et l'erreur de format ont aussi été contrôlés précédemment.
- À 360 px, aucun débordement horizontal; l'aperçu mobile s'ouvre en dialogue plein écran. À 1280 px, l'aperçu intégré a été contrôlé. `prefers-reduced-motion` est détecté et le parcours reste sans débordement.
- Le récapitulatif présente bien `700 FCFA` et indique que le paiement et la publication ne sont pas connectés. Aucun paiement réel n'a été effectué.
- Limites : les tests mobiles sont en émulation de navigateur, pas sur appareil Android physique; réseau lent, production et test utilisateur n'ont pas été réalisés. Le temps cible d'environ deux minutes reste à confirmer. Les données sont temporaires et disparaissent en quittant l'onglet; aucun paiement, publication, partage ou export n'est connecté.

## Retouches éditoriales et parcours

- L’accueil présente maintenant les trois catégories du produit : Anniversaire est la seule active; Vœux et Date / occasions spéciales portent « Bientôt disponible » et ne sont pas des liens. Les six modèles restent uniquement dans la page Anniversaire.
- Les textes de l’accueil et du catalogue Anniversaire ont été rapprochés du document de storytelling; l’accueil ne contient plus la galerie de six modèles. Le partage par lien reste une étape produit prévue, mais le paiement et la publication ne sont pas connectés.
- Les liens « Personnaliser ce modèle » ouvrent directement l’étape Personnalisation avec le modèle transmis. Le bouton « Changer de modèle » conserve l’accès à l’étape de choix et les champs saisis.
- Les marqueurs visibles « Obligatoire », l’aide affichant la limite de 32 caractères et l’avertissement de données temporaires ont été retirés. Les champs gardent leur validation; les erreurs contextuelles s’affichent au-dessus du champ et les prénoms de plus de 32 caractères sont signalés sans bloquer la saisie.
- Le remplacement direct d’une photo a été retiré : supprimer la photo rend à nouveau disponible « Ajouter une photo ». Les états de chargement, erreur et réussite restent visibles.
- Les aperçus de la galerie Anniversaire sont réduits sur écran de bureau uniquement. Les portraits réels (hero et un par modèle) restent à sélectionner et à faire approuver avant toute intégration; aucun asset stock n’a été ajouté.
- Vérifications statiques : les trois catégories sont présentes; les catégories futures n’ont ni lien ni bouton; aucun aperçu de modèle n’est listé à l’accueil; les anciennes mentions de remplacement, de champ obligatoire et de sauvegarde temporaire sont absentes du formulaire; le modèle de l’URL déclenche l’étape 2. Ouverture locale du parcours avec `?model=pop-party` : l’écran indique bien « Étape 2 sur 5 ».
- Limites de vérification : l’automatisation navigateur et les interactions n’ont pas été autorisées; les viewports mobiles et le rendu visuel des retouches restent donc à tester. Aucun runtime JavaScript, manifeste `package.json` ou fichier de tests n’a été trouvé. Comparaison des portraits après approbation, appareil Android réel, test utilisateur et validation du parcours en deux minutes restent à faire. Paiement, partage et publication ne sont pas connectés.
- Recherche d’images : les résultats Unsplash consultés étaient identifiés `premium`; la recherche Pexels a déclenché une vérification anti-robot. Openverse a fourni quelques résultats Flickr CC BY 2.0, mais les candidats examinés sont inadéquats (portrait avec filigrane, âges/adultes non vérifiés ou images mixtes avec enfants). CC BY permet l’usage commercial avec attribution, mais ne confirme pas à lui seul les droits à l’image/modèles. Aucun portrait n’est retenu ni intégré.
- Décision : l’utilisateur fournira sept photos originales ou disposant des droits commerciaux et des autorisations nécessaires. Les portraits restent en attente; ne pas intégrer de photo avant leur réception.

## Réécriture éditoriale du parcours

- Réécriture du parcours de création selon le fil « une pensée prend forme » : le choix donne une forme, les mots donnent une voix, le mode prépare la découverte, puis l’aperçu et le récapitulatif précèdent l’envoi. Les étapes et leur comportement ne changent pas.
- Harmonisation du ton de l’accueil et de la page Anniversaire; réduction des répétitions et reformulation des intitulés, aides de saisie, suggestions de messages, erreurs, états de photo et confirmation.
- La photo est présentée comme facultative, le tarif reste 700 FCFA et le texte distingue clairement la confirmation du récapitulatif du paiement et de l’envoi, qui ne sont pas disponibles.
- Référence : le fichier complet du document de storytelling n’est pas présent dans le dépôt. La réécriture s’appuie sur le fil narratif et les décisions reprises dans `.github/copilot-instructions.md`, les notes et les demandes utilisateur.
- Vérifications effectuées : contrôle des limites de documents HTML, cinq étapes présentes, huit suggestions dans chacune des quatre tonalités. Le paiement et l’envoi sont explicitement présentés comme indisponibles.
- Limites : `node` et Python ne sont pas installés dans cet environnement; le contrôle syntaxique JavaScript et un test navigateur n’ont donc pas pu être lancés. Les formulations n’ont pas été évaluées avec des utilisateurs. Le document de storytelling complet n’est pas fourni dans le dépôt; les textes suivent le fil narratif cité dans les consignes du projet.

## Diagnostic Étape 11 - Supabase et Jèko

- Le dépôt reste un site statique HTML/CSS/JavaScript sans SDK Supabase, manifestes de dépendances, migrations SQL ni fonctions Edge. Les dossiers `payments/`, `publishing/`, `sharing/`, `export/` et `storage/` sont vides; la page destinataire actuelle utilise des fixtures de test. La création conserve les champs en mémoire.
- L’utilisateur a exécuté un inventaire `information_schema.tables` hors schémas système/auth/storage; il rapporte zéro ligne. Aucun doublon de table applicative n’est donc révélé par cet inventaire. Les secrets Supabase ne sont ni demandés ni lus.
- La stratégie de commande sans compte visible retenue est Supabase Anonymous Auth en arrière-plan.
- La documentation officielle Jèko consultée confirme `POST /partner_api/payment_links`, les en-têtes `X-API-KEY`/`X-API-KEY-ID`, la nécessité de vérifier `canReceivePayments`, et le HMAC-SHA256 hexadécimal minuscule du corps brut. `TRANSACTION_COMPLETED` est une transaction plate; `transactionDetails` peut contenir `paymentLinkId`, `reference` et l’identifiant de transaction. Les paiements échoués ne déclenchent pas cet événement.
- Aucun changement distant, déploiement, reconfiguration du webhook ni paiement réel n’a été effectué. Toute migration appliquée, activation de configuration distante, déploiement, modification de webhook ou transaction réelle nécessite l’autorisation explicite de l’utilisateur.

## Étape 11 - implémentation locale Jèko (non déployée)

- Après accord explicite de l’utilisateur, ajout d’une première migration `supabase/migrations/20261201130000_digicart_orders_and_payments.sql` pour cartes, commandes, paiements, événements webhook, RLS sans accès navigateur aux tables, RPC serveur et bucket photo privé. L’inventaire du schéma public fourni par l’utilisateur retournait zéro table applicative.
- Ajout de `supabase/functions/` : création de commande idempotente, lien Jèko fixe à 70 000 unités mineures XOF, statut de commande propriétaire, webhook HMAC du corps brut et lecture publique bornée par publication/expiration. La couche fournisseur est séparée dans `_shared/payment-provider.ts`.
- Raccordement du formulaire expéditeur à la commande/paiement/statut, conservation de l’identifiant de commande et partage après publication; ajout de `pages/card.html` pour l’expérience publique, en préservant la page `recipient-test.html` comme redirection rétrocompatible vers le rendu réel/fixtures.
- Le téléchargement PNG est activé seulement pour les liens publics après révélation; l’implémentation charge `html-to-image` depuis jsDelivr et n’envoie pas l’image à ce service. Le rendu (polices, photos, filtres, SVG, textures) reste à valider sur navigateurs et appareils réels.
- Configuration navigateur : `scripts/supabase-config.js` contient volontairement un emplacement `REPLACE_...` pour la clé publishable/anon publique; aucune clé privée ni valeur des secrets Jèko n’a été lue ou ajoutée. Anonymous Sign-Ins doit être activé.
- Autorisation utilisateur reçue pour avancer, mais aucun accès au CLI/compte Supabase n’est disponible dans cet environnement; migration, déploiement, changement de webhook et transaction réelle non effectués. Documentation des commandes et étapes dans `supabase/README.md`.
- Risques et limites : perte du refresh token de session anonyme peut empêcher l’expéditeur de retrouver sa commande; aucune récupération n’est intégrée. Les photos ne sont pas nettoyées automatiquement après expiration. Paiement échoué chez Jèko sans webhook peut rester en attente et nécessite une réconciliation. Aucun test compilateur, navigateur, base de données, webhook ni paiement réel n’a pu être exécuté (Supabase CLI, Deno, Node/npm et PostgreSQL client absents).
- Vérification statique complémentaire : vérification des tables/RLS, prix fixe côté serveur, expiration de 30 jours, permissions des RPC, HMAC du corps brut, importations locales des fonctions, publication conditionnée au webhook, partage conditionné à la publication, lecture publique par jeton et export après révélation; tous ces contrôles ciblés passent. Le calcul HMAC-SHA256 hexadécimal a aussi passé un aller-retour local.
- Smoke test navigateur local (`file://`) : six modèles visibles et chacun expose ses trois modes de révélation; choix de POP PARTY, saisie des trois champs, 8 suggestions par tonalité, aperçu fidèle avec les valeurs saisies, prix de 700 FCFA, retour sans perte des champs; les commandes de démonstration restent masquées dans l'aperçu. Aucun paiement ni appel Supabase n'a été déclenché.
- Ces contrôles ne remplacent pas la compilation TypeScript, les tests SQL, les tests d'intégration Supabase/Jèko ni un essai sur appareil mobile réel. Node.js/npm, Deno, Supabase CLI et PostgreSQL client restent absents; la configuration publishable Supabase est encore un emplacement à renseigner.

## Correction 1 - gestion des sessions anonymes Supabase

- Fichier modifié : `scripts/supabase-client.js`.
- Une panne réseau ou une réponse serveur temporaire ne supprime plus la session enregistrée. Une nouvelle session anonyme n'est créée que lors de la première visite ou par la méthode explicite `startNewAnonymousSession()`.
- Une session rejetée définitivement par Supabase est conservée avec une erreur explicite `ANONYMOUS_SESSION_INVALID`; elle n'est pas remplacée silencieusement.
- Les demandes de renouvellement sont mutualisées par `refreshPromise`, tandis que `sessionPromise` couvre uniquement les opérations de récupération simultanées.
- Les appels Edge utilisent le jeton disponible. Après un `401`, le client tente une fois de renouveler la session puis renvoie la requête avec le nouveau jeton.
- Les requêtes d'authentification disposent d'un délai limite de 15 secondes. Une annulation réseau est rapportée comme une indisponibilité temporaire, sans suppression locale.
- Tests navigateur simulés exécutés sans Supabase distant ni Jèko : première visite, actualisation, navigation entre pages, panne réseau, jeton expiré, renouvellements concurrents, jeton définitivement invalide, récupération explicite et retry Edge après `401`; tous les résultats ciblés ont été conformes.
- Test simulé d'une réponse Supabase `503` : la session reste enregistrée et l'erreur n'est pas interprétée comme une invalidité définitive.
- Restent à tester manuellement sur Supabase réel : création d'une première session anonyme avec Auth distant, rotation réelle du refresh token, réponse réelle `401` d'une fonction, changement de session entre onglets ou appareils, récupération utilisateur après invalidation définitive.

## Correction 2 - reprise des paiements Jèko

- Migration additive créée : `supabase/migrations/20261202135500_jeko_payment_retry_safety.sql`. Elle supprime l'expiration automatique d'une tentative `creating`, harmonise l'ordre des verrous commande → paiement entre claim, persistance, échec et webhook, et bloque la restitution du lien si la commande a déjà été payée pendant sa création.
- `create-jeko-payment` ne marque un essai en échec que sur des refus HTTP Jèko explicites (400, 401, 403, 404, 422). Une erreur réseau, un timeout, une réponse 5xx ou une réponse 2xx illisible laisse l'essai `creating`, afin qu'une nouvelle demande ne crée pas un second lien sur un résultat ambigu.
- Les liens existants sont revalidés auprès de Jèko; l'URL courante du fournisseur est utilisée si elle reste payable. `get-order-status` n'expose plus l'URL persistée. L'interface masque le lien pendant les vérifications, ne le rouvre qu'après validation, et le revalide au retour dans l'onglet.
- Un refus explicite de création sans lien externe permet de générer un autre lien sur la même commande. Après un échec transactionnel confirmé, le même lien est réutilisé uniquement si Jèko le déclare encore payable; aucun second lien actif n'est créé. Un succès webhook pendant la reprise reste prioritaire grâce au verrou de commande; un paiement supplémentaire est signalé dans `webhook_events` et les journaux sans republier la carte.
- Limite de sûreté : l'API Jèko documentée expose `canReceivePayments`, mais pas la raison de son passage à `false`. Les liens à usage unique deviennent indisponibles après paiement; les liens expirés/fermés sont aussi documentés. La régénération automatique d'un lien marqué indisponible est donc volontairement bloquée pour éviter un double paiement. Il faut une confirmation serveur vérifiable du statut ou un contrat Jèko distinguant « payé » de « expiré/fermé » avant de l'activer.
- Les contrats GET documentés ont été consultés via la documentation Jèko : `GET /partner_api/payment_links/{id}` ne renvoie pas de statut transactionnel; `GET /partner_api/payment_requests/{id}` a un statut mais porte sur une autre ressource et ne remplace pas l'identifiant du lien.
- Aucun déploiement, accès distant, changement de base Supabase ou paiement réel n'a été effectué. La migration SQL, les fonctions Deno et les scénarios concurrents ne sont pas exécutables dans cet environnement (PostgreSQL, Deno, Supabase CLI et Node/npm absents); les tests d'intégration et les huit scénarios demandés restent à faire sur un environnement de test contrôlé.
- Simulation navigateur sur `pages/create-card.html`, avec un faux client Supabase/Jèko et sans requête réseau : création simulée d'une commande et d'un lien, réponse « indisponible » qui masque et efface l'ancien `href`, avertissement conservé après une lecture de statut, retry qui conserve le même identifiant de commande, et erreur réseau de revalidation qui masque le lien. À 360 px, aucun débordement horizontal. Ces résultats valident uniquement l'interface et ne simulent ni les RPC SQL, ni la concurrence du webhook.
- L'état antérieur peut contenir des tentatives actives multiples ou des liens externes déjà créés mais non associés; la migration les bloque en état `reconcile_required` si plusieurs tentatives actives existent, sans supprimer les lignes. Les éventuels liens Jèko orphelins historiques ne peuvent pas être révoqués par l'API documentée et doivent être vérifiés avant une mise en production.

## Correction 3 - audit et durcissement des permissions Supabase

- Audit statique des deux migrations, des cinq fonctions Edge et des appels RPC/Storage : les quatre tables n'ont aucune policy RLS, RLS est activé, et la migration initiale révoque déjà les droits de table à `anon` et `authenticated`. Aucun accès direct aux tables n'est nécessaire depuis le navigateur; les Edge Functions utilisent `service_role`.
- La migration initiale ne révoque pas explicitement `PUBLIC` sur les quatre tables. Les migrations locales n'accordent aucun privilège PUBLIC sur ces tables, mais l'ACL effective distante ne peut pas être déduite des seules migrations (y compris les grants hérités/default privileges); la révocation explicite est donc ajoutée en défense en profondeur.
- Les cinq fonctions initiales `SECURITY DEFINER` fixent `search_path` à `public, pg_temp`, révoquent explicitement EXECUTE à `PUBLIC`, `anon` et `authenticated`, puis accordent EXECUTE à `service_role`. Les cinq fonctions définies/remplacées dans la correction 2 suivent ce modèle; le nouveau RPC `resume_jeko_payment` est lui aussi révoqué des rôles publics/utilisateurs et accordé au seul `service_role`. Leur propriétaire effectif reste à confirmer dans `pg_proc` distant.
- Aucune séquence ni vue n'est créée dans les migrations; les UUID utilisent `gen_random_uuid()` et les index n'ont pas d'ACL séparée. Aucune policy Storage n'est créée par la migration initiale, donc une policy permissive préexistante distante ne peut être exclue sans consulter `pg_policies`.
- Migration additive créée : `supabase/migrations/20261202145700_supabase_permissions_hardening.sql`. Elle révoque les privilèges des quatre tables à `PUBLIC`, `anon`, `authenticated`, rétablit les privilèges service-role et révoque CREATE sur le schéma `public` aux rôles publics/utilisateurs. Elle ne touche pas aux objets Storage.
- L'upload, la suppression compensatoire et la création d'URL signée des photos passent par les Edge Functions en `service_role`; les URL signées restent l'accès destinataire attendu. La migration initiale crée `digicart-card-photos` avec `public=false`. L'état distant du bucket après l'échec et le GET avec URL signée restent à vérifier.
- Vérifications initiales avant la correction Storage : inspection textuelle des ACL, RLS, propriétaires potentiels, SECURITY DEFINER/search_path et usages Edge; assertions statiques sur les six RPC, l'absence de séquences/vues, les révocations/grants et l'absence d'opérations destructives. La tentative de policy restrictive Storage a depuis été retirée après l'échec de propriété. Aucun test de privilège en base, lecture/écriture API avec anon/authenticated, exécution RPC réelle, policy Storage effective ou URL signée n'a été lancé.
- État distant non vérifié : les droits effectifs (y compris PUBLIC/default privileges), propriétaire PostgreSQL des fonctions, policies Storage déjà présentes et accès `service_role` exacts doivent être contrôlés avec les requêtes en lecture seule de `supabase/README.md` après connexion. CLI Supabase, PostgreSQL et accès distant absents. Aucune migration ni fonction n'a été appliquée/déployée.
- Pour appliquer plus tard : `supabase migration list --linked`, puis `supabase db push --dry-run`, vérifier les deux migrations 20261202135500 et 20261202145700 si elles sont encore en attente, enfin `supabase db push`. Cette commande applique toutes les migrations en attente, pas seulement la correction 3.
- Mise à jour après échec de permissions : l'utilisateur rapporte que la migration de reprise Jèko est maintenant appliquée et que `20261202145700_supabase_permissions_hardening.sql` a échoué sur `ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY` avec `must be owner of table objects`. Le rôle ne peut donc pas modifier ce catalogue Storage.
- Correction demandée : les instructions sur `storage.buckets`, `ALTER TABLE storage.objects`, `DROP POLICY` et `CREATE POLICY` ont été retirées de la migration permissions non appliquée. Les révocations et grants indépendants pour les quatre tables et les six RPC, ainsi que les droits de schéma `public`, sont conservés sans changement. Aucune policy préexistante n'est supprimée.
- La migration initiale a créé le bucket `digicart-card-photos` privé (`public=false`). Supabase gère normalement RLS de `storage.objects`; la valeur effective et les policies présentes doivent être relues dans le projet. Si une protection Storage supplémentaire est requise, elle doit être configurée séparément par un rôle/procédé Supabase autorisé, après revue des policies existantes; ne pas relancer une commande ALTER/DROP/CREATE Storage depuis cette migration. Tester après coup upload Edge, suppression compensatoire et lecture d'une photo par URL signée.
- Tests statiques après modification : absence de références Storage dans la migration permissions, présence des révocations/grants quatre tables/six RPC, ordre des dépendances sur `resume_jeko_payment`, aucune instruction de suppression de données ou de policy, `git diff --check`. Aucune exécution PostgreSQL ni vérification distante n'a été réalisée.
- Correction 4 — webhook Jèko : constat initial, le handler faisait `request.arrayBuffer()` avant son contrôle de taille à 64 000 octets. Ajout d'une lecture en flux bornée qui préalloue au plus 64 000 octets, rejette immédiatement un `Content-Length` numérique excessif, contrôle toujours la taille réelle, annule le flux excédentaire et libère son lecteur.
- La vérification HMAC-SHA256, l'en-tête `Jeko-Signature`, le format hexadécimal et l'ordre HMAC avant JSON sont conservés; le HMAC reçoit la vue exacte des octets lus. Le traitement de paiement et l'appel RPC n'ont pas été modifiés.
- Tests Deno préparés dans `supabase/functions/_shared/webhook-security_test.ts` pour la taille exacte, le dépassement annoncé/streamé, l'en-tête manquant ou mensonger, le corps vide et la vérification d'octets HMAC altérés. Deno n'étant pas installé dans l'environnement, ces tests n'ont pas été exécutés; les cas de JSON invalide, signature invalide via handler et absence d'appel métier nécessitent une validation d'intégration séparée.
- Revue de sécurité indépendante du webhook : aucun défaut de sécurité signalé dans l'implémentation. Compléments de tests préparés pour le dépassement progressif, les blocs vides, les valeurs `Content-Length` invalides/ambiguës et une erreur de lecture du flux. Ils n'ont pas été exécutés (Deno indisponible); aucun déploiement ni test d'intégration Edge n'a été effectué.
- Vérification post-déploiement demandée : les sources locales du handler et du module de sécurité ont été relues; leur empreinte SHA-256 locale a été calculée, mais aucune empreinte/source déployée n'est accessible sans authentification de gestion Supabase. L'identité exacte du build distant n'est donc pas prouvée.
- Sondes HTTP non authentifiées sur l'URL de fonction configurée (aucune donnée de paiement, aucun secret) : POST sans signature → 401; JSON invalide sans signature → 401; signature de zéros invalide → 401; corps 64 001 octets → 413. La sonde volumineuse a d'abord expiré après 15 s, puis a répondu 413 avec un délai de 60 s. Ces réponses indiquent le comportement observé mais ne prouvent pas à elles seules que le corps est plafonné avant buffering, car l'ancienne implémentation répondait aussi 413 après lecture complète.
- Aucun HMAC valide n'a été généré/envoyé (secret non consulté), donc le chemin d'un événement accepté, son refus pour JSON invalide signé et l'absence d'effet RPC sur payload signé non valide n'ont pas été exercés à distance. Le chemin RPC/idempotence est uniquement examiné statiquement dans les migrations : contrainte unique `(provider, provider_event_id)`, doublon traité par `ON CONFLICT` et ignoré si `processed_at` est renseigné. Aucun rejeu valide et aucune publication n'ont été simulés.
- Outils locaux disponibles : `curl.exe`; Deno, Node, npm et CLI Supabase ne sont pas disponibles. Les tests TypeScript/Deno existants n'ont pas été exécutés. `git diff --check` a réussi; pas de test fonctionnel local du lecteur de flux.

## Étape 12 - revue finale

### Verdict

- La base visuelle et le parcours narratif sont cohérents, et les six rendus de carte sont distincts.
- DigiCart n'est pas prêt à encaisser des paiements réels : le parcours appelle le vrai endpoint de création Jèko, aucun mode `SIMULATION` clairement identifié n'existe dans le produit, et les logs fournis précédemment indiquent un refus Jèko HTTP 401 relayé en HTTP 502 par l'Edge Function. Aucun chemin authentifié réussi, webhook accepté ni publication distante n'a été validé dans cette revue.

### Constats classés par gravité

- **Élevé - RETRO MIXTAPE omet le prénom du destinataire dans l'image exportée.** Le modèle masque `.card-recipient` dans `styles/recipient.css` (règle autour de la ligne 1676), sans inscrire le prénom sur l'étiquette de cassette. L'export PNG capture uniquement `data-card-art` dans `scripts/recipient.js`; le « Pour toi, [prénom] » extérieur à cette zone ne sera donc pas dans le fichier téléchargé. À corriger avant de considérer ce modèle prêt.
- **Élevé - paiement réel non validé et mode simulation absent.** `scripts/create-card.js` appelle `createPayment` depuis `startPayment`; le formulaire n'est donc pas une simulation. Le rapport antérieur de l'utilisateur indique Jèko 401 puis Edge 502. La présence et le bon fonctionnement des secrets, le bon `storeId`, la création du lien, le webhook, l'idempotence distante et la confirmation de bout en bout restent à vérifier dans un environnement de test autorisé. Aucun paiement, nouvel appel authentifié, déploiement ni consultation de production n'a été effectué pendant cette revue.
- **Moyen - débordement horizontal de la navigation Anniversaire.** Reproduit dans le navigateur local à 426, 430, 481 et 520 px; par exemple à 426 px, `scrollWidth=433` contre `clientWidth=411`. Un premier contexte avec polices externes indisponibles a aussi montré des débordements à 320 et 421-480 px; le seuil exact varie selon le contexte de chargement des polices. Les règles `.birthday-nav` et les media queries autour de `styles/birthday.css` lignes 81-1166 doivent être retestées avec les polices réelles et adaptées pour empêcher tout débordement.
- **Moyen - illustrations provisoires.** DOODLE LOVE expose encore 12 emplacements d'illustration marqués « À REMPLACER ». Les portraits présents sont des illustrations de démonstration; aucune photographie de marque approuvée n'est intégrée.
- **Moyen - conservation des photos et conformité.** La lecture publique expire après 30 jours et les photos sont dans un bucket prévu privé, mais aucune purge automatique à l'expiration n'a été trouvée dans les fonctions ou migrations locales. L'état distant du bucket, ses policies effectives, les URL signées et la suppression effective des photos restent à vérifier. Aucune page de mentions légales, de confidentialité ou de conditions de vente n'a été trouvée.
- **Faible - cibles tactiles de navigation.** À 426 px, les deux liens textuels de navigation Anniversaire mesurent environ 17 px de haut et le CTA environ 42 px; les liens de navigation de l'accueil mesurent environ 19 px dans le navigateur local. Les liens de modèles et boutons principaux ont des dimensions plus confortables. Augmenter les zones des liens de navigation sans agrandir visuellement les libellés.
- **Faible - état du bouton d'export avant révélation.** Pour une carte publique, le bouton n'est désactivé que si aucun jeton public n'est présent. Avant l'ouverture, le gestionnaire refuse bien la génération et annonce « Ouvre d’abord la carte pour la télécharger », mais le bouton reste visuellement actif.
- **Optimisation - ressources et dépendances externes.** L'inventaire des 31 fichiers statiques de première partie dans les dossiers produit totalise 346 745 octets non compressés; ce n'est ni le poids d'une page unique ni une mesure réseau/GZIP. Les fichiers les plus lourds sont `styles/home.css` (52,1 Ko), `styles/recipient.css` (50 Ko), `scripts/create-card.js` (35,1 Ko), `styles/birthday.css` (25,2 Ko) et `styles/magical-card-reveal.css` (22,3 Ko). Les Google Fonts sont chargées depuis l'extérieur et l'export importe `html-to-image` depuis jsDelivr à la demande. Le créateur configure deux iframes d'aperçu pour un modèle sélectionné; envisager le chargement différé de l'aperçu en dialogue et mesurer les ressources transférées sur réseau lent avant d'optimiser.

### Vérifications effectuées

- Accueil : storytelling « Une pensée prend forme », Anniversaire seule catégorie active, catégories futures « Bientôt disponible », prix affiché à 700 FCFA; aucun faux témoignage, partenaire ou compteur promotionnel relevé. Pas de hero générique texte à gauche / image à droite. Aucun débordement horizontal aux largeurs testées 320, 360, 390, 411, 414, 426, 430, 768, 1024 et 1280 px.
- Galerie : les six modèles sont présentés et les liens de personnalisation sont actifs. Les scènes et hiérarchies vues diffèrent réellement (affiche pop, typographie géante, couverture magazine, cassette, scrapbook, doodles).
- Rendus sans photo : vérification visuelle et navigateur des six modèles avec le jeu local `fixture=no-photo` et `motion=off`; chaque modèle a son renderer distinct et une composition sans photo. Les 96 combinaisons de six modèles × deux jeux locaux (sans photo et message long) × huit largeurs (320, 360, 375, 390, 414, 430, 768, 1024 px) n'ont pas débordé horizontalement. Ce sont des fixtures locales, pas des cartes publiées.
- Créateur : chargement local de `pages/create-card.html?model=pop-party`, champs sémantiquement associés à leurs libellés, messages d'aide/erreur et aperçu en direct présents. L'étape de personnalisation ne déborde pas aux largeurs testées. L'automatisation de cette revue n'a pas terminé le passage jusqu'au récapitulatif; aucune action de paiement n'a été déclenchée. L'étape 10 des notes précédentes rapporte un parcours local avec faux client jusqu'au récapitulatif, sans paiement réel.
- Publication, lien et expiration : revue statique de `process_jeko_transaction`, `get-order-status` et `get-card`. La publication SQL est conditionnée au succès du paiement et aux correspondances attendues; l'événement est idempotent; le lien n'est renvoyé que pour une carte publiée non expirée; `get-card` exige un jeton de 64 caractères hexadécimaux, refuse les cartes non publiées/expirées et produit une URL photo signée d'une heure. Ces protections n'ont pas été testées sur la base ou les fonctions distantes.
- Partage et export : copie du lien avec sélection manuelle de secours présente dans l'interface; le jeton n'est fourni qu'après publication. Le bouton de téléchargement est désactivé sans jeton public; avant révélation, le gestionnaire bloque l'export et affiche une consigne, mais le bouton reste actif. L'export PNG utilise une bibliothèque CDN chargée à la demande. Aucun partage d'une carte publiée, téléchargement PNG ou rendu sur appareil réel n'a été exécuté.
- Accessibilité et mouvement : libellés, états d'erreur, annonces live et styles `:focus-visible` présents dans les pages/styles inspectés. Contrastes calculés pour les paires courantes : encre/papier 15,78:1; encre/blanc cassé 17,64:1; texte atténué/blanc cassé 5,79:1; texte foncé/papier 8,91:1; encre/rose 5,07:1; encre/orange 6,32:1; encre/jaune 9,73:1; blanc cassé/cobalt 6,02:1. L'émulation `prefers-reduced-motion` sur la page destinataire a donné un défilement `auto` et une animation ramenée à 0,00001 s. Le son est décoché par défaut; la demande micro se fait depuis un bouton explicite et le geste tactile reste disponible, vérifiés statiquement.
- Storytelling et rythme : les libellés relient choix, voix, aperçu, paiement et découverte; pas de scroll bloqué. Les animations observées se terminent en un état de lecture stable. La lecture destinataire et le ralentissement du parcours de paiement n'ont pas été évalués avec des utilisateurs.

### Éléments à finaliser et limites

- Corriger l'absence du prénom dans l'art/export RETRO MIXTAPE et le débordement de navigation Anniversaire; remplacer les 12 placeholders DOODLE LOVE et approuver les portraits définitifs.
- Résoudre le refus d'authentification Jèko à partir des logs non sensibles; valider ensuite la création de lien, la signature du webhook, le traitement idempotent et la publication en environnement isolé avant toute activation réelle. La version déployée n'a pas été comparée au code local.
- Vérifier à distance l'état du bucket privé et ses policies; tester upload, URL signée, expiration et purge des photos après la durée de conservation décidée.
- Tester l'export, le partage, les liens expirés, les erreurs réseau, le contraste de tous les états, la navigation clavier complète et les tailles tactiles sur navigateurs et appareils Android réels; valider les pages légales et les textes avec le document de storytelling complet, qui n'est pas présent dans le dépôt.
- Pas de tests Deno/TypeScript, PostgreSQL, suite applicative, paiement ou webhook authentifié exécutés : Deno, Node/npm et `psql` ne sont pas disponibles dans cet environnement. Les tests Deno du lecteur de webhook restent à exécuter avec `deno test supabase/functions/_shared/webhook-security_test.ts`.
