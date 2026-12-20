# ALUNA · Especificación técnica de movimiento

Actividad Práctica 22 · Rama `desarrollo` · Base funcional de la Actividad 19 en `c16e546`, con los cambios locales de la Actividad 21.

## Criterios emocionales

- **Calma.** Los cambios de contenido aparecen por opacidad, sin rebotes ni sacudidas. El menú desplegable recorre solo 4 px.
- **Confianza.** La respuesta al control es inmediata. La confirmación de una operación depende del resultado recibido. La animación no condiciona el guardado, el foco ni el cierre.
- **Claridad.** La dirección identifica el origen del panel. Los cambios de pregunta conservan la posición de lectura y el cambio de tema mantiene la jerarquía visual.

## Curvas y tiempos

Los tokens se definen en [design-system.css](frontend/src/styles/design-system.css). Las curvas describen cómo avanza la propiedad durante el intervalo. La trayectoria espacial se especifica por separado.

| Curva | Token | Función CSS | Comportamiento |
|---|---|---|---|
| Equilibrada | `--aluna-curve-balanced` | `cubic-bezier(0.4, 0, 0.2, 1)` | Acelera y desacelera hasta quedar en reposo. |
| Entrada | `--aluna-curve-enter` | `cubic-bezier(0, 0, 0.2, 1)` | Empieza con rapidez y frena al llegar. |
| Salida | `--aluna-curve-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Parte del reposo y acelera al desaparecer. |

`--aluna-ease` combina `--aluna-duration` (180 ms) con la curva equilibrada. Los intervalos específicos son `--aluna-question-duration` (140 ms), `--aluna-menu-duration` (160 ms), `--aluna-confirm-duration` (240 ms), `--aluna-spin-duration` (800 ms) y `--aluna-shimmer-duration` (1400 ms). No se añadió demora inicial.

## Tabla técnica

Los valores corresponden al movimiento normal. Un cierre inmediato significa que el componente se oculta o desmonta sin esperar una animación de salida.

| Componente | Duración | Curva | Propiedades y dirección | Objetivo |
|---|---:|---|---|---|
| Botones | 180 ms | Equilibrada | El primario declara `background` y `transform`. Otros controles también transicionan color, borde y sombra. En puntero preciso, la regla general eleva 2 px y al pulsar reduce la escala a 0,98. Al soltar vuelve al estado correspondiente. | Confianza |
| Menú público móvil, perfil y resultados de búsqueda | 160 ms | Entrada | `opacity` de 0 a 1 y `translateY` de −4 px a 0. Cierre inmediato. | Claridad |
| Menú lateral móvil | 180 ms por sentido | Entrada al abrir, salida al cerrar | `transform` horizontal. Entra desde la izquierda, de −100 % a 0. Sale hacia la izquierda. En escritorio permanece en su sitio. | Claridad |
| Accesibilidad, privacidad y confirmaciones | 180 ms | Entrada | `opacity` de 0 a 1 sobre el diálogo o su panel interior. Sin desplazamiento ni zoom. Cierre inmediato según los controles de cada diálogo. | Calma |
| Cuestionarios | 140 ms | Entrada | El nuevo `fieldset` pasa de opacidad 0 a 1 al avanzar o retroceder. El anterior se sustituye sin desplazamiento. El foco pasa a la leyenda. | Calma y claridad |
| Tema | 180 ms | Equilibrada | En ambos sentidos cambian `background-color`, `color` y `border-color`. La regla también cubre sombra y transformación si varían. La restauración inicial no activa la transición de tema. | Calma |
| Aviso de actualización PWA | 180 ms por sentido | Entrada al mostrar, salida al ocultar | `opacity` de 0 a 1 y de 1 a 0 sin traslación. `display` cambia de forma discreta con `allow-discrete`. La salida depende del soporte del navegador. Al ocultarse deja de recibir clics. | Confianza y claridad |
| Instalación PWA | 180 ms | Equilibrada | El círculo sube 1 px y cambia de sombra. El texto de ayuda aparece por opacidad al pasar el puntero o enfocar con teclado. Retorno inverso. | Claridad |
| Confirmación del muro | 240 ms | Salida | La sombra se expande de 0 a 4 px y se desvanece una vez. El error conserva su señal visual sin sacudida. | Confianza |
| Indicadores de carga | 800 ms por vuelta | Lineal | Rotación de 360° mientras se procesa la acción. No se exige completar una vuelta. | Claridad |
| Skeletons de carga | 1400 ms por barrido | `ease` de CSS | `translateX` de −100 % a 100 %. El brillo recorre el contenido de izquierda a derecha durante la petición. | Calma |

El giro y el barrido conservan sus curvas originales. Los 30 segundos del aviso de actualización y los 15 minutos de aplazamiento son tiempos de lectura y recordatorio, independientes de la transición.

## Registro de auditoría

| Caso | Antes | Corrección y evidencia |
|---|---|---|
| Desplegables y diálogos | En la Actividad 19 aparecían sin entrada específica. | La Actividad 21 incorporó entradas de 160 y 180 ms. La 22 sustituyó `ease-out` por la curva de entrada. Chrome registró `aluna-menu-enter` en portada y perfil, y `aluna-enter` en los diálogos. |
| Cambio de pregunta | La pregunta se sustituía de inmediato. | La Actividad 21 incorporó el fundido de 140 ms. La 22 precisó su curva. En Chrome, la segunda pregunta recibió el foco y Escape cerró la confirmación sin borrar la opción elegida. |
| Lateral móvil y actualización PWA | Tras la Actividad 21 se usaba la misma curva genérica en ambas direcciones. | La 22 separó entrada y salida sin cambiar los 180 ms. Los estilos calculados en Chrome mostraron las dos curvas en ambos componentes y se registraron las transiciones de opacidad del aviso. |
| Confirmación del muro | El halo duraba 750 ms y alcanzaba 12 px. | La Actividad 21 lo redujo a 240 ms y 4 px. La 22 asignó la curva de salida al desvanecimiento. Comprobación en [wall-composer.css](frontend/src/presentation/wall-composer.css). |

## Verificación y accesibilidad

Se usó Chrome a 390 px con la compilación local existente, las reglas CSS actualizadas en memoria y datos simulados. Se leyeron los estilos calculados y los eventos de animación. La búsqueda desplegable comparte la regla de entrada y se revisó por código. No se efectuaron envíos reales ni una nueva compilación.

Con `prefers-reduced-motion: reduce`, el menú de perfil, la pregunta y el aviso PWA no ejecutaron la entrada animada. La regla global reduce las duraciones a 0,01 ms y limita las repeticiones. El desplazamiento programático de portada utiliza `instant` en lugar de `smooth`. El diálogo de salida enfocó **Seguir respondiendo** y conservó el control por teclado. El modal de privacidad mantiene su propio botón de cierre.

Referencias de implementación adicionales: [estilos globales](frontend/src/styles/global.css), [aviso PWA](frontend/src/layouts/Layout.astro), [preferencias](frontend/src/components/AccessibilityPanel.astro), [navegación](frontend/src/presentation/AlunaApp.tsx) y [cuestionarios](frontend/src/presentation/Questionnaires.tsx).
