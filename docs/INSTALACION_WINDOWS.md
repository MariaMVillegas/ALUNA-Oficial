# Instalación de ALUNA en Windows

## Base existente auditada

1. Detén la API y crea un respaldo completo de la base fuera del repositorio. Incluye también la carpeta `backend/uploads/story-audio` en el respaldo de archivos.
2. Selecciona la base `aluna` en phpMyAdmin y abre la opción **Importar**. Importa [aluna_actualizacion.sql](../database/aluna_actualizacion.sql). El archivo requiere el esquema con las migraciones 04 a 07 ya aplicadas. Este paso es opcional si ya tienes el cuestionario institucional y los cinco cuentos y la columna `content.created_by` admite `NULL`.
3. Importa [aluna_migracion_final.sql](../database/aluna_migracion_final.sql) para aplicar los cambios de cuentas y conservación. El archivo reúne las migraciones 09 y 10. Usa el panel de administración para eliminar cuentas.
4. Para desplegar la edición ampliada del perfil profesional, importa [11_perfil_profesional.sql](../database/11_perfil_profesional.sql) antes de iniciar el backend actualizado. Añade formación, experiencia y áreas de atención y conserva los perfiles anteriores.
5. Comprueba que las importaciones se completaron. Se pueden volver a ejecutar y conservan los registros existentes.

### Archivo de las cuatro tablas históricas

La migración deja el traslado desactivado por defecto. Para ejecutarlo después de revisar el SQL, detén la API, respalda la base completa y cambia `SET @aluna_archivar_legado = 0;` al valor `1` en una copia del archivo. Importa esa copia con la base `aluna` seleccionada y el cliente configurado para detenerse ante errores.

El archivo traslada `usuarios`, `citas`, `sesiones` y `publicaciones_muro` a `aluna_archivo_historico` en la misma instancia. Conserva las filas, índices y claves foráneas de las tablas originales. El resultado esperado es `TRASLADO VERIFICADO`, 25 tablas operativas, 4 claves archivadas y los mismos conteos en `filas_antes` y `filas_archivadas`. Los conteos siguen el orden de las cuatro tablas de este párrafo.

El esquema de archivo contiene datos personales e incluye el registro de una sesión vencida. Restringe su acceso y conserva el respaldo hasta completar la verificación.

## Instalación nueva

1. Con MySQL o MariaDB iniciado en XAMPP, importa [aluna_completo.sql](../database/aluna_completo.sql) en phpMyAdmin. El archivo crea una base `aluna` nueva e incluye el esquema completo, un cuestionario institucional y cinco cuentos originales. Si el nombre ya existe, usa otra instancia o cambia en una copia del archivo el nombre en `CREATE DATABASE` y `USE`. Configura `DB_NAME` con ese mismo nombre.
2. Instala Node.js 24. En `backend`, configura `.env` a partir de `.env.example`, incluido el [SMTP](onboarding.md#smtp) necesario para verificar correos. Ejecuta `npm install`, `npm run admin` para crear tu primer administrador y `npm run dev` para iniciar la API.
3. En `frontend`, configura `.env` a partir de `.env.example` y ejecuta `npm install` y `npm run dev`. Abre <http://localhost:4321>. La API usa <http://localhost:3003/api/health>.

El audio de cuatro cuentos se sirve desde `frontend/public/aluna/audio`. El quinto se sirve desde `backend/uploads/story-audio`. Conserva ambas carpetas al desplegar.
