/* ============================================================
   SNAKE - VERSION 3 : trois objets qui se parlent
   ============================================================ */

const COLONNES = 16;
const LIGNES = 16;
const CASE = 45;

/* Ressources : images et sons sont créés au même endroit. */
class Ressource {
  static image(src, frames = 1, ms = 100) {
    return Object.assign(new Image(), { src, frames, ms });
  }
  static son(nom, boucle = false) {
    const a = new Audio('sons/' + nom + '.mp3');
    a.loop = boucle;
    const jouer = () => { a.currentTime = 0; a.play().catch(() => {}); };
    jouer.stop = () => a.pause();
    return jouer;
  }
  /* Un sprite dans la case, proportions gardées et centré */
  static dessiner(ctx, image, x, y, filtre = 'none') {
    const w = image.naturalWidth / image.frames, h = image.naturalHeight;
    const k = CASE / Math.max(w, h);
    const f = Math.floor(Date.now() / image.ms) % image.frames;
    ctx.filter = filtre;
    ctx.drawImage(image, f * w, 0, w, h, x * CASE + (CASE - w * k) / 2, y * CASE + (CASE - h * k) / 2, w * k, h * k);
    ctx.filter = 'none';
  }
}


/* Un petit message à côté du canvas, à la hauteur de ce qu'on vient de toucher :
   à gauche si c'est dans la moitié gauche du plateau, à droite sinon. */
class Message {
  constructor(texte, x, y) {
    const canvas = document.getElementById('jeu'), r = canvas.getBoundingClientRect();
    const gauche = x < COLONNES / 2, tx = gauche ? '-100%' : '0';
    const el = Object.assign(document.createElement('div'), { textContent: texte });
    Object.assign(el.style, {
      position: 'absolute', maxWidth: '220px', padding: '.3rem .6rem', pointerEvents: 'none',
      font: 'bold 15px system-ui, sans-serif', color: '#f2c14e', background: '#12222e',
      border: '1px solid #24404f', borderRadius: '6px',
      top: window.scrollY + r.top + (y + 0.5) * CASE * r.height / canvas.height + 'px',
      left: window.scrollX + (gauche ? r.left - 40 : r.right + 12) + 'px'
    });
    document.body.append(el);
    el.animate([
      { opacity: 0, transform: 'translate(' + tx + ', -30%)' },
      { opacity: 1, transform: 'translate(' + tx + ', -50%)', offset: 0.15 },
      { opacity: 1, transform: 'translate(' + tx + ', -50%)', offset: 0.8 },
      { opacity: 0, transform: 'translate(' + tx + ', -50%)' }
    ], 2000).onfinish = () => el.remove();
  }
}


/* Barre verticale à gauche du canvas : elle se remplit de bas en haut vers le prochain niveau */
class Jauge {
  constructor() {
    this.barre = document.createElement('div');
    this.rempli = this.barre.appendChild(document.createElement('div'));
    Object.assign(this.barre.style, {
      position: 'absolute', width: '14px', overflow: 'hidden',
      background: '#12222e', border: '1px solid #24404f', borderRadius: '6px'
    });
    Object.assign(this.rempli.style, {
      position: 'absolute', bottom: '0', width: '100%',
      background: '#3dbe8b', transition: 'height .3s'
    });
    this.titre = document.createElement('div');
    Object.assign(this.titre.style, {
      position: 'absolute', whiteSpace: 'nowrap', font: 'bold 14px system-ui, sans-serif', color: '#3dbe8b'
    });
    document.body.append(this.barre, this.titre);
  }

  /* `part` : de 0 à 1, la barre ; `niveau` : le numéro écrit au-dessus */
  afficher(part, niveau) {
    const r = document.getElementById('jeu').getBoundingClientRect();
    const left = window.scrollX + r.left - 26 + 'px';
    Object.assign(this.barre.style, { top: window.scrollY + r.top + 'px', left: left, height: r.height + 'px' });
    Object.assign(this.titre.style, { top: window.scrollY + r.top - 26 + 'px', left: left });
    this.titre.textContent = 'Niveau ' + niveau;
    this.rempli.style.height = part * 100 + '%';
  }
}


/* ============================================================
   LE SERPENT
   ============================================================ */
class Serpent {
  static skins = [
    { nom: 'CRS classique', img: Ressource.image('sprites/animation-crs-sheet.png', 8, 100), filtre: 'none' },
    { nom: 'Tätma Traque', img: Ressource.image('sprites/animation-tatma-sheet.png', 8, 100), filtre: 'none' },
    { nom: 'Mai 68', img: Ressource.image('sprites/animation-mai68-sheet.png', 24, 10), filtre: 'none' }
  ];

