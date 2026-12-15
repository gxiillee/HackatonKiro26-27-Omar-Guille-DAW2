/* ==========================================================================
   afda · dona — EL SOL COMO SISTEMA (SVG propio)
   Una sola geometría: núcleo + 12 rayos a 30° con extremos redondeados.
   Todas las variantes salen de aquí para que trazo y radio sean coherentes.
   En la app real esto será una macro de Nunjucks que pinta el mismo SVG en
   el servidor; aquí se genera en el cliente para no repetirlo en cada mockup.
   Uso: <div data-sol="meses" data-valores="…" data-label="…"></div>
   ========================================================================== */
(function () {
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
  let uid = 0;

  const p = (cx, cy, r, ang) => {
    const a = (ang * Math.PI) / 180;
    return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)];
  };
  const linea = (cx, cy, r1, r2, ang, attrs) => {
    const [x1, y1] = p(cx, cy, r1, ang), [x2, y2] = p(cx, cy, r2, ang);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`;
  };
  const svg = (vb, cuerpo, a11y, clase = '') =>
    `<svg class="sol ${clase}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" ${a11y}>${cuerpo}</svg>`;
  const a11y = (label) => (label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"');

  const Sol = {
    /* Marcador de marca provisional (acompaña a "afda") */
    marca(label) {
      let r = '';
      for (let i = 0; i < 12; i++) r += linea(24, 24, 13, 19, -90 + i * 30, 'class="rayo" stroke-width="3"');
      return svg('0 0 48 48', `${r}<circle class="nucleo" cx="24" cy="24" r="7.5"/>`, a11y(label));
    },

    /* Indicador de carga: rayos que se encienden uno a uno + núcleo que respira */
    carga(label = 'Cargando') {
      let r = '';
      for (let i = 0; i < 12; i++) r += linea(24, 24, 12, 19, -90 + i * 30, `class="rayo" style="--i:${i}"`);
      return svg('0 0 48 48', `${r}<circle class="nucleo respira" cx="24" cy="24" r="7"/>`, a11y(label), 'sol-carga');
    },

    /* Anillo de 12 rayos = 12 meses. Encendido = mes con donaciones;
       la longitud es proporcional al importe. Se distingue por forma
       (largo y grueso frente a corto y fino), no solo por color. */
    meses(valores, { label, actual = -1, opcion = 'a', iniciales = true } = {}) {
      const max = Math.max(...valores, 1);
      let halos = '', rayos = '', letras = '';
      valores.forEach((v, i) => {
        const ang = -90 + i * 30;
        const t = `<title>${MESES[i]}: ${v > 0 ? eur.format(v) : 'sin donaciones'}</title>`;
        if (v > 0) {
          const largo = 18 + 30 * (v / max);
          if (opcion === 'a') halos += linea(100, 100, 50, 50 + largo, ang, `class="rayo-halo" stroke-width="13" style="--i:${i}"`);
          rayos += `<g>${t}${linea(100, 100, 50, 50 + largo, ang, `class="rayo-on" stroke-width="7" style="--i:${i}"`)}</g>`;
        } else {
          rayos += `<g>${t}${linea(100, 100, 50, 57, ang, 'class="rayo-off" stroke-width="4"')}</g>`;
        }
        if (iniciales) {
          const [x, y] = p(100, 100, 108, ang);
          const ini = MESES[i][0];
          letras += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="${i === actual ? 800 : 600}" style="fill:${i === actual ? 'var(--tinta)' : 'var(--texto-sec)'}">${ini}</text>`;
        }
      });
      const nucleo = `<circle class="nucleo-tinte" cx="100" cy="100" r="42"/><circle class="nucleo" cx="100" cy="100" r="32"/>`;
      return svg('-20 -20 240 240', halos + rayos + nucleo + letras, a11y(label), `anillo${opcion === 'b' ? ' sol--b' : ''}`);
    },

    /* Sello del certificado: doble círculo, texto en curva, sol y número */
    sello(numero = '2026-0042', label) {
      const id = `sello-arco-${++uid}`;
      let r = '';
      for (let i = 0; i < 12; i++) r += linea(100, 88, 19, 30, -90 + i * 30, `class="sello-rayo" stroke-width="3.5" style="--i:${i}"`);
      const cuerpo = `
        <defs><path id="${id}" d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0"/></defs>
        <circle class="sello-linea" cx="100" cy="100" r="94" stroke-width="2.5"/>
        <circle class="sello-linea" cx="100" cy="100" r="88" stroke-width=".8"/>
        <text font-size="11.5" letter-spacing="1.6"><textPath href="#${id}" textLength="468" lengthAdjust="spacing">LEY 49/2002 · CERTIFICADO VERIFICADO · AFDA · DONA ·</textPath></text>
        <circle class="sello-linea" cx="100" cy="100" r="62" stroke-width="1.4"/>
        ${r}
        <circle class="sello-nucleo" cx="100" cy="88" r="12" stroke-width="1.5"/>
        <text x="100" y="138" text-anchor="middle" font-size="9" letter-spacing="1.5">Nº</text>
        <text x="100" y="153" text-anchor="middle" font-size="15" letter-spacing=".5" style="font-variant-numeric:tabular-nums">${numero}</text>`;
      return svg('0 0 200 200', cuerpo, a11y(label || `Sello: certificado número ${numero} verificado`), 'sello');
    },

    /* Insignia de recurrente: arco de 3 rayos, 1–3 encendidos (años seguidos) */
    recurrente(anios = 3) {
      let r = '';
      [-135, -90, -45].forEach((ang, i) => {
        r += linea(12, 15, 8.5, 12, ang, `class="${i < anios ? 'rayo-on' : 'rayo-off'}"`);
      });
      return svg('0 0 24 24', `${r}<circle class="nucleo" cx="12" cy="15" r="4.5"/>`, a11y(), 'sol-rec');
    },

    /* Estado vacío: un sol a medio salir sobre el horizonte */
    vacio() {
      let r = '';
      for (let a = -150; a <= -30; a += 30) r += linea(80, 76, 32, 44, a, 'class="rayo" stroke-width="3"');
      const cuerpo = `${r}
        <path class="nucleo-tinte" d="M54 76 A26 26 0 0 1 106 76 Z"/>
        <path class="trazo" d="M54 76 A26 26 0 0 1 106 76" stroke-width="2.5" style="stroke:var(--sol-texto)"/>
        <line class="horizonte" x1="14" y1="76" x2="146" y2="76" stroke-width="2.5"/>
        <line class="horizonte" x1="40" y1="88" x2="120" y2="88" stroke-width="2" stroke-dasharray="2 8" opacity=".6"/>`;
      return svg('0 0 160 96', cuerpo, a11y());
    },

    /* Verificación pública: sol grande con un check en el núcleo */
    verificado(label = 'Certificado auténtico') {
      let r = '';
      for (let i = 0; i < 12; i++) r += linea(100, 100, 62, 86, -90 + i * 30, 'class="rayo-on" stroke-width="7"');
      const cuerpo = `<g class="respira">${r}</g>
        <circle class="nucleo" cx="100" cy="100" r="48"/>
        <path class="trazo" d="M78 101 l15 15 l30 -32" stroke-width="9"/>`;
      return svg('0 0 200 200', cuerpo, a11y(label));
    }
  };

  /* Pinta todos los [data-sol] de la página */
  function pintar(raiz = document) {
    raiz.querySelectorAll('[data-sol]').forEach((el) => {
      const d = el.dataset;
      switch (d.sol) {
        case 'marca': el.innerHTML = Sol.marca(d.label); break;
        case 'carga': el.innerHTML = Sol.carga(d.label); break;
        case 'meses':
          el.innerHTML = Sol.meses(d.valores.split(',').map(Number), {
            label: d.label, actual: d.actual ? +d.actual : -1, opcion: d.opcion || 'a', iniciales: d.iniciales !== 'no'
          });
          break;
        case 'sello': el.innerHTML = Sol.sello(d.numero, d.label); break;
        case 'recurrente': el.innerHTML = Sol.recurrente(+(d.anios || 3)); break;
        case 'vacio': el.innerHTML = Sol.vacio(); break;
        case 'verificado': el.innerHTML = Sol.verificado(d.label); break;
      }
    });
  }

  window.AFDA = window.AFDA || {};
  window.AFDA.Sol = Sol;
  window.AFDA.pintarSoles = pintar;
  pintar();
})();
