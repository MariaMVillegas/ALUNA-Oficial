# API ALUNA

Node.js 24, Express 5, mysql2. Configura `.env` antes de arrancar.

```bash
npm install
npm run admin
npm run dev
```

Rutas documentadas en `../docs/API.md`. Arquitectura en `../docs/ARQUITECTURA.md`.

`npm test` ejecuta pruebas unitarias sin base de datos. `npm run test:integration` ejecuta peticiones HTTP reales y escribe datos de prueba: úsalo únicamente con una base de pruebas vacía cuyo nombre termine en `_test`, creada con el esquema incluido. Sus correos tienen sufijos aleatorios para evitar colisiones. Las pruebas conservan sus registros para inspección.

Los audios MP3 de cuentos se guardan en `uploads/story-audio` (máximo 30 MB por archivo), separados de MySQL. La ruta de reproducción es pública y usa nombres aleatorios; sube solo audios que puedan compartirse públicamente. Incluye esa carpeta en los respaldos junto con la base de datos.
