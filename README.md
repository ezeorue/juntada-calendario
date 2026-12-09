# Juntada · calendario colaborativo

Calendario compartido para grupos chicos: eventos con lugar y horario, disponibilidad de cada
integrante y actualizaciones en tiempo real. Acceso privado con **nombre de usuario + contraseña**
y un **código general de invitación** validado únicamente en el backend.

> Aplicación React + Vite + Tailwind + Supabase, lista para publicarse en GitHub Pages.

---

## 1. Funcionalidades

### Acceso y usuarios
- Código general de invitación definido una sola vez por el propietario y validado en una **Edge
  Function**; el código nunca se compara ni se guarda en el cliente.
- Registro con **nombre de usuario único**, contraseña y color personal. Sin emails reales: Supabase
  Auth recibe un identificador técnico derivado del username.
- Inicio de sesión persistente, cierre de sesión y recuperación automática de la sesión.
- Perfil con color identificatorio editable; el color se refleja en eventos y disponibilidades.
- Lista de todos los integrantes del grupo con cantidad de días libres y estado de hoy.
- Solo el creador puede editar o eliminar sus eventos. Todos pueden leer todo.

### Calendario
- Vista mensual con navegación anterior/siguiente, botón **Hoy** y resaltado del día actual.
- Día seleccionado con detalle lateral en escritorio y hoja inferior en mobile.
- Varios eventos por día, ordenados por hora; se muestra el creador de cada uno.
- Modo **Disponibilidad**: permite marcar/desmarcar varios días seguidos, con guardado inmediato.
- Cada día se puede marcar por franja: **mediodía** y/o **noche**, de forma independiente.
- Comentario corto opcional por día (máx. 100 caracteres), con guardado automático; se muestra en el
  detalle del día.
- Cada día muestra los avatares (colores) de quienes están disponibles.
- Aviso de **buen día para armar un plan**: cuando el 60% del grupo (mínimo 2) está libre y el día
  todavía no tiene eventos, aparece un destello en la celda y una tarjeta con los próximos días
  sugeridos.
- Estadísticas del mes: eventos, días con al menos una persona libre y días libres propios.
- Leyenda visual que distingue eventos de disponibilidades.

### Eventos
- Campos: título, descripción opcional, fecha, hora de inicio, hora de fin opcional, lugar,
  creador y fecha de creación.
- CRUD completo con validación en cliente, restricciones en base de datos y RLS.
- Modal de creación/edición con foco automático, cierre con `Esc`, bloqueo de scroll y
  confirmación inline antes de eliminar.
- **Asistencia**: cada persona marca o desmarca “Asisto” con un switch; se ven los avatares de
  quienes confirmaron y el cambio llega en vivo a todos. Quien crea el evento queda como asistente
  automáticamente (trigger en la base) y puede desmarcarse si quiere.

### Tiempo real
- Suscripciones a `profiles`, `events`, `availabilities` y `event_attendees` con limpieza al
  desmontar.
- Actualizaciones optimistas en disponibilidad, asistencia y color, con rollback si el servidor falla.
- Indicador de estado: **En vivo**, **Conectando…** o **Sin tiempo real**.

### Interfaz
- Paleta pastel con acentos vibrantes, tipografía Plus Jakarta Sans / Instrument Serif, bordes
  redondeados, sombras suaves y microanimaciones.
- Íconos Lucide, skeletons de carga, toasts, alertas y estados vacíos.
- Totalmente responsive: sidebar fija en escritorio, drawer en tablet/mobile y detalle del día como
  bottom sheet.

---

## 2. Stack

| Capa | Tecnología |
| --- | --- |
| UI | React 19, Vite 7, Tailwind CSS 4, Lucide React |
| Estado | Context API (`AuthContext`, `CalendarContext`, `ToastContext`) |
| Datos | Supabase Postgres + PostgREST + Realtime |
| Auth | Supabase Auth (email/password sintético) |
| Backend privado | Supabase Edge Function `invite` (Deno) |
| Deploy | GitHub Pages (rama `gh-pages`) |
| Tests | `node:test` para utilidades puras |

---

## 3. Estructura del proyecto

