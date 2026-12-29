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
IndexedDB, sin servidor ni cuenta. Exportar/importar JSON conserva receta, compras, mediciones y lotes; CSV exporta el lote seleccionado. El JSON reemplaza los datos existentes únicamente con confirmación. Hacer copias periódicas, especialmente antes de cambiar de dominio, navegador o dispositivo. No importar copias no confiables. Una primera visita en línea es necesaria para el modo sin conexión PWA; Safari permite agregar a inicio desde Compartir. Los temporizadores guardan hora final, pero no prometen notificaciones en segundo plano.

## Modelo
Volúmenes referidos a temperatura ambiente; pérdidas fijas de hervor/olla/fermentador y absorción por kg. La eficiencia está definida en olla poshervor. Tinseth usa SG promedio de hervor y masas ajustadas por alfa-ácidos. La dosificación de US-05 usa 70 g/hL. Priming para sacarosa y fermentación sin presión: no envasar sin FG estable y razonable. Ver bibliografía en la aplicación.

## Catálogo
Consulta mediante páginas indexadas de Malt el 28/12/2026; precios orientativos, sin confirmación en vivo de existencias. Las referencias que solo aparecen en un kit o que no se verificaron individualmente están indicadas. Agua y azúcar son domésticas.

## Comprobaciones
`npm test` verifica cálculos; `npm run build` comprueba TypeScript y empaqueta la PWA.
