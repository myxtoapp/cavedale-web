/* Configuración de Cavedale — edita este archivo para enlazar PayPal.
   No hace falta un Client ID ni el SDK de PayPal. */

window.CAVEDALE_CONFIG = {
  /* Enlace general (paypal.me). El QR es una alternativa para pagar desde el móvil. */
  PAYPAL_LINK: "https://www.paypal.me/AlejandroCavedale",

  /* Enlace por producto, con el importe en EUR.
     Si un id tiene valor, ese producto usa este enlace en lugar de PAYPAL_LINK.
     También puedes rellenar el campo "paypal" de ese producto en productos.json. */
  PAYPAL_POR_PRODUCTO: {
    "rio-en-movimiento": "https://www.paypal.me/AlejandroCavedale/1250EUR",
    "cedro-y-azul": "https://www.paypal.me/AlejandroCavedale/1300EUR",
    "cascada-y-reloj": "https://www.paypal.me/AlejandroCavedale/700EUR",
    "rio-verde": "https://www.paypal.me/AlejandroCavedale/1150EUR",
    "olivo-y-blanco-nacar": "https://www.paypal.me/AlejandroCavedale/600EUR",
    "olivo-y-negro-traslucido": "https://www.paypal.me/AlejandroCavedale/2400EUR"
  }
};