```
calendario-colaborativo/
├─ .github/workflows/deploy.yml      # build + deploy a GitHub Pages
├─ public/favicon.svg
├─ scripts/create-404.mjs            # copia index.html → 404.html (fallback SPA)
├─ src/
│  ├─ components/
│  │  ├─ auth/                       # InviteGate, LoginForm, RegisterForm
│  │  ├─ calendar/                   # toolbar, aviso de plan, grilla mensual, celda, stats
│  │  ├─ day/                        # panel de detalle del día
│  │  ├─ events/                     # modal, formulario y tarjeta de evento (con asistencia)
│  │  ├─ layout/                     # sidebar y badge de tiempo real
│  │  └─ ui/                         # botones, campos, modal, avatar, toasts, etc.
│  ├─ contexts/                      # Auth, Calendar (datos + realtime), Toast
│  ├─ hooks/                         # media query, escape, scroll lock
│  ├─ pages/                         # Login, Dashboard, Setup, error de conexión
│  ├─ services/                      # Supabase, auth, perfiles, eventos, asistencia, disponibilidad
│  ├─ styles/index.css               # design system Tailwind v4
│  ├─ utils/                         # fechas, validación, colores, disponibilidad, auth
│  ├─ App.jsx
│  └─ main.jsx
├─ supabase/
│  ├─ functions/invite/index.ts      # validación server-side del código
│  ├─ migrations/
│  │  ├─ 20261207120000_init_calendar.sql
│  │  ├─ 20261207120100_enable_realtime.sql
│  │  ├─ 20261207130000_availability_slots.sql
│  │  ├─ 20261209120000_event_attendees.sql
│  │  └─ 20261209130000_event_creator_attends.sql
│  └─ config.toml
├─ tests/                            # fechas, validación, disponibilidad y auth
├─ .env.example
├─ index.html
├─ package.json
└─ vite.config.js
```

Separación de responsabilidades: los componentes no hablan con Supabase directamente; lo hacen a
través de `src/services/*`, y el estado compartido vive en los contexts.

---

## 4. Variables de entorno

Creá `.env.local` a partir de `.env.example`:

```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_PUBLISHABLE_KEY
VITE_AUTH_EMAIL_DOMAIN=juntada.invalid
# VITE_BASE_PATH=/nombre-del-repo/
```

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Sí | URL del proyecto Supabase. |
| `VITE_SUPABASE_ANON_KEY` | Sí | Publishable key (o anon key). **Nunca** la `service_role`. |
| `VITE_AUTH_EMAIL_DOMAIN` | No | Dominio de los emails técnicos de Auth. Default `juntada.invalid`. |
| `VITE_BASE_PATH` | No | Ruta base del build. En Pages: `/nombre-del-repo/`. |

> `VITE_AUTH_EMAIL_DOMAIN` **no se puede cambiar** una vez que hay usuarios: el identificador de
> login se deriva del username + dominio. Si cambia, las cuentas existentes dejan de poder entrar.

El prefijo `VITE_` significa que esos valores son públicos en el bundle. Por eso aquí solo hay una
clave publicable: toda la autorización real vive en RLS y en la Edge Function.

---

## 5. Puesta en marcha local

Requisitos: Node.js ≥ 20.19 (probado con 24.22) y npm.

```bash
cd calendario-colaborativo
npm install
cp .env.example .env.local   # completar credenciales
npm run dev
```

Scripts disponibles:

```bash
npm run dev       # servidor de desarrollo
npm run build     # build de producción + 404.html
npm run preview   # previsualizar el build
npm test          # tests de utilidades (node:test)
```

---

## 6. Configuración de Supabase

### 6.1 Crear el proyecto

