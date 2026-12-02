/*!
 * VanillaSlick 2.0.0
 * Carrusel en JavaScript puro. Un solo archivo, sin dependencias.
 *
 * INSTALACIÓN
 *   1. Copia este archivo a tu proyecto (por ejemplo js/vanilla-slick.js).
 *   2. Escribe el HTML: un contenedor donde cada hijo directo es un slide.
 *        <div class="mi-carrusel">
 *          <div>Slide 1</div>
 *          <div>Slide 2</div>
 *          <div>Slide 3</div>
 *        </div>
 *   3. Carga el script antes de cerrar </body> y crea el carrusel:
 *        <script src="js/vanilla-slick.js"></script>
 *        <script>
 *          document.addEventListener('DOMContentLoaded', () => {
 *            const carrusel = new VanillaSlick('.mi-carrusel', { slidesToShow: 3, dots: true });
 *          });
 *        </script>
 *
 *   El archivo inyecta su CSS base y un tema sencillo de flechas y puntos, con especificidad 0
 *   (cualquier regla tuya le gana). Para no inyectarlo: VanillaSlick.autoCSS = false;
 *   Si el selector encuentra varios elementos, `new VanillaSlick()` devuelve una lista de instancias.
 *   Para obtener una instancia más tarde: VanillaSlick.get('.mi-carrusel').
 *
 * OPCIONES
 *   accessibility, adaptiveHeight, appendArrows, appendDots, arrows, asNavFor, autoplay,
 *   autoplaySpeed, centerMode, centerPadding, cssEase, customPaging, dots, dotsClass, draggable,
 *   easing, edgeFriction, fade, focusOnChange, focusOnSelect, infinite, initialSlide, lazyLoad
 *   ('ondemand' | 'progressive' | 'anticipated'), mobileFirst, nextArrow, pauseOnDotsHover,
 *   pauseOnFocus, pauseOnHover, prevArrow, respondTo ('window' | 'slider' | 'min'), responsive
 *   (incluye settings: 'unslick'), rows, rtl, slide, slidesPerRow, slidesToScroll, slidesToShow,
 *   speed, swipe, swipeToSlide, touchMove, touchThreshold, useCSS, useTransform, variableWidth,
 *   vertical, verticalSwiping, waitForAnimate, zIndex.
 *   También se pueden poner en el HTML: data-slick='{"slidesToShow": 3}'.
 *
 * MÉTODOS
 *   slickCurrentSlide, slickGoTo, slickNext, slickPrev, slickPause, slickPlay, slickAdd,
 *   slickRemove, slickFilter, slickUnfilter, slickGetOption, slickSetOption, unslick,
 *   getSlick, setPosition, refresh, on, off.
 *
 * EVENTOS
 *   init, reInit, beforeChange, afterChange, breakpoint, destroy, edge, setPosition, swipe,
 *   lazyLoaded, lazyLoadError.
 *   - Con carrusel.on(nombre, fn):  fn(event, slick, ...argumentos)
 *   - Con addEventListener:         e.detail.slick, e.detail.currentSlide, e.detail.nextSlide, etc.
 *   - Para escuchar 'init', registra el evento en el elemento ANTES de crear el carrusel.
 */
