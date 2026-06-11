# Salute! — Concept de refonte « Notte »

Proposition de **direction alternative** pour le site de Salute! (épicerie italienne &
traiteur, Villejuif). À présenter au client **en parallèle** du site actuel
(`../website/`) — celui-ci n'est pas modifié.

## L'idée

Une expérience éditoriale **cinématographique**, inspirée de la devanture nocturne
de la boutique : fond sombre, lumière ambrée, photographie plein cadre et typographie
qui se compose au défilement. La palette héritée (vert sapin, terracotta, crème) est
conservée puis approfondie vers cette ambiance « le soir, devant la vitrine ».

Objectif : un rendu de niveau *awwwards*, tout en restant crédible et utile pour une
épicerie de quartier (vraies coordonnées, vrais horaires, vrais produits).

## Stack technique

- **GSAP** (ScrollTrigger + SplitText) — chorégraphie du scroll, galerie horizontale
  épinglée, typographie cinétique, transitions de page.
- **Lenis** — défilement « smooth » couplé à ScrollTrigger.
- **three.js** — la scène héro : la photo de devanture est rendue sur un plan shader
  avec déplacement liquide, réaction au curseur (RGB-shift), distorsion à la vélocité
  de scroll, grain argentique et vignette chaude.
- **Aucun build** — HTML/CSS/JS statiques. Les librairies sont chargées via CDN.

Le tout dégrade gracieusement : sans WebGL la photo reste affichée, et
`prefers-reduced-motion` désactive toutes les animations (états finaux instantanés).

## Contenu

- `index.html` — page d'accueil immersive (héro WebGL, manifeste, **galerie horizontale**
  de la sélection, traiteur, avis 4,9/5, horaires en direct « Ouvert maintenant »).
- `epicerie.html` — page secondaire : les 14 familles de produits, filtrables par rayon,
  avec **transition de page** depuis l'accueil.
- `assets/` — CSS, JS et **les photos existantes** (copiées depuis le site actuel : ce
  sont les mêmes visuels, juste mis en scène différemment).

## Comment l'ouvrir

three.js charge les photos comme textures WebGL — les navigateurs bloquent cela en
`file://`. Il faut donc un petit serveur local (n'importe lequel) :

```bash
cd redesign-concept
python3 -m http.server 4321
# puis ouvrir http://localhost:4321
```

ou, si vous avez Node :

```bash
npx serve redesign-concept
```

> Sans serveur (double-clic sur `index.html`), tout fonctionne **sauf** l'effet WebGL
> du héro, qui retombe automatiquement sur la photo nette.

## Statut

Concept de démonstration (`noindex`). Si la direction est validée, elle se réimplémente
proprement dans la stack de production existante (Next.js + TinaCMS) en réutilisant
les composants et les standards SEO / RGPD / accessibilité du projet.