1. Crear un proyecto en [supabase.com](https://supabase.com).
2. Copiar **Project URL** y **Publishable key** desde *Project Settings → API* a `.env.local`.
3. En *Authentication → Sign In / Providers → Email*:
   - Email provider: **habilitado**.
   - **Confirm email: desactivado** (la app no usa emails reales).
   - *Allow new users to sign up*: **desactivado**. Las cuentas solo las crea la Edge Function
     `invite` con `service_role`, después de validar el código.
   - Largo mínimo de contraseña: 8 (la app exige 8).
4. Opcional: desactivar *Secure email change* y notificaciones por email.

> ⚠️ **"Confirm email" tiene que quedar desactivado.** Si está activo, Supabase intenta enviar
> un correo de confirmación y su validador de emails rechaza los dominios de prueba
> (`*.invalid`, `*.test`, `*.example`, `*.local`, `example.com`, etc.) con el error
> `Email address "u.<hash>@juntada.invalid" is invalid`. Con la confirmación desactivada no se
> envía ningún correo, así que ese identificador técnico es aceptado. Ver §12.

### 6.2 Aplicar las migraciones

**Opción A — Supabase CLI (recomendada)**

```bash
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

**Opción B — SQL Editor**

Ejecutar en orden el contenido de:

1. `supabase/migrations/20261207120000_init_calendar.sql`
2. `supabase/migrations/20261207120100_enable_realtime.sql`
3. `supabase/migrations/20261207130000_availability_slots.sql`
4. `supabase/migrations/20261209120000_event_attendees.sql`
5. `supabase/migrations/20261209130000_event_creator_attends.sql`

La primera migración crea tablas, funciones, triggers, políticas RLS, grants e índices. La segunda
publica `profiles`, `events` y `availabilities` en `supabase_realtime` y activa `REPLICA IDENTITY
FULL`. La tercera agrega las franjas (`available_lunch`, `available_dinner`) y el comentario
(`note`) a `availabilities`. La cuarta crea `event_attendees` (asistencias) y la suma a Realtime.
La quinta agrega el trigger que marca al creador del evento como asistente y rellena los eventos
existentes.

> Si ya tenías aplicadas las primeras, `supabase db push` solo ejecutará las que falten. Las filas
> de disponibilidad existentes se convierten a **mediodía y noche** para no perder información.

### 6.3 Modelo de datos

**`public.profiles`** — 1:1 con `auth.users`

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `uuid` PK | FK a `auth.users(id)` `on delete cascade`. |
| `username` | `citext` único | 3–24 chars, inmutable. |
| `color` | `text` | `#RRGGBB`, editable por su dueño. |
| `created_at` | `timestamptz` | Inmutable. |

**`public.events`**

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `uuid` PK | `gen_random_uuid()`. |
| `title` | `text` | 1–120 chars. |
| `description` | `text` | Hasta 2000 chars, opcional. |
| `event_date` | `date` | Índice junto a `start_time`. |
| `start_time` | `time` | Obligatorio. |
| `end_time` | `time` | Opcional; debe ser posterior a `start_time`. |
| `location` | `text` | 1–160 chars. |
| `user_id` | `uuid` | FK a `profiles`, default `auth.uid()`. |
| `created_at` | `timestamptz` | Default `now()`. |

**`public.availabilities`**

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `user_id` | `uuid` | FK a `profiles`. |
| `available_date` | `date` | |
| `available_lunch` | `boolean` | Disponible al mediodía. Default `false`. |
| `available_dinner` | `boolean` | Disponible a la noche. Default `false`. |
| `note` | `text` | Comentario opcional, 1–100 caracteres. |
| `created_at` | `timestamptz` | |
| — | — | Única `(user_id, available_date)`; `check` de al menos una franja y de longitud del comentario. |

**`public.event_attendees`** — confirmaciones de asistencia

| Columna | Tipo | Notas |
| --- | --- | --- |
| `event_id` | `uuid` | FK a `events` `on delete cascade`. |
| `user_id` | `uuid` | FK a `profiles` `on delete cascade`. |
| `created_at` | `timestamptz` | Default `now()`. |
| — | — | PK compuesta `(event_id, user_id)`: una sola confirmación por persona y evento. |

La fila existe solo cuando alguien confirma, así que el switch agrega o borra la fila. El trigger
`events_creator_attends` inserta al creador en cuanto se crea el evento (y la migración rellenó los
eventos anteriores); después puede desmarcarse como cualquiera.

**Tablas privadas** (sin políticas RLS, inaccesibles para `anon`/`authenticated`):
`app_settings` (código de invitación como `salt:sha256`) e `invite_attempts` (rate limit).

### 6.4 Row Level Security

| Tabla | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- |
| `profiles` | Todo usuario autenticado | Trigger de Auth | Solo la fila propia y **solo `color`** | No |
| `events` | Todo usuario autenticado | `user_id = auth.uid()` | Solo filas propias | Solo filas propias |
| `availabilities` | Todo usuario autenticado | `user_id = auth.uid()` | Solo filas propias | Solo filas propias |
| `event_attendees` | Todo usuario autenticado | `user_id = auth.uid()` | No | Solo filas propias |
| `app_settings` | Nadie (salvo service_role) | — | — | — |
| `invite_attempts` | Nadie (salvo service_role) | — | — | — |

Además:
- `username`, `id` y `created_at` de `profiles` son inmutables por trigger.
- A `authenticated` solo se le concede `update (color)` sobre `profiles`.
- El trigger `handle_new_user` crea el perfil a partir de los metadatos del signup y garantiza la
  unicidad del username (case-insensitive vía `citext`).
- La función `is_username_available(text)` está expuesta a `anon` para el chequeo previo del
  formulario; el trigger sigue siendo la fuente de verdad.

### 6.5 Edge Function `invite`

La función usa `SUPABASE_SERVICE_ROLE_KEY` (inyectada por Supabase en el runtime, nunca en el
frontend) y acepta tres acciones:

| Acción | Body | Respuesta |
| --- | --- | --- |
| `status` | `{ "action": "status" }` | `{ configured: boolean }` |
| `verify` | `{ "action": "verify", "code": "..." }` | `200 { valid: true }` o `401` |
| `setup` | `{ "action": "setup", "code": "..." }` | `201 { ok: true }`; requiere header `x-setup-secret` |

Seguridad implementada:
- Código guardado como `salt:sha256`, con salt aleatorio; comparación en tiempo constante.
- `setup` protegido por `INVITE_SETUP_SECRET` (mínimo 16 caracteres) y permitido **una sola vez**.
- Rate limit: 8 intentos fallidos por IP (hash con salt) cada 15 minutos; un acierto limpia los
  fallos previos.
- CORS configurable con `ALLOWED_ORIGIN`.

**Deploy**

```bash
npx supabase secrets set \
  INVITE_SETUP_SECRET="<secreto-largo-aleatorio>" \
  INVITE_TOKEN_SECRET="<otro-secreto-largo-aleatorio>" \
  ALLOWED_ORIGIN="https://<usuario>.github.io" \
  RATE_LIMIT_SALT="<otro-secreto-aleatorio>"

npx supabase functions deploy invite --no-verify-jwt
```

> `supabase/config.toml` ya declara `verify_jwt = false` para esta función porque el código de
> invitación se valida antes de iniciar sesión. La función no confía en el cliente: usa service role
> y sus propias tablas privadas.

**Aplicar la configuración de Auth**

`supabase/config.toml` también declara el registro público desactivado y la URL de Pages. Para
sincronizarlo con el proyecto remoto:

```bash
npx supabase config push --remote=<PROJECT_REF>
```

Si preferís hacerlo desde el dashboard, alcanza con desactivar *Allow new users to sign up* en
*Authentication → Sign In / Providers*. Sin esa opción, la única forma de crear cuentas es la
acción `register` de la Edge Function, que exige el código de invitación.

**Definir el código general (una vez)**

```bash
curl -X POST "https://<PROJECT_REF>.supabase.co/functions/v1/invite" \
  -H "Content-Type: application/json" \
  -H "x-setup-secret: <INVITE_SETUP_SECRET>" \
  -d '{"action":"setup","code":"JUNTADA-2026"}'
```

Verificar el estado:

```bash
curl -X POST "https://<PROJECT_REF>.supabase.co/functions/v1/invite" \
  -H "Content-Type: application/json" \
  -d '{"action":"status"}'
```

Si necesitás **cambiar** el código, borrá la fila desde el SQL Editor y volvé a ejecutar `setup`:

```sql
delete from public.app_settings where key = 'invite_code';
delete from public.invite_attempts;
```

### 6.6 Realtime

La migración ya agrega `profiles`, `events`, `availabilities` y `event_attendees` a la publicación
`supabase_realtime`, con `REPLICA IDENTITY FULL` para recibir también los `DELETE`. Verificá en
*Database → Replication* que las cuatro tablas figuren en la publicación.

La app se suscribe a las cuatro tablas y elimina el canal en el cleanup del `useEffect`. Las
políticas SELECT de RLS también se aplican a Realtime: todos los usuarios autenticados pueden recibir
los cambios.

---

## 7. Publicación en GitHub Pages

El sitio está publicado en **GitHub Pages** desde la rama **`gh-pages`**:

**https://ezeorue.github.io/juntada-calendario/**

La app no usa router por URL: todo ocurre en `/`. Igual, `dist/404.html` es la red de seguridad de
Pages, y el proyecto de Supabase ya tiene `site_url` y la URL de Pages en *Redirect URLs*.

### 7.1 Publicación actual (rama `gh-pages`)

No requiere permisos especiales del token y es lo que está activo hoy:

```bash
# 1. build con la ruta base del repositorio
VITE_BASE_PATH=/juntada-calendario/ npm run build

# 2. publicar dist/ en la rama gh-pages
cd dist
touch .nojekyll                       # evita que Pages filtre archivos _*
git init -b gh-pages
git add -A
git commit -m "deploy: $(date +%F)"
git push -f origin gh-pages
```

En *Settings → Pages* la fuente queda en **Deploy from a branch → `gh-pages` → `/ (root)`**.

> Actualizar el sitio es manual: repetir los pasos después de cada cambio que quieras publicar.

### 7.2 Automatizar con GitHub Actions (opcional)

El workflow `.github/workflows/deploy.yml` compila, testea y publica en cada push a `main`. Para
usarlo hace falta que el token de `gh` tenga el scope **`workflow`**:

```bash
gh auth refresh -h github.com -s workflow
gh auth status        # debe listar 'workflow'
```

Después:

1. Quitar `.github/` de `.git/info/exclude` y pushear el workflow.
2. En *Settings → Pages → Source*: **GitHub Actions**.
3. En *Settings → Secrets and variables → Actions*:
   - **Secrets**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable/anon; nunca
     `service_role`).
   - **Variables**: `VITE_AUTH_EMAIL_DOMAIN` (opcional; default `juntada.invalid`).
