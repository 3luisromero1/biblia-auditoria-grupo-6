# Biblia de Auditoría de Sistemas

**Grupo 6 · Auditoría de Sistemas · Ingeniería de Sistemas**

Aplicación web de consulta rápida sobre **ITIL 4** e **ISO/IEC 20000-1:2018**. El índice enlaza cada tema con fichas que reúnen referencia exacta, objetivo, evidencia, prueba recomendada y riesgo. Las fichas distinguen los requisitos de un sistema de gestión de servicios (SGS) de las prácticas y conceptos de ITIL 4.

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
| `9.2` | Auditoría interna del SGS. |
| `cambio climático` | La ficha de contexto y partes interesadas vinculada a la Enmienda 1:2024. |

## Código

- `catalog.js` contiene palabras clave, sinónimos, fichas y fuentes.
- `search.js` normaliza las búsquedas, cruza los filtros y ordena los resultados por relevancia.
- `app.js` presenta fichas y controla el estado de la consulta.
- `index.html` y `styles.css` componen la interfaz adaptable.
- `catalog.test.js` comprueba búsquedas y cobertura con `node --test catalog.test.js`.

La numeración de ISO corresponde a la edición 2018. La ficha de contexto incorpora la Enmienda 1:2024. Las fichas de ITIL se identifican por práctica o concepto. Las pruebas son propuestas académicas que el auditor adapta al servicio y al alcance. La bibliografía se abre desde cada ficha y en la sección Fuentes de referencia.
