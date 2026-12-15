/* ==========================================================================
   afda · dona — JS progresivo compartido por los mockups (vanilla, sin
   librerías). Todo funciona sin él; esto solo mejora la experiencia.
   Módulos: preferencias · movimiento · contadores (W6) · spotlight (W7) ·
   rayos de meses (W3) · ola (W8) · toasts · tooltips · NIF en vivo ·
   paleta de comandos (Ctrl/⌘ K).
   ========================================================================== */
(function () {
  const raiz = document.documentElement;
  const A = (window.AFDA = window.AFDA || {});
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const ico = (n, extra = '') => `<svg class="i ${extra}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
  A.ico = ico;

  /* ---------------------------------------------------------------------
     PREFERENCIAS (en la app: cookie técnica; aquí localStorage)
     --------------------------------------------------------------------- */
  const CLAVE = 'afda-prefs';
  const mqOscuro = matchMedia('(prefers-color-scheme: dark)');
  const mqMov = matchMedia('(prefers-reduced-motion: no-preference)');
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
  let prefs = Object.assign({ tema: 'sistema', contraste: false, reducir: false, texto: '100' }, leer());

  function aplicar() {
    const tema = prefs.tema === 'sistema' ? (mqOscuro.matches ? 'oscuro' : 'claro') : prefs.tema;
    raiz.dataset.tema = tema;
    if (prefs.contraste) raiz.dataset.contraste = 'alto'; else delete raiz.dataset.contraste;
    raiz.dataset.texto = prefs.texto;
    raiz.classList.toggle('mov', A.hayMovimiento());
    document.dispatchEvent(new CustomEvent('afda:prefs', { detail: { ...prefs, tema } }));
  }
  A.hayMovimiento = () => mqMov.matches && !prefs.reducir;
  A.prefs = () => ({ ...prefs });
  A.setPref = (k, v) => { prefs[k] = v; try { localStorage.setItem(CLAVE, JSON.stringify(prefs)); } catch {} aplicar(); sincronizarPanel(); };
  mqOscuro.addEventListener('change', aplicar);
  mqMov.addEventListener('change', aplicar);

  /* Panel de accesibilidad: se inyecta en cada [data-prefs] */
  function montarPanel(host, n) {
    const id = `prefs-panel-${n}`;
    host.classList.add('prefs');
    host.innerHTML = `
      <button type="button" class="btn btn--fantasma btn--icono" aria-expanded="false" aria-controls="${id}" data-prefs-abrir>
        ${ico('accessibility', 'i--lg')}<span class="sr-only">Preferencias de accesibilidad</span>
      </button>
      <section class="prefs__panel" id="${id}" hidden aria-labelledby="${id}-t">
        <h2 id="${id}-t">Accesibilidad</h2>
        <fieldset class="segmentos" data-pref="tema">
          <legend>Tema</legend><div class="segmentos__ops">
          <label><input type="radio" name="${id}-tema" value="sistema"><span>${ico('monitor')}Sistema</span></label>
          <label><input type="radio" name="${id}-tema" value="claro"><span>${ico('sun')}Claro</span></label>
          <label><input type="radio" name="${id}-tema" value="oscuro"><span>${ico('moon')}Oscuro</span></label>
        </div></fieldset>
        <div>
          <label class="interruptor"><span><strong>Alto contraste</strong><br><span class="sec">Negro, blanco y amarillo</span></span>
            <input type="checkbox" role="switch" data-pref="contraste"></label>
          <label class="interruptor"><span><strong>Reducir movimiento</strong><br><span class="sec" data-mov-nota>Quita animaciones y transiciones</span></span>
            <input type="checkbox" role="switch" data-pref="reducir"></label>
        </div>
        <fieldset class="segmentos" data-pref="texto">
          <legend>Tamaño del texto</legend><div class="segmentos__ops">
          ${['100', '125', '150', '200'].map((v) => `<label><input type="radio" name="${id}-texto" value="${v}"><span>${v} %</span></label>`).join('')}
        </div></fieldset>
        <p class="prefs__nota">Se guarda en este navegador. En la aplicación, en una cookie técnica (sin consentimiento).</p>
      </section>`;
    const btn = $('[data-prefs-abrir]', host), panel = $('.prefs__panel', host);
    const cerrar = (foco) => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (foco) btn.focus(); };
    btn.addEventListener('click', () => {
      const abrir = panel.hidden;
      panel.hidden = !abrir; btn.setAttribute('aria-expanded', String(abrir));
      if (abrir) $('input:checked, input', panel).focus();
    });
    host.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); cerrar(true); } });
    document.addEventListener('click', (e) => { if (!host.contains(e.target)) cerrar(false); });
    panel.addEventListener('change', (e) => {
      const t = e.target, campo = t.closest('[data-pref]') || t;
      const k = campo.dataset.pref;
      if (k === 'tema' || k === 'texto') A.setPref(k, t.value);
      else A.setPref(k, t.checked);
    });
  }
  function sincronizarPanel() {
    $$('.prefs__panel').forEach((pn) => {
      $$('[data-pref="tema"] input', pn).forEach((i) => (i.checked = i.value === prefs.tema));
      $$('[data-pref="texto"] input', pn).forEach((i) => (i.checked = i.value === prefs.texto));
      $('[data-pref="contraste"]', pn).checked = !!prefs.contraste;
      const r = $('[data-pref="reducir"]', pn);
      r.checked = !!prefs.reducir || !mqMov.matches;
      r.disabled = !mqMov.matches;
      $('[data-mov-nota]', pn).textContent = mqMov.matches ? 'Quita animaciones y transiciones' : 'Tu sistema ya pide menos movimiento';
    });
    $$('[data-interruptor-mov]').forEach((i) => { i.checked = !A.hayMovimiento(); i.disabled = !mqMov.matches; });
  }
  $$('[data-prefs]').forEach(montarPanel);
  /* Interruptores de movimiento sueltos (p. ej. en la sección de movimiento) */
  $$('[data-interruptor-mov]').forEach((i) => i.addEventListener('change', () => A.setPref('reducir', i.checked)));
  aplicar(); sincronizarPanel();

  /* Reinicia una animación CSS (para las demos) */
  A.reproducir = (el, clase) => { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); };

  /* ---------------------------------------------------------------------
     W6 · CONTADORES. El valor final está SIEMPRE en el DOM (sr-only);
     solo la copia visual (aria-hidden) cuenta.
     <span class="contador" data-valor="18437.5" data-formato="eur">
       <span class="sr-only">18.437,50 €</span><span aria-hidden="true">18.437,50 €</span></span>
     --------------------------------------------------------------------- */
  const fmt = {
    eur: new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }),
    num: new Intl.NumberFormat('es-ES'),
    pct: new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })
  };
  A.fmt = fmt;
  A.contar = (el) => {
    const vis = el.querySelector('[aria-hidden="true"]'); if (!vis) return;
    const fin = parseFloat(el.dataset.valor), f = fmt[el.dataset.formato || 'num'];
    const sufijo = el.dataset.sufijo || '';
    if (!A.hayMovimiento()) { vis.textContent = f.format(fin) + sufijo; return; }
    const dur = +(el.dataset.duracion || 1100), t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      const v = el.dataset.formato === 'eur' ? fin * e : Math.round(fin * e);
      vis.textContent = f.format(v) + sufijo;
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const ioContador = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { A.contar(en.target); ioContador.unobserve(en.target); }
  }), { threshold: .4 });
  $$('.contador').forEach((c) => ioContador.observe(c));

  /* ---------------------------------------------------------------------
     W3 · RAYOS DE MESES. Si el anillo ya se ve al cargar o no hay view(),
     se encienden en secuencia al entrar; si no, los liga el CSS al scroll.
     --------------------------------------------------------------------- */
  A.montarAnillos = (raizAnillos = document) => {
    const hayView = CSS.supports('animation-timeline: view()');
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('encender'); io.unobserve(en.target); }
    }), { threshold: .35 });
    $$('svg.anillo', raizAnillos).forEach((svg) => {
      const r = svg.getBoundingClientRect();
      const visible = r.top < innerHeight && r.bottom > 0;
      if (hayView && !visible) svg.classList.add('por-scroll'); else io.observe(svg);
    });
  };
  A.montarAnillos();

  /* ---------------------------------------------------------------------
     W7 · SPOTLIGHT: solo con puntero fino y movimiento permitido
     --------------------------------------------------------------------- */
  const punteroFino = matchMedia('(hover: hover) and (pointer: fine)');
  $$('.spot').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (!punteroFino.matches || !A.hayMovimiento()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${e.clientX - r.left}px`);
      el.style.setProperty('--spot-y', `${e.clientY - r.top}px`);
      el.classList.add('spot-on');
    });
    el.addEventListener('pointerleave', () => el.classList.remove('spot-on'));
  });

  /* ---------------------------------------------------------------------
     W8 · OLA DE LUZ (lote completado). Sin movimiento: solo el toast.
     --------------------------------------------------------------------- */
  A.ola = (mensaje) => {
    if (A.hayMovimiento()) {
      const o = document.createElement('div'); o.className = 'ola'; o.setAttribute('aria-hidden', 'true');
      document.body.append(o); setTimeout(() => o.remove(), 1500);
    }
    if (mensaje) setTimeout(() => A.toast({ tipo: 'sol', titulo: mensaje.titulo, texto: mensaje.texto, icono: 'circle-check' }), A.hayMovimiento() ? 650 : 0);
  };

  /* ---------------------------------------------------------------------
     TOASTS: región aria-live, 6 s, se pausan con hover/foco, cerrables
     --------------------------------------------------------------------- */
  let region = $('.toasts');
  if (!region) {
    region = document.createElement('div'); region.className = 'toasts';
    region.setAttribute('role', 'status'); region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }
  A.toast = ({ tipo = 'info', titulo, texto = '', icono } = {}) => {
    const t = document.createElement('div');
    t.className = `toast toast--${tipo}`;
    const ic = icono || { exito: 'circle-check', error: 'circle-alert', sol: 'circle-check' }[tipo] || 'info';
    t.innerHTML = `${ico(ic)}<div><p class="toast__titulo">${titulo}</p>${texto ? `<p class="sec">${texto}</p>` : ''}</div>
      <button type="button" class="btn btn--fantasma btn--icono toast__cerrar">${ico('x')}<span class="sr-only">Cerrar aviso</span></button>`;
    let timer;
    const quitar = () => {
      clearTimeout(timer);
      if (A.hayMovimiento()) { t.classList.add('sale'); setTimeout(() => t.remove(), 240); } else t.remove();
    };
    const arrancar = () => { clearTimeout(timer); timer = setTimeout(quitar, 6000); };
    $('.toast__cerrar', t).addEventListener('click', quitar);
    t.addEventListener('mouseenter', () => clearTimeout(timer)); t.addEventListener('mouseleave', arrancar);
    t.addEventListener('focusin', () => clearTimeout(timer)); t.addEventListener('focusout', arrancar);
    region.append(t); arrancar();
    return t;
  };

  /* ---------------------------------------------------------------------
     TOOLTIPS: Esc los oculta (WCAG 1.4.13)
     --------------------------------------------------------------------- */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    $$('.tip-ancla:hover, .tip-ancla:focus-within').forEach((a) => a.classList.add('tip-oculto'));
  });
  $$('.tip-ancla').forEach((a) => {
    const reset = () => a.classList.remove('tip-oculto');
    a.addEventListener('mouseleave', reset); a.addEventListener('focusout', reset);
  });

  /* ---------------------------------------------------------------------
     NIF EN VIVO: DNI, NIE y CIF. Mensajes útiles, no solo "inválido".
     --------------------------------------------------------------------- */
  const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';
  A.validarNif = (bruto) => {
    const v = (bruto || '').toUpperCase().replace(/[\s.-]/g, '');
    if (!v) return { ok: false, vacio: true };
    let m = v.match(/^([XYZ]?)(\d{7,8})([A-Z])$/);
    if (m) {
      const num = (m[1] ? 'XYZ'.indexOf(m[1]) : '') + m[2];
      if (num.length !== 8) return { ok: false, msg: 'Un DNI lleva 8 números y una letra; un NIE, X, Y o Z + 7 números y una letra.' };
      const letra = LETRAS[+num % 23];
      return letra === m[3] ? { ok: true, tipo: m[1] ? 'NIE' : 'DNI', limpio: v }
        : { ok: false, msg: `Revisa la letra: con estos números debería ser «${letra}».` };
    }
    m = v.match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/);
    if (m) {
      const d = m[2].split('').map(Number);
      let s = 0; d.forEach((n, i) => { if (i % 2) s += n; else { const x = n * 2; s += Math.floor(x / 10) + (x % 10); } });
      const c = (10 - (s % 10)) % 10, cl = 'JABCDEFGHI'[c];
      return m[3] === String(c) || m[3] === cl ? { ok: true, tipo: 'CIF', limpio: v }
        : { ok: false, msg: `El dígito de control no cuadra: debería ser «${'PQRSNW'.includes(m[1]) ? cl : c}».` };
    }
    return { ok: false, msg: 'El formato no es de NIF: 8 números y una letra (DNI), X/Y/Z + 7 números y letra (NIE) o letra + 7 números + control (CIF).' };
  };
  $$('input[data-nif]').forEach((inp) => {
    const campo = inp.closest('.campo'), err = $('.campo__error-txt', campo), ok = $('[data-nif-ok]', campo);
    let t;
    const marcar = (dura) => {
      const r = A.validarNif(inp.value);
      campo.classList.toggle('es-valido', r.ok);
      if (r.ok) {
        campo.classList.remove('es-error'); inp.removeAttribute('aria-invalid');
        if (ok) ok.textContent = `${r.tipo} válido`;
      } else if (dura && !r.vacio) {
        campo.classList.add('es-error'); inp.setAttribute('aria-invalid', 'true'); err.textContent = r.msg;
        if (A.hayMovimiento()) A.reproducir(inp, 'sacude');
      } else if (r.vacio) {
        campo.classList.remove('es-error'); inp.removeAttribute('aria-invalid');
      }
      if (!r.ok && ok) ok.textContent = '';
    };
    inp.addEventListener('input', () => {
      clearTimeout(t);
      if (campo.classList.contains('es-error')) t = setTimeout(() => marcar(true), 350);
      else t = setTimeout(() => marcar(false), 350);
    });
    inp.addEventListener('blur', () => marcar(true));
  });

  /* ---------------------------------------------------------------------
     PALETA DE COMANDOS (Ctrl/⌘ K): <dialog> nativo + combobox/listbox
     Los comandos salen de window.AFDA.comandos o de los h2[id] de la página.
     --------------------------------------------------------------------- */
  const esMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  raiz.dataset.so = esMac ? 'mac' : 'otro';

  const comandosBase = () => {
    const nav = [
      ['Ir al panel', '02-panel.html', 'layout-dashboard'],
      ['Donantes', '03-donantes.html', 'users'],
      ['Nueva donación', '05-nueva-donacion.html', 'plus'],
      ['Certificado de ejemplo', '06-certificado.html', 'file-text'],
      ['Sistema de diseño', '00-design-system.html', 'type']
    ].map(([t, href, i]) => ({ grupo: 'Ir a', t, href, i }));
    const secciones = $$('main h2[id]').map((h) => ({ grupo: 'En esta página', t: h.textContent.trim(), href: `#${h.id}`, i: 'arrow-right' }));
    const acciones = [
      { grupo: 'Accesibilidad', t: 'Cambiar a modo oscuro', i: 'moon', fn: () => A.setPref('tema', 'oscuro') },
      { grupo: 'Accesibilidad', t: 'Cambiar a modo claro', i: 'sun', fn: () => A.setPref('tema', 'claro') },
      { grupo: 'Accesibilidad', t: 'Activar o quitar alto contraste', i: 'contrast', fn: () => A.setPref('contraste', !prefs.contraste) },
      { grupo: 'Accesibilidad', t: 'Reducir o permitir movimiento', i: 'accessibility', fn: () => A.setPref('reducir', !prefs.reducir) }
    ];
    return [...(A.comandos || []), ...secciones, ...nav, ...acciones];
  };

  const dlg = document.createElement('dialog');
  dlg.className = 'cmdk'; dlg.setAttribute('aria-label', 'Buscar y ejecutar comandos');
  dlg.innerHTML = `
    <div class="cmdk__busca">${ico('search', 'i--lg')}
      <input class="cmdk__input" type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-lista"
        aria-autocomplete="list" aria-label="Busca donantes, páginas o acciones" placeholder="Busca donantes, páginas o acciones…" autocomplete="off">
      <kbd>Esc</kbd></div>
    <ul class="cmdk__lista" id="cmdk-lista" role="listbox" aria-label="Resultados"></ul>
    <div class="cmdk__pie" aria-hidden="true">
      <span><kbd>↑</kbd><kbd>↓</kbd> moverte</span><span><kbd>↵</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span></div>`;
  document.body.append(dlg);
  const entrada = $('.cmdk__input', dlg), lista = $('.cmdk__lista', dlg);
  let resultados = [], sel = 0, origenFoco = null;
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function pintarLista() {
    const q = norm(entrada.value.trim());
    resultados = comandosBase().filter((c) => !q || norm(`${c.t} ${c.sub || ''}`).includes(q));
    sel = Math.min(sel, Math.max(0, resultados.length - 1));
    if (!resultados.length) { lista.innerHTML = `<li class="cmdk__nada" role="presentation">No encuentro «${entrada.value}». Prueba con un nombre o un NIF.</li>`; entrada.removeAttribute('aria-activedescendant'); return; }
    let html = '', grupo = '';
    resultados.forEach((c, i) => {
      if (c.grupo !== grupo) { grupo = c.grupo; html += `<li class="cmdk__grupo" role="presentation">${grupo}</li>`; }
      html += `<li class="cmdk__op" role="option" id="cmdk-op-${i}" data-i="${i}" aria-selected="${i === sel}">
        ${c.avatar ? `<span class="avatar" data-av="${c.av || 1}" style="width:32px;height:32px;font-size:.8rem" aria-hidden="true">${c.avatar}</span>` : ico(c.i || 'arrow-right')}
        <span>${c.t}${c.sub ? ` <span class="sec">· ${c.sub}</span>` : ''}</span>${i === sel ? '<kbd aria-hidden="true">↵</kbd>' : ''}</li>`;
    });
    lista.innerHTML = html;
    entrada.setAttribute('aria-activedescendant', `cmdk-op-${sel}`);
    $(`#cmdk-op-${sel}`, lista)?.scrollIntoView({ block: 'nearest' });
  }
  function ejecutar(i) {
    const c = resultados[i]; if (!c) return;
    dlg.close();
    if (c.fn) c.fn();
    else if (c.href) location.href = c.href;
  }
  A.abrirPaleta = () => {
    if (dlg.open) return;
    origenFoco = document.activeElement; entrada.value = ''; sel = 0; pintarLista();
    dlg.showModal(); entrada.focus();
  };
  dlg.addEventListener('close', () => origenFoco && origenFoco.focus && origenFoco.focus());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  entrada.addEventListener('input', () => { sel = 0; pintarLista(); });
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, resultados.length); pintarLista(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + resultados.length) % Math.max(1, resultados.length); pintarLista(); }
    else if (e.key === 'Enter') { e.preventDefault(); ejecutar(sel); }
  });
  lista.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) ejecutar(+li.dataset.i); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); A.abrirPaleta(); }
  });
  $$('[data-abrir-paleta]').forEach((b) => b.addEventListener('click', A.abrirPaleta));
})();