4. Push a `main`. El workflow calcula `VITE_BASE_PATH` como `/<nombre-del-repo>/`.

### 7.3 Ruta base

- Repositorio de proyecto (`usuario.github.io/mi-repo`) → base `/mi-repo/`. El workflow ya lo hace.
- Repositorio raíz (`usuario.github.io`) o dominio propio → base `/`. Ajustá el env del workflow:

```yaml
VITE_BASE_PATH: /
```

- Desarrollo local → podés omitir `VITE_BASE_PATH` (queda `/`).

### 7.4 Fallback de SPA

`npm run build` copia `dist/index.html` a `dist/404.html`. GitHub Pages sirve ese archivo en rutas
desconocidas, por lo que recargar una URL interna no rompe la app. Como la app no usa router por
URL, esto es una red de seguridad.

---

## 8. Tests y verificación

```bash
npm test
```

Cubre 31 casos: matriz mensual (incluido año bisiesto y cambio de año), parseo/normalización de
fechas y horas, agrupación y orden de eventos, validación de username/contraseña/eventos/código,
franjas de disponibilidad y comentario (incluido el límite de 100), sugerencia de plan, colores, y
derivación determinista del email técnico.

Verificación realizada en este entorno:
- `npm test` → 31/31.
- `npm run build` → build de producción correcto, con `dist/404.html`.
- Prueba end-to-end contra el proyecto Supabase real (`cfbbitryworsddbqwezt`): código de invitación,
  alta de cuenta, dashboard, disponibilidad con franjas y comentario, CRUD de eventos, asistencia y
  cambio de color.