  constructor(x, y, longueur = 3, skin = Serpent.skins[0]) {
    this.cases = [];
    for (let i = 0; i < longueur; i++) {
      this.cases.push({ x: x - i, y: y });
    }
    this.dx = 1;
    this.dy = 0;
    this.vivant = true;
    this.score = 0;
    this.skin = skin;
    this.n = 0;
  }

  get tete() {
    return this.cases[0];
  }

  occupe(x, y) {
    return this.cases.some(c => c.x === x && c.y === y);
  }

  marquer(points) {
    this.score += points;
  }

  touchee(autre) {
    autre.vivant = false;
  }

  tourner(dx, dy) {
    if (dx === -this.dx && dy === -this.dy) return;
    this.dx = dx;
    this.dy = dy;
  }

  mange() {
    const queue = this.cases[this.cases.length - 1];
    this.cases.push({ x: queue.x, y: queue.y });
  }

  raccourcir(n) {
    if (this.cases.length - n < 2) {
      this.vivant = false;
      return;
    }
    this.cases.splice(-n);
  }

  avance(plateau) {
    const suivante = plateau.caseSuivante(this.tete, this.dx, this.dy);
    if (this.n++ % 1) return;

    if (suivante === null || this.occupe(suivante.x, suivante.y)) {
      this.vivant = false;
      return;
    }

    this.cases.unshift(suivante);
    this.cases.pop();
  }

  dessiner(ctx) {
    for (const c of this.cases) {
      Ressource.dessiner(ctx, this.skin.img, c.x, c.y, this.skin.filtre);
    }
  }
}


class MiniSerpent extends Serpent {
  constructor(x, y) {
    super(x, y, 1, { ...Serpent.skins[0], filtre: 'hue-rotate(90deg) saturate(3)' });
    this.n = 0;
  }

  agir(plateau) {
    if (this.n++ % 3) return;

    if (Math.random() < 0.2) this.tourner(...plateau.sensAuHasard());
    const c = plateau.caseSuivante(this.tete, this.dx, this.dy);
    if (plateau.occupants.some(o => o.occupe(c.x, c.y))) this.tourner(...plateau.sensAuHasard());
    else this.avance(plateau);
  }
}


class PiloteClavier {
  static fleches = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  static configs = [
    { nom: 'Flèches + ZQSD', touches: [this.fleches, { q: [-1, 0], d: [1, 0], z: [0, -1], s: [0, 1] }] },
    { nom: 'Flèches + IJKL', touches: [this.fleches, { j: [-1, 0], l: [1, 0], i: [0, -1], k: [0, 1] }] },
    { nom: 'ZQSD + Flèches', touches: [{ q: [-1, 0], d: [1, 0], z: [0, -1], s: [0, 1] }, this.fleches] }
  ];

  constructor(serpent, touches) {
    this.serpent = serpent;
    this.touches = touches;
  }

  touche(key) {
    const sens = this.touches[key];
    if (sens) this.serpent.tourner(...sens);
  }
}


/* ============================================================
   LA POMME : un manifestant. Chaque classe porte ses propres
   réglages (static) ; la Pomme sait le reste.
   Quand on la touche, elle disparaît `delai` tours puis revient.
   ============================================================ */
class Pomme {
  static points = 10;
  static img = Ressource.image('sprites/animation-rioter-sheet.png', 24, 70);
  static filtre = 'none';
  static son = Ressource.son('placeholder');
  static delai = 12;
  static messages = ['Aïe !', 'Ma retraite !', 'Pas la matraque !'];

  constructor(plateau) {
    const C = this.constructor;
    this.x = 0;
    this.y = 0;
    this.attente = 0;
    this.points = C.points;
    this.img = C.img;
    this.filtre = C.filtre;
    this.son = C.son;
    this.messages = C.messages;
    this.placer(plateau);
  }

  occupe(x, y) {
    return !this.attente && this.x === x && this.y === y;
  }

  touchee(serpent, plateau) {
    this.effet(serpent);
    this.son();
    this.parler(plateau);
    this.placer(plateau);
    this.attendre(plateau);
  }

  /* Ce que la pomme fait au serpent : la seule chose que les sous-classes changent */
  effet(serpent) {
    serpent.mange();
    serpent.marquer(this.points);
  }