(function (window, document) {
  'use strict';

  var VERSION = '2.0.0';
  var instances = new WeakMap();
  var uid = 0;
  var FOCUSABLE = 'a[href], area[href], input, select, textarea, button, iframe, object, embed, [tabindex], [contenteditable="true"]';
  var LAZY = 'img[data-lazy], img[data-srcset]';

  var EASINGS = {
    linear: function (p) { return p; },
    swing: function (p) { return 0.5 - Math.cos(p * Math.PI) / 2; },
    easeInQuad: function (p) { return p * p; },
    easeOutQuad: function (p) { return p * (2 - p); },
    easeInOutQuad: function (p) { return p < 0.5 ? 2 * p * p : -1 + (4 - 2 * p) * p; },
    easeInCubic: function (p) { return p * p * p; },
    easeOutCubic: function (p) { var q = p - 1; return q * q * q + 1; },
    easeInOutCubic: function (p) { return p < 0.5 ? 4 * p * p * p : (p - 1) * (2 * p - 2) * (2 * p - 2) + 1; }
  };

  var DEFAULTS = {
    accessibility: true,
    adaptiveHeight: false,
    appendArrows: null,          // null = el propio carrusel
    appendDots: null,            // null = el propio carrusel
    arrows: true,
    asNavFor: null,
    prevArrow: '<button class="slick-prev" aria-label="Anterior" type="button">Anterior</button>',
    nextArrow: '<button class="slick-next" aria-label="Siguiente" type="button">Siguiente</button>',
    autoplay: false,
    autoplaySpeed: 3000,
    centerMode: false,
    centerPadding: '50px',
    cssEase: 'ease',
    customPaging: function (slider, i) { return '<button type="button">' + (i + 1) + '</button>'; },
    dots: false,
    dotsClass: 'slick-dots',
    draggable: true,
    easing: 'linear',
    edgeFriction: 0.35,
    fade: false,
    focusOnChange: false,
    focusOnSelect: false,
    infinite: true,
    initialSlide: 0,
    lazyLoad: 'ondemand',
    mobileFirst: false,
    pauseOnDotsHover: false,
    pauseOnFocus: true,
    pauseOnHover: true,
    respondTo: 'window',
    responsive: null,
    rows: 1,
    rtl: false,
    slide: '',
    slidesPerRow: 1,
    slidesToScroll: 1,
    slidesToShow: 1,
    speed: 500,
    swipe: true,
    swipeToSlide: false,
    touchMove: true,
    touchThreshold: 5,
    useCSS: true,
    useTransform: true,
    variableWidth: false,
    vertical: false,
    verticalSwiping: false,
    waitForAnimate: true,
    zIndex: 1000
  };

  // Nombres de los argumentos de cada evento (para e.detail)
  var EVENT_FIELDS = {
    beforeChange: ['currentSlide', 'nextSlide'],
    afterChange: ['currentSlide'],
    breakpoint: ['breakpoint'],
    edge: ['direction'],
    swipe: ['direction'],
    lazyLoaded: ['image', 'imageSource'],
    lazyLoadError: ['image', 'imageSource']
  };

  var CSS = '' +
    /* Estructura (equivalente a slick.css) */
    '.slick-slider{position:relative;display:block;box-sizing:border-box;min-width:0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}' +
    '.slick-slider .slick-list{position:relative;display:block;overflow:hidden;margin:0;padding:0;box-sizing:content-box;touch-action:pan-y}' +
    '.slick-slider .slick-list:focus{outline:none}' +
    '.slick-slider .slick-list.dragging{cursor:grabbing}' +
    '.slick-slider .slick-track{position:relative;top:0;left:0;display:flex;flex-direction:row;align-items:flex-start;margin:0;padding:0}' +
    '.slick-slider.slick-vertical .slick-track{flex-direction:column}' +
    '.slick-slider .slick-slide{display:block;flex:0 0 auto;float:none;min-height:1px;box-sizing:border-box;outline:none}' +
    '.slick-slider .slick-slide img{display:block;max-width:100%}' +
    '.slick-arrow.slick-hidden{display:none}' +
    /* Tema básico (especificidad 0 con :where, tu CSS siempre gana) */
    ':where(.slick-prev,.slick-next){position:absolute;top:50%;z-index:2;display:block;width:40px;height:40px;margin-top:-20px;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.45);color:transparent;font-size:0;line-height:0;cursor:pointer}' +
    ':where(.slick-prev,.slick-next)::before{display:block;font:26px/38px system-ui,sans-serif;color:#fff}' +
    ':where(.slick-prev)::before{content:"\\2039"}' +
    ':where(.slick-next)::before{content:"\\203A"}' +
    ':where(.slick-prev){left:8px}' +
    ':where(.slick-next){right:8px}' +
    ':where([dir="rtl"] .slick-prev){left:auto;right:8px}' +
    ':where([dir="rtl"] .slick-next){right:auto;left:8px}' +
    ':where([dir="rtl"] .slick-prev)::before{content:"\\203A"}' +
    ':where([dir="rtl"] .slick-next)::before{content:"\\2039"}' +
    ':where(.slick-vertical .slick-prev){top:8px;left:50%;right:auto;margin:0 0 0 -20px}' +
    ':where(.slick-vertical .slick-next){top:auto;bottom:8px;left:50%;right:auto;margin:0 0 0 -20px}' +
    ':where(.slick-vertical .slick-prev,.slick-vertical .slick-next)::before{transform:rotate(90deg)}' +
    ':where(.slick-prev.slick-disabled,.slick-next.slick-disabled){opacity:.3;cursor:default}' +
    ':where(.slick-dots){display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0 0;padding:0;list-style:none}' +
    ':where(.slick-dots li){margin:0;padding:0}' +
    ':where(.slick-dots li button){display:block;width:10px;height:10px;padding:0;border:0;border-radius:50%;background:#c4c4c4;color:transparent;font-size:0;line-height:0;cursor:pointer}' +
    ':where(.slick-dots li.slick-active button){background:#333}';

  /* ───────────────────────── utilidades ───────────────────────── */

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (src && typeof src === 'object') {
        for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
      }
    }
    return target;
  }

  function mod(a, n) { return n ? ((a % n) + n) % n : 0; }

  function toInt(v, def) { var n = parseInt(v, 10); return isNaN(n) ? def : n; }

  function parseHTML(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return Array.prototype.slice.call(t.content.children);
  }

  // Acepta: elemento, selector, HTML ('<div>...'), NodeList o array
  function toNodes(x) {
    if (x == null || x === false) return [];
    if (typeof x === 'string') {
      var s = x.trim();
      if (!s) return [];
      if (s.charAt(0) === '<') return parseHTML(s);
      return Array.prototype.slice.call(document.querySelectorAll(s));
    }
    if (x.nodeType) return [x];
    if (typeof x.length === 'number') return Array.prototype.slice.call(x);
    return [];
  }

  function resolveArrow(x) {
    if (!x) return null;
    if (typeof x === 'string' && x.trim().charAt(0) === '<') {
      var created = parseHTML(x)[0];
      return created ? { node: created, created: true } : null;
    }
    var found = toNodes(x)[0];
    return found ? { node: found, created: false } : null;
  }

  function resolveTarget(x, fallback) { return toNodes(x)[0] || fallback; }

  function injectCSS() {
    if (!VanillaSlick.autoCSS || document.getElementById('vanilla-slick-css')) return;
    var style = document.createElement('style');
    style.id = 'vanilla-slick-css';
    style.textContent = CSS;
    var head = document.head || document.documentElement;
    head.insertBefore(style, head.firstChild); // primero, para que tu CSS lo sobrescriba
  }

  /* ───────────────────────── constructor ───────────────────────── */

  function VanillaSlick(element, settings) {
    if (!(this instanceof VanillaSlick)) return new VanillaSlick(element, settings);

    var els = toNodes(element);
    if (els.length !== 1) {
      return els.map(function (el) { return new VanillaSlick(el, settings); });
    }
    var el = els[0];
    if (instances.has(el)) return instances.get(el);

    var dataSettings = {};
    var raw = el.getAttribute('data-slick');
    if (raw) {
      try { dataSettings = JSON.parse(raw); } catch (err) { console.warn('VanillaSlick: data-slick no es un JSON válido', err); }
    }

    var self = this;
    this.el = el;
    this.instanceUid = ++uid;
    this.originalOptions = assign({}, VanillaSlick.defaults, settings, dataSettings);
    this.options = null;
    this.activeBreakpoint = null;
    this.unslicked = false;
    this.currentSlide = toInt(this.originalOptions.initialSlide, 0);
    this.slideCount = 0;
    this.slides = [];
    this.trackSlides = [];
    this.cloneCount = 0;
    this.animating = false;
    this.dragging = false;
    this.hovered = false;
    this.focussed = false;
    this.dotsHovered = false;
    this.userPaused = false;
    this.list = null;
    this.track = null;
    this._dir = 1;
    this._token = 0;
    this._gen = 0;
    this._pos = 0;
    this._tabs = new WeakMap();
    this._snaps = new WeakMap();
    this._handlers = [];

    var slideSel = this.originalOptions.slide;
    this.items = Array.prototype.filter.call(el.children, function (c) {
      return slideSel ? c.matches(slideSel) : true;
    });
    this.items.forEach(function (it) { self._snap(it); });
    this.allItems = this.items.slice();
    this._filtered = false;

    instances.set(el, this);
    injectCSS();

    // Redimensionado (ventana y el propio carrusel)
    this._gac = new AbortController();
    var timer;
    var onResize = function () {
      clearTimeout(timer);
      timer = setTimeout(function () { self._onResize(); }, 50);
    };
    window.addEventListener('resize', onResize, { signal: this._gac.signal });
    window.addEventListener('orientationchange', onResize, { signal: this._gac.signal });
    if (window.ResizeObserver) {
      var lastWidth = el.offsetWidth;
      this._ro = new ResizeObserver(function () {
        var w = el.offsetWidth;
        if (w !== lastWidth) { lastWidth = w; onResize(); }
      });
      this._ro.observe(el);
    }

    var bp = this._getBreakpoint();
    this.activeBreakpoint = bp.key;
    if (bp.settings === 'unslick') {
      this.unslicked = true;
    } else {
      this.options = this._merge(bp.settings);
      this._render();
    }
  }

  var P = VanillaSlick.prototype;

  /* ───────────────────────── opciones y responsive ───────────────────────── */

  P._merge = function (bpSettings) {
    var o = assign({}, this.originalOptions, bpSettings && typeof bpSettings === 'object' ? bpSettings : null);
    o.slidesToShow = Math.max(1, toInt(o.slidesToShow, 1));
    o.slidesToScroll = Math.max(1, toInt(o.slidesToScroll, 1));
    o.rows = Math.max(1, toInt(o.rows, 1));
    o.slidesPerRow = Math.max(1, toInt(o.slidesPerRow, 1));
    o.speed = Math.max(0, toInt(o.speed, 500));
    o.autoplaySpeed = Math.max(1, toInt(o.autoplaySpeed, 3000));
    o.touchThreshold = Math.max(1, toInt(o.touchThreshold, 5));
    o.zIndex = toInt(o.zIndex, 1000);
    o.edgeFriction = parseFloat(o.edgeFriction);
    if (isNaN(o.edgeFriction)) o.edgeFriction = 0.35;
    if (o.fade) { o.slidesToShow = 1; o.slidesToScroll = 1; o.centerMode = false; o.variableWidth = false; }
    if (o.centerMode) o.slidesToScroll = 1;
    if (o.vertical) o.variableWidth = false;
    return o;
  };

  P._respondWidth = function () {
    var win = window.innerWidth || document.documentElement.clientWidth;
    var sl = this.el.offsetWidth;
    var r = this.originalOptions.respondTo;
    if (r === 'slider') return sl;
    if (r === 'min') return Math.min(win, sl);
    return win;
  };

  // Igual que Slick: escritorio primero => aplica si ancho < breakpoint (gana el menor);
  // mobileFirst => aplica si ancho > breakpoint (gana el mayor). Los ajustes no se acumulan.
  P._getBreakpoint = function () {
    var o = this.originalOptions, resp = o.responsive;
    if (!resp || !resp.length) return { key: null, settings: null };
    var w = this._respondWidth(), target = null;
    resp.slice()
      .sort(function (a, b) { return o.mobileFirst ? a.breakpoint - b.breakpoint : b.breakpoint - a.breakpoint; })
      .forEach(function (r) {
        if (o.mobileFirst ? w > r.breakpoint : w < r.breakpoint) target = r;
      });
    return target ? { key: target.breakpoint, settings: target.settings } : { key: null, settings: null };
  };

  P._onResize = function () {
    if (this._destroyed) return;
    var bp = this._getBreakpoint();
    if (bp.key !== this.activeBreakpoint) this._applyBreakpoint(bp, true);
    else if (!this.unslicked) this.setPosition();
  };

  P._applyBreakpoint = function (bp, fire) {
    this.activeBreakpoint = bp.key;
    if (bp.settings === 'unslick') {
      if (!this.unslicked) {
        this._trigger('destroy');
        this._teardown(true);
        this.unslicked = true;
      }
    } else {
      this.options = this._merge(bp.settings);
      if (this.unslicked) this.unslicked = false;
      else this._teardown(false);
      this._render();
    }
    if (fire) this._trigger('breakpoint', [bp.key]);
  };

  /* ───────────────────────── construcción del DOM ───────────────────────── */

  P._snap = function (it) {
    if (this._snaps.has(it)) return;
    var s = Object.create(null);
    Array.prototype.forEach.call(it.attributes, function (a) { s[a.name] = a.value; });
    this._snaps.set(it, s);
  };

  P._restore = function (it) {
    var snap = this._snaps.get(it);
    if (snap) {
      Array.prototype.slice.call(it.attributes).forEach(function (a) {
        if (!(a.name in snap)) it.removeAttribute(a.name);
      });
      for (var k in snap) if (it.getAttribute(k) !== snap[k]) it.setAttribute(k, snap[k]);
    }
    var tabs = this._tabs;
    Array.prototype.forEach.call(it.querySelectorAll(FOCUSABLE), function (f) {
      if (tabs.has(f)) {
        var v = tabs.get(f);
        if (v === null) f.removeAttribute('tabindex'); else f.setAttribute('tabindex', v);
        tabs.delete(f);
      }
    });
  };

  P._setTab = function (f, val) {
    if (!this._tabs.has(f)) this._tabs.set(f, f.getAttribute('tabindex'));
    if (val === null) {
      var orig = this._tabs.get(f);
      if (orig === null) f.removeAttribute('tabindex'); else f.setAttribute('tabindex', orig);
    } else {
      f.setAttribute('tabindex', val);
    }
  };

  P._buildRows = function () {
    var o = this.options, per = o.rows * o.slidesPerRow, items = this.items, groups = [];
    for (var a = 0; a * per < items.length; a++) {
      var slide = document.createElement('div');
      for (var b = 0; b < o.rows; b++) {
        var row = document.createElement('div');
        for (var c = 0; c < o.slidesPerRow; c++) {
          var it = items[a * per + b * o.slidesPerRow + c];
          if (it) {
            it.style.width = (100 / o.slidesPerRow) + '%';
            it.style.display = 'inline-block';
            row.appendChild(it);
          }
        }
        slide.appendChild(row);
      }
      groups.push(slide);
    }
    return groups;
  };

  P._clone = function (slide, index) {
    var c = slide.cloneNode(true);
    c.classList.add('slick-cloned');
    c.setAttribute('data-slick-index', index);
    c.setAttribute('aria-hidden', 'true');
    c.removeAttribute('id');
    Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
    Array.prototype.forEach.call(c.querySelectorAll(FOCUSABLE), function (f) { f.setAttribute('tabindex', '-1'); });
    return c;
  };

  P._render = function () {
    var o = this.options, self = this, el = this.el;
    this._ac = new AbortController();
    var sig = { signal: this._ac.signal };

    // Los elementos filtrados (slickFilter) quedan fuera del DOM
    this.allItems.forEach(function (it) {
      if (self.items.indexOf(it) < 0 && it.parentNode) it.parentNode.removeChild(it);
    });

    var list = document.createElement('div');
    list.className = 'slick-list';
    var track = document.createElement('div');
    track.className = 'slick-track';
    list.appendChild(track);

    var ref = (this._marker && this._marker.parentNode === el) ? this._marker
      : (this.items[0] && this.items[0].parentNode === el ? this.items[0] : null);
    el.insertBefore(list, ref);
    if (this._marker) {
      if (this._marker.parentNode) this._marker.parentNode.removeChild(this._marker);
      this._marker = null;
    }
    this.list = list;
    this.track = track;

    var slides = (o.rows > 1 || o.slidesPerRow > 1) ? this._buildRows() : this.items.slice();
    var n = slides.length;
    this.slides = slides;
    this.slideCount = n;

    slides.forEach(function (s, i) {
      s.classList.add('slick-slide');
      s.setAttribute('data-slick-index', i);
      if (o.accessibility) {
        if (!s.hasAttribute('role')) s.setAttribute('role', 'group');
        if (!s.hasAttribute('aria-label')) s.setAttribute('aria-label', (i + 1) + ' / ' + n);
      }
      track.appendChild(s);
    });

    // Clones para el modo infinito
    this.cloneCount = 0;
    if (o.infinite && !o.fade && n > o.slidesToShow) {
      var cc = o.variableWidth ? n : Math.min(n, o.slidesToShow + o.slidesToScroll + (o.centerMode ? 1 : 0));
      var before = document.createDocumentFragment(), i;
      for (i = n - cc; i < n; i++) before.appendChild(this._clone(slides[i], i - n));
      track.insertBefore(before, track.firstChild);
      for (i = 0; i < cc; i++) track.appendChild(this._clone(slides[i], i + n));
      this.cloneCount = cc;
    }
    this.trackSlides = Array.prototype.slice.call(track.children);

    el.classList.add('slick-slider', 'slick-initialized');
    if (o.vertical) el.classList.add('slick-vertical');
    if (o.rtl) {
      if (this._dir0 === undefined) this._dir0 = el.getAttribute('dir');
      el.setAttribute('dir', 'rtl');
    }

    if (o.centerMode) list.style.padding = o.vertical ? (o.centerPadding + ' 0px') : ('0px ' + o.centerPadding);
    list.style.touchAction = o.verticalSwiping ? 'pan-x' : 'pan-y';

    // Índice actual válido
    if (n === 0) this.currentSlide = 0;
    else {
      this.currentSlide = Math.max(0, Math.min(this.currentSlide, n - 1));
      if (!o.infinite && n > o.slidesToShow) this.currentSlide = Math.min(this.currentSlide, this._lastIndex());
    }

    this._buildArrows(sig);
    this._buildDots(sig);
    this._bindEvents(sig);

    this.setPosition();
    this._setSlideClasses(this.currentSlide);
    this._updateArrows();
    this._updateDots();
    if (o.lazyLoad === 'progressive') this._progressiveLazy(); else this._lazy();

    // Las imágenes que aún no cargan cambian los tamaños
    Array.prototype.forEach.call(track.querySelectorAll('img'), function (img) {
      if (!img.complete) img.addEventListener('load', function () { self._schedulePosition(); }, { once: true, signal: sig.signal });
    });

    this._autoPlay();
    var first = !this._inited;
    this._inited = true;
    this._trigger(first ? 'init' : 'reInit');
  };

  P._teardown = function (full) {
    var self = this, el = this.el;
    if (this._ac) { this._ac.abort(); this._ac = null; }
    clearInterval(this._timer);
    this._timer = null;
    this._cancelAnim();
    if (this._posRaf) { cancelAnimationFrame(this._posRaf); this._posRaf = null; }
    this._gen++;
    this.animating = false;
    this.dragging = false;
    this._touch = null;
    this.hovered = this.focussed = this.dotsHovered = false;

    [this._prev, this._next].forEach(function (a) {
      if (!a) return;
      if (a.created) {
        if (a.node.parentNode) a.node.parentNode.removeChild(a.node);
      } else {
        a.node.classList.remove('slick-arrow', 'slick-disabled', 'slick-hidden');
        a.node.removeAttribute('aria-disabled');
        if (a.tab === null) a.node.removeAttribute('tabindex'); else if (a.tab !== undefined) a.node.setAttribute('tabindex', a.tab);
      }
    });
    this._prev = this._next = null;
    if (this.dotsEl && this.dotsEl.parentNode) this.dotsEl.parentNode.removeChild(this.dotsEl);
    this.dotsEl = null;

    if (!this.list) return;
    this.allItems.forEach(function (it) { self._restore(it); });
    if (full) {
      this.allItems.forEach(function (it) { el.insertBefore(it, self.list); });
    } else {
      this._marker = document.createComment('slick');
      el.insertBefore(this._marker, this.list);
    }
    if (this.list.parentNode) this.list.parentNode.removeChild(this.list);

    el.classList.remove('slick-slider', 'slick-initialized', 'slick-vertical', 'slick-dotted');
    if (this._dir0 !== undefined) {
      if (this._dir0 === null) el.removeAttribute('dir'); else el.setAttribute('dir', this._dir0);
      this._dir0 = undefined;
    }
    this.list = this.track = null;
    this.slides = [];
    this.trackSlides = [];
    this.cloneCount = 0;
  };

  /* ───────────────────────── flechas y puntos ───────────────────────── */

  P._buildArrows = function (sig) {
    var o = this.options, self = this;
    this._prev = this._next = null;
    if (!o.arrows) return;
    var target = resolveTarget(o.appendArrows, this.el);
    var hide = this.slideCount <= o.slidesToShow;
    this._prev = resolveArrow(o.prevArrow);
    this._next = resolveArrow(o.nextArrow);
    [[this._prev, -1], [this._next, 1]].forEach(function (pair) {
      var a = pair[0];
      if (!a) return;
      a.node.classList.add('slick-arrow');
      if (a.created) {
        if (pair[1] < 0) target.insertBefore(a.node, target.firstChild); else target.appendChild(a.node);
      }
      a.tab = a.node.getAttribute('tabindex');
      if (hide) {
        a.node.classList.add('slick-hidden');
        a.node.setAttribute('aria-disabled', 'true');
        a.node.setAttribute('tabindex', '-1');
      }
      a.node.addEventListener('click', function (e) {
        e.preventDefault();
        if (pair[1] < 0) self.slickPrev(); else self.slickNext();
      }, sig);
    });
  };

  P._updateArrows = function () {
    var o = this.options, n = this.slideCount, cur = this.currentSlide;
    if (!o.arrows || n <= o.slidesToShow) return;
    var set = function (a, dis) {
      if (!a) return;
      a.node.classList.toggle('slick-disabled', dis);
      a.node.setAttribute('aria-disabled', dis ? 'true' : 'false');
    };
    if (o.infinite) { set(this._prev, false); set(this._next, false); return; }
    set(this._prev, cur <= 0);
    set(this._next, o.centerMode ? cur >= n - 1 : cur >= n - o.slidesToShow);
  };

  P._dotCount = function () {
    var o = this.options, n = this.slideCount, show = o.slidesToShow, scroll = o.slidesToScroll;
    if (n <= show) return 1;
    if (o.infinite || (!o.centerMode && o.asNavFor)) {
      var q = 0, bp = 0, c = 0;
      while (bp < n) { ++q; bp = c + scroll; c += scroll <= show ? scroll : show; }
      return q;
    }
    if (o.centerMode) return n;
    return 1 + Math.ceil((n - show) / scroll);
  };

  P._lastIndex = function () {
    var o = this.options, n = this.slideCount;
    if (n <= o.slidesToShow) return 0;
    if (o.infinite || o.centerMode) return n - 1;
    return Math.min(n - 1, (this._dotCount() - 1) * o.slidesToScroll);
  };

  P._buildDots = function (sig) {
    var o = this.options, self = this;
    this.dotsEl = null;
    if (!o.dots || this.slideCount <= o.slidesToShow) return;
    this.el.classList.add('slick-dotted');
    var ul = document.createElement('ul');
    ul.className = o.dotsClass;
    var count = this._dotCount();
    for (var i = 0; i < count; i++) {
      (function (i) {
        var li = document.createElement('li');
        var content = typeof o.customPaging === 'function' ? o.customPaging.call(self, self, i) : '';
        if (content && content.nodeType) li.appendChild(content);
        else li.innerHTML = content == null ? '' : String(content);
        var btn = li.querySelector('button');
        if (btn && o.accessibility && !btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', 'Ir a la diapositiva ' + (i + 1));
        li.addEventListener('click', function (e) {
          e.preventDefault();
          self._slideHandler(i * self.options.slidesToScroll);
        }, sig);
        ul.appendChild(li);
      })(i);
    }
    resolveTarget(o.appendDots, this.el).appendChild(ul);
    if (o.pauseOnDotsHover) {
      ul.addEventListener('mouseenter', function () { self.dotsHovered = true; self._autoPlay(); }, sig);
      ul.addEventListener('mouseleave', function () { self.dotsHovered = false; self._autoPlay(); }, sig);
    }
    this.dotsEl = ul;
  };

  P._updateDots = function () {
    if (!this.dotsEl) return;
    var o = this.options, lis = this.dotsEl.children;
    var active = Math.floor(this.currentSlide / o.slidesToScroll);
    if (!o.infinite && !o.centerMode && this.currentSlide >= this._lastIndex()) active = lis.length - 1;
    active = Math.min(active, lis.length - 1);
    Array.prototype.forEach.call(lis, function (li, i) {
      li.classList.toggle('slick-active', i === active);
      var b = li.querySelector('button');
      if (b) { if (i === active) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
    });
  };

  /* ───────────────────────── eventos de usuario ───────────────────────── */

  P._bindEvents = function (sig) {
    var self = this, el = this.el, list = this.list;

    // Arrastre con mouse / swipe táctil
    list.addEventListener('pointerdown', function (e) { self._dragStart(e); }, sig);
    document.addEventListener('pointermove', function (e) { self._dragMove(e); }, sig);
    document.addEventListener('pointerup', function (e) { self._dragEnd(e, false); }, sig);
    document.addEventListener('pointercancel', function (e) { self._dragEnd(e, true); }, sig);
    list.addEventListener('dragstart', function (e) {
      if (self.options.draggable || self.options.swipe) e.preventDefault();
    }, sig);
    // Evita que un arrastre dispare el clic de un enlace
    list.addEventListener('click', function (e) {
      if (self._blockClick) { e.preventDefault(); e.stopPropagation(); self._blockClick = false; }
    }, { capture: true, signal: sig.signal });

    // focusOnSelect
    list.addEventListener('click', function (e) {
      if (!self.options.focusOnSelect) return;
      var s = e.target.closest ? e.target.closest('.slick-slide') : null;
      if (!s || s.parentNode !== self.track) return;
      self._slideHandler(parseInt(s.getAttribute('data-slick-index'), 10));
    }, sig);

    // Teclado
    el.addEventListener('keydown', function (e) {
      var o = self.options;
      if (!o.accessibility) return;
      if (e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); if (o.rtl) self.slickNext(); else self.slickPrev(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (o.rtl) self.slickPrev(); else self.slickNext(); }
    }, sig);

    // Pausas del autoplay
    el.addEventListener('mouseenter', function () {
      if (self.options.pauseOnHover) { self.hovered = true; self._autoPlay(); }
    }, sig);
    el.addEventListener('mouseleave', function () {
      if (self.hovered) { self.hovered = false; self._autoPlay(); }
    }, sig);
    el.addEventListener('focusin', function () {
      if (self.options.pauseOnFocus) { self.focussed = true; self._autoPlay(); }
    }, sig);
    el.addEventListener('focusout', function (e) {
      if (!e.relatedTarget || !el.contains(e.relatedTarget)) {
        if (self.focussed) { self.focussed = false; self._autoPlay(); }
      }
    }, sig);
  };

  P._dragStart = function (e) {
    var o = this.options;
    if (e.pointerType === 'mouse') { if (!o.draggable || e.button !== 0) return; }
    else if (!o.swipe) return;
    if (this.slideCount <= o.slidesToShow || this.animating) return;
    this._touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, startPos: this._pos, len: 0, dir: null, next: false, decided: false, edge: false };
    this.dragging = true;
  };

  P._dragMove = function (e) {
    var t = this._touch;
    if (!t || e.pointerId !== t.id) return;
    var o = this.options, dx = e.clientX - t.x0, dy = e.clientY - t.y0;
    if (!t.decided) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      var horizontal = Math.abs(dx) >= Math.abs(dy);
      if (o.verticalSwiping ? horizontal : !horizontal) { this._touch = null; this.dragging = false; return; }
      t.decided = true;
      this.list.classList.add('dragging');
      try { this.list.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    }
    var raw = o.verticalSwiping ? dy : dx;
    var isNext = o.verticalSwiping ? dy < 0 : (o.rtl ? dx > 0 : dx < 0);
    t.next = isNext;
    t.dir = o.verticalSwiping ? (isNext ? 'down' : 'up') : (isNext ? 'left' : 'right');
    t.len = Math.abs(raw);
    if (!o.touchMove || o.fade) return;
    var delta = isNext ? -t.len : t.len;
    t.edge = false;
    if (!o.infinite && ((this.currentSlide <= 0 && !isNext) || (this.currentSlide >= this._lastIndex() && isNext))) {
      delta *= o.edgeFriction;
      t.edge = true;
    }
    this.track.style.transition = 'none';
    this._applyPos(t.startPos + delta);
  };

  P._dragEnd = function (e, cancelled) {
    var t = this._touch;
    if (!t || e.pointerId !== t.id) return;
    this._touch = null;
    this.dragging = false;
    if (!t.decided) return; // fue un clic normal
    var o = this.options, self = this;
    this.list.classList.remove('dragging');
    this._blockClick = true;
    setTimeout(function () { self._blockClick = false; }, 60);
    if (t.edge) this._trigger('edge', [t.dir]);

    var size = o.verticalSwiping ? this.list.offsetHeight : this.listWidth;
    if (!cancelled && t.dir && t.len >= size / o.touchThreshold) {
      var cur = this.currentSlide, target;
      if (o.swipeToSlide && !o.fade) target = this._nearestIndex(t.next);
      else target = cur + (t.next ? o.slidesToScroll : -o.slidesToScroll);
      if (!o.infinite) {
        var last = this._lastIndex();
        if (t.next && target > last && cur < last) target = last;
        if (!t.next && target < 0 && cur > 0) target = 0;
      }
      this._slideHandler(target);
      this._trigger('swipe', [t.dir]);
    } else if (!o.fade) {
      this._animateTrack(this._getOffset(this.currentSlide));
    }
  };

  // swipeToSlide: la diapositiva más cercana a donde se soltó
  P._nearestIndex = function (isNext) {
    var o = this.options, n = this.slideCount, cur = this.currentSlide, cc = this.cloneCount;
    var lo, hi;
    if (o.infinite && cc) {
      var half = o.centerMode ? Math.floor(o.slidesToShow / 2) : 0;
      lo = -cc + half;
      hi = n + cc - 1 - (o.centerMode ? half : o.slidesToShow - 1);
    } else { lo = 0; hi = this._lastIndex(); }
    var best = cur, bestD = Infinity;
    for (var i = lo; i <= hi; i++) {
      var d = Math.abs(this._getOffset(i) - this._pos);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best === cur) best = cur + (isNext ? 1 : -1);
    return best;
  };

  /* ───────────────────────── posición y animación ───────────────────────── */

  P.setPosition = function () {
    if (this.unslicked || !this.list) return this;
    var o = this.options, self = this, all = this.trackSlides, list = this.list;
    var cs = getComputedStyle(list);
    this.listWidth = list.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);

    var fcs = all[0] ? getComputedStyle(all[0]) : null;
    var mH = fcs ? (parseFloat(fcs.marginLeft) || 0) + (parseFloat(fcs.marginRight) || 0) : 0;
    var mV = fcs ? (parseFloat(fcs.marginTop) || 0) + (parseFloat(fcs.marginBottom) || 0) : 0;

    if (o.vertical) {
      this.slideWidth = this.listWidth;
      all.forEach(function (s) { s.style.width = Math.max(0, self.listWidth - mH) + 'px'; });
      this.track.style.width = '';
      var firstSlide = this.slides[0];
      this.slideHeight = firstSlide ? firstSlide.offsetHeight + mV : 0;
      this.listHeight = this.slideHeight * o.slidesToShow;
      list.style.height = this.listHeight + 'px';
    } else if (o.variableWidth) {
      all.forEach(function (s) { s.style.width = ''; });
      this.track.style.width = '999999px';
      var total = 0;
      all.forEach(function (s) { total += s.offsetWidth + mH; });
      this.track.style.width = Math.ceil(total) + 1 + 'px';
      this.slideWidth = all.length ? total / all.length : 0;
    } else {
      this.slideWidth = this.listWidth / o.slidesToShow;
      all.forEach(function (s) { s.style.width = Math.max(0, self.slideWidth - mH) + 'px'; });
      this.track.style.width = Math.ceil(this.slideWidth * all.length) + 1 + 'px';
    }

    if (o.fade) {
      all.forEach(function (s, i) {
        s.style.position = 'relative';
        s.style[o.rtl ? 'right' : 'left'] = (-i * self.slideWidth) + 'px';
        s.style.top = '0px';
      });
      if (!this.animating) this._fadeInstant(this.currentSlide);
      this._applyPos(0);
    } else if (!this.animating && !this.dragging) {
      this._jumpTrack(this._getOffset(this.currentSlide));
    }

    this._adaptive(false);
    this._trigger('setPosition');
    return this;
  };

  P._schedulePosition = function () {
    var self = this;
    if (this._posRaf) return;
    this._posRaf = requestAnimationFrame(function () { self._posRaf = null; self.setPosition(); });
  };

  // Posición del track (en px, sentido LTR) para un índice lógico (puede ser un clon: -1, n, ...)
  P._getOffset = function (index) {
    var o = this.options, n = this.slideCount, cc = this.cloneCount, show = o.slidesToShow;
    if (o.fade || !n) return 0;
    if (n <= show && !o.centerMode) return 0;
    var idx = index;
    if (!o.infinite && !o.centerMode) idx = Math.max(0, Math.min(idx, n - show));
    var dom = idx + cc;
    var s = this.trackSlides[dom];

    if (o.vertical) {
      var top = s ? s.offsetTop : dom * this.slideHeight;
      if (o.centerMode) top -= (this.listHeight - (s ? s.offsetHeight : this.slideHeight)) / 2;
      return -top;
    }
    if (o.variableWidth) {
      if (!s) return this._pos;
      var tw = this.track.offsetWidth;
      var left = o.rtl ? tw - s.offsetLeft - s.offsetWidth : s.offsetLeft;
      if (o.centerMode) left -= (this.listWidth - s.offsetWidth) / 2;
      else if (!o.infinite) left = Math.max(0, Math.min(left, tw - this.listWidth));
      return -left;
    }
    var x = dom * this.slideWidth;
    if (o.centerMode) x -= (this.listWidth - this.slideWidth) / 2;
    return -x;
  };

  P._applyPos = function (pos) {
    var o = this.options;
    this._pos = pos;
    var v = (o.rtl && !o.vertical) ? -pos : pos;
    if (o.useTransform) {
      this.track.style.transform = o.vertical ? 'translate3d(0px,' + v + 'px,0px)' : 'translate3d(' + v + 'px,0px,0px)';
    } else {
      this.track.style[o.vertical ? 'top' : 'left'] = v + 'px';
    }
  };

  P._cancelAnim = function () {
    this._token++;
    clearTimeout(this._animTimer);
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
  };

  P._jumpTrack = function (pos) {
    if (!this.track) return;
    this._cancelAnim();
    this.track.style.transition = 'none';
    this._applyPos(pos);
    void this.track.offsetHeight; // fuerza el reflow
    this.track.style.transition = '';
  };

  P._tween = function (from, to, duration, step, done) {
    var self = this, e = this.options.easing;
    var ease = typeof e === 'function' ? e : (EASINGS[e] || EASINGS.linear);
    var start = null;
    var frame = function (t) {
      if (start === null) start = t;
      var p = duration > 0 ? Math.min(1, (t - start) / duration) : 1;
      step(from + (to - from) * ease(p));
      if (p < 1) self._raf = requestAnimationFrame(frame);
      else { self._raf = null; done(); }
    };
    this._raf = requestAnimationFrame(frame);
  };

  P._animateTrack = function (pos, cb) {
    var o = this.options, self = this;
    this._cancelAnim();
    var token = this._token;
    var finish = function () {
      if (token !== self._token || !self.track) return;
      self.track.style.transition = '';
      if (cb) cb();
    };
    if (o.useCSS) {
      var prop = o.useTransform ? 'transform' : (o.vertical ? 'top' : 'left');
      this.track.style.transition = prop + ' ' + o.speed + 'ms ' + o.cssEase;
      this._applyPos(pos);
      this._animTimer = setTimeout(finish, o.speed + 20);
    } else {
      this.track.style.transition = 'none';
      this._tween(this._pos, pos, o.speed, function (v) { self._applyPos(v); }, finish);
    }
  };

  P._fadeInstant = function (idx) {
    var o = this.options, all = this.trackSlides;
    all.forEach(function (s, i) {
      s.style.transition = 'none';
      s.style.opacity = i === idx ? '1' : '0';
      s.style.zIndex = i === idx ? o.zIndex - 1 : o.zIndex - 2;
    });
    if (all[0]) void all[0].offsetHeight;
    all.forEach(function (s) { s.style.transition = ''; });
  };

  P._fade = function (next, cb) {
    var o = this.options, self = this, all = this.trackSlides, target = all[next];
    this._cancelAnim();
    var token = this._token;
    var finish = function () {
      if (token !== self._token) return;
      all.forEach(function (s) { s.style.transition = ''; });
      cb();
    };
    all.forEach(function (s) { if (s !== target) s.style.zIndex = o.zIndex - 2; });
    target.style.zIndex = o.zIndex - 1;
    if (o.useCSS) {
      all.forEach(function (s) {
        s.style.transition = 'opacity ' + o.speed + 'ms ' + o.cssEase;
        s.style.opacity = s === target ? '1' : '0';
      });
      this._animTimer = setTimeout(finish, o.speed + 20);
    } else {
      var starts = all.map(function (s) { return parseFloat(s.style.opacity) || 0; });
      this._tween(0, 1, o.speed, function (v) {
        all.forEach(function (s, i) {
          s.style.opacity = s === target ? starts[i] + (1 - starts[i]) * v : starts[i] * (1 - v);
        });
      }, finish);
    }
  };

  P._adaptive = function (animate) {
    var o = this.options;
    if (o.vertical) return;
    if (o.slidesToShow !== 1 || !o.adaptiveHeight) { this.list.style.height = ''; return; }
    var s = this.slides[this.currentSlide];
    if (!s) return;
    this.list.style.transition = animate ? 'height ' + o.speed + 'ms ' + o.cssEase : '';
    this.list.style.height = s.offsetHeight + 'px';
  };

  /* ───────────────────────── cambio de diapositiva ───────────────────────── */

  P._setSlideClasses = function (index) {
    var o = this.options, n = this.slideCount, cc = this.cloneCount, all = this.trackSlides, show = o.slidesToShow;
    var self = this, active = [], d;
    all.forEach(function (s) {
      s.classList.remove('slick-active', 'slick-center', 'slick-current');
      if (o.accessibility) s.setAttribute('aria-hidden', 'true');
    });
    if (this.slides[index]) this.slides[index].classList.add('slick-current');

    if (o.fade) {
      active.push(index);
    } else if (o.centerMode) {
      var half = Math.floor(show / 2);
      for (d = index + cc - half; d <= index + cc + half; d++) if (d >= 0 && d < all.length) active.push(d);
      all.forEach(function (s) {
        if (mod(parseInt(s.getAttribute('data-slick-index'), 10), n) === index) s.classList.add('slick-center');
      });
    } else if (cc) {
      for (d = index + cc; d < index + cc + show; d++) active.push(d);
    } else {
      var start = n <= show ? 0 : Math.max(0, Math.min(index, n - show));
      for (d = start; d < Math.min(n, start + show); d++) active.push(d);
    }

    active.forEach(function (i) {
      var s = all[i];
      if (!s) return;
      s.classList.add('slick-active');
      if (o.accessibility) s.setAttribute('aria-hidden', 'false');
    });

    if (o.accessibility) {
      all.forEach(function (s) {
        var on = s.classList.contains('slick-active');
        var clone = s.classList.contains('slick-cloned');
        Array.prototype.forEach.call(s.querySelectorAll(FOCUSABLE), function (f) {
          if (clone) f.setAttribute('tabindex', '-1');
          else self._setTab(f, on ? null : '-1');
        });
      });
    }
  };

  P._syncNav = function (index, dontAnimate) {
    var o = this.options, self = this;
    if (!o.asNavFor) return;
    toNodes(o.asNavFor).forEach(function (el) {
      var inst = instances.get(el);
      if (inst && inst !== self && !inst.unslicked) inst._slideHandler(index, true, dontAnimate);
    });
  };

  P._finishNow = function () {
    this._cancelAnim();
    this.animating = false;
    if (this.options.fade) this._fadeInstant(this.currentSlide);
    else this._jumpTrack(this._getOffset(this.currentSlide));
  };

  P._slideHandler = function (index, sync, dontAnimate) {
    if (this.unslicked || !this.track) return;
    var o = this.options, n = this.slideCount, self = this;
    index = parseInt(index, 10);
    if (isNaN(index)) return;
    if (this.animating && o.waitForAnimate) return;
    if (o.fade && index === this.currentSlide) return;
    if (!sync) this._syncNav(index, dontAnimate);

    // Pocas diapositivas: no hay movimiento, solo cambia la actual
    if (n <= o.slidesToShow) {
      var c = mod(index, n);
      if (c !== this.currentSlide) { this.currentSlide = c; this._setSlideClasses(c); this._updateDots(); }
      return;
    }

    if (this.animating) this._finishNow();

    var cur = this.currentSlide, target = index, next;
    if (!o.infinite) {
      if (target < 0 || target > this._lastIndex()) {
        // fuera de rango: rebota a la posición actual
        if (!o.fade) {
          if (dontAnimate) this._jumpTrack(this._getOffset(cur)); else this._animateTrack(this._getOffset(cur));
        }
        return;
      }
      next = target;
    } else {
      next = mod(target, n);
      var half = o.centerMode ? Math.floor(o.slidesToShow / 2) : 0;
      var lo = -this.cloneCount + half;
      var hi = n + this.cloneCount - 1 - (o.centerMode ? half : o.slidesToShow - 1);
      if (o.fade || target < lo || target > hi) target = next;
    }

    this._trigger('beforeChange', [cur, next]);
    this.animating = true;
    this.currentSlide = next;
    this._setSlideClasses(next);
    this._updateDots();
    this._updateArrows();
    this._adaptive(!dontAnimate);
    this._lazy();

    var done = function () { self._postSlide(next); };
    if (o.fade) {
      if (dontAnimate || o.speed <= 0) { this._fadeInstant(next); done(); }
      else this._fade(next, done);
      return;
    }
    if (dontAnimate || o.speed <= 0) { done(); return; }
    this._animateTrack(this._getOffset(target), done);
  };

  P._postSlide = function (next) {
    var o = this.options;
    this.animating = false;
    if (!o.fade) this._jumpTrack(this._getOffset(next)); // normaliza si se animó hacia un clon
    this._autoPlay();
    this._trigger('afterChange', [next]);
    if (o.focusOnChange && o.accessibility) {
      var s = this.slides[next];
      if (s) {
        if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '-1');
        try { s.focus({ preventScroll: true }); } catch (err) { s.focus(); }
      }
    }
  };

  /* ───────────────────────── autoplay ───────────────────────── */

  P._autoPlay = function () {
    clearInterval(this._timer);
    this._timer = null;
    var o = this.options, self = this;
    if (this.unslicked || !o || !o.autoplay || this.userPaused) return;
    if (this.hovered || this.focussed || this.dotsHovered) return;
    if (this.slideCount <= o.slidesToShow) return;
    this._timer = setInterval(function () { self._autoTick(); }, o.autoplaySpeed);
  };

  P._autoTick = function () {
    if (document.hidden || this.dragging || this.animating) return;
    var o = this.options, cur = this.currentSlide, target;
    if (!o.infinite) {
      var last = this._lastIndex();
      if (this._dir === 1 && cur >= last) this._dir = 0;
      else if (this._dir === 0 && cur <= 0) this._dir = 1;
      target = this._dir === 1 ? Math.min(cur + o.slidesToScroll, last) : Math.max(cur - o.slidesToScroll, 0);
    } else {
      target = cur + o.slidesToScroll;
    }
    this._slideHandler(target);
  };

  /* ───────────────────────── lazy load ───────────────────────── */

  P._lazyImgs = function (slide) {
    var arr = Array.prototype.slice.call(slide.querySelectorAll(LAZY));
    if (slide.matches && slide.matches(LAZY)) arr.unshift(slide);
    return arr;
  };

  P._lazy = function () {
    var o = this.options, n = this.slideCount, self = this;
    if (!o.lazyLoad || o.lazyLoad === 'progressive' || !n) return;
    var all = this.trackSlides, cc = this.cloneCount;
    var first = Infinity, last = -1;
    all.forEach(function (s, d) {
      if (s.classList.contains('slick-active')) { first = Math.min(first, d); last = Math.max(last, d); }
    });
    if (last < 0) first = last = this.currentSlide + cc;
    var ext = (o.lazyLoad === 'anticipated' ? o.slidesToShow : 0) + (o.centerMode ? 1 : 0);
    var want = {};
    for (var d = first - ext; d <= last + ext; d++) {
      if (o.infinite) want[mod(d - cc, n)] = true;
      else if (d >= 0 && d < n) want[d] = true;
    }
    all.forEach(function (s) {
      var idx = mod(parseInt(s.getAttribute('data-slick-index'), 10), n);
      if (want[idx]) self._lazyImgs(s).forEach(function (img) { self._loadImg(img); });
    });
  };

  P._progressiveLazy = function () {
    var self = this, gen = this._gen, queue = [];
    this.trackSlides.forEach(function (s) { queue = queue.concat(self._lazyImgs(s)); });
    var next = function () {
      if (gen !== self._gen || self.unslicked) return;
      var img = queue.shift();
      if (img) self._loadImg(img, next);
    };
    next();
  };

  P._loadImg = function (img, cb) {
    if (img._vslickLazy) { if (cb) cb(); return; }
    var src = img.getAttribute('data-lazy');
    var srcset = img.getAttribute('data-srcset');
    var sizes = img.getAttribute('data-sizes') || this.el.getAttribute('data-sizes');
    if (!src && !srcset) { if (cb) cb(); return; }
    img._vslickLazy = true;
    var self = this, loader = new Image(), snap = this._snaps.get(img);
    var clean = function () {
      ['data-lazy', 'data-srcset', 'data-sizes'].forEach(function (a) {
        img.removeAttribute(a);
        if (snap) delete snap[a];
      });
    };
    loader.onload = function () {
      img.style.opacity = '0';
      if (srcset) {
        img.setAttribute('srcset', srcset);
        if (sizes) img.setAttribute('sizes', sizes);
        if (snap) { snap.srcset = srcset; if (sizes) snap.sizes = sizes; }
      }
      if (src) { img.setAttribute('src', src); if (snap) snap.src = src; }
      clean();
      void img.offsetWidth;
      img.style.transition = 'opacity 200ms';
      img.style.opacity = '1';
      setTimeout(function () { img.style.transition = ''; img.style.opacity = ''; }, 220);
      self._trigger('lazyLoaded', [img, src || srcset]);
      self._schedulePosition();
      if (cb) cb();
    };
    loader.onerror = function () {
      clean();
      img.classList.add('slick-lazyload-error');
      self._trigger('lazyLoadError', [img, src || srcset]);
      if (cb) cb();
    };
    if (sizes) loader.sizes = sizes;
    if (srcset) loader.srcset = srcset;
    if (src) loader.src = src;
  };

  /* ───────────────────────── eventos ───────────────────────── */

  P._trigger = function (name, args) {
    args = args || [];
    var detail = { slick: this, args: args };
    var fields = EVENT_FIELDS[name];
    if (fields) fields.forEach(function (k, i) { detail[k] = args[i]; });
    this.el.dispatchEvent(new CustomEvent(name, { detail: detail }));
  };

  // carrusel.on('afterChange', function (event, slick, currentSlide) { ... })
  P.on = function (names, handler) {
    var self = this;
    String(names).split(/\s+/).forEach(function (name) {
      if (!name) return;
      var wrapped = function (e) {
        var args = (e.detail && e.detail.args) || [];
        return handler.apply(self.el, [e, self].concat(args));
      };
      self._handlers.push({ name: name, handler: handler, wrapped: wrapped });
      self.el.addEventListener(name, wrapped);
    });
    return this;
  };

  P.off = function (names, handler) {
    var self = this;
    String(names).split(/\s+/).forEach(function (name) {
      self._handlers = self._handlers.filter(function (h) {
        if (h.name === name && (!handler || h.handler === handler)) {
          self.el.removeEventListener(name, h.wrapped);
          return false;
        }
        return true;
      });
    });
    return this;
  };

  /* ───────────────────────── métodos públicos (API de Slick) ───────────────────────── */

  P.getSlick = function () { return this; };

  P.slickCurrentSlide = function () { return this.currentSlide; };

  P.slickGoTo = function (slide, dontAnimate) {
    if (this.unslicked) return this;
    var idx = parseInt(slide, 10), o = this.options;
    if (isNaN(idx)) return this;
    if (!o.infinite) idx = Math.max(0, Math.min(idx, this._lastIndex()));
    else idx = mod(idx, this.slideCount);
    this._slideHandler(idx, false, !!dontAnimate);
    return this;
  };

  P.slickNext = function () {
    if (this.unslicked) return this;
    var o = this.options, cur = this.currentSlide, t = cur + o.slidesToScroll;
    if (!o.infinite) { var last = this._lastIndex(); if (t > last && cur < last) t = last; }
    this._slideHandler(t);
    return this;
  };

  P.slickPrev = function () {
    if (this.unslicked) return this;
    var o = this.options, cur = this.currentSlide, t = cur - o.slidesToScroll;
    if (!o.infinite && t < 0 && cur > 0) t = 0;
    this._slideHandler(t);
    return this;
  };

  P.slickPause = function () {
    this.userPaused = true;
    this._autoPlay();
    return this;
  };

  P.slickPlay = function () {
    this.userPaused = false;
    this.focussed = false;
    if (this.options) this.options.autoplay = true;
    this._autoPlay();
    return this;
  };

  P.slickGetOption = function (name) {
    return (this.options || this.originalOptions)[name];
  };

  // slickSetOption('dots', true, true)  |  slickSetOption({ dots: true, arrows: false }, true)
  P.slickSetOption = function (option, value, refresh) {
    var opts = {};
    if (option && typeof option === 'object') { opts = option; refresh = value; }
    else opts[option] = value;
    assign(this.originalOptions, opts);
    if (refresh) this.refresh();
    else if (this.options) assign(this.options, opts);
    return this;
  };

  P.refresh = function () {
    if (this._destroyed) return this;
    this._applyBreakpoint(this._getBreakpoint(), false);
    return this;
  };

  P._rebuild = function () {
    var self = this, el = this.el;
    if (this.unslicked) {
      this.allItems.forEach(function (it) {
        if (self.items.indexOf(it) < 0) { if (it.parentNode === el) el.removeChild(it); }
        else if (!it.parentNode) el.appendChild(it);
      });
      return;
    }
    this._teardown(false);
    this._render();
  };

  // slickAdd(html|elemento, índice, insertarAntes)
  P.slickAdd = function (markup, index, addBefore) {
    var self = this, els = toNodes(markup);
    if (!els.length) return false;
    if (typeof index === 'boolean') { addBefore = index; index = null; }
    else if (index != null) {
      index = parseInt(index, 10);
      if (isNaN(index) || index < 0 || index >= this.items.length) return false;
    }
    els.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); self._snap(e); });
    var pos = index == null ? (addBefore ? 0 : this.items.length) : (addBefore ? index : index + 1);
    Array.prototype.splice.apply(this.items, [pos, 0].concat(els));
    this.allItems = this._filtered ? this.allItems.concat(els) : this.items.slice();
    if (this.unslicked) {
      var after = this.items[pos + els.length];
      els.forEach(function (e) { self.el.insertBefore(e, after && after.parentNode === self.el ? after : null); });
    } else {
      this._teardown(false);
      this._render();
    }
    return this;
  };

  // slickRemove(índice, quitarAnterior, quitarTodas)
  P.slickRemove = function (index, removeBefore, removeAll) {
    var self = this;
    if (typeof index === 'boolean') {
      removeBefore = index;
      index = removeBefore === true ? 0 : this.items.length - 1;
    } else {
      index = parseInt(index, 10);
      if (removeBefore === true) index--;
    }
    if (this.items.length < 1 || isNaN(index) || index < 0 || index > this.items.length - 1) return false;
    var removed = removeAll ? this.items.splice(0, this.items.length) : this.items.splice(index, 1);
    removed.forEach(function (it) {
      self._restore(it);
      if (it.parentNode) it.parentNode.removeChild(it);
    });
    this.allItems = this.allItems.filter(function (it) { return removed.indexOf(it) < 0; });
    if (!this.unslicked) { this._teardown(false); this._render(); }
    return this;
  };

  // slickFilter('.clase')  |  slickFilter(function (index, elemento) { return ...; })
  P.slickFilter = function (filter) {
    if (filter == null) return this;
    this.items = this.allItems.filter(function (el, i) {
      return typeof filter === 'function' ? filter.call(el, i, el) : el.matches(filter);
    });
    this._filtered = true;
    this._rebuild();
    return this;
  };

  P.slickUnfilter = function () {
    if (!this._filtered) return this;
    this.items = this.allItems.slice();
    this._filtered = false;
    this._rebuild();
    return this;
  };

  P.unslick = function () {
    if (this._destroyed) return;
    var self = this;
    this._trigger('destroy');
    if (!this.unslicked) this._teardown(true);
    this.unslicked = true;
    this._destroyed = true;
    if (this._gac) this._gac.abort();
    if (this._ro) this._ro.disconnect();
    this._handlers.forEach(function (h) { self.el.removeEventListener(h.name, h.wrapped); });
    this._handlers = [];
    instances.delete(this.el);
  };

  // Alias cortos
  P.next = P.slickNext;
  P.prev = P.slickPrev;
  P.goTo = P.slickGoTo;
  P.play = P.slickPlay;
  P.pause = P.slickPause;
  P.destroy = P.unslick;

  /* ───────────────────────── estáticos ───────────────────────── */

  VanillaSlick.version = VERSION;
  VanillaSlick.defaults = DEFAULTS;
  VanillaSlick.easings = EASINGS;
  VanillaSlick.autoCSS = true;

  VanillaSlick.get = function (target) {
    var el = toNodes(target)[0];
    return (el && instances.get(el)) || null;
  };

  // Atajo:  slick('.s', { ... })   slick('.s', 'slickGoTo', 2)
  function slick(target, arg) {
    var rest = Array.prototype.slice.call(arguments, 2), out = [];
    toNodes(target).forEach(function (el) {
      var inst = instances.get(el);
      if (typeof arg === 'string') {
        if (inst && typeof inst[arg] === 'function') out.push(inst[arg].apply(inst, rest));
      } else {
        out.push(inst || new VanillaSlick(el, arg));
      }
    });
    return out.length === 1 ? out[0] : out;
  }
  VanillaSlick.slick = slick;

  window.VanillaSlick = VanillaSlick;
  if (!window.slick) window.slick = slick;
  if (typeof module === 'object' && module.exports) module.exports = VanillaSlick;
})(window, document);
