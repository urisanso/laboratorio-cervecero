# Laboratorio Cervecero

Aplicación web en español argentino para elaboración artesanal BIAB. Receta inicial Blonde Ale SMaSH de 5 L. Proyecto independiente.

## Ejecutar
Node 22 o superior:
```sh
npm ci
npm test
npm run dev
```
Para probar la versión de producción y el service worker:
```sh
npm run build
npm run preview
```

## Publicación GitHub Pages
El propietario autorizó la publicación. El workflow `.github/workflows/pages.yml` se ejecuta en cambios a main o manualmente. Configurar Settings → Pages → GitHub Actions. Si hace falta, ejecutar desde Actions → Publicar en GitHub Pages → Run workflow. La URL se encontrará en el resultado del despliegue. Vite usa base relativa para funcionar bajo el nombre del repositorio.

## Datos
La guía pública utiliza IndexedDB, sin servidor ni cuenta. El modo privado guarda mediante el Worker. Exportar/importar JSON conserva receta, compras, mediciones y lotes; CSV exporta el lote seleccionado. El JSON reemplaza los datos existentes únicamente con confirmación. Hacer copias periódicas, especialmente antes de cambiar de dominio, navegador o dispositivo. No importar copias no confiables. Una primera visita en línea es necesaria para el modo sin conexión PWA; Safari permite agregar a inicio desde Compartir. Los temporizadores guardan hora final, pero no prometen notificaciones en segundo plano.

## Modelo
Volúmenes referidos a temperatura ambiente; pérdidas fijas de hervor/olla/fermentador y absorción por kg. La eficiencia está definida en olla poshervor. Tinseth usa SG promedio de hervor y masas ajustadas por alfa-ácidos. La dosificación de US-05 usa 70 g/hL. Priming para sacarosa y fermentación sin presión: no envasar sin FG estable y razonable. Ver bibliografía en la aplicación.

## Catálogo
Consulta mediante páginas indexadas de Malt el 28/12/2026; precios orientativos, sin confirmación en vivo de existencias. Las referencias que solo aparecen en un kit o que no se verificaron individualmente están indicadas. Agua y azúcar son domésticas.

## Comprobaciones
`npm test` verifica cálculos; `npm run build` comprueba TypeScript y empaqueta la PWA.

## Laboratorio privado (Cloudflare Workers)
URL: https://laboratorio-cervecero.urisansoni.workers.dev. La guía de GitHub Pages continúa pública y sus datos locales no se sincronizan. El Worker requiere OAuth con la cuenta GitHub urisanso (ID 126684387), valida estado firmado y PKCE, usa cookies HttpOnly, Secure y SameSite=Lax con duración de 24 h. No solicita permisos de repositorios a OAuth ni conserva el token de usuario. Los datos se guardan exclusivamente en el repositorio privado `urisanso/laboratorio-cervecero-datos` mediante `datos/lotes.json`; se verifica que el repositorio siga privado y se utiliza el SHA como control de concurrencia.

### Despliegue del Worker existente
1. Cloudflare Workers & Pages → laboratorio-cervecero → Settings → Builds → Connect → GitHub; autorizar únicamente `urisanso/laboratorio-cervecero`. Una vez conectada la integración, un nuevo commit en main debe disparar una compilación de producción; revisar el estado en Builds.
2. Rama de producción `main`, directorio raíz del repo, build command `npm run build`, deploy command `npx wrangler deploy`. La configuración `wrangler.jsonc` incluye los assets, deshabilita previews y mantiene variables del panel. No se necesita Zero Trust.
3. Settings → Variables and Secrets: `GITHUB_CLIENT_ID` (Text), `GITHUB_CLIENT_SECRET` (Secret) y `GITHUB_DATA_TOKEN` (Secret, fine-grained accesible solo al repositorio privado, Contents read/write). OAuth callback URL exacta: `https://laboratorio-cervecero.urisansoni.workers.dev/auth/callback`. No guardar credenciales en GitHub ni en variables de build. La clave para firmar cookies se deriva del secreto OAuth con separación de contextos; opcionalmente se puede establecer `SESSION_SECRET` (aleatorio, independiente).
4. Revisar que el repositorio de datos sea privado, tenga rama por defecto inicializada con README y no contenga un archivo incompatible. El primer guardado crea el JSON. Probar acceso anónimo al API (401), login con la cuenta autorizada, crear/guardar un registro de prueba y verificarlo desde otro navegador.
5. Revocar el token anterior del repositorio público cuando ya no se necesite. La antigua rama pública `datos-cerveceros` y su historial no se borran automáticamente. No cargar datos privados allí.

El modo privado guarda cambios tras 1.5 s de pausa y consulta cambios remotos cada 30 s cuando no hay cambios locales. Una edición concurrente requiere exportar la copia local y cargar la remota tras confirmar; no se fusiona automáticamente. Los cambios pendientes quedan en memoria de la sesión, no en IndexedDB ni en la caché del service worker privado. Sin conexión, exportar antes de cerrar/recargar porque se pueden perder cambios pendientes; la guía pública conserva su PWA sin conexión. La instalación y las sesiones privadas requieren conexión inicial. Los datos locales de la versión pública se pueden migrar exportando e importando JSON manualmente. No se cargan automáticamente al nuevo dominio.

## Amortización
Cargar el costo reutilizable de cada herramienta y su vida útil en lotes. No duplicar un kit y sus partes; consumibles por separado. El costo total del lote incluye consumo proporcional de insumos, extras y amortización por herramienta. Al seleccionar un lote y registrar su costo se conserva el precio histórico. Precios cero = pendientes de completar.

## Imágenes y diagnóstico
La guía contiene 16 ilustraciones generadas por IA (no fotografías documentales); seguir el texto, no la apariencia de las graduaciones. Los síntomas y recomendaciones de diagnóstico son hipótesis; bibliografía BJCP y AHA.
