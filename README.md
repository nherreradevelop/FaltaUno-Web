# FaltaUno - Web

Cliente web de FaltaUno (React + Vite + TypeScript), la plataforma para organizar actividades deportivas al aire libre y encontrar compañeros.
Proyecto final de la carrera Analista en Tecnologías de la Información (Universidad ORT Uruguay).

| Repositorio                                                            | Contenido                                                     |
| ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| [FaltaUno](https://github.com/nherreradevelop/FaltaUno)                | API, esquema de la base, Docker de desarrollo y flujos de n8n |
| [FaltaUno-Web](https://github.com/nherreradevelop/FaltaUno-Web) (este) | Cliente web                                                   |
| [FaltaUno-Mobile](https://github.com/nherreradevelop/FaltaUno-Mobile)  | App móvil                                                     |

## Requisitos

- [Node.js 22](https://nodejs.org) (la versión está fijada en `.nvmrc`)
- La API corriendo en local: seguir el README del repositorio [FaltaUno](https://github.com/nherreradevelop/FaltaUno) (`docker compose up -d` y levantar la API)
- VS Code con las extensiones **ESLint** y **Prettier**

## Primera vez

```bash
git clone https://github.com/nherreradevelop/FaltaUno-Web.git
cd FaltaUno-Web
npm install
cp .env.example .env      # en PowerShell: Copy-Item .env.example .env
```

## Ejecutar

Con la API corriendo en local (`http://localhost:3000`):

```bash
npm run dev       # http://localhost:5173
npm run build     # verifica los tipos y genera la versión de producción en dist/
npm run preview   # sirve lo que quedó en dist/
```

En `.env`, `VITE_GOOGLE_CLIENT_ID` es el Client ID de OAuth de tipo "Aplicación web". Si queda vacío, no se muestra el botón de Google.

## Ejecutar con Docker

Necesita la API levantada en http://localhost:3000 (en `FaltaUno-API`: `docker compose up -d`). Las variables salen del `.env` de esta carpeta.

```bash
docker compose up -d --build     # http://localhost:5173
docker compose watch             # recarga en caliente: copia los cambios de src/ al contenedor
```

**Producción / demo:** compila la web y la sirve con nginx en el mismo puerto (5173), así siguen valiendo los orígenes configurados en la API y en Google. Las `VITE_*` se incorporan al compilar: después de cambiarlas hay que volver a construir.

```bash
docker compose -f docker-compose.yml -f docker-compose.produccion.yml up -d --build
```

## Gastos, pagos y salida de la actividad — CU12, CU23 a CU26 y CU34

La pestaña **Gastos** del detalle muestra los movimientos (gastos, pagos propios y recálculos) y el saldo con cada persona. Está en `src/finanzas/`;
los textos y cálculos de presentación, en `src/comun/finanzas.ts`, son los mismos en web y mobile.

- Se pueden cargar gastos antes de que empiece la actividad y hasta la fecha límite. "Todos" se vuelve a dividir solo cuando alguien entra o sale.
- El comprobante es opcional, salvo que el organizador lo haya pedido al crear la actividad.
- Ante una respuesta perdida, "Verificar resultado" evita duplicar el gasto o pago; ante cambios de otra persona, se carga la versión actual.
- "Salir de la actividad" pide resolver antes los gastos pagados (Programada) o tener todos los saldos en cero (Iniciada).

Requiere las migraciones 005 a 014 de FaltaUno-API.

## Dashboard y filtros

El dashboard muestra primero las actividades que gestionás, luego las que integrás y finalmente «Actividades que podrían interesarte». Cada sección tiene su propia paginación; las actividades propias siguen visibles aunque estén completas.

Los filtros se aplican solo a las recomendaciones. Al entrar por primera vez en una sesión se seleccionan tus deportes de interés. La selección aplicada se conserva al navegar, recargar o reabrir y se descarta al cerrar sesión, vencer o cambiar de cuenta. Quitar todos los deportes deja la búsqueda sin ese filtro; no restaura automáticamente los intereses. La selección es local a cada dispositivo.

Las tarjetas muestran «Buscando traslado» y/o «Con locomoción» según lo declarado por el organizador. Tener vehículo no garantiza asientos disponibles. El formulario de creación muestra «Traslado» antes de «Recorrido» y usa «Participantes externos» en sus textos.

## Calidad de código

- **Prettier** da el formato (`.prettierrc`) y **ESLint** revisa el código (`eslint.config.mjs`).
- **Husky** ejecuta ambos sobre los archivos de cada commit (`lint-staged`). Si ESLint encuentra un error, el commit se cancela.
- `tsconfig.json` extiende `tsconfig.base.json` (modo estricto).

```bash
npm run lint           # revisar todo el repositorio
npm run lint:fix       # corregir lo que se pueda automáticamente
npm run format         # formatear todo
npm run format:check   # verificar el formato sin modificar
```

## Integración continua

GitHub Actions (`.github/workflows/ci.yml`) se ejecuta en cada pull request y push a `develop` o `main`: lint y formato siempre; compilación y pruebas en cuanto existan los scripts `build` y `test`.

## Forma de trabajo

La misma en los tres repositorios: ramas `develop` y `main`, cada tarea en una rama `feature/...` o `fix/...` que entra a `develop` por pull request revisado por otro integrante y con el CI en verde, y cada entrega etiquetada con su versión (`v0.1.0`, ...).
