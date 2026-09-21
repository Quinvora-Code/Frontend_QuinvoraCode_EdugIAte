# Portal Academico · I.E. Carlos Manuel Cox Rose (frontend)

Aplicacion Angular que consume el API `iecmcr`. Un solo portal para alumnos, docentes, secretaria y
direccion: el menu y las acciones disponibles se arman con los permisos que devuelve el login.

- Angular 22 standalone + signals, deteccion de cambios zoneless
- Tailwind CSS 4 con tokens propios
- SSR en modo cliente (Express sirve la shell, el navegador renderiza)

## Puesta en marcha

Con el API corriendo en `http://localhost:8080/api`:

```bash
npm install && npm start
```

La aplicacion queda en `http://localhost:4200`.

Si el API corre en otra direccion, ajuste `apiUrl` en [`src/environments/environment.ts`](src/environments/environment.ts).
La build de produccion usa `environment.prod.ts`, que apunta a `/api` en el mismo origen.

### Usuarios de demostracion

| Usuario        | Rol        |
|----------------|------------|
| `director`     | Director   |
| `secretaria`   | Secretaria |
| `docente1..4`  | Docente    |
| `alumno1..50`  | Estudiante |

Todos con la contrasenia configurada en el backend (`Cmcr2026$` por defecto). El director arranca con
cambio de contrasenia obligatorio.

## Estructura

```
src/app
├── core/
│   ├── api/          Un servicio por dominio del API
│   ├── auth/         Sesion con signals, servicio de login y guards
│   ├── http/         Interceptores de token, refresh y errores
│   ├── models/       Tipos que espejan los DTO del backend
│   ├── ui/           Servicio de toasts
│   └── utils/
├── layout/           Shell, sidebar dinamico y header
├── shared/
│   ├── components/   Horario semanal, adjuntos, badges, campos de persona
│   ├── directives/   Carga de imagenes protegidas por token
│   └── ui/           Icon, modal, paginador, spinner, empty state
└── features/
    ├── auth/         Login y cambio de contrasenia
    ├── dashboard/    Un panel por rol
    ├── student/      Trabajos, entregas, cuestionarios, horario, cursos, asistencias
    ├── teacher/      Trabajos, calificacion, constructor de cuestionarios, asistencia, horario
    ├── admin/        Alumnos, docentes, matriculas, promociones, salones, cursos, horarios,
    │                 anios academicos, configuracion de asistencias y reportes
    ├── direction/    Usuarios, control de accesos y auditoria
    ├── announcements/Feed del alumno y gestion para docente/administracion
    ├── notifications/
    ├── profile/
    └── errors/
```

## Como funciona la navegacion

`POST /auth/login` devuelve el usuario con la lista de modulos y sus permisos. Con eso:

- **El sidebar** se arma solo: agrupa los modulos por categoria y muestra unicamente los que tienen
  `canView`, usando el `frontendPath` y el `icon` que define el backend.
- **Las rutas** estan protegidas por `moduleGuard('CODIGO_MODULO')`; si el rol pierde el acceso, la
  ruta redirige a `/sin-acceso`.
- **Los botones de accion** se muestran segun `canCreate`, `canUpdate` y `canDelete`.

Cuando direccion cambia los accesos de un rol, el backend invalida su cache y el cambio se aplica en
la siguiente peticion, sin que el usuario tenga que volver a entrar.

## Sesion y seguridad

- El token de acceso y el de refresco se guardan en `localStorage` (con guardas para SSR).
- `authInterceptor` agrega el `Bearer` a cada llamada al API y, ante un `401`, renueva el token una
  sola vez y reintenta la peticion; si el refresco falla, cierra la sesion.
- `errorInterceptor` traduce los errores del API a toasts, salvo los de validacion, que cada
  formulario muestra en sus propios campos.
- Las imagenes protegidas (fotos y adjuntos de anuncios) se descargan con `HttpClient` mediante la
  directiva `appAuthSrc`, porque un `<img src>` no puede enviar el token.

## Scripts

| Comando          | Descripcion                                  |
|------------------|----------------------------------------------|
| `npm start`      | Servidor de desarrollo en el puerto 4200     |
| `npm run build`  | Build de produccion con SSR                  |
| `npm test`       | Pruebas unitarias                            |
