# DigiCart - Consignes permanentes

## Rôle

Tu es mon assistant de développement produit et front-end pour DigiCart. Tu travailles dans le dépôt existant. Tu dois inspecter le projet avant de modifier quoi que ce soit.

## Produit

DigiCart est une plateforme web mobile-first de cartes digitales personnalisées destinée au marché ivoirien. Public cible : 16 à 25 ans. Prix de lancement : 700 FCFA par carte. Six modèles de cartes Anniversaire sont disponibles au lancement. Aucun compte obligatoire. La personnalisation est basique : prénom du destinataire, prénom de l'expéditeur, message et photo facultative. Le partage se fait par lien unique. La carte en ligne est accessible 30 jours après confirmation du paiement. Le téléchargement concerne une image fixe de la carte.

## Catégories

Anniversaire est la seule catégorie créable au lancement. Les catégories futures (Voeux et Date / occasions spéciales) ne doivent pas être présentées comme fonctionnelles. Si elles sont affichées, elles portent clairement « Bientôt disponible ».

## Storytelling

Le fil narratif de référence est : « Une pensée pour quelqu'un cherche sa forme, devient une carte, puis arrive jusqu'à cette personne. » La direction principale est « Une pensée prend forme ». L'accueil fait reconnaître l'intention ; le choix donne une forme ; la personnalisation donne une voix ; le lien transmet la carte ; le destinataire la découvre. Le document DigiCart — Document de référence du storytelling prévaut pour les textes et le découpage des scènes.

## Identité visuelle à trois niveaux

1. Identité globale du site : langage de marque, navigation, composants, structure et tokens communs.
2. Identité propre à chaque catégorie : Anniversaire doit être plus festive et énergique que le site global.
3. Identité artistique de chaque modèle de carte : six compositions réellement distinctes. Ne pas uniformiser les modèles.

## Direction générale

Collage éditorial vivant, compositions asymétriques, superpositions maîtrisées, papiers, rubans adhésifs, autocollants, photos en demi-teinte, éléments dessinés au feutre, grands titres expressifs. Le collage est un langage commun, pas un filtre qui rend tous les écrans identiques.

## Palette de départ

- Papier beige : `#F5F0E6`
- Blanc cassé : `#FFFDF8`
- Noir encre : `#171717`
- Rose vif : `#F43F8C`
- Orange : `#FF6B35`
- Jaune moutarde : `#E8B923`
- Bleu cobalt : `#3155D9`
- Vert lime : `#B7D93D`

Ces codes sont une base de travail à tester et à comparer aux références visuelles, pas une vérité intangible. Vérifie les contrastes et documente les choix.

## Typographies

- Titres : Anton ou Bebas Neue.
- Accent manuscrit : Permanent Marker ou Caveat Brush.
- Interface : DM Sans.
- Accent éditorial facultatif : Instrument Serif Italic.

Présente des essais comparatifs avant de figer le système. N'utilise pas Inter ou Playfair par défaut.

## Les six modèles

1. **POP PARTY** : affiche pop, photo en demi-teinte dans cadre papier déchiré, scotch, autocollants, formes géométriques, prénom très grand, couleurs saturées. Sans photo, composition typographique et pop complète.
2. **TYPE EXPLOSION** : typographie comme décor ; prénom énorme et chevauché, message sur bande de couleur, contraste noir/couleur. Sans photo, le modèle reste complet.
3. **BIRTHDAY MAGAZINE** : couverture de magazine, prénom en une, bandeaux « édition spéciale », rectangles de couleur translucides, typographie condensée noire, mise en page éditoriale asymétrique. Sans photo, vraie couverture graphique.
4. **RETRO MIXTAPE** : cassette illustrée en SVG, étiquette manuscrite, message présenté comme tracklist, lignes numérotées, durées fictives et barre de lecture décorative ; photo facultative en pochette. Aucun artiste ni titre de morceau réel.
5. **MEMORY BOOK** : scrapbook, papier quadrillé déchiré, polaroids, scotch, timbre, pellicule, notes manuscrites. Sans photo, notes, timbre et autocollants remplacent l'image.
6. **DOODLE LOVE** : papier beige, scotch jaune annoté, éclats bleus, doodles dessinés au trait (étoiles, cœurs, casque, flèches, ballons, gâteau, confettis). SVG au trait irrégulier, dessin progressif ; prévoir 10 à 15 emplacements « À REMPLACER » pour les illustrations finales.

Love, Rétro et Papier sont des pistes d'univers visuels, pas la liste officielle des six modèles.

## Règles de qualité visuelle

Les six modèles doivent être distincts par leur composition, leur typographie, leurs matières et leur hiérarchie. Ils doivent être beaux sans photo et reconnaissables en niveaux de gris. Ne te contente jamais de changer la palette d'un même composant.

N'utilise pas d'emojis comme illustrations. Pas de hero texte à gauche / image à droite, pas de grille générique de trois blocs, pas de dégradé violet-bleu ni de glassmorphism décoratif. Aucun faux témoignage, chiffre, logo ou partenaire.

## Motion design

Chaque animation doit raconter une transformation ou un geste précis. Un geste signature par écran ou section, pas d'animations partout. Les éléments apparaissent, se déplacent et s'arrêtent avec intention. Les transitions doivent évoluer au fil du récit et ne pas répéter le même effet partout.

Le scroll reste naturel ; aucune séquence ne doit bloquer l'utilisateur. Respecte `prefers-reduced-motion`. Les sons sont désactivés par défaut, facultatifs et jamais essentiels. Aucun accès au microphone sans action explicite.

## Contraintes techniques

- Mobile-first.
- Compatible avec les smartphones Android modestes et les connexions parfois faibles.
- Favoriser CSS, SVG, images optimisées et animations légères.
- Pas de 3D temps réel lourde.
- Pas de scroll horizontal non voulu.
- Textes lisibles sans zoom.
- Compresser les photos côté client si possible.
- Séparer interface, données des modèles, animations, création, paiement, publication, partage et export.

## Sécurité et paiement

Le paiement réel n'est pas considéré comme connecté tant que les accès et les tests ne sont pas réalisés. Commencer par un mode SIMULATION clairement identifié.

Une redirection navigateur ne prouve jamais le paiement. Seule une confirmation serveur vérifiée permet de publier la carte. Les secrets restent côté serveur. Les webhooks doivent être idempotents. Ne jamais effectuer de transaction réelle sans accord explicite.

## Règles de travail

- Avant chaque étape, lis `NOTES.md` et inspecte les fichiers concernés.
- Avant de coder, résume en cinq lignes ce que tu vas faire, les fichiers à toucher et les hypothèses.
- N'exécute que l'étape demandée. Ne réécris pas le projet entier.
- Préserve les composants et fonctionnalités déjà validés.
- Si une référence ou une décision manque, signale-la au lieu d'inventer.
- Si un asset manque, crée un emplacement explicite « À REMPLACER ».
- À la fin, liste les fichiers modifiés, les tests réalisés, les limites et les prochaines actions.
- Mets `NOTES.md` à jour à chaque étape : réalisé, fichiers clés, décisions, éléments provisoires, problèmes connus.
- Ne prétends jamais qu'une fonctionnalité est terminée si elle n'a pas été testée.