  parler(plateau) {
    const m = this.messages;
    new Message(m[Math.floor(Math.random() * m.length)], this.x, this.y);
  }

  attendre(plateau) {
    this.attente = Math.max(4, this.constructor.delai - 3 * plateau.niveau);
  }

  agir(plateau) {
    if (this.attente && !--this.attente) this.placer(plateau);
  }

  placer(plateau) {
    const c = plateau.caseLibre();
    this.x = c.x;
    this.y = c.y;
  }

  dessiner(ctx) {
    if (!this.attente) Ressource.dessiner(ctx, this.img, this.x, this.y, this.filtre);
  }
}

/* Une pomme dorée EST une pomme : rare, et qui rapporte gros */
class PommeDoree extends Pomme {
  static points = 50;
  static img = Ressource.image('sprites/animation-doree-sheet.png', 8, 100);
  static filtre = 'hue-rotate(300deg) saturate(2)';
  static son = Ressource.son('grenade');
  static delai = 80;
  static messages = ['Les feux de poubelle ne font peur qu\'aux ordures !', 'MACRON... EXPLOOOOOSION !' ,'J\'ai deux passioooons, la fanfare la révolutioooon !', 'Attention les jeunes grenade !'];
}


/* Le collègue infiltré : il fait perdre deux anneaux */
class Piege extends Pomme {
  static img = Ressource.image('sprites/animation-piege-sheet.png', 8, 100);
  static son = Ressource.son('piege');
  static messages = ['Me tapes pas Jean-Luc !', 'Je suis un flic infiltré abruti !', 'Mais enfin Fabrice ! '];

  effet(serpent) {
    serpent.raccourcir(2);
  }
}


class Civil extends Pomme {
  static points = 25;
  static img = Ressource.image('sprites/animation-civil-sheet.png', 8, 100);
  static son = Ressource.son('civil');
  static delai = 40;
  static messages = ['M\'enfin y\'a plus moyen d\'acheter ses chocolatines en paix ici ! ', 'Je suis juste un Civil !', 'Plus moyen de se rendre au Grand Frais en paix par ici !'];
}


class PommeQuiBouge extends Pomme {
  static filtre = 'hue-rotate(60deg)';
  static messages = ['Aaaargh ', 'Laissez-moooi !'];

  constructor(plateau) {
    super(plateau);
    this.n = 0;
  }

  agir(plateau) {
    super.agir(plateau);
    if (this.attente || ++this.n % 4) return;
    const [dx, dy] = plateau.sensAuHasard();
    const c = plateau.caseSuivante(this, dx, dy);
    if (!plateau.occupants.some(o => o.occupe(c.x, c.y))) {
      this.x = c.x;
      this.y = c.y;
    }
  }
}


/* Mur */
class Mur {
  static img = Ressource.image('sprites/mur.png');

  constructor(cases) {
    this.cases = cases.map(([x, y]) => ({ x: x, y: y }));
  }

  occupe(x, y) {
    return this.cases.some(c => c.x === x && c.y === y);
  }

  touchee(serpent) {
    serpent.vivant = false;
  }

  agir(plateau) { }

  dessiner(ctx) {
    for (const c of this.cases) {
      ctx.drawImage(Mur.img, c.x * CASE, c.y * CASE, CASE, CASE);
    }
  }
}


/* Bordure */
class Bordure extends Mur {
  constructor(plateau, trous) {
    const cases = [];
    for (let x = 0; x < plateau.colonnes; x++) {
      for (let y = 0; y < plateau.lignes; y++) {
        const auBord = x === 0 || y === 0 || x === plateau.colonnes - 1 || y === plateau.lignes - 1;
        const trou = trous.some(([tx, ty]) => tx === x && ty === y);
        if (auBord && !trou) cases.push([x, y]);
      }
    }
    super(cases);
  }
}


/* Un niveau transforme une carte textuelle en murs.
   # = mur, . = vide. On passe au suivant tous les `seuil` points. */
class Niveau extends Mur {
  static seuil = 50;

  static cartes = [
    [
      "................", "................", "................", "................",
      "................", "................", "................", "................",
      "......####......", "................", "................", "................",
      "................", "................", "................", "................"
    ],
    [
      "................", "................", "..##............", "..##............",
      "................", "...........##...", "...........##...", "................",
      "................", "...##...........", "...##...........", "................",
      "............##..", "............##..", "................", "................"
    ],
    [
      "................", "................", "....####........", "................",
      "............##..", "............##..", "................", "................",
      "................", "..##............", "..##............", "................",
      "........####....", "................", "................", "................"
    ]
  ];

