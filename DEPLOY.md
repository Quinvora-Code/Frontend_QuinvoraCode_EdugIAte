# Despliegue del portal en Render

El frontend se publica como **Static Site**: `ng build` genera archivos estaticos en
`dist/iecmcr_frontend/browser` y Render los sirve desde su CDN. No hay servidor Node ni tiempos de
arranque, y el plan estatico es gratuito.

## 1. Crear el Static Site

En el panel de Render: **New > Static Site**.

| Campo | Valor |
|---|---|
| Repository | `Quinvora-Code/Frontend_QuinvoraCode_I.E.CarlosManuelCoxRosse` |
| Branch | `main` |
| Build Command | `npm ci && npm run build:render` |
| Publish Directory | `dist/iecmcr_frontend/browser` |

## 2. Variable de entorno

| Variable | Valor |
|---|---|
| `API_URL` | `https://iecmcr.onrender.com/api` |

`npm run build:render` ejecuta `scripts/apply-api-url.mjs`, que escribe ese valor en
`src/environments/environment.prod.ts` antes de compilar. Asi la URL del API vive en Render y no en el
repositorio; si el API cambia de dominio basta con editar la variable y volver a desplegar.

**El build falla si `API_URL` no esta definida.** Es intencional: sin esa variable el portal se
compila apuntando a `/api` del propio dominio, la regla de rewrite responde `index.html` a cada
peticion y el login falla con un error confuso en consola. Si algun dia el API se sirve bajo el mismo
dominio que el portal, hay que pedirlo de forma explicita con `API_URL=same-origin`.

## 3. Redireccion para rutas del router

Angular maneja las rutas en el navegador, asi que el servidor debe devolver `index.html` en cualquier
ruta. En **Settings > Redirects/Rewrites** agregar:

| Source | Destination | Action |
|---|---|---|
| `/*` | `/index.html` | Rewrite |

Sin esta regla, recargar en `/admin/alumnos` devuelve 404.

## 4. Enlazar con el API

En el servicio del API hay que poner `CORS_ORIGINS` con la URL exacta de este sitio
(`https://<sitio>.onrender.com`, sin barra final). Si no coincide, el navegador bloquea las peticiones
y el portal se queda en la pantalla de login.

## 5. Despliegue con blueprint (alternativa)

`render.yaml` define el sitio con su build, su carpeta de publicacion, la regla de rewrite y las
cabeceras de seguridad. Con **New > Blueprint** apuntando a este repositorio, Render lo crea y pide el
valor de `API_URL`.
