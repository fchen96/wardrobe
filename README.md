# Vestiaire

[Ouvrir le dressing](https://fchen96.github.io/wardrobe/)

Une garde-robe personnelle en français, installable et utilisable hors ligne après le premier chargement. La V0 démarre avec trois chemises et deux pantalons, soit six duos. Les cinq images WebP de départ sont des reconstitutions studio des photos fournies. Le pantalon en double a une fiche unique. Les photos brutes de départ ne sont pas incluses. Les caractéristiques visuelles sont estimées, les tailles et compositions restent à compléter.

## Utilisation

- Dans **Dressing**, ouvre une photo pour consulter la fiche, modifier la pièce, noter un port ou l’imposer dans une proposition. Le cœur marque les favoris. La loupe cherche par nom, couleur, type, description et marque.
- **Ajouter une pièce** demande une photo de face. Étiquette, détail et visuel studio sont facultatifs. Le navigateur limite le grand côté à 1 024 px sans agrandir les petits fichiers et encode en WebP à qualité 80. Remplacer la face sans fournir un nouveau visuel studio rétablit la face comme image affichée.
- Dans **Tenues**, essaie « dîner chic à Paris, 22 °C » ou un choix rapide. Le moteur local classe les combinaisons par mots-clés français, occasion, niveau de formalité, saison, température, couleurs, compatibilité et ports. Il propose au plus 100 variantes, écarte les pièces indisponibles et travaille avec les catégories présentes. Les résultats peuvent donc être partiels. Il n’y a ni appel à un LLM, ni lecture automatique d’étiquette, ni génération d’image intégrée.
- **Valise** propose une tenue par jour, modifiable à la main ou à partir d’une tenue sauvegardée. La liste à cocher déduplique les pièces. Vérifier la disponibilité des tenues déjà planifiées si une pièce part au lavage.
- **Analyse** évalue une sélection fixe de basiques absents en comptant les duos compatibles. Les suggestions sont des estimations indépendantes et ne s’additionnent pas.

## Confidentialité et sauvegardes

Aucun compte applicatif, service payant ou secret. Données et photos ajoutées stockées dans IndexedDB sur cet appareil, pour cette adresse et ce profil de navigateur. Les modifications restent locales. Utiliser un seul onglet d’édition à la fois.

Dans **Réglages** (roue dentée), exporter le ZIP avant de changer d’adresse, de téléphone ou de vider le stockage. Il contient vestiaire.json et le dossier images. Le conserver en lieu sûr, car il n’est pas chiffré. Une restauration remplace les données après validation et confirmation (limite de lecture de 256 Mo décompressés). Utiliser uniquement ses propres archives.

Le dépôt et les cinq visuels studio initiaux sont publics. Les photos que tu ajoutes dans l’application restent sur ton appareil. Garde tes sauvegardes ZIP et tes photos personnelles hors du dépôt. Si tu utilisais une autre adresse, exporte tes données depuis celle-ci avant de restaurer le ZIP sur le site GitHub Pages.

## Démarrage

Avec Node.js 22.12+ ou 24 et npm, depuis la racine du dépôt, exécuter

    npm ci
    npm run build
    npm run preview -- --port 3000 --strictPort

Ouvrir http://localhost:3000. Pour le développement, utiliser npm run dev. Le service worker est généré uniquement au build. Un hébergement statique peut servir dist sur HTTPS. Sur mobile, choisir « Sur l’écran d’accueil » dans le menu Partager de Safari, ou « Installer l’application » dans Chrome si proposé. La disponibilité dépend du navigateur et de l’hébergement.

## Vérification

Démarrer la version compilée sur le port 3000 puis, dans un autre terminal, exécuter

    npx playwright install chromium
    npm test

CHROME peut indiquer le chemin d’un Chromium installé. APP_URL remplace l’adresse de test. Les tests utilisent un profil temporaire isolé. Ils couvrent les six duos, cinq largeurs d’écran, la persistance, les favoris, les filtres, les fiches, le planificateur, la compression de secours WebP, l’aller-retour ZIP et le rechargement hors ligne.

## Organisation

- main.js et style.css contiennent l’interface et les interactions.
- model.js définit le schéma strict Zod et la collection initiale.
- storage.js gère IndexedDB, les photos et les archives.
- engine.js classe les tenues et évalue les pièces manquantes.
- cache.js génère le service worker à partir des fichiers compilés par Vite.
