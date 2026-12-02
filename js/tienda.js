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
    var figura = el("a", {
      className: "ficha-foto",
      href: "#pieza-" + producto.id,
    });
    figura.appendChild(
      el("img", {
        src: producto.foto,
        alt: producto.nombre,
        width: "942",
        height: "628",
        loading: "lazy",
      })
    );
    articulo.appendChild(figura);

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
