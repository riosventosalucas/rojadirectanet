# Roja Directa NET · Frontend

[Frontend](https://github.com/riosventosalucas/rojadirectanet) · [API](https://github.com/riosventosalucas/rojadirectanetapi)

Aplicación para un grupo de fútbol. El frontend React se comunica con una API Express independiente mediante rutas relativas bajo `/api`. La base SQLite vive en el servidor. Usá Node 22.23 o posterior compatible con node:sqlite.

## GitHub Pages

[Aplicación](https://rojadirectanet.github.io/) · [Estado de la API](https://api-rojadirectanet.mteam.com.ar/api/health)

El frontend compilado para Pages usa la URL pública de `.env.pages`. El modo local usa el proxy de Vite. Configurá una vez el remoto de publicación con `git remote add site git@github.com:rojadirectanet/rojadirectanet.github.io.git`. Para actualizar la publicación desde la carpeta del frontend, ejecutá `npm ci` y `npm run deploy:pages`. El script publica únicamente los archivos de `dist` en la rama `main` del repositorio de la organización. La fuente de Pages es esa rama, carpeta raíz.

La API debe permitir los orígenes `https://rojadirectanet.github.io` y `https://riosventosalucas.github.io` y las solicitudes OPTIONS. La sesión de Pages se conserva en la pestaña hasta cerrarla, salir o alcanzar el vencimiento del servidor. No se usan cookies de terceros. Con el backend instalado en la carpeta hermana `../backend`, `npm run test:pages` prueba el compilado con una API temporal. El test no escribe datos en producción.

## Inicio local

Cloná ambos repositorios en carpetas hermanas para ejecutar también las pruebas de integración.

```sh
git clone https://github.com/riosventosalucas/rojadirectanet.git frontend
git clone https://github.com/riosventosalucas/rojadirectanetapi.git backend
```

En una terminal desde la carpeta que contiene ambos proyectos

```sh
cd backend
npm ci
npm start
```

En otra terminal

```sh
cd frontend
npm ci
npm run dev
```

Abrí [la aplicación](http://localhost:5173). Vite reenvía las llamadas a la API local en el puerto 3100.

## Configurar el grupo

1. Elegí **Ingresar → Configurar primer administrador**. Copiá el código privado de `backend/setup.secret`, ingresá correo y contraseña. En el paso siguiente, completá nombre y apellido. El código se elimina al crear el primer administrador.
2. Antes de cargar partidos reales, usá **Mi cuenta → Borrar datos de ejemplo y reiniciar grupo**. Esto elimina todos los equipos, competencias y partidos, incluidos los que hayas agregado. Conserva las cuentas reales sin equipo asignado. La opción solo existe mientras el grupo tiene datos de ejemplo.
3. En **Equipos** agregá equipos y jugadores. También podés crear usuarios desde **Mi cuenta** y otorgarles rol de administrador. Los jugadores no pertenecen a un equipo fijo.
4. En **Competencias** agregá ligas o torneos y elegí sus equipos. Programá los cruces manualmente en **Nuevo partido**, con jornada o fase opcional. La clasificación suma 3 puntos por victoria, 1 por empate y desempata por diferencia de gol. No se generan llaves automáticas.
5. Compartí el enlace del partido. En **Confirmar asistencia** se ingresa el correo registrado y se elige ir o cancelar. Podés probar con `p8@example.com` en el partido inicial. La cuota se calcula en pesos argentinos con hasta dos decimales. El grupo se actualiza cada 15 segundos.
6. En el detalle del partido revisá los presentes antes de cargar el resultado. Los goles y pases de gol individuales son opcionales. Las presencias cuentan partidos finalizados.

## Equipos por partido

Creá un partido sin plantel previo. Los nombres predeterminados son **Equipo 1** y **Equipo 2**. Podés personalizarlos al crear el partido o después en **Ver detalle → Armar equipos**. Cada jugador confirma asistencia y el administrador elige 1, 2 o – (sin asignar). Cuando alguien se baja, se libera su lugar y se borra su asignación para ese partido. Las estadísticas siguen vinculadas al jugador. No se deducen las alineaciones anteriores a partir de los equipos de los perfiles.

Los partidos simultáneos tienen cupos, listas, costos, equipos y resultados independientes. Para que el resultado cuente en la tabla de una competencia, seleccioná en **Armar equipos** los dos equipos registrados que disputan ese encuentro.

## Perfiles y permisos

En **Mi cuenta → Editar mi perfil** cada integrante puede actualizar nombre y apellido. En **Cambiar contraseña** debe ingresar su clave actual. El cambio cierra sus otras sesiones.

En **Mi cuenta → Usuarios y roles** los administradores pueden buscar por nombre o por el identificador corto del perfil, cambiar el rol, deshabilitar o reactivar una cuenta y establecer una contraseña temporal. El titular debe cambiarla al ingresar. Comunicá la clave temporal en privado. Los correos quedan fuera del listado. Una cuenta pendiente completa su nombre al ingresar.

Los cambios de rol cierran las sesiones afectadas. Una cuenta deshabilitada no puede iniciar sesión ni responder por correo. Sus estadísticas y asistencias históricas se conservan. Ningún administrador puede deshabilitarse ni quitarse el rol a sí mismo.

La API crea automáticamente la tabla `account_flags` al iniciar. Los cambios se envían con PUT a `/api/profile`, `/api/password` y `/api/users/:pid`. El frontend muestra las herramientas de edición cuando el servidor anuncia la función en `/api/state`.

## Acceso y datos

El tablero, los nombres y las estadísticas son públicos. La asistencia por correo permite responder por otra persona si se conoce su dirección. No se envían correos ni se comprueba la titularidad del email. El registro está abierto. Las cuentas reciben sesiones de siete días mediante cookies HttpOnly. Los correos se conservan en la base privada de la API. El estado de la aplicación omite los correos para todos los roles. Si el administrador da de alta una cuenta, su titular completará el nombre y apellido al iniciar sesión. Con sesión iniciada, la asistencia se confirma directamente.

La API admite GET y PUT en `/api/state` para leer y guardar el estado, con revisión para evitar sobrescrituras. La escritura requiere administrador. Las rutas POST son `/api/auth`, `/api/logout`, `/api/attendance`, `/api/profile` y `/api/reset`. Los datos se guardan en `backend/grupo.sqlite`. Podés definir DATA_DIR con una ruta persistente existente para la base y el código inicial. Mantené ambos archivos privados. Usá una sola instancia de la API y hacé copias de la base con el proceso detenido.

## Notificaciones de partidos

Tocá la campana, elegí **Activar notificaciones** y aceptá el permiso. La preferencia se aplica a ese navegador y dispositivo y se conserva al cerrar sesión. Para cancelar, volvé a la campana y elegí **Desactivar notificaciones**. En iPhone abrí la app desde la pantalla de inicio. Usá HTTPS o localhost para las pruebas.

La API genera y conserva las claves VAPID y las suscripciones en SQLite. Conservá la base al actualizar. Podés configurar VAPID_SUBJECT con la URL HTTPS pública del sitio. El envío requiere acceso saliente a los servicios Web Push. GET `/api/push/key` devuelve la clave pública y POST `/api/push` registra o elimina una suscripción. Cada nuevo partido programado genera un aviso que abre su detalle. Editar, cargar resultados y confirmar asistencia no generan avisos.

## Instalación y publicación

En frontend ejecutá `npm run build`. Para probar el compilado local, ejecutá `npm run preview`. El service worker solo se activa en el compilado. Hace falta conexión con la API para cargar y modificar datos.

Publicá únicamente el contenido de `frontend/dist` en un servidor HTTPS. En la misma máquina, ejecutá la API con NODE_ENV=production y reenviá las rutas /api/* al puerto local 3100 sin quitar el prefijo. Ejemplo de configuración para Caddy, reemplazando dominio y ruta

```
futbol.example.com {
    handle /api/* {
        reverse_proxy 127.0.0.1:3100
    }
    handle {
        root * /srv/roja/frontend/dist
        file_server
    }
}
```

Desde la URL HTTPS del grupo, en Android abrí el menú de Chrome y elegí instalar o agregar a la pantalla principal. En iOS usá Safari → Compartir → Agregar a inicio.

## Pruebas

Con las dependencias de ambos proyectos instaladas, desde frontend ejecutá `npx playwright install chromium` y `npm test`. La prueba abre dos sesiones y una base temporal independiente. Las fotos de ejemplo provienen de [Random User](https://randomuser.me/). La ilustración del estadio se genera con `node stadium.mjs`.
