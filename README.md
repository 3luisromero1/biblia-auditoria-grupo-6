# Biblia de Auditoría de Sistemas

**Grupo 6 · Auditoría de Sistemas · Ingeniería de Sistemas**

Aplicación web de consulta rápida sobre **ITIL 4** e **ISO/IEC 20000-1:2018**. El índice enlaza cada tema con fichas que reúnen referencia exacta, objetivo, evidencia, prueba recomendada y riesgo. Las fichas distinguen los requisitos de un sistema de gestión de servicios (SGS) de las prácticas y conceptos de ITIL 4.

## Aplicación

[Consultar la aplicación publicada](https://3luisromero1.github.io/biblia-auditoria-grupo-6/).

El catálogo incluye 179 fichas y 49 palabras clave. ISO/IEC 20000-1:2018 se organiza en los capítulos 1 a 10, con subnumerales de requisitos, 50 definiciones y la Enmienda 1:2024 en 4.1 y 4.2. ITIL 4 incluye las 34 prácticas y siete fichas de conceptos de Foundation. Las fichas resumen los marcos con ejemplos originales de auditoría.

## Ejecutar

Abre `index.html` en Edge, Chrome o Firefox. También puedes servir la carpeta con `python -m http.server 8000` y abrir `http://localhost:8000`. El catálogo y el buscador funcionan localmente, con HTML, CSS y JavaScript, sin instalar dependencias. Los enlaces a las fuentes requieren internet.

## Consultas de muestra

| Consulta | Qué observar |
| --- | --- |
| `8.6.1` | La ficha ISO de incidentes por numeral. |
| `caída de enlace` | Las fichas sobre restauración del servicio y el cruce de alertas con tickets. |
| `SLA` | Los enfoques de ISO e ITIL sobre niveles de servicio, incluyendo un recálculo de disponibilidad. |
| `cambio de emergencia` | Autorización y control de un cambio, con el flujo definido por la organización. |
| `CMDB` | Trazabilidad de los elementos de configuración y sus dependencias. |
| `9.2` | Auditoría interna del SGS y sus subnumerales. |
| `segur` con filtro ITIL 4 | Gestión de la seguridad de la información. |
| `8.7.3.2` | Controles de seguridad de la información según ISO. |
| `3.2.20` | Referencia del glosario para acuerdo de nivel de servicio. |
| `cambio climático` | Las fichas 4.1 y 4.2, vinculadas a la Enmienda 1:2024. |

La portada muestra la cobertura real del catálogo. En **Catálogo completo** puedes recorrer los diez capítulos ISO y las familias de prácticas de ITIL 4 sin pasar por la paginación. Cada título abre la ficha individual. Puedes filtrar por marco, usar consultas rápidas o activar la vista compacta para desplegar solo las fichas que necesites. Las consultas y filtros quedan en la URL al abrir la página publicada.

## Código

- `catalog.js` contiene palabras clave, sinónimos, fichas y fuentes.
- `browse.js` organiza los capítulos ISO y las familias de prácticas de ITIL 4.
- `search.js` normaliza las búsquedas, cruza los filtros y ordena los resultados por relevancia.
- `app.js` presenta fichas y controla el estado de la consulta.
- `index.html` y `styles.css` componen la interfaz adaptable.
- `catalog.test.js` comprueba búsquedas y cobertura con `node --test catalog.test.js`.

La numeración de ISO corresponde a la edición 2018. La ficha de contexto incorpora la Enmienda 1:2024. Las fichas de ITIL se identifican por práctica o concepto. Las pruebas son propuestas académicas que el auditor adapta al servicio y al alcance. La bibliografía se abre desde cada ficha y en la sección Fuentes de referencia.
