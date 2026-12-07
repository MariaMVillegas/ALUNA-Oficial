# Validación de esta actualización

Se revisó la configuración y se generaron hashes scrypt compatibles con la autenticación original. No se ejecutó la compilación Astro 6 ni la integración MySQL por falta de acceso a npm y servidor MySQL. Ejecutar npm run check y npm run build en frontend, npm test en backend.

## Actividad práctica 16 · Buscador accesible por voz y teclado

El buscador está en la barra superior de Aluna después de iniciar sesión. Busca por título, categoría o texto en el catálogo de recursos y cuentos. El código de la interacción está en [MultimodalSearch.astro](../frontend/src/components/MultimodalSearch.astro).

### Reglas de cambio

| Situación | Respuesta |
| --- | --- |
| La persona escribe y pulsa Enter o el botón Buscar | Se ejecuta la consulta escrita. Puede pasar a voz con «Dictar búsqueda» cuando prefiera. |
| La persona activa el micrófono y el navegador reconoce la consulta | Se usa el dictado en español de Perú. También se puede detener el dictado y seguir escribiendo. |
| Permiso denegado, micrófono no disponible, silencio, resultado poco claro o espera superior a 10 segundos | Se informa la causa y se devuelve el foco al campo de texto con su contenido intacto. Si ya se había enviado una orden manual, se ejecuta esa consulta. |
| El texto enviado o editado durante el dictado difiere del reconocimiento | Una tarjeta ofrece «Usar texto», «Usar voz» o «Seguir editando». Se aplica una sola consulta tras la confirmación. Si ambas coinciden, se busca directamente. |

Al aceptar una consulta, el buscador actualiza los resultados y emite la señal multimodal de éxito de Aluna. El sistema muestra un mensaje de estado y reproduce un sonido breve o una vibración según la disponibilidad del dispositivo. Los controles tienen etiquetas accesibles y foco visible. El diálogo admite teclado y Escape.

### Reporte de pruebas

Se probó la compilación en Chrome sin interfaz gráfica con una sesión, un catálogo y eventos de reconocimiento simulados.

| Caso | Resultado observado |
| --- | --- |
| Permiso de micrófono denegado con texto ya ingresado | Se conservó el texto, se mostró el aviso y el foco volvió al campo. No se inició ninguna consulta. |
| Búsqueda manual de `respiracion` | Encontró «Respiración guiada» y emitió la confirmación multimodal de éxito. |
| Clic en Buscar con `respiracion` mientras el dictado devuelve `dormir` | La tarjeta se abrió sin ejecutar una búsqueda nueva. Al elegir «Usar voz» se ejecutó una sola consulta y apareció el cuento correspondiente. |
| Confianza baja seguida de un dictado válido | La confianza baja devolvió el foco al campo y conservó el texto. El dictado válido posterior ejecutó la consulta por voz. |
| Corrección del texto antes de un fallo y cierre de la tarjeta sin elegir | Se conservó la edición y ninguna de las dos acciones ejecutó una consulta. |
| Vista de 375 px | El campo y el micrófono quedaron dentro de la pantalla. |

`npm run check` y `npm run build` finalizaron correctamente. Quedan por comprobar el micrófono, el sonido, la vibración y el comportamiento con lector de pantalla en dispositivos reales. Esta prueba no certifica conformidad WCAG 2.2 AA.

## Actividad práctica 17 · Accesibilidad e internacionalización

El icono de la esquina inferior izquierda abre el panel de idioma, tamaño de texto, aspecto y filtros. Las preferencias se guardan en el navegador. Los diccionarios [es.json](../frontend/src/i18n/es.json) y [qu.json](../frontend/src/i18n/qu.json) comparten las mismas claves. La interfaz cambia en la misma página y el contenido escrito por usuarios conserva su idioma original.

Inicio muestra fecha `DD/MM/AAAA`, hora peruana en 24 h y 12 h, y un importe de ejemplo en soles (`S/`, PEN). Las fechas de citas, publicaciones y notificaciones usan el mismo formato regional.

En Chrome se verificaron el cambio de idioma, la persistencia al recargar, el cierre con Escape, la devolución del foco, los cuatro aspectos y ambos filtros. La vista de Inicio se probó con texto al 135 % a 1440, 390 y 320 px. También se simularon etiquetas un 35 % más largas y se comprobó la portada a 390 y 320 px. `npm run check` y `npm run build` pasaron. Queda pendiente la comparación en Figma.

