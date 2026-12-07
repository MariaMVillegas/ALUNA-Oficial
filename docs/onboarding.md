# Registro, verificación y acceso profesional en ALUNA

## Migración en Windows con XAMPP

Con MySQL iniciado y desde la raíz del proyecto, crea un respaldo y abre el cliente usando una cuenta con permiso para alterar el esquema. Sustituye `root` si utilizas otra cuenta.

```powershell
& 'C:\xampp\mysql\bin\mysqldump.exe' -u root -p --single-transaction --result-file=aluna-antes-de-06.sql aluna
& 'C:\xampp\mysql\bin\mysql.exe' -u root -p aluna
```

En el cliente MySQL ejecuta la migración 06 una sola vez. Ajusta la ruta si moviste el proyecto.

```sql
SOURCE C:/Users/ASUS/Downloads/ALUNA/ALUNA/database/06_email_onboarding.sql;
SHOW COLUMNS FROM users LIKE 'email_verified_at';
SHOW TABLES LIKE 'email_verifications';
```

La migración conserva los identificadores, contraseñas, roles, citas y registros. Los usuarios existentes deben verificar su correo con sus credenciales actuales. Los profesionales con cuenta previa también requieren aprobación administrativa. Para iniciar una instalación con el esquema completo, aplica igualmente las migraciones 04 y 05 pendientes en ese orden.

## SMTP

1. Activa la verificación en dos pasos de tu cuenta de Google y genera una contraseña de aplicación desde [Contraseñas de aplicaciones de Google](https://myaccount.google.com/apppasswords). Si Google no ofrece esa opción para tu cuenta, configura otro proveedor SMTP.
2. Genera una clave independiente para proteger los OTP con `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"`. Guarda el valor en `EMAIL_OTP_SECRET`.
3. Añade o actualiza estas variables en tu `backend/.env` local. Conserva el resto de valores.

```dotenv
FRONTEND_URL=http://localhost:3003
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=tu-cuenta@gmail.com
SMTP_PASS=contraseña-de-aplicación
SMTP_FROM="ALUNA <tu-cuenta@gmail.com>"
EMAIL_OTP_SECRET=valor-hexadecimal-generado
EMAIL_OTP_EXPIRATION_MINUTES=10
EMAIL_OTP_MAX_ATTEMPTS=5
EMAIL_OTP_RESEND_SECONDS=60
```

Con otro proveedor, usa su host, puerto, usuario, contraseña y remitente autorizados. Usa `SMTP_SECURE=true` para TLS directo en el puerto 465 o `false` para inicio mediante STARTTLS en el puerto 587 de Gmail. Las instalaciones previas pueden conservar `SMTP_PASSWORD` como alternativa a `SMTP_PASS`. Reinicia el backend y registra un estudiante con un correo al que tengas acceso para comprobar el mensaje de extremo a extremo. [Configuración SMTP de Nodemailer](https://nodemailer.com/smtp) · [Instrucciones de Google sobre contraseñas de aplicación](https://support.google.com/accounts/answer/185833?hl=es)

El código caduca tras 10 minutos y admite hasta 5 intentos. Los reenvíos esperan 60 segundos y se limitan a 5 solicitudes por correo o cuenta durante una hora, además del límite de solicitudes por IP. Las tres variables numéricas permiten reducir la vigencia o los intentos y aumentar la espera entre envíos. El código anterior se invalida al emitir uno nuevo.

## Profesionales

En el panel de Administración, abre Gestión de profesionales y selecciona **Invitar profesional**. Si hay un fallo de envío, usa **Reenviar invitación** después del periodo de espera. La persona invitada abre el enlace, ingresa los seis dígitos y elige su contraseña. Revisa su identidad y colegiatura y luego selecciona **Aprobar y activar**. Un cambio de correo requiere una nueva invitación. Un cambio de nombre, especialidad o colegiatura en una cuenta regular requiere una nueva aprobación.

## Cuentas de demostración

Las cinco cuentas predeterminadas pueden iniciar sesión con sus claves actuales cuando el backend corre en `NODE_ENV=development`. Si el panel de verificación sigue abierto, vuelve al inicio de sesión y entra otra vez.

```powershell
Set-Location backend
npm run dev
```

El acceso sin OTP exige el correo y rol exactos de una de las cinco cuentas heredadas activas. Puedes desactivarlo con `ALUNA_DEV_DEMO_ACCOUNTS=false`. En producción y para cuentas nuevas se exige la verificación.

## Pruebas

`npm test` en `backend` ejecuta la suite unitaria. `npm run test:integration` requiere usar una base aislada cuyo nombre termine en `_test` con el esquema y las migraciones 04, 05, 06 y 07. La prueba ejecuta un servidor SMTP en loopback y usa datos de prueba en MySQL. En `frontend`, usa `npm run check` y `npm run build`.
