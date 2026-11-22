/* =========================================================
   TecCerrado · animações e componentes do redesenho

   Visual e movimento inspirados no template "Fuelplate"
   (licença MIT) de Kedhareswer Naidu: abertura do hero em card,
   títulos subindo palavra por palavra, seção fixada com abas e
   celular, coverflow arrastável e CTA que acende com a rolagem.

   Regras:
   - Tudo roda dentro de um único gsap.context.
   - Com "reduzir movimento" (ou sem GSAP), nada fica escondido,
     fixado ou animado pela rolagem: a página aparece estática.
   ========================================================= */
(function () {
  'use strict';

  const raiz = document.documentElement;

  // Mostra o hero (tira o estado inicial da abertura)
  function liberarHero() {
    clearTimeout(window.tcIntroTimer);
    raiz.classList.remove('anim');
  }

  if (!window.gsap || !window.ScrollTrigger) {
    liberarHero();
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  const DESKTOP = '(min-width: 961px)';
  const MOVIMENTO = '(prefers-reduced-motion: no-preference)';

  /* ---------- Quebra um título em palavras (.w > .wi) ----------
     O texto continua igual para leitores de tela e buscadores:
     só ganha spans em volta de cada palavra. */
  function dividirPalavras(el) {
    if (el.dataset.dividido) return el.querySelectorAll('.wi');
    const andar = (no) => {
      [...no.childNodes].forEach((filho) => {
        if (filho.nodeType === 3) {
          const partes = filho.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          partes.forEach((parte) => {
            if (!parte) return;
            if (/^\s+$/.test(parte)) {
              frag.appendChild(document.createTextNode(parte));
            } else {
              const w = document.createElement('span');
              w.className = 'w';
              const wi = document.createElement('span');
              wi.className = 'wi';
              wi.textContent = parte;
              w.appendChild(wi);
              frag.appendChild(w);
            }
          });
          filho.replaceWith(frag);
        } else if (filho.nodeType === 1 && !filho.classList.contains('w')) {
          andar(filho);
        }
      });
    };
    andar(el);
    el.dataset.dividido = '1';
    return el.querySelectorAll('.wi');
  }

  /* =========================================================
     Coverflow dos serviços
     (mesma lógica de posição do template: x/y/escala por distância
     do centro, com volta circular, arraste com inércia, setas,
     teclado e troca automática que pausa no hover/foco)
     ========================================================= */
  function criarCoverflow(flow) {
    const cards = [...flow.querySelectorAll('.card')];
    const n = cards.length;
    const pager = document.querySelector('[data-pager]');
    const pontosBox = pager.querySelector('[data-pontos]');
    const btnPausa = pager.querySelector('[data-pausa]');
    const status = document.querySelector('[data-flow-status]');
    const sinal = new AbortController();
    const on = (alvo, ev, fn, opt) => alvo.addEventListener(ev, fn, { signal: sinal.signal, ...opt });

    const st = { pos: 0, spread: 1, unit: 260, tween: null, drag: null, dragged: 0 };
    let atual = 0;
    let hover = false;
    let foco = false;
    let visivel = false;
    let pausaUsuario = false;

    const dist = (i, pos) => {
      let d = (i - pos) % n;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      return d;
    };
    const volta = (i) => ((i % n) + n) % n;
    const titulo = (i) => cards[i].querySelector('h3').textContent;

    flow.classList.add('is-ativo');
    flow.setAttribute('role', 'region');
    flow.setAttribute('aria-roledescription', 'carrossel');
    flow.setAttribute('aria-label', 'Serviços');
    flow.tabIndex = 0;
    pager.hidden = false;

    // pontos (um botão por serviço)
    pontosBox.innerHTML = '';
    const pontos = cards.map((card, i) => {
      card.setAttribute('aria-roledescription', 'slide');
      card.setAttribute('aria-label', `${i + 1} de ${n}: ${titulo(i)}`);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ponto';
      b.setAttribute('aria-label', `Ir para ${titulo(i)}`);
      b.innerHTML = '<span></span>';
      on(b, 'click', () => ir(st.pos + dist(i, st.pos)));
      pontosBox.appendChild(b);
      return b;
    });

    function render() {
      cards.forEach((card, i) => {
        const d = dist(i, st.pos);
        const a = Math.abs(d);
        const o = Math.max(0, 1 - a);
        const x = Math.sign(d) * (a * st.unit + Math.min(a, 1) * st.unit * 0.2) * st.spread;
        gsap.set(card, {
          x: Math.round(x * 10) / 10,
          y: Math.round(-14 * o * 10) / 10,
          scale: 1 + 0.07 * o,
          opacity: a > 3.6 ? 0 : Math.min(1, 3.6 - a),
          zIndex: 100 - Math.round(a * 10),
        });
        card.style.setProperty('--fade', String(Math.min(0.55, Math.max(0, a - 1) * 0.24)));
        const centro = String(a < 0.5);
        if (card.dataset.centro !== centro) {
          card.dataset.centro = centro;
          card.setAttribute('aria-hidden', String(centro !== 'true'));
          const link = card.querySelector('a');
          if (link) link.tabIndex = centro === 'true' ? 0 : -1;
        }
      });
    }

    function marcar(i) {
      atual = i;
      pontos.forEach((p, k) => {
        const ativo = k === i;
        p.setAttribute('aria-current', String(ativo));
        // reinicia a barrinha de progresso do ponto atual
        p.firstChild.innerHTML = ativo ? '<i></i>' : '';
      });
      if (status) status.textContent = `Serviço ${i + 1} de ${n}: ${titulo(i)}`;
      atualizarAuto();
    }

    function ir(alvo) {
      if (st.tween) st.tween.kill();
      const novo = volta(Math.round(alvo));
      if (novo !== atual) marcar(novo);
      st.tween = gsap.to(st, {
        pos: alvo,
        duration: 0.9,
        ease: 'expo.out',
        onUpdate: render,
        onComplete: () => { st.pos = volta(st.pos); render(); },
      });
    }
    const passo = (k) => ir(Math.round(st.pos) + k);

    // Mesmo tamanho para todos os cards (o maior texto manda)
    function medir() {
      const w = flow.clientWidth;
      const cw = Math.round(Math.min(300, Math.max(236, w < 600 ? w - 116 : w / 4.3)));
      flow.style.setProperty('--cw', `${cw}px`);
      flow.style.removeProperty('--ch');
      cards.forEach((c) => { c.style.height = 'auto'; });
      const ch = Math.max(...cards.map((c) => c.offsetHeight));
      cards.forEach((c) => { c.style.height = ''; });
      flow.style.setProperty('--ch', `${ch}px`);
      flow.style.setProperty('--fh', `${Math.round(ch * 1.07 + 110)}px`); // folga para as sombras
      st.unit = cw * (w < 600 ? 0.92 : 1.04);
      render();
    }

    /* troca automática a cada 5 s (o fim da animação da barrinha dispara) */
    function rodando() { return !hover && !foco && visivel && !pausaUsuario; }
    function atualizarAuto() {
      pager.dataset.pausado = String(!rodando());
      btnPausa.setAttribute('aria-label', pausaUsuario ? 'Retomar a troca automática' : 'Pausar a troca automática');
      btnPausa.firstElementChild.firstElementChild.setAttribute('href', pausaUsuario ? '#i-play' : '#i-pausa');
    }
    on(pontosBox, 'animationend', () => { if (rodando()) passo(1); });
    on(btnPausa, 'click', () => { pausaUsuario = !pausaUsuario; atualizarAuto(); });
    on(flow, 'mouseenter', () => { hover = true; atualizarAuto(); });
    on(flow, 'mouseleave', () => { hover = false; atualizarAuto(); });
    // pausa com foco de teclado; clique de mouse não deixa o carrossel "preso" em pausa
    on(flow, 'focusin', (e) => { foco = e.target.matches(':focus-visible'); atualizarAuto(); });
    on(flow, 'focusout', () => { foco = false; atualizarAuto(); });
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; atualizarAuto(); }, { threshold: 0.3 });
    io.observe(flow);

    /* setas e teclado */
    on(pager.querySelector('[data-anterior]'), 'click', () => passo(-1));
    on(pager.querySelector('[data-proximo]'), 'click', () => passo(1));
    on(flow, 'keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); }
    });

    /* arrastar (mouse e toque) */
    on(flow, 'pointerdown', (e) => {
      if (e.button !== 0) return;
      if (st.tween) st.tween.kill();
      st.drag = { x: e.clientX, pos: st.pos, moved: false, t: performance.now(), vx: 0 };
    });
    on(flow, 'pointermove', (e) => {
      const d = st.drag;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 5 && !d.moved) {
        d.moved = true;
        flow.setPointerCapture(e.pointerId);
        // no celular, arrastar o carrossel = a pessoa assumiu o controle
        if (e.pointerType === 'touch' && !pausaUsuario) { pausaUsuario = true; atualizarAuto(); }
      }
      if (!d.moved) return;
      const agora = performance.now();
      const pos = d.pos - dx / st.unit;
      d.vx = (pos - st.pos) / Math.max(1, agora - d.t);
      d.t = agora;
      st.pos = pos;
      render();
    });
    const soltar = () => {
      const d = st.drag;
      st.drag = null;
      if (d && d.moved) {
        st.dragged = performance.now();
        ir(Math.round(st.pos + Math.max(-2, Math.min(2, d.vx * 180))));
      }
    };
    on(flow, 'pointerup', soltar);
    on(flow, 'pointercancel', soltar);

    /* clique num card de lado: traz para o centro (sem abrir o WhatsApp) */
    cards.forEach((card, i) => {
      on(card, 'click', (e) => {
        if (performance.now() - st.dragged < 300) { e.preventDefault(); return; }
        const d = dist(i, st.pos);
        if (Math.abs(d) > 0.5) {
          e.preventDefault();
          ir(st.pos + d);
        }
      });
    });

    const ro = new ResizeObserver(medir);
    ro.observe(flow);
    medir();
    marcar(0);

    // entrada: os cards "abrem" do centro quando a seção aparece
    st.spread = 0.08;
    render();
    const entrada = ScrollTrigger.create({
      trigger: flow,
      start: 'top 85%',
      once: true,
      onEnter: () => gsap.to(st, { spread: 1, duration: 1.4, ease: 'expo.out', onUpdate: render }),
    });

    return () => {
      sinal.abort();
      io.disconnect();
      ro.disconnect();
      entrada.kill();
      if (st.tween) st.tween.kill();
      flow.classList.remove('is-ativo');
      ['role', 'aria-roledescription', 'aria-label', 'tabindex'].forEach((a) => flow.removeAttribute(a));
      ['--cw', '--ch', '--fh'].forEach((v) => flow.style.removeProperty(v));
      cards.forEach((card) => {
        gsap.set(card, { clearProps: 'all' });
        ['aria-hidden', 'aria-roledescription', 'aria-label', 'data-centro'].forEach((a) => card.removeAttribute(a));
        const link = card.querySelector('a');
        if (link) link.removeAttribute('tabindex');
      });
      pager.hidden = true;
      pontosBox.innerHTML = '';
      if (status) status.textContent = '';
    };
  }

  /* =========================================================
     Como funciona: abas + celular
     ========================================================= */
  function criarPlano(plano) {
    const lista = plano.querySelector('[data-abas]');
    const abas = [...lista.querySelectorAll('[role="tab"]')];
    const ind = lista.querySelector('.abas__ind');
    const passos = [...plano.querySelectorAll('.passo')];
    const msgs = [...plano.querySelectorAll('.msg')];
    const sinal = new AbortController();
    let ativo = 0;
    let pin = null;

    plano.classList.add('is-abas');
    lista.hidden = false;
    const paineis = passos.map((p) => p.querySelector('.passo__painel'));
    paineis.forEach((painel, i) => {
      painel.setAttribute('role', 'tabpanel');
      painel.setAttribute('aria-labelledby', abas[i].id);
    });

    function moverIndicador() {
      const aba = abas[ativo];
      ind.style.left = `${aba.offsetLeft}px`;
      ind.style.width = `${aba.offsetWidth}px`;
    }

    function definir(i) {
      const anterior = ativo;
      ativo = i;
      abas.forEach((aba, k) => {
        aba.setAttribute('aria-selected', String(k === i));
        aba.tabIndex = k === i ? 0 : -1;
      });
      passos.forEach((p, k) => {
        p.dataset.on = String(k === i);
        paineis[k].tabIndex = k === i ? 0 : -1;
        p.querySelectorAll('.passo__progresso i').forEach((barra, b) => {
          barra.style.transform = b < i ? 'scaleX(1)' : b === i ? 'scaleX(var(--tp, 1))' : 'scaleX(0)';
        });
      });
      msgs.forEach((m) => {
        const passoMsg = Number(m.dataset.passo) - 1;
        m.dataset.oculta = String(passoMsg > i);
        m.dataset.nova = String(passoMsg === i && i > anterior);
      });
      moverIndicador();
    }

    abas.forEach((aba, i) => {
      aba.addEventListener('click', () => {
        if (pin) {
          // com a seção fixada, a aba leva até o ponto da rolagem daquele passo
          const y = pin.start + ((i + 0.5) / abas.length) * (pin.end - pin.start);
          window.scrollTo({ top: y, behavior: 'smooth' });
        } else {
          definir(i);
        }
      }, { signal: sinal.signal });
    });
    lista.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      let alvo = null;
      if (k) alvo = (ativo + k + abas.length) % abas.length;
      if (e.key === 'Home') alvo = 0;
      if (e.key === 'End') alvo = abas.length - 1;
      if (alvo === null) return;
      e.preventDefault();
      abas[alvo].focus();
      abas[alvo].click();
    }, { signal: sinal.signal });

    const ro = new ResizeObserver(moverIndicador);
    ro.observe(lista);
    definir(0);

    return {
      definir: (i) => { if (i !== ativo) definir(i); },
      progresso: (p) => plano.style.setProperty('--tp', String(p)),
      usarPin: (st) => { pin = st; },
      total: abas.length,
      destruir: () => {
        sinal.abort();
        ro.disconnect();
        plano.classList.remove('is-abas');
        plano.style.removeProperty('--tp');
        lista.hidden = true;
        passos.forEach((p) => p.removeAttribute('data-on'));
        paineis.forEach((painel) => {
          ['role', 'aria-labelledby', 'tabindex'].forEach((a) => painel.removeAttribute(a));
        });
        msgs.forEach((m) => { m.removeAttribute('data-oculta'); m.removeAttribute('data-nova'); });
      },
    };
  }

  /* =========================================================
     Tudo num único contexto
     ========================================================= */
  gsap.context(() => {
    const mm = gsap.matchMedia();

    // Sem "reduzir movimento": abertura, revelações, coverflow, abas, CTA
    mm.add(MOVIMENTO, () => {
      /* ---- Abertura do hero ---- */
      const titulo = document.querySelector('[data-hero-titulo]');
      const palavras = dividirPalavras(titulo);
      if (!window.tcIntroExpirou) {
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        tl.fromTo('[data-moldura]',
          { clipPath: 'inset(14% 10% 14% 10% round 48px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
          .from('.mascote', { y: 50, autoAlpha: 0, duration: 1.5, ease: 'power3.out' }, 0.45)
          .from('[data-marca]', { y: 18, autoAlpha: 0, duration: 1.1 }, 0.8)
          .from('.topo', { y: -30, autoAlpha: 0, duration: 1 }, 0.7)
          .from(palavras, { yPercent: 115, rotate: 4, duration: 1.3, stagger: 0.06 }, 0.35)
          .from('.hero__ctas > *', { y: 20, autoAlpha: 0, duration: 1, stagger: 0.1 }, 0.9)
          .from('[data-orcamento]', { y: 40, scale: 0.88, rotate: -4, autoAlpha: 0, duration: 1.2, ease: 'back.out(1.6)' }, 1.4)
          .from('[data-orcamento] li', { x: -14, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, 1.75);
      }
      liberarHero();

      /* ---- Títulos subindo palavra por palavra ---- */
      gsap.utils.toArray('[data-split]').forEach((el) => {
        gsap.from(dividirPalavras(el), {
          yPercent: 115, rotate: 3, duration: 1.1, ease: 'expo.out', stagger: 0.05,
          scrollTrigger: { trigger: el, start: 'top 86%' },
        });
      });
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, { y: 36, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
      });

      /* ---- Coverflow ---- */
      const flow = document.querySelector('[data-flow]');
      const desfazerFlow = flow ? criarCoverflow(flow) : null;

      /* ---- Como funciona ---- */
      const plano = document.querySelector('[data-plano]');
      if (plano) {
        gsap.fromTo(plano,
          { clipPath: 'inset(6% 5% 6% 5% round 60px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.4, ease: 'expo.out', clearProps: 'clipPath', scrollTrigger: { trigger: plano, start: 'top 85%' } });
        gsap.from('[data-celular]', { y: 110, rotate: 6, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: plano, start: 'top 75%' } });
      }

      /* ---- Bento, sobre, dúvidas ---- */
      gsap.from('[data-tile]', {
        y: 60, scale: 0.95, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.bento', start: 'top 82%' },
      });
      gsap.from('[data-sobre]', { y: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '[data-sobre]', start: 'top 85%' } });
      gsap.from('[data-sobre] .pilulas li', {
        y: 16, scale: 0.9, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.8)', stagger: 0.08,
        scrollTrigger: { trigger: '[data-sobre] .pilulas', start: 'top 92%' },
      });
      gsap.from('[data-faq] details', {
        y: 30, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: { trigger: '[data-faq]', start: 'top 88%' },
      });

      /* ---- CTA: palavras acendem conforme a rolagem ---- */
      const contato = document.querySelector('[data-contato]');
      const acende = document.querySelector('[data-acende]');
      if (contato && acende) {
        gsap.fromTo(dividirPalavras(acende), { '--lit': '52%' }, {
          '--lit': '100%', ease: 'none', stagger: 0.3,
          scrollTrigger: { trigger: contato, start: 'top 75%', end: 'center 45%', scrub: 0.5 },
        });
        gsap.utils.toArray('.orbita').forEach((o, i) => {
          gsap.fromTo(o, { yPercent: 60 + i * 30, rotate: -40 + i * 25 }, {
            yPercent: -60 - i * 30, rotate: 40 - i * 20, ease: 'none',
            scrollTrigger: { trigger: contato, start: 'top bottom', end: 'bottom top', scrub: 1 },
          });
        });
      }

      /* ---- Rodapé ---- */
      gsap.from('[data-rodape]', { y: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '[data-rodape]', start: 'top 95%' } });
      gsap.from('.rodape__palavra', { yPercent: 60, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '[data-rodape]', start: 'top 80%' } });

      return () => {
        if (desfazerFlow) desfazerFlow();
      };
    });

    // Abas do "Como funciona": com movimento, em qualquer tela.
    // No desktop a seção fica fixada e a rolagem troca os passos.
    mm.add({ movimento: MOVIMENTO, desk: DESKTOP }, (ctx) => {
      const { movimento, desk } = ctx.conditions;
      const plano = document.querySelector('[data-plano]');
      if (!movimento || !plano) return undefined;
      const ctrl = criarPlano(plano);

      if (desk) {
        const n = ctrl.total;
        const idx = (p) => Math.min(n - 1, Math.max(0, Math.floor(p * n)));
        const st = ScrollTrigger.create({
          trigger: plano,
          start: 'top top+=80',
          end: `+=${n * 70}%`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          snap: {
            snapTo: (p) => (Math.floor(p * n) + 0.5) / n,
            duration: { min: 0.2, max: 0.6 },
            delay: 0.15,
            ease: 'power2.inOut',
          },
          onUpdate: (self) => {
            const i = idx(self.progress);
            ctrl.definir(i);
            ctrl.progresso(Math.min(1, Math.max(0, self.progress * n - i)));
          },
        });
        ctrl.usarPin(st);

        /* hero dobra de volta num card arredondado ao rolar (só no desktop) */
        const hero = document.querySelector('[data-hero]');
        gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } })
          .fromTo('[data-moldura]', { clipPath: 'inset(0% 0% 0% 0% round 0px)' },
            { clipPath: 'inset(6% 3% 4% 3% round 40px)', ease: 'none', immediateRender: false }, 0)
          .to('[data-palco]', { yPercent: 10, scale: 1.04, ease: 'none' }, 0)
          .fromTo(['.hero__texto', '[data-orcamento]'], { yPercent: 0, autoAlpha: 1 },
            { yPercent: -30, autoAlpha: 0.15, ease: 'none', immediateRender: false }, 0);

        // o pin foi criado depois dos gatilhos de baixo: reordena e recalcula
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      }

      return () => ctrl.destruir();
    });

    // Sem movimento: garante que nada ficou escondido
    mm.add('(prefers-reduced-motion: reduce)', () => {
      liberarHero();
    });
  });

  // fontes mudam a altura dos textos: recalcula as posições
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
  }
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}());