Capturas de la entrega original de la actividad.

- [Estructura de los diccionarios](evidencias-actividad-17/estructura-i18n.png)
- [Vista de Inicio en Español](evidencias-actividad-17/aluna-es.png)
- [Vista de Inicio en Qhichwa](evidencias-actividad-17/aluna-qu.png)

## Actividad práctica 18 · Diseño inclusivo y minimalismo funcional

### Matriz de inclusión

| Tarea crítica | Limitación permanente | Limitación temporal | Limitación situacional | Ajuste compartido en Aluna |
| --- | --- | --- | --- | --- |
| Encontrar y abrir una sección o recurso | Baja visión o dificultad para distinguir colores. | Una mano inmovilizada dificulta manejar el ratón. | En un lugar ruidoso el dictado no es fiable. | El buscador mantiene texto, teclado y dictado en el mismo campo. Los resultados se identifican con sus nombres y se abren con Enter. El alto contraste, el foco visible y las etiquetas permiten completar la tarea sin audio ni color. |
| Reservar, consultar o cancelar una cita | Dificultad para leer los horarios o distinguir los estados por color. | Una lesión de muñeca dificulta usar el puntero. | El brillo exterior reduce la visibilidad del móvil. | Los horarios y estados se muestran como texto. El selector nativo y los botones se operan con teclado. La confirmación dirige el foco a Cancelar, admite Escape y devuelve el foco a quien abrió el diálogo. El alto contraste añade bordes sólidos de 2 px y texto de peso 700 a los controles. |

Los casos se organizaron con el espectro de personas del [Microsoft Inclusive Design Toolkit](https://download.microsoft.com/download/B/0/D/B0D4BF87-09CE-4417-8F28-D60703D672ED/Inclusive_Booklet_FINAL.pdf#page=21). Se conservan etiquetas y marcas de selección además del color. [W3C, Uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)

### Auditoría y código

- **Portada y acceso.** Se retiraron cifras promocionales, adornos de tarjetas, llamadas a registro repetidas y el distintivo «Aprobado» de una lista que ya se identifica como moderada. Se mantienen las ilustraciones originales y los textos que ayudan a elegir una acción. [AlunaApp.tsx](../frontend/src/presentation/AlunaApp.tsx)
- **Muro y cuentos.** El compositor perdió el icono de adorno. El reproductor perdió la ilustración ornamental y el degradado. Las portadas de catálogo identifican los cuentos y los indicadores de envío comunican estados, así que se conservaron. [Community.tsx](../frontend/src/presentation/Community.tsx) · [StoryPlayer.tsx](../frontend/src/presentation/StoryPlayer.tsx)
- **Citas, Bienestar, Inicio, Recursos, Notificaciones, Configuración, Ayuda y gestión.** Se conservaron formularios, estados, ayudas operativas, controles de actualización e iconos de navegación. Los ajustes del panel se aplican en estas pantallas. La confirmación de citas y cuentas pasó a un diálogo nativo. [Appointments.tsx](../frontend/src/presentation/Appointments.tsx) · [ui.tsx](../frontend/src/presentation/ui.tsx)
- **Panel.** Desde el icono inferior izquierdo se accede a la paleta para daltonismo, las fuentes legible y OpenDyslexic, el enfoque, la lectura al tabular, el cursor grande y el restablecimiento. El lector usa voces locales y lee las etiquetas de los controles sin leer los valores escritos. [AccessibilityPanel.astro](../frontend/src/components/AccessibilityPanel.astro) · [accessibility.css](../frontend/src/styles/accessibility.css) · [tab-reader.ts](../frontend/src/scripts/tab-reader.ts) · [Licencia de OpenDyslexic](../frontend/public/aluna/fonts/OpenDyslexic-OFL.txt)

### Verificación

`npm run check` y `npm run build` pasaron. En Chrome se verificaron la apertura del panel con teclado, la carga de OpenDyslexic, el guardado y restablecimiento de preferencias y el panel en Qhichwa a 320 px con texto al 135 %. Con datos simulados se abrió Mis citas desde el buscador con Enter y se comprobó que Escape cierra la confirmación y restaura el foco. La portada y el registro también se probaron a 320 px. La lectura con Tab se comprobó con una voz local simulada para verificar qué texto se envía al sintetizador. La reproducción en dispositivos reales depende de las voces instaladas.
