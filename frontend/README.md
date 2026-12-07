# Frontend ALUNA

Astro 6 + React 19 + Tailwind CSS 4. Node.js 24.

Consulta `../docs/INSTALACION_WINDOWS.md` para conectar el frontend con el backend.

```bash
npm install
npm run dev
npm run check
npm run build
```

Capas: `src/presentation` (pantallas), `src/application` (servicios y hooks), `src/domain` (modelos), `src/infrastructure` (cliente HTTP). `src/pages` contiene los puntos de entrada de Astro; `layouts` y `styles` son presentación compartida. `boton-multimodal` conserva el ejercicio visual del proyecto original y no escribe datos en la API.