  constructor(plateau, numero = 0) {
    const carte = Niveau.cartes[Math.min(numero, Niveau.cartes.length - 1)];
    super(carte.flatMap((ligne, y) =>
      [...ligne].flatMap((c, x) =>
        c === '#' && !plateau.occupants.some(o =>
          o !== plateau.murNiveau && o.occupe(x, y)
        ) ? [[x, y]] : []
      )
    ));
    this.numero = numero;
  }
}


/* Publicité */
class Publicite {
  static textes = {
    gaz: 'Lacrymosa™ : « La meilleure musique, depuis derrière votre bouclier »',
    matraque: 'Lamatraque™ : « Créatrice de lien social depuis les années 1950 !»',
    franck: 'Salut, c\'est Franck Leboeuf™ : « Vous aussi, vous voulez vendre votre voiture ? </br> Alors rendez-vous sur vendezvotrevoiture.fr ! »',
    Gamma: 'Gamma™ : « La lessive poids lourds (pour les camions)»',
    complot: 'pasdesmoutons.com™ : « Ils vous cachent des choses ! </br> Nous on vous dit la vérité (tant que vous vous abonnez à la newsletter pour 50 euros par mois) »',
    sirion: 'Sirionn_™ : « Soutenez une artiste locale, venez claquer vos primes ! »',
    trist: 'Tristanchois™ : « Soutenez un petit artiste indé\', venez claquer vos primes ! »',
    Carglass: 'Carglass™ : « Salut, c\'est Olivier de Carglass ! </br> Vous croyez que cette impact est trop petit et que cela ne vaut pas le coup de s\'en occuper ? »',
    situations: 'Otis™ : « Vous savez, moi je ne crois pas qu’il y ait de bonne ou de mauvaise situation. </br> Moi, si je devais résumer ma vie aujourd’hui avec vous, je dirais que c’est d’abord des rencontres. </br> Des gens qui m’ont tendu la main, peut-être à un moment où je ne pouvais pas, où j’étais seul chez moi.</br> Et c’est assez curieux de se dire que les hasards, les rencontres forgent une destinée... </br> Parce que quand on a le goût de la chose, </br> quand on a le goût de la chose bien faite, le beau geste, </br> parfois on ne trouve pas l’interlocuteur en face je dirais, le miroir qui vous aide à avancer. </br> Alors ça n’est pas mon cas, comme je disais là, puisque moi au contraire, j’ai pu </br> ; et je dis merci à la vie, </br> je lui dis merci, je chante la vie, je danse la vie... </br> je ne suis qu’amour ! </br> Et finalement, quand des gens me disent </br> </br> « Mais comment fais-tu pour avoir cette humanité ? », </br> je leur réponds très simplement que c’est ce goût de l’amour, </br> ce goût donc qui m’a poussé aujourd’hui à entreprendre une construction mécanique... </br> mais demain qui sait ? Peut-être simplement à me mettre au service de la communauté, à faire le don, le don de soi. »'
  };

  constructor() {
    this.t = 300;
    this.choisir();
  }

  choisir() {
    const textes = Object.values(Publicite.textes);
    this.scroll = 0;
    this.texte = textes[Math.floor(Math.random() * textes.length)];
    const places = [
      [1 / 6, 1 / 4], [0.02, 0.02], [0.31, 0.02],
      [0.02, 0.48], [0.31, 0.48]
    ];
    [this.x, this.y] = places[Math.floor(Math.random() * places.length)];
  }

  occupe() { return false; }

  touchee() { }

  agir(plateau) {
    this.t = (this.t + 1) % 400;
    if (this.t === 0) this.choisir();
  }

  dessiner(ctx) {
    if (this.t >= 63) return;
    const L = COLONNES * CASE, k = L / 480, x = this.x * L, y = this.y * L;

    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(x, y, 320 * k, 240 * k);
    ctx.fillStyle = '#08121a';
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + 26 * k + 'px system-ui, sans-serif';
    ctx.fillText('PAUSE PUB', x + 210 * k, y + 110 * k);

    ctx.font = 16 * k + 'px system-ui, sans-serif';
    const lignes = [''];

    for (const mot of this.texte.replaceAll('</br>', ' <br> ').split(/\s+/)) {
      let i = lignes.length - 1;
      if (mot === '<br>' || ctx.measureText(lignes[i] + mot).width > 290 * k)
        lignes.push('');
      if (mot !== '<br>') lignes[lignes.length - 1] += mot + ' ';
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 15 * k, y + 115 * k, 290 * k, 55 * k);
    ctx.clip();

    lignes.forEach((ligne, i) =>
      ctx.fillText(ligne, x + 160 * k, y + (125 + i * 20 - this.scroll) * k)
    );

    ctx.restore();
    this.scroll = Math.min(this.scroll + 0.75, Math.max(0, lignes.length * 20 - 55));
    ctx.fillText('Reprise dans ' + Math.ceil((63 - this.t) * 0.12) + ' s', x + 160 * k, y + 190 * k);
  }
}