- Asistencia probada de punta a punta: el switch cambia, se refleja en la lista de asistentes y
  persiste tras recargar; el aviso de plan aparece en el mes y en el detalle del día.
- Quien crea un evento aparece como asistente sin tocar nada (verificado también tras recargar).
- Publicación verificada en `https://ezeorue.github.io/juntada-calendario/`.

> Para el desarrollo local, la Edge Function `invite` acepta orígenes `localhost`/`127.0.0.1` en
> CORS, así que `npm run dev` funciona sin tocar `ALLOWED_ORIGIN`.

---

## 9. Seguridad · resumen

- `service_role` solo existe en el runtime de la Edge Function; el bundle público únicamente tiene
  la publishable key.
- El registro público de Supabase está desactivado: las cuentas las crea la Edge Function
  `register` con `service_role` y solo con una invitación válida.
- El código de invitación se valida y almacena hasheado en el servidor; el cliente solo guarda un
  token firmado de 30 minutos (`sessionStorage`), nunca el código.
- RLS habilitado en todas las tablas expuestas; escrituras limitadas al dueño de la fila.
- Grants mínimos: lectura de perfiles y `update (color)` únicamente.
- Username case-insensitive y único; campos identitarios inmutables.
- Contraseñas gestionadas por Supabase Auth (hash con bcrypt); la app nunca las persiste ni las
  registra.
- Validación en cliente y restricciones `CHECK`/FK/UNIQUE en base de datos.
- Comparación del código en tiempo constante y rate limit por IP.
- Emails técnicos irreversibles (`sha256` del username) en el dominio reservado `.invalid`.

---

