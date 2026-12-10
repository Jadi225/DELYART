/* =====================================================================
   DELYART V12 · script unique, sans bibliothèque.
   Règle d'or : le site marche sans ce fichier. Il ne fait qu'ajouter du mouvement.
   - Aucun scroll-jacking : on LIT la position du défilement, on ne la modifie jamais.
   - Un seul écouteur de scroll (passif) + requestAnimationFrame.
   - IntersectionObserver : seules les scènes visibles sont calculées.
   ===================================================================== */
(() => {
  'use strict';
  const racine = document.documentElement;
  const anim = racine.classList.contains('anim'); // ajouté dans le <head> si l'utilisateur accepte le mouvement
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));

  /* 1. Anciens liens index.html#graphisme et #web : on redirige vers la bonne page */
  if (document.body.classList.contains('accueil')) {
    const cible = { graphisme: 'graphisme.html', web: 'web.html' }[location.hash.slice(1)];
    if (cible) location.replace(cible);
  }

  /* 2. Année du pied de page */
  document.querySelectorAll('[data-annee]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* 2 bis. Slider « Projets » : le défilement natif (doigt, snap) fait déjà le travail.
     Le script ajoute les flèches ‹ ›, le compteur 01 / 05 et les flèches du clavier. */
  document.querySelectorAll('[data-slider]').forEach(sl => {
    const piste = sl.querySelector('.slider-piste');
    const slides = [...piste.children];
    const prec = sl.querySelector('[data-prec]'), suiv = sl.querySelector('[data-suiv]');
    const cur = sl.querySelector('[data-cur]'), tot = sl.querySelector('[data-tot]');
    const deux = n => String(n).padStart(2, '0');
    tot.textContent = deux(slides.length);
    const index = () => {
      const x = piste.getBoundingClientRect().left;
      let best = 0, d = Infinity;
      slides.forEach((s, i) => { const e = Math.abs(s.getBoundingClientRect().left - x); if (e < d) { d = e; best = i; } });
      return best;
    };
    const aller = i => {
      i = borne(i, 0, slides.length - 1);
      const gauche = slides[i].getBoundingClientRect().left - piste.getBoundingClientRect().left + piste.scrollLeft;
      piste.scrollTo({ left: gauche, behavior: anim ? 'smooth' : 'auto' });
    };
    let t = 0;
    const maj = () => {
      t = 0;
      const i = index();
      cur.textContent = deux(i + 1);
      prec.disabled = i === 0;
      suiv.disabled = i === slides.length - 1;
    };
    piste.addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(maj); }, { passive: true });
    addEventListener('resize', maj, { passive: true });
    prec.addEventListener('click', () => aller(index() - 1));
    suiv.addEventListener('click', () => aller(index() + 1));
    piste.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); aller(index() - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); aller(index() + 1); }
    });
    maj();
  });

  /* 2 ter. Horloge d'Abidjan (heure locale du visiteur sans importance : on affiche toujours l'heure d'Abidjan) */
  document.querySelectorAll('[data-horloge]').forEach(el => {
    const maj = () => { el.textContent = new Date().toLocaleTimeString('fr-FR', { timeZone: 'Africa/Abidjan', hour: '2-digit', minute: '2-digit' }) + ' GMT'; };
    maj(); setInterval(maj, 10000);
  });

  if (!('IntersectionObserver' in window)) return;

  if (!anim) return; // mouvement réduit : la version statique est complète, on s'arrête là

  /* 3. Repli des micro-interactions si le navigateur ne connaît pas animation-timeline */
  if (!(window.CSS && CSS.supports('animation-timeline: view()'))) {
    racine.classList.add('repli-js');
    const ioVu = new IntersectionObserver(entrees => entrees.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('vu'); ioVu.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.masque, .repere').forEach(el => ioVu.observe(el));
  }

  /* 3 bis. Mouvement ajouté en V13 : points, logo à démonter, boutons attirés par la souris.
        Chaque bloc est indépendant : supprime-en un pour couper l'effet. */
  const souris = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* a. Champ de points qui pulse depuis le bouton du héros Web (CSS : .champ-points, @keyframes onde) */
  const heroWeb = document.querySelector('.hero-web');
  if (heroWeb) {
    const champ = document.createElement('div');
    champ.className = 'champ-points';
    champ.setAttribute('aria-hidden', 'true');
    heroWeb.prepend(champ);
    const MAILLE = 72; // taille d'une case en px (plus grand = moins de points = plus léger)
    const construire = () => {
      const r = heroWeb.getBoundingClientRect();
      const nc = Math.min(24, Math.max(6, Math.ceil(r.width / MAILLE)));
      const nr = Math.min(11, Math.max(4, Math.ceil(r.height / MAILLE)));
      champ.style.setProperty('--nc', nc);
      champ.style.setProperty('--nr', nr);
      const cible = heroWeb.querySelector('.actions');
      const a = cible ? cible.getBoundingClientRect() : r;
      const ox = ((a.left + a.width / 2) - r.left) / r.width * nc;
      const oy = ((a.top + a.height / 2) - r.top) / r.height * nr;
      const frag = document.createDocumentFragment();
      for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) {
        const point = document.createElement('i');
        point.style.setProperty('--d', Math.round(Math.hypot(i + .5 - ox, j + .5 - oy)));
        frag.appendChild(point);
      }
      champ.replaceChildren(frag);
    };
    construire();
    let retard = 0;
    addEventListener('resize', () => { clearTimeout(retard); retard = setTimeout(construire, 250); }, { passive: true });
    new IntersectionObserver(es => es.forEach(e => champ.classList.toggle('en-pause', !e.isIntersecting))).observe(heroWeb); // pause hors écran
  }

  /* a bis. Hero Web : projecteur de points + inclinaison de l'écran, qui suivent la souris (souris seulement) */
  if (heroWeb && souris) {
    const tel = heroWeb.querySelector('.hero-tel');
    let mx = 0, my = 0, r2 = 0;
    const MAXY = 10, MAXX = 8; // inclinaison maximale en degrés
    const poser = () => {
      r2 = 0;
      const r = heroWeb.getBoundingClientRect();
      heroWeb.style.setProperty('--mx', (mx - r.left) + 'px');
      heroWeb.style.setProperty('--my', (my - r.top) + 'px');
      if (tel) {
        const nx = borne((mx - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
        const ny = borne((my - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
        tel.style.setProperty('--ry', (nx * MAXY).toFixed(2) + 'deg');
        tel.style.setProperty('--rx', (-ny * MAXX).toFixed(2) + 'deg');
      }
    };
    heroWeb.addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      heroWeb.classList.add('sonde');
      if (!r2) r2 = requestAnimationFrame(poser);
    }, { passive: true });
    heroWeb.addEventListener('pointerleave', () => {
      heroWeb.classList.remove('sonde');
      if (tel) { tel.style.setProperty('--rx', '0deg'); tel.style.setProperty('--ry', '0deg'); }
    });
  }

  /* b. Logo à démonter : on attrape une pièce, au lâcher elle revient avec un ressort */
  document.querySelectorAll('.logo-jeu').forEach(fig => {
    const svg = fig.querySelector('svg');
    const RAIDEUR = 120, FREIN = 6; // ressort : moins de FREIN = plus de rebond
    const pieces = [...fig.querySelectorAll('.glisse')].map(el => ({ el, x: 0, y: 0, vx: 0, vy: 0, tenu: false, px: 0, py: 0, pt: 0 }));
    let rafJeu = 0, avant = 0;
    const ecrire = s => { s.el.style.transform = (s.x || s.y) ? `translate(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px)` : ''; };
    function pas(t) {
      rafJeu = 0;
      const dt = Math.min(0.033, (t - avant) / 1000 || 0.016); avant = t;
      let vivant = false;
      for (const s of pieces) {
        if (s.tenu) { vivant = true; continue; }
        if (!s.x && !s.y && !s.vx && !s.vy) continue;
        s.vx += (-RAIDEUR * s.x - FREIN * s.vx) * dt; s.vy += (-RAIDEUR * s.y - FREIN * s.vy) * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) < 0.03) { s.x = s.y = s.vx = s.vy = 0; }
        ecrire(s); vivant = true;
      }
      if (vivant) rafJeu = requestAnimationFrame(pas);
    }
    const lancer = () => { if (!rafJeu) { avant = performance.now(); rafJeu = requestAnimationFrame(pas); } };
    pieces.forEach(s => {
      s.el.addEventListener('pointerdown', e => {
        e.preventDefault(); s.el.setPointerCapture(e.pointerId);
        s.tenu = true; s.px = e.clientX; s.py = e.clientY; s.pt = performance.now(); s.vx = s.vy = 0;
        s.el.classList.add('saisi'); fig.classList.add('touche'); lancer();
      });
      s.el.addEventListener('pointermove', e => {
        if (!s.tenu) return;
        const k = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width; // px écran → unités du dessin
        const t = performance.now(), dt = Math.max(1, t - s.pt);
        const dx = (e.clientX - s.px) * k, dy = (e.clientY - s.py) * k;
        s.x = borne(s.x + dx, -140, 140); s.y = borne(s.y + dy, -140, 140);
        s.vx = borne(dx / dt * 1000, -700, 700); s.vy = borne(dy / dt * 1000, -700, 700);
        s.px = e.clientX; s.py = e.clientY; s.pt = t; ecrire(s);
      });
      const lacher = () => {
        if (!s.tenu) return;
        s.tenu = false; s.el.classList.remove('saisi');
        if (performance.now() - s.pt > 90) { s.vx = s.vy = 0; } // la main s'était arrêtée avant de lâcher
        lancer();
      };
      s.el.addEventListener('pointerup', lacher);
      s.el.addEventListener('pointercancel', lacher);
    });
  });

  /* d. V14 · La courbe de Bézier de l'accueil se joue : on attrape un point, la courbe suit,
        et au lâcher tout revient avec un ressort. Chaque point a son propre ressort. */
  const bez = document.querySelector('.bez-index');
  if (bez) {
    const NS = 'http://www.w3.org/2000/svg';
    const RAIDEUR_B = 90, FREIN_B = 5; // ressort : moins de FREIN_B = plus de rebond
    const base = { p0: [20, 230], c1: [120, 40], c2: [190, 60], p1: [260, 150], c4: [350, 230], p2: [380, 70] };
    const dec = { p0: [0, 0], c1: [0, 0], c2: [0, 0], p1: [0, 0], p2: [0, 0] };           // décalages
    const vit = { p0: [0, 0], c1: [0, 0], c2: [0, 0], p1: [0, 0], p2: [0, 0] };           // vitesses
    const tenu = { p0: false, c1: false, c2: false, p1: false, p2: false };
    const noms = ['p0', 'c1', 'c2', 'p1', 'p2'];
    const courbe = bez.querySelector('.courbe');
    const poignees = bez.querySelectorAll('.poignee');
    const ancres = bez.querySelectorAll('.ancre');   // p0, p1, p2 dans l'ordre du dessin
    const bouts = bez.querySelectorAll('.bout');     // c1, c2
    const forme = { p0: ancres[0], p1: ancres[1], p2: ancres[2], c1: bouts[0], c2: bouts[1] };
    const pt = n => [base[n][0] + dec[n][0], base[n][1] + dec[n][1]];
    // la poignée suit son point d'ancrage, comme avec l'outil Plume
    const eff = n => n === 'c1' ? [pt('c1')[0] + dec.p0[0], pt('c1')[1] + dec.p0[1]]
                   : n === 'c2' ? [pt('c2')[0] + dec.p1[0], pt('c2')[1] + dec.p1[1]] : pt(n);
    const f = v => v.toFixed(1);
    function dessiner() {
      const P0 = eff('p0'), C1 = eff('c1'), C2 = eff('c2'), P1 = eff('p1'), P2 = eff('p2'), C4 = base.c4;
      courbe.setAttribute('d', `M${f(P0[0])} ${f(P0[1])} C ${f(C1[0])} ${f(C1[1])}, ${f(C2[0])} ${f(C2[1])}, ${f(P1[0])} ${f(P1[1])} S ${C4[0]} ${C4[1]}, ${f(P2[0])} ${f(P2[1])}`);
      poignees[0].setAttribute('x1', f(P0[0])); poignees[0].setAttribute('y1', f(P0[1])); poignees[0].setAttribute('x2', f(C1[0])); poignees[0].setAttribute('y2', f(C1[1]));
      poignees[1].setAttribute('x1', f(P1[0])); poignees[1].setAttribute('y1', f(P1[1])); poignees[1].setAttribute('x2', f(C2[0])); poignees[1].setAttribute('y2', f(C2[1]));
      for (const n of ['p0', 'p1', 'p2']) { const p = eff(n); forme[n].setAttribute('x', f(p[0] - 6)); forme[n].setAttribute('y', f(p[1] - 6)); }
      for (const n of ['c1', 'c2']) { const p = eff(n); forme[n].setAttribute('cx', f(p[0])); forme[n].setAttribute('cy', f(p[1])); }
      zones.forEach(z => { const p = eff(z.n); z.el.setAttribute('cx', f(p[0])); z.el.setAttribute('cy', f(p[1])); });
    }
    // zones de saisie invisibles et larges (doigt compris) posées sur chaque point
    const zones = noms.map(n => {
      const el = document.createElementNS(NS, 'circle');
      el.setAttribute('r', '22'); el.setAttribute('class', 'zone-saisie'); el.dataset.n = n;
      bez.appendChild(el); return { n, el };
    });
    let rafB = 0, avantB = 0, aBouge = false;
    function pasB(t) {
      rafB = 0;
      const dt = Math.min(0.033, (t - avantB) / 1000 || 0.016); avantB = t;
      let vivant = false;
      for (const n of noms) {
        if (tenu[n]) { vivant = true; continue; }
        for (let k = 0; k < 2; k++) {
          vit[n][k] += (-RAIDEUR_B * dec[n][k] - FREIN_B * vit[n][k]) * dt;
          dec[n][k] += vit[n][k] * dt;
        }
        if (Math.abs(dec[n][0]) + Math.abs(dec[n][1]) + Math.abs(vit[n][0]) + Math.abs(vit[n][1]) < 0.05) { dec[n][0] = dec[n][1] = vit[n][0] = vit[n][1] = 0; }
        else vivant = true;
      }
      dessiner();
      if (vivant) rafB = requestAnimationFrame(pasB);
    }
    const lancerB = () => { if (!rafB) { avantB = performance.now(); rafB = requestAnimationFrame(pasB); } };
    const indice = document.createElement('span');
    indice.className = 'astuce-bez'; indice.setAttribute('aria-hidden', 'true'); indice.textContent = 'Essaie : attrape un point';
    bez.parentNode.appendChild(indice);
    zones.forEach(({ n, el }) => {
      let px = 0, py = 0;
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
        tenu[n] = true; px = e.clientX; py = e.clientY; vit[n][0] = vit[n][1] = 0; aBouge = false;
        el.classList.add('saisi'); indice.classList.add('cache'); lancerB();
      });
      el.addEventListener('pointermove', e => {
        if (!tenu[n]) return;
        const k = bez.viewBox.baseVal.width / bez.getBoundingClientRect().width;
        const dx = (e.clientX - px) * k, dy = (e.clientY - py) * k;
        if (Math.abs(e.clientX - px) + Math.abs(e.clientY - py) > 0) aBouge = true;
        dec[n][0] = borne(dec[n][0] + dx, -150, 150); dec[n][1] = borne(dec[n][1] + dy, -150, 150);
        px = e.clientX; py = e.clientY; dessiner();
      });
      const lacher = () => { if (!tenu[n]) return; tenu[n] = false; el.classList.remove('saisi'); lancerB(); };
      el.addEventListener('pointerup', lacher); el.addEventListener('pointercancel', lacher);
      el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }); // un point attrapé n'ouvre jamais la page
    });
  }

  /* e. V14 · Le téléphone de l'accueil fait défiler les 5 écrans de Mon Maquis (fondu enchaîné).
        Il s'arrête quand il est hors écran ou quand l'onglet est caché. */
  const miniTel = document.querySelector('.mini-tel');
  if (miniTel) {
    const imgA = miniTel.querySelector('img');
    if (imgA) {
      const imgB = imgA.cloneNode(); imgB.className = 'tel-2'; imgB.alt = ''; imgB.setAttribute('aria-hidden', 'true');
      miniTel.appendChild(imgB);
      const ecrans = [2, 3, 4, 5, 1].map(n => `images/mon-maquis-${n}-260.webp`); // l'image 2 est celle déjà affichée
      let i = 0, devant = 'A', visible = false, minuteur = 0;
      const suivant = () => {
        i = (i + 1) % ecrans.length;
        const cache = devant === 'A' ? imgB : imgA;
        const montre = devant === 'A' ? imgA : imgB;
        cache.src = ecrans[i];
        const bascule = () => { cache.classList.add('on'); montre.classList.remove('on'); devant = devant === 'A' ? 'B' : 'A'; };
        cache.decode ? cache.decode().then(bascule, bascule) : bascule();
      };
      miniTel.classList.add('vivant'); imgA.classList.add('on');
      const regler = () => {
        clearInterval(minuteur); minuteur = 0;
        if (visible && !document.hidden) minuteur = setInterval(suivant, 3200);
      };
      new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; regler(); })).observe(miniTel);
      document.addEventListener('visibilitychange', regler);
    }
  }

  /* f. V14 · Le tampon « Bon à tirer » claque quand l'image arrive à l'écran (une seule fois) */
  const tampons = [...document.querySelectorAll('.tampon')];
  if (tampons.length) {
    // on surveille l'image (le parent) et non le tampon, qui bouge pendant l'animation
    const parentVersTampon = new Map(tampons.map(t => [t.parentNode, t]));
    const ioTampon = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      parentVersTampon.get(e.target).classList.add('pose');
      ioTampon.unobserve(e.target);
    }), { threshold: 0.6 });
    parentVersTampon.forEach((t, p) => ioTampon.observe(p));
  }

  /* c. Boutons attirés par la souris (propriété « translate » : ne gêne aucune autre animation) */
  if (souris) {
    const aimants = [...document.querySelectorAll('.btn')].map(el => ({ el, tx: 0, ty: 0, cx: 0, cy: 0 }));
    const RAYON = 90, FORCE = 0.35;
    let rafAimant = 0;
    const boucle = () => {
      let actif = false;
      for (const m of aimants) {
        m.cx += (m.tx - m.cx) * 0.18; m.cy += (m.ty - m.cy) * 0.18;
        if (Math.abs(m.tx - m.cx) > 0.05 || Math.abs(m.ty - m.cy) > 0.05) { actif = true; m.el.style.translate = `${m.cx.toFixed(2)}px ${m.cy.toFixed(2)}px`; }
        else if (m.el.style.translate) { m.cx = m.tx; m.cy = m.ty; m.el.style.translate = (m.tx || m.ty) ? `${m.tx}px ${m.ty}px` : ''; }
      }
      rafAimant = actif ? requestAnimationFrame(boucle) : 0;
    };
    if (aimants.length) addEventListener('mousemove', e => {
      let relance = false;
      for (const m of aimants) {
        const b = m.el.getBoundingClientRect();
        if (b.bottom < -RAYON || b.top > innerHeight + RAYON) continue;
        const dx = e.clientX - (b.left + b.width / 2 - m.cx), dy = e.clientY - (b.top + b.height / 2 - m.cy);
        if (Math.hypot(dx, dy) < RAYON) { m.tx = dx * FORCE; m.ty = dy * FORCE; relance = true; }
        else if (m.tx || m.ty) { m.tx = 0; m.ty = 0; relance = true; }
      }
      if (relance && !rafAimant) rafAimant = requestAnimationFrame(boucle);
    }, { passive: true });
  }

  /* 4. Scènes pilotées par le défilement
        p = progression brute (0 → 1) selon la position de la section
        --p = progression lissée (lerp), écrite dans une variable CSS
        data-etape = étape en cours, selon les seuils nets de data-seuils
        data-paliers = nombre d'écrans : le défilement marque une pause sur chacun */
  const LISSAGE = 0.18; // 0.1 = plus doux et plus lent, 0.3 = plus sec
  const scenes = [...document.querySelectorAll('[data-scene]')].map(el => ({
    el, p: 0, brut: 0, actif: false, pret: false, etape: -1,
    seuils: (el.dataset.seuils || '').split(',').filter(Boolean).map(Number),
    paliers: Number(el.dataset.paliers) || 0
  }));
  if (!scenes.length) return;

  let raf = 0;
  const demander = () => { if (!raf) raf = requestAnimationFrame(image); };

  function image() {
    raf = 0;
    let encore = false;
    const hauteurVue = window.innerHeight;
    for (const s of scenes) {
      if (!s.actif) continue;
      const r = s.el.getBoundingClientRect();
      const course = r.height - hauteurVue;
      s.brut = course > 0 ? borne(-r.top / course, 0, 1) : 0;
      if (!s.pret) { s.p = s.brut; s.pret = true; } // arrivée directe (ancre, bouton retour) : pas de rattrapage
      const ecart = s.brut - s.p;
      s.p = Math.abs(ecart) < 0.0008 ? s.brut : s.p + ecart * LISSAGE;
      if (s.p !== s.brut) encore = true;
      s.el.style.setProperty('--p', s.p.toFixed(4));

      let etape = 0;
      if (s.paliers > 1) {
        const n = s.paliers - 1;
        const t = borne((s.p - 0.06) / 0.88, 0, 1) * n;
        const k = Math.min(n - 1, Math.floor(t));
        const f = borne((t - k - 0.3) / 0.4, 0, 1);
        const doux = f * f * (3 - 2 * f);
        s.el.style.setProperty('--x', ((k + doux) / n).toFixed(4));
        etape = Math.round(k + doux);
      } else {
        for (const v of s.seuils) if (s.p >= v) etape++;
      }
      if (etape !== s.etape) { s.etape = etape; s.el.dataset.etape = etape; }
    }
    if (encore) demander();
  }

  const ioScenes = new IntersectionObserver(entrees => {
    entrees.forEach(e => {
      const s = scenes.find(x => x.el === e.target);
      s.actif = e.isIntersecting;
      if (!s.actif) s.pret = false;
      s.el.classList.toggle('active', s.actif); // will-change seulement quand la scène est à l'écran
    });
    demander();
  });
  scenes.forEach(s => { s.el.dataset.etape = 0; ioScenes.observe(s.el); });
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander, { passive: true });
})();