/* ============================================================
   LE PLATEAU
   ============================================================ */
class Plateau {
  static fonds = [
    { nom: 'Nuit', couleur: '#0c1a24' },
    { nom: 'Bitume', couleur: '#2b2b2b' },
    { nom: 'Fumigènes', couleur: '#3a2a3f' }
  ];

  static sons = {
    depart: Ressource.son('depart'),
    willofthepeople: Ressource.son('willofthepeople', true),
    hungergames: Ressource.son('hungergames', true),
    noheavennohell: Ressource.son('noheavennohell', true)
  };

  constructor(colonnes, lignes, ctx, joueurs = 2) {
    this.colonnes = colonnes;
    this.lignes = lignes;
    this.ctx = ctx;
    this.reglages = { skin: 0, touches: 0, fond: 0, joueurs: joueurs };
    this.musique = 'willofthepeople';
    this.initialiser();
  }

  get chanson() {
    return Plateau.sons[this.musique];
  }

  initialiser() {
    this.enJeu = false;
    this.musiqueLancee = false;
    const c = this.colonnes, l = this.lignes, m = n => Math.round(n * c / 24);

    this.serpents = [[m(8), m(8)], [m(8), m(16)]]
      .slice(0, this.reglages.joueurs)
      .map(([x, y]) => new Serpent(x, y));

    this.choses = [];

    this.ajouter(new Bordure(this, [
      [c / 2, 0], [c / 2, l - 1],
      [0, l / 2], [c - 1, l / 2]
    ]));

    this.niveau = 0;
    this.murNiveau = this.ajouter(new Niveau(this, this.niveau));

    /* 4 ennemis à l'écran ; la dorée et le civil sont rares : ils arrivent plus tard */
    this.ajouter(new MiniSerpent(m(18), m(5)));
    this.ajouter(new Pomme(this));
    this.ajouter(new Piege(this));
    this.ajouter(new PommeQuiBouge(this));
    this.ajouter(new PommeDoree(this)).attendre(this);
    this.ajouter(new Civil(this)).attendre(this);
    this.ajouter(new Publicite());

    this.equiper();
  }

  equiper() {
    const r = this.reglages;
    this.serpents.forEach((s, i) => {
      s.skin = Serpent.skins[(r.skin + i) % Serpent.skins.length];
    });
    this.pilotes = this.serpents.map((s, i) =>
      new PiloteClavier(s, PiloteClavier.configs[r.touches].touches[i])
    );
  }

  regler(cle, i) {
    this.reglages[cle] = Number(i);
    this.equiper();
  }

  ajouter(chose) {
    this.choses.push(chose);
    return chose;
  }

  sensAuHasard() {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
  }

  get meilleur() {
    return Math.max(...this.serpents.map(s => s.score));
  }

  /* De 0 à 1 : où on en est avant le prochain niveau */
  get progression() {
    return this.niveau === Niveau.cartes.length - 1 ? 1 : (this.meilleur % Niveau.seuil) / Niveau.seuil;
  }

  verifierNiveau() {
    const numero = Math.min(Math.floor(this.meilleur / Niveau.seuil), Niveau.cartes.length - 1);
    if (numero === this.niveau) return;

    const place = this.choses.indexOf(this.murNiveau);   // le nouveau mur prend la place de l'ancien : la pub reste dessus
    this.niveau = numero;
    this.murNiveau = new Niveau(this, numero);
    this.choses[place] = this.murNiveau;
    new Message('NIVEAU ' + (numero + 1), this.colonnes, this.lignes / 2);
  }

  demarrer() {
    if (this.enJeu) return;
    this.enJeu = true;
    Plateau.sons.depart();

    setTimeout(() => {
      if (this.enJeu && !this.fini && !this.musiqueLancee) {
        this.chanson();
        this.musiqueLancee = true;
      }
    }, 4500);
  }

  get fini() {
    return this.serpents.every(s => !s.vivant);
  }

