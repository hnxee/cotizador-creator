# Cotizador de campañas para creadoras de TikTok (Perú)

Calculadora web, pensada para el celular, que sugiere cuánto cobrar por cada formato de TikTok y arma la propuesta para la marca (mensaje de WhatsApp y PDF).

## Cómo se usa

1. **Perfil:** usuario, seguidores, vistas promedio de los últimos 10 videos, engagement, nicho y ciudad.
2. **Audiencia:** % de seguidores en Perú y edad principal. Muestra los factores que suben o bajan el precio.
3. **Tarifario:** precio recomendado, mínimo y premium por formato. "Ver cómo se calculó" muestra la cuenta.
4. **Cotizador:** marca, entregables, derechos o pauta (Spark Ads, uso orgánico, anuncios), exclusividad, urgencia, costos directos y comprobante (sin comprobante o recibo por honorarios con retención de 8%). Luego:
   - "Copiar para WhatsApp"
   - "Abrir en WhatsApp"
   - "Descargar PDF"

Todo se guarda solo en el teléfono (localStorage). No hay servidor ni cuentas.

La metodología está en el botón "¿Cómo se calcula?" de la app, y la investigación con fuentes en [docs/investigacion-mercado.md](docs/investigacion-mercado.md). Los valores están en [js/pricing.js](js/pricing.js): para subir o bajar los precios, cambia `BASE_AT_8K` (S/ 350) o los multiplicadores.

## Desarrollo

```bash
npm test          # pruebas del motor de precios y textos
npm run e2e       # prueba en navegador (Playwright)
npm run serve     # abrir http://localhost:8080
```

Para publicarlo gratis, activa GitHub Pages en *Settings → Pages* (rama principal, carpeta raíz).

Tarifas referenciales: son una guía para negociar, no un precio oficial. Para el tema tributario, consultar con un contador.
