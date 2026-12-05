(function () {
  "use strict";

  var NOTA_PAGO =
    "El pago se realiza en PayPal, a nombre de Alejandro Cavedale, con el importe de la pieza. Indica el nombre de la mesa en el concepto o en la nota. El IVA y los gastos de envío se confirman con el taller si no constan.";

  function config() {
    return window.CAVEDALE_CONFIG || {};
  }

  function enlacePaypal(producto) {
    var cfg = config();
    var porProducto = (cfg.PAYPAL_POR_PRODUCTO || {})[producto.id];
    var propio = (producto.paypal || "").trim();
    var general = (cfg.PAYPAL_LINK || "").trim();
    return propio || (porProducto || "").trim() || general || "";
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "className") node.className = attrs[k];
        else if (k === "text") node.textContent = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== "") {
          node.setAttribute(k, attrs[k]);
        }
      });
    }
    (children || []).forEach(function (c) {
      if (c) node.appendChild(c);
    });
    return node;
  }

  function listaFotos(producto) {
    var lista = [];
    if (Array.isArray(producto.fotos) && producto.fotos.length) {
      producto.fotos.forEach(function (item, i) {
        lista.push(normalizarFoto(item, producto.nombre, i));
      });
    } else if (producto.foto) {
      lista.push(normalizarFoto(producto.foto, producto.nombre, 0));
    }
    return lista;
  }

  function normalizarFoto(item, nombre, i) {
    if (typeof item === "string") {
      return {
        src: item,
        webp: "",
        alt: nombre + (i ? ", foto " + (i + 1) : ""),
      };
    }
    return {
      src: item.src || "",
      webp: item.webp || "",
      alt: item.alt || nombre + (i ? ", foto " + (i + 1) : ""),
    };
  }

  function imagenFoto(foto, opciones) {
    var img = el("img", {
      src: foto.src,
      alt: foto.alt,
      width: opciones.width || "1600",
      height: opciones.height || "1067",
      loading: opciones.loading || "lazy",
      decoding: "async",
      draggable: "false",
    });
    if (!foto.webp) return img;
    var picture = el("picture");
    picture.appendChild(el("source", { type: "image/webp", srcset: foto.webp }));
    picture.appendChild(img);
    return picture;
  }

  function iconoFlecha(dir) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2.2");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("d", dir === "prev" ? "M14.5 5.5 8 12l6.5 6.5" : "M9.5 5.5 16 12l-6.5 6.5");
    svg.appendChild(path);
    return svg;
  }

  function diapositiva(foto, opciones) {
    return el(
      "figure",
      {
        className: "carrusel-slide",
        "aria-hidden": opciones.clon ? "true" : "false",
      },
      [imagenFoto(foto, opciones)]
    );
  }

  function montarCarrusel(producto, fotos) {
    var root = el("div", {
      className: "carrusel",
      role: "region",
      "aria-roledescription": "carrusel",
      "aria-label": "Fotos de " + producto.nombre,
    });
    var pista = el("div", {
      className: "carrusel-pista",
      tabindex: "0",
      "aria-label": "Fotos de " + producto.nombre + ". Usa las flechas para pasarlas.",
    });
    var n = fotos.length;
    pista.appendChild(diapositiva(fotos[n - 1], { clon: true, loading: "eager" }));
    fotos.forEach(function (foto, i) {
      pista.appendChild(
        diapositiva(foto, { clon: false, loading: i === 0 ? "eager" : "lazy" })
      );
    });
    pista.appendChild(diapositiva(fotos[0], { clon: true, loading: "eager" }));
    root.appendChild(pista);

    var btnPrev = el("button", {
      type: "button",
      className: "carrusel-btn carrusel-btn--prev",
      "aria-label": "Foto anterior",
    });
    btnPrev.appendChild(iconoFlecha("prev"));
    var btnNext = el("button", {
      type: "button",
      className: "carrusel-btn carrusel-btn--next",
      "aria-label": "Foto siguiente",
    });
    btnNext.appendChild(iconoFlecha("next"));
    root.appendChild(btnPrev);
    root.appendChild(btnNext);

    var puntos = el("div", { className: "carrusel-puntos", role: "group", "aria-label": "Elegir foto" });
    fotos.forEach(function (foto, i) {
      puntos.appendChild(
        el("button", {
          type: "button",
          className: "carrusel-punto",
          "aria-label": "Ir a la foto " + (i + 1) + " de " + n,
          "aria-current": i === 0 ? "true" : "false",
          "data-indice": String(i),
        })
      );
    });
    root.appendChild(puntos);
    root.appendChild(
      el("p", { className: "sr-only", "aria-live": "polite", "data-estado": "live", text: "Foto 1 de " + n })
    );
    return root;
  }

  function reducirMovimiento() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function iniciarCarrusel(root) {
    var pista = root.querySelector(".carrusel-pista");
    var botones = root.querySelectorAll(".carrusel-punto");
    var estado = root.querySelector("[data-estado]");
    var n = botones.length;
    if (!pista || n < 2) return;
    var indice = 0;
    var saltando = false;
    var enTransicion = false;
    var timer;
    var timerFin;

    function ancho() {
      return pista.clientWidth || 1;
    }

    function pistaIndice(iReal) {
      return iReal + 1;
    }

    function irA(iReal, suave) {
      var destino = pistaIndice(iReal);
      var visible = iReal;
      if (visible < 0) visible = n - 1;
      if (visible >= n) visible = 0;
      actualizar(visible);
      var usarSuave = suave && !reducirMovimiento();
      enTransicion = true;
      saltando = !usarSuave;
      if (saltando) pista.classList.add("is-saltando");
      pista.scrollTo({ left: destino * ancho(), behavior: usarSuave ? "smooth" : "auto" });
      if (saltando) {
        requestAnimationFrame(function () {
          pista.classList.remove("is-saltando");
          saltando = false;
        });
      }
      clearTimeout(timerFin);
      timerFin = setTimeout(function () {
        enTransicion = false;
        normalizar();
      }, usarSuave ? 420 : 60);
    }

    function actualizar(iReal) {
      if (iReal < 0) iReal = n - 1;
      if (iReal >= n) iReal = 0;
      indice = iReal;
      botones.forEach(function (btn, i) {
        btn.setAttribute("aria-current", i === indice ? "true" : "false");
      });
      if (estado) estado.textContent = "Foto " + (indice + 1) + " de " + n;
    }

    function normalizar() {
      var iPista = Math.round(pista.scrollLeft / ancho());
      if (iPista <= 0) {
        saltando = true;
        pista.classList.add("is-saltando");
        pista.scrollLeft = n * ancho();
        requestAnimationFrame(function () {
          pista.classList.remove("is-saltando");
          saltando = false;
        });
        actualizar(n - 1);
      } else if (iPista >= n + 1) {
        saltando = true;
        pista.classList.add("is-saltando");
        pista.scrollLeft = ancho();
        requestAnimationFrame(function () {
          pista.classList.remove("is-saltando");
          saltando = false;
        });
        actualizar(0);
      } else {
        actualizar(iPista - 1);
      }
    }

    function alScroll() {
      if (saltando || enTransicion) return;
      clearTimeout(timer);
      timer = setTimeout(normalizar, 160);
    }

    root.querySelector(".carrusel-btn--prev").addEventListener("click", function () {
      irA(indice - 1, true);
    });
    root.querySelector(".carrusel-btn--next").addEventListener("click", function () {
      irA(indice + 1, true);
    });
    botones.forEach(function (btn) {
      btn.addEventListener("click", function () {
        irA(parseInt(btn.getAttribute("data-indice"), 10) || 0, true);
      });
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        irA(indice - 1, true);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        irA(indice + 1, true);
      } else if (e.key === "Home") {
        e.preventDefault();
        irA(0, true);
      } else if (e.key === "End") {
        e.preventDefault();
        irA(n - 1, true);
      }
    });
    pista.addEventListener("scroll", alScroll, { passive: true });
    pista.addEventListener("scrollend", function () {
      if (saltando) return;
      enTransicion = false;
      clearTimeout(timerFin);
      normalizar();
    });

    function colocar() {
      saltando = true;
      pista.classList.add("is-saltando");
      pista.scrollLeft = pistaIndice(indice) * ancho();
      requestAnimationFrame(function () {
        pista.classList.remove("is-saltando");
        saltando = false;
      });
    }
    colocar();
    if (typeof ResizeObserver === "function") {
      var ro = new ResizeObserver(colocar);
      ro.observe(pista);
    } else {
      window.addEventListener("resize", colocar);
    }
  }

  function fotoDeFicha(producto) {
    var fotos = listaFotos(producto);
    if (fotos.length > 1) {
      var caja = el("div", { className: "ficha-foto ficha-foto--carrusel" });
      caja.appendChild(montarCarrusel(producto, fotos));
      return caja;
    }
    var figura = el("a", {
      className: "ficha-foto",
      href: "#pieza-" + producto.id,
    });
    if (fotos[0]) {
      figura.appendChild(
        imagenFoto(fotos[0], { width: "942", height: "628", loading: "lazy" })
      );
    }
    return figura;
  }

  function botonPaypal(producto) {
    var href = enlacePaypal(producto);
    if (href) {
      var a = el("a", {
        className: "boton boton-paypal",
        href: href,
        target: "_blank",
        rel: "noopener noreferrer",
        text: "Comprar con PayPal",
      });
      return a;
    }
    return el("span", {
      className: "boton boton-paypal boton-paypal--inactivo",
      text: "Pago con PayPal próximamente",
      role: "text",
    });
  }

  function ficha(producto) {
    var articulo = el("article", { className: "ficha", id: "pieza-" + producto.id });
    articulo.appendChild(fotoDeFicha(producto));

    var cuerpo = el("div", { className: "ficha-cuerpo" });
    cuerpo.appendChild(el("h3", { className: "ficha-nombre", text: producto.nombre }));
    if (producto.precio) {
      cuerpo.appendChild(el("p", { className: "ficha-precio", text: producto.precio }));
    }
    if (producto.descripcion) {
      cuerpo.appendChild(el("p", { className: "ficha-desc", text: producto.descripcion }));
    }
    if (producto.medidas) {
      var med = el("p", { className: "ficha-medidas" });
      med.appendChild(el("span", { className: "etiqueta", text: "Medidas" }));
      med.appendChild(document.createTextNode(" " + producto.medidas));
      cuerpo.appendChild(med);
    }
    cuerpo.appendChild(botonPaypal(producto));
    cuerpo.appendChild(el("p", { className: "ficha-nota", text: NOTA_PAGO }));
    articulo.appendChild(cuerpo);
    return articulo;
  }

  function pintar(productos) {
    var grid = document.getElementById("catalogo");
    if (!grid) return;
    grid.innerHTML = "";
    if (!productos.length) {
      grid.appendChild(
        el("p", {
          className: "vacio",
          text: "Las piezas se irán mostrando aquí. Mientras tanto, puedes ver el trabajo en Instagram.",
        })
      );
      return;
    }
    productos.forEach(function (p) {
      grid.appendChild(ficha(p));
    });
    grid.querySelectorAll(".carrusel").forEach(iniciarCarrusel);
  }

  function prepararPago() {
    var href = (config().PAYPAL_LINK || "").trim();
    document.querySelectorAll("[data-paypal-link]").forEach(function (n) {
      if (href) {
        n.setAttribute("href", href);
        n.setAttribute("target", "_blank");
        n.setAttribute("rel", "noopener noreferrer");
      } else {
        n.removeAttribute("href");
        n.setAttribute("aria-disabled", "true");
      }
    });
  }

  function cabeceraAlScroll() {
    var header = document.querySelector(".cabecera");
    var hero = document.getElementById("inicio");
    if (!header) return;
    if (!hero) {
      header.classList.add("cabecera--solida");
      return;
    }
    function actualizar(solida) {
      header.classList.toggle("cabecera--solida", solida);
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          var e = entries[0];
          actualizar(!(e && e.isIntersecting && e.intersectionRatio > 0.12));
        },
        { threshold: [0, 0.12, 0.4, 1] }
      );
      io.observe(hero);
    }
    function porScroll() {
      actualizar(window.scrollY > Math.max(80, hero.offsetHeight * 0.7));
    }
    porScroll();
    window.addEventListener("scroll", porScroll, { passive: true });
  }

  function menuMovil() {
    var boton = document.querySelector(".menu-btn");
    var nav = document.querySelector(".nav");
    if (!boton || !nav) return;
    boton.addEventListener("click", function () {
      var abierto = nav.classList.toggle("nav--abierto");
      boton.setAttribute("aria-expanded", abierto ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("nav--abierto");
        boton.setAttribute("aria-expanded", "false");
      });
    });
  }

  function iniciar() {
    cabeceraAlScroll();
    menuMovil();
    prepararPago();
    fetch("productos.json", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("No se ha podido cargar el catálogo");
        return r.json();
      })
      .then(function (data) {
        pintar((data && data.productos) || []);
      })
      .catch(function () {
        var grid = document.getElementById("catalogo");
        if (grid) {
          grid.innerHTML =
            "<p class=\"vacio\">No se ha podido cargar el catálogo. Revisa <code>productos.json</code>.</p>";
        }
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