  get occupants() {
    return [...this.serpents, ...this.choses];
  }

  caseLibre() {
    while (true) {
      const x = Math.floor(Math.random() * this.colonnes);
      const y = Math.floor(Math.random() * this.lignes);

      if (!this.occupants.some(o => o.occupe(x, y))) {
        return { x: x, y: y };
      }
    }
  }

  caseSuivante(depuis, dx, dy) {
    return {
      x: (depuis.x + dx + this.colonnes) % this.colonnes,
      y: (depuis.y + dy + this.lignes) % this.lignes
    };
  }

  tour() {
    if (this.enJeu && this.fini) this.chanson.stop();

    if (this.enJeu && !this.fini) {
      for (const s of this.serpents) {
        if (!s.vivant) continue;

        s.avance(this);
        if (!s.vivant) continue;

        for (const o of this.occupants) {
          if (o !== s && o.occupe(s.tete.x, s.tete.y))
            o.touchee(s, this);
        }
      }

      this.verifierNiveau();

      for (const chose of this.choses)
        chose.agir(this);
    }

    this.dessiner();
  }

  rejouer() {
    this.initialiser();
    this.chanson.stop();
  }

  dessiner() {
    const ctx = this.ctx;

    ctx.fillStyle = Plateau.fonds[this.reglages.fond].couleur;
    ctx.fillRect(0, 0, this.colonnes * CASE, this.lignes * CASE);

    for (const o of this.occupants) {
      o.dessiner(ctx);
    }

    if (this.jauge) this.jauge.afficher(this.progression, this.niveau + 1);

    ctx.fillStyle = '#7fa3b8';
    ctx.font = '22px system-ui, sans-serif';

    this.serpents.forEach((s, i) => {
      const nom = this.serpents.length > 1 ? 'J' + (i + 1) : 'Score';
      ctx.textAlign = i === 0 ? 'left' : 'right';
      ctx.fillText(
        nom + ' : ' + s.score,
        i === 0 ? CASE + 8 : this.colonnes * CASE - CASE - 8,
        CASE * 2
      );
    });

    if (!this.enJeu) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'ESPACE pour commencer',
        this.colonnes * CASE / 2,
        this.lignes * CASE / 2 - 40
      );
    }

    if (this.fini) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(0, 0, this.colonnes * CASE, this.lignes * CASE);
      ctx.fillStyle = '#ffffff';
      ctx.font = '28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Perdu  -  R pour rejouer',
        this.colonnes * CASE / 2,
        this.lignes * CASE / 2
      );
    }
  }
}


/* ============================================================
   LE DÉMARRAGE
   ============================================================ */
const canvas = document.getElementById('jeu');
const plateau = new Plateau(COLONNES, LIGNES, canvas.getContext('2d'), 1);

window.plateau = plateau;
plateau.jauge = new Jauge();
document.getElementById('intro').showModal();

document.addEventListener('keydown', e => {
  if (document.getElementById('intro').open) return;
  if (e.target.tagName === 'SELECT') return;

  for (const pilote of plateau.pilotes)
    pilote.touche(e.key);

  if (e.key === 'r' || e.key === 'R')
    plateau.rejouer();
  else if (e.code === 'Space')
    plateau.demarrer();

  if (e.key.startsWith('Arrow') || e.code === 'Space')
    e.preventDefault();
});

for (const [cle, liste] of [
  ['skin', Serpent.skins],
  ['touches', PiloteClavier.configs],
  ['fond', Plateau.fonds]
]) {
  const choix = document.getElementById(cle);
  liste.forEach((o, i) => choix.add(new Option(o.nom, i)));
  choix.onchange = () => {
    plateau.regler(cle, choix.value);
    choix.blur();
  };
}

const boutons = document.querySelectorAll('[data-joueurs]');

boutons.forEach(b => b.onclick = () => {
  plateau.regler('joueurs', b.dataset.joueurs);
  plateau.rejouer();
  boutons.forEach(x => x.classList.toggle('actif', x === b));
  b.blur();
});

const panneau = document.getElementById('panneau');

document.getElementById('reglages').onclick = e => {
  panneau.hidden = !panneau.hidden;
  e.currentTarget.blur();
};

document.getElementById('musique').onchange = e => {
  plateau.chanson.stop();
  plateau.musique = e.target.value;

  if (plateau.enJeu && !plateau.fini) {
    plateau.chanson();
    plateau.musiqueLancee = true;
  }
};

setInterval(() => plateau.tour(), 120);