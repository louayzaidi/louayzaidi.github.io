/* © 2026 Association Al Wasl et auteurs. Tous droits réservés. Copie interdite sans accord écrit : voir mentions-legales.html */
/* Al Wasl : menu, calligraphie qui s'écrit, films, visionneuse, maqâms, formulaire */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- Menu ---- */
  const haut = $('.haut'), menu = $('.menu');
  const ouvrir = o => { haut.classList.toggle('ouvert', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Fermer' : 'Menu'; };
  menu.addEventListener('click', () => ouvrir(!haut.classList.contains('ouvert')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && haut.classList.contains('ouvert')) { ouvrir(false); menu.focus(); } });
  if (document.body.classList.contains('home')) {
    const f = () => haut.classList.toggle('plein', scrollY > 60);
    addEventListener('scroll', f, { passive: true }); f();
  }

  /* ---- Les mots s'écrivent quand ils entrent à l'écran ---- */
  const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.duo,.reveler').forEach(x => io.observe(x));

  /* ---- Films Facebook : rien n'est chargé avant l'accord, et l'accord se retire ---- */
  $$('.film[data-src]').forEach(box => {
    const lire = $('button', box), bas = box.nextElementSibling, retirer = $('button', bas);
    const bascule = on => { lire.hidden = on; retirer.hidden = !on; $('p', bas).hidden = on; };
    lire.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.title = 'Vidéo Facebook'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      f.src = box.dataset.src; box.append(f); bascule(true); f.focus();
    });
    retirer.addEventListener('click', () => { $('iframe', box).remove(); bascule(false); lire.focus(); });
  });

  /* ---- Visionneuse (photos et affiches) ---- */
  const vues = $$('a[data-lb]');
  if (vues.length) {
    const d = document.createElement('dialog'); d.className = 'vue';
    d.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure><button class="x" aria-label="Fermer">×</button><button class="p" aria-label="Précédente">←</button><button class="n" aria-label="Suivante">→</button>';
    document.body.append(d);
    let l = [], k = 0;
    const voir = i => { k = (i + l.length) % l.length; const a = l[k]; $('img', d).src = a.href; $('img', d).alt = a.dataset.cap; $('figcaption', d).textContent = a.dataset.cap; $('.p', d).hidden = $('.n', d).hidden = l.length < 2; };
    vues.forEach(a => a.addEventListener('click', e => { e.preventDefault(); l = vues.filter(x => x.dataset.lb === a.dataset.lb); voir(l.indexOf(a)); d.showModal(); }));
    $('.x', d).onclick = () => d.close(); $('.p', d).onclick = () => voir(k - 1); $('.n', d).onclick = () => voir(k + 1);
    d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') voir(k + 1); if (e.key === 'ArrowLeft') voir(k - 1); });
    d.addEventListener('click', e => { if (e.target === d || e.target.tagName === 'FIGURE') d.close(); });
  }

  /* ---- Écouter un maqâm : la note, en centièmes de demi-ton au-dessus de la première ---- */
  const mq = $('[data-maqam]');
  if (mq) {
    const DO = 130.81, RE = 146.83, M = {
      rast: [DO, [0, 200, 350, 500, 700, 900, 1050, 1200], ['do', 'ré', 'mi ½♭', 'fa', 'sol', 'la', 'si ½♭', 'do'], "Souvent le premier que l'on apprend. Sa troisième et sa septième note sont justement entre deux touches."],
      bayati: [RE, [0, 150, 300, 500, 700, 800, 1000, 1200], ['ré', 'mi ½♭', 'fa', 'sol', 'la', 'si♭', 'do', 'ré'], 'Très chanté, dans la musique savante comme dans les airs populaires. Sa deuxième note est un quart de ton plus bas que le mi.'],
      hijaz: [RE, [0, 100, 400, 500, 700, 800, 1000, 1200], ['ré', 'mi♭', 'fa♯', 'sol', 'la', 'si♭', 'do', 'ré'], 'On le reconnaît au grand pas entre sa deuxième et sa troisième note.'],
      nahawand: [DO, [0, 200, 300, 500, 700, 800, 1000, 1200], ['do', 'ré', 'mi♭', 'fa', 'sol', 'la♭', 'si♭', 'do'], 'Le plus proche de la gamme mineure européenne.']
    };
    const regle = $('.regle', mq), txt = $('[data-texte]', mq), lire = $('[data-jouer]', mq);
    let ctx, cur = 'rast', file = [], son = [];
    const corde = f => { /* corde pincée (Karplus-Strong) */
      const sr = ctx.sampleRate, n = Math.round(sr / f), b = ctx.createBuffer(1, Math.round(sr * 2.2), sr), d = b.getChannelData(0), r = new Float32Array(n);
      let p = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = p * .55 + w * .45; r[i] = p; }
      const pl = Math.floor(n * .18), s = r.map((v, i) => v - r[(i + pl) % n] * .85);
      for (let i = 0, k = 0; i < d.length; i++) { const nx = (k + 1) % n, v = s[k]; d[i] = v; s[k] = .4985 * (v + s[nx]); k = nx; }
      return [b, f * (n - .5) / sr];
    };
    const jouer = (f, t = 0) => {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(), c = ctx.createBiquadFilter(), q = ctx.currentTime + t + .03;
      lp.type = 'lowpass'; lp.frequency.value = 3400; c.type = 'peaking'; c.frequency.value = 210; c.gain.value = 5; g.gain.value = .55;
      [-3, 3].forEach(x => { const [b, rate] = corde(f), s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * 2 ** (x / 1200); s.connect(lp); s.start(q + (x > 0 ? .004 : 0)); son.push(s); });
      lp.connect(c).connect(g).connect(ctx.destination);
    };
    const stop = () => { file.forEach(clearTimeout); file = []; son.forEach(s => { try { s.stop(); } catch {} }); son = []; $$('.on', regle).forEach(b => b.classList.remove('on')); lire.textContent = 'Écouter'; };
    const allume = (b, ms) => { b.classList.add('on'); file.push(setTimeout(() => b.classList.remove('on'), ms)); };
    const dessine = () => {
      const [f0, ct, nom, t] = M[cur]; txt.textContent = t.replace(/'/g, '’');
      regle.innerHTML = Array.from({ length: 13 }, (_, i) => `<s style="left:${i / .12}%"></s>`).join('') + ct.map((x, i) => `<button type="button" class="${x % 100 ? 'q' : ''}" style="left:${x / 12}%" aria-label="${nom[i]}">${nom[i]}</button>`).join('');
      $$('button', regle).forEach((b, i) => b.addEventListener('click', () => { stop(); jouer(f0 * 2 ** (ct[i] / 1200)); allume(b, 420); }));
    };
    $$('[data-m]', mq).forEach(b => b.addEventListener('click', () => { stop(); cur = b.dataset.m; $$('[data-m]', mq).forEach(x => x.setAttribute('aria-pressed', x === b)); dessine(); gamme(); }));
    const gamme = () => {
      const [f0, ct] = M[cur], n = $$('button', regle), ordre = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0], pas = .43;
      lire.textContent = 'Arrêter';
      ordre.forEach((i, k) => file.push(setTimeout(() => { jouer(f0 * 2 ** (ct[i] / 1200)); allume(n[i], 380); }, k * pas * 1000)));
      file.push(setTimeout(() => { lire.textContent = 'Écouter'; }, ordre.length * pas * 1000 + 900));
    };
    lire.addEventListener('click', () => { const on = lire.textContent === 'Arrêter'; stop(); if (!on) gamme(); });
    dessine();
  }

  /* ---- Formulaire : prépare un e-mail (pas encore de serveur) ---- */
  const form = $('#contact-form');
  if (form) {
    const o = new URLSearchParams(location.search).get('objet'), sel = $('#objet');
    if (o && [...sel.options].some(x => x.value === o)) sel.value = o;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(form), sujet = sel.selectedOptions[0].textContent, mail = $('address a[href^=mailto]').textContent;
      location.href = `mailto:${mail}?subject=${encodeURIComponent('Site Al Wasl : ' + sujet)}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('nom')}\n${d.get('email')}`)}`;
      $('#form-note').textContent = `Votre messagerie s’ouvre avec le message prêt. Sinon, écrivez à ${mail}.`;
    });
  }
}