## 10. Prueba del flujo completo (smoke test)

1. Abrir la app: debe pedir el **código de invitación**.
2. Ingresar el código definido con `setup` → pasa al formulario de acceso.
3. **Crear cuenta** con username, contraseña y color.
4. Verificar que el dashboard muestra el usuario en la sidebar.
5. Crear un evento con fecha de hoy, hora, lugar y descripción.
6. Abrir el detalle del día, editar el evento y luego eliminarlo.
7. Activar **Disponibilidad** y marcar varios días; recargar y comprobar persistencia.
8. Abrir el detalle de un día disponible, apagar **Noche**, escribir un comentario y verificar que
   ambos cambios persisten al recargar.
8. Cambiar el color propio y verificar que se actualiza en la sidebar y en los eventos propios.
9. Abrir la app en dos navegadores/ventanas con usuarios distintos:
   - crear un evento en una → aparece en la otra sin recargar;
   - marcar disponibilidad (y una franja) en una → se refleja en la otra;
   - cambiar color en una → se refleja en la otra.
10. Probar en mobile (≤ 640 px): drawer, grilla compacta y detalle del día como sheet.

---

## 11. Limitaciones conocidas

- **Recuperación de contraseña:** al no usar emails reales no hay “olvidé mi contraseña”. El
  propietario debe recrear la cuenta o definir una contraseña nueva con la Admin API/service role.
- **Un único código general:** no hay invitaciones individuales, expiración ni revocación por
  usuario. Cambiarlo requiere borrar la fila de `app_settings` y volver a ejecutar `setup`.
- **Sin emails ni notificaciones:** no se envían recordatorios ni confirmaciones.
- **Eventos de un solo día:** no hay eventos multi-día ni recurrentes.
- **Vista mensual solamente:** no hay vista semanal/diaria ni arrastrar y soltar.
- **Username inmutable y sin borrado de cuenta desde la UI.**
- **Sin paginación:** se cargan todos los eventos y disponibilidades. Es adecuado para grupos chicos;
  para volúmenes grandes conviene filtrar por rango de fechas.
- **Bundle inicial** de ~557 kB repartido en tres chunks (el mayor es Supabase, ~229 kB).
- **Zona horaria:** fechas y horas se guardan como `date`/`time` sin zona horaria; el grupo debe
  compartir la misma zona horaria.
- **Dependencia de Google Fonts:** la carga es no bloqueante y hay fallback del sistema, pero sin
  internet se pierden las tipografías personalizadas.

---

## 12. Problemas frecuentes

| Síntoma | Causa / solución |
| --- | --- |
| “La confirmación de email está activada…” | Desactivar *Confirm email* en Auth → Providers → Email. |
| `Email address "u.<hash>@juntada.invalid" is invalid` | *Confirm email* está activo: Supabase intenta enviar el correo y rechaza los dominios `.invalid`/`.test`/`.example`. Desactivarlo (no se envía ningún mail). Si necesitás flujos con email reales, cambiá `VITE_AUTH_EMAIL_DOMAIN` por un dominio propio con MX **antes** de crear usuarios. |
| “Ese nombre de usuario ya está en uso” al registrarse | El username es único (case-insensitive). Elegir otro. |
| “El código de invitación todavía no fue configurado” | Ejecutar `setup` en la Edge Function (§6.5). |
| `409` al ejecutar `setup` | El código ya fue definido. Borrar la fila de `app_settings` para redefinirlo. |
| `401` al ejecutar `setup` | `x-setup-secret` no coincide con `INVITE_SETUP_SECRET`. |
| La función responde `503` | Faltan secrets (`INVITE_SETUP_SECRET`) o las credenciales del runtime. |
| “Sin tiempo real” | Verificar publicación Realtime, `REPLICA IDENTITY FULL` y políticas SELECT. |
| Errores `401`/`403` en PostgREST | Revisar RLS, grants y que la sesión esté activa. |
| 404 al recargar en Pages | Publicar con GitHub Actions y confirmar que `dist/404.html` existe. |
| Login deja de funcionar tras cambiar el dominio | Restaurar `VITE_AUTH_EMAIL_DOMAIN` al valor original. |
| Assets 404 en Pages | `VITE_BASE_PATH` debe coincidir con la ruta del repo (`/repo/`). |

---

## 13. Autoría y uso

Proyecto privado para uso de un grupo. Las credenciales de Supabase y los secrets de despliegue no
se incluyen en el repositorio.
