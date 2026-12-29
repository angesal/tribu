# Puesta en marcha · Tribu con La Tribu de Zurbano

De cero a Nebaí registrando el día de verdad. **Unos 45 minutos.**

Ve marcando las casillas. Si algo no sale como aquí, pára y revísalo: casi
todos los problemas vienen de un paso saltado.

---

## Antes de empezar: qué necesitas

- [ ] El **email real de Nebaí** (el que mira a diario).
- [ ] Una cuenta de **Supabase** (gratis) y otra de **Netlify** (gratis).
- [ ] 20 minutos sin interrupciones para el paso 2, que es el delicado.

---

## 1 · Crear el proyecto de Supabase (10 min)

1. [supabase.com](https://supabase.com) → **New project**.
2. Nombre: `tribu-produccion`.
3. **Region: `West EU (Ireland)`, `Central EU (Frankfurt)` o `West EU (Paris)`.**
   ⚠️ **Esto no se puede cambiar después.** Son datos de salud de menores:
   tienen que quedarse en la UE.
4. Guarda la contraseña de la base de datos en tu gestor de contraseñas.
   No la vas a necesitar para la app, pero sí el día que algo falle.
5. Espera a que termine de provisionar (1-2 min).

Luego, en **Project Settings → API**, copia y guarda:

```
Project URL   →  https://xxxxxxxx.supabase.co
anon public   →  eyJhbGciOi...
```

> La clave `anon` es **pública**: va en el navegador y no pasa nada. Lo que
> protege los datos son las políticas RLS, no esa clave. La que **nunca**
> debe salir de Supabase es la `service_role`.

---

## 2 · Aplicar el esquema (5 min)

1. Abre el **SQL Editor** → **New query**.
2. Pega el contenido completo de **`supabase/schema.sql`**.
3. Busca arriba del todo del último bloque las líneas `configura aquí` y
   cambia **solo** estas:

   ```sql
   v_admin_email text := 'elcorreodenebai@gmail.com';   -- 👈 el email REAL
   v_admin_name  text := 'Nebaí';
   v_slug        text := 'la-tribu-de-zurbano';
   v_name        text := 'La Tribu de Zurbano';
   v_tagline     text := 'Casa de crianza en Chamberí · 0-3 años';
   v_instagram   text := 'https://instagram.com/la_tribu_de_zurbano';
   ```

   Si te dejas el email de ejemplo, el script se niega a ejecutarse. Es a
   propósito.

4. **Run**. Debe terminar sin errores y avisar
   `Casa "La Tribu de Zurbano" creada`.

5. Comprueba, en una consulta nueva:

   ```sql
   select name, slug, current_school_year, plan from public.houses;
   select email, role, accepted_at from public.invites;
   select tablename, rowsecurity from pg_tables
    where schemaname = 'public' order by tablename;
   ```

   Esperas: una casa, una invitación de admin con `accepted_at` a null, y
   **`rowsecurity = true` en las nueve tablas**. Si alguna sale en `false`,
   no sigas: esa tabla estaría abierta a cualquiera.

---

## 3 · Configurar el correo (10 min, y es obligatorio)

La app no usa contraseñas: manda un enlace al email. Así que si el correo no
funciona, **nadie puede entrar**.

El servicio de email que trae Supabase está limitado a **2 correos por
hora** y es solo para pruebas. Con Nebaí y cuatro familias lo agotas el
primer día. Hay que poner un SMTP propio.

**La vía gratuita: un Gmail nuevo del negocio.**

No uses el Gmail personal de Nebaí: meterías una contraseña de su cuenta
personal en Supabase, y si ella cambia su contraseña de Google se cae el
acceso de todo el mundo. Crea uno nuevo (`latribudezurbano@gmail.com` o
parecido). Le sirve además para los contratos y para el Instagram.

1. Crea el Gmail. Activa la **verificación en dos pasos** (sin ella no
   existen las contraseñas de aplicación).
2. En la cuenta de Google → **Seguridad → Contraseñas de aplicación** →
   crea una para «Tribu». Son 16 letras. Guárdala en el gestor de
   contraseñas; no se vuelve a mostrar.
3. En Supabase: **Authentication → Emails → SMTP Settings** → *Enable
   Custom SMTP*:
   ```
   Host:     smtp.gmail.com
   Port:     587
   Username: latribudezurbano@gmail.com
   Password: la contraseña de aplicación (sin espacios)
   Sender email: latribudezurbano@gmail.com
   Sender name:  La Tribu de Zurbano
   ```
4. **Authentication → Rate Limits**: sube el límite de correos a 30/hora.

Gmail permite unos 500 correos al día: de sobra. Y como salen de los
servidores de Google, llegan a la bandeja y no a spam, que es justo lo que
no consigues enviando desde una dirección `@gmail.com` a través de un
tercero como Brevo.

> **Alternativa con dominio propio** (para cuando cobres a alguien):
> [Resend](https://resend.com) o [Brevo](https://www.brevo.com) con tu
> dominio verificado. Los correos salen de `hola@tudominio.com`, se ven
> profesionales, y dejas de depender de una contraseña de aplicación.

Y la configuración de URLs, que es donde más gente se atasca:

5. **Authentication → URL Configuration**:
   - *Site URL*: `https://tribu-zurbano.netlify.app` (la del paso 4).
   - *Redirect URLs*: añade esa misma, y también `http://localhost:5173`
     si vas a desarrollar en local.

   ⚠️ Si no haces esto, el enlace del correo redirige a `localhost` y Nebaí
   verá una página en blanco.

6. **Authentication → Providers → Email**: deja activado *Email*.

   ⚠️ **NO desactives *Enable Signup*.** Es tentador («así no se registra
   nadie»), pero rompería la app entera: con el enlace mágico, la cuenta de
   cada persona se crea la primera vez que entra, Nebaí incluida. Si cierras
   el registro, no puede entrar nadie nunca.

   Quien filtra es la base de datos, no este interruptor: el trigger
   `handle_new_user` aborta el alta de cualquier correo que no tenga
   invitación. Ese es el cerrojo, y está probado en `npm run test:rls`.

---

## 4 · Desplegar la app (10 min)

1. Sube el proyecto a un repositorio de GitHub.
2. Netlify → **Add new site → Import from Git** → elige el repo.
   El `netlify.toml` ya trae build y redirects, no toques nada.
3. **Site configuration → Environment variables**:

   ```
   VITE_BACKEND          = supabase
   VITE_SUPABASE_URL     = https://xxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY = eyJhbGciOi...
   ```

4. **Site configuration → General → Site name** → `tribu-zurbano`.
   Queda `https://tribu-zurbano.netlify.app`. Gratis y suficiente para el
   piloto: el dominio propio (~12 €/año) merece la pena el día que haya una
   segunda clienta, no antes.
5. *Deploys → Trigger deploy* (las variables solo entran en el build
   siguiente).

> `latribudezurbano.carrd.co` **no es un dominio vuestro**: es un subdominio
> gratuito de Carrd y no se puede apuntar a Netlify. Lo que sí puedes hacer,
> y queda muy bien, es **añadir un botón «Acceso familias» en el Carrd** que
> enlace a `https://tribu-zurbano.netlify.app`. Así la web pública sigue
> siendo la puerta de entrada y las familias no tienen que guardar otra
> dirección.

> Mantén **dos sitios** desde el mismo repo: `tribu-demo` con
> `VITE_BACKEND=demo` para enseñar, y `tribu-zurbano` con
> `VITE_BACKEND=supabase` para Nebaí. Nunca enseñes el real.

---

## 5 · Primer acceso de Nebaí (2 min)

1. Entra tú en `https://tribu-zurbano.netlify.app`.
2. Escribe **el email de Nebaí** y pulsa *Enviarme el enlace*.
3. **Que lo abra ella** desde su móvil. Al pulsarlo:
   - se crea su usuario,
   - el trigger ve la invitación de admin y le crea el perfil,
   - y entra directamente como madre de día.
4. Que añada la app a la pantalla de inicio: *Compartir → Añadir a pantalla
   de inicio*. A partir de ahí se abre como una app normal.

Si sale «Ese correo no está dado de alta todavía», el email del paso 2 no
coincide con el que ha escrito. Corrígelo:

```sql
update public.invites set email = 'el-correcto@gmail.com', accepted_at = null
 where role = 'admin';
```

---

## 6 · Dar de alta peques y familias (lo hace Nebaí, 10 min)

Desde la app, sin SQL:

1. Pestaña **Peques** → *Dar de alta a un peque* (x4). Nombre corto, fecha
   de nacimiento, alergias. Lo demás se puede rellenar luego.
2. **Invitar a una familia** → nombre, email, y marcar a qué peques accede.
   Puede invitar a los dos progenitores por separado; no cuestan nada.
3. Botón **📋 Copiar mensaje para WhatsApp** → se lo pega a la familia.
4. **Ajustes** → comprueba que el nombre, la frase, la web y el Instagram
   son los suyos, y elige color si el «barro» por defecto no le convence.
   El esquema ya viene con los datos de La Tribu puestos.

**La familia no recibe nada automáticamente.** Entra sola en la web con su
email y la app le manda el enlace. Es un paso menos que mantener y un sitio
menos donde fallar. En la lista, quien aún no ha entrado sale marcado como
**«Sin entrar»**.

Si alguien escribe un email que Nebaí no ha dado de alta, la app lo rechaza
con un mensaje claro y no se crea ninguna cuenta.

---

## 7 · Probar la privacidad antes de meter datos reales

Esto es lo único que no deberías saltarte. Son 10 minutos.

**Automático (en tu ordenador, con Postgres instalado):**

```bash
npm run test:rls
```

Levanta un Postgres temporal, aplica el esquema y corre **24
comprobaciones**: que una familia no ve al peque de otra, que no ve su
registro diario ni su caja, que no ve el email de las otras familias, que no
puede modificar nada, que el blog respeta el curso de entrada, y que sin
invitación no se puede ni crear la cuenta. Todas tienen que decir `OK`.

**A mano, sobre el proyecto real** (hazlo igualmente, con dos móviles o dos
ventanas de incógnito):

- [ ] Entra como familia A. ¿Ves **solo** a tu peque en la pantalla de hoy?
- [ ] Cambia la URL a mano a `/nino/<id-del-peque-de-la-familia-B>`.
      Debe salir «No tienes acceso a esta ficha».
- [ ] Como familia A, ¿los botones del registro diario están deshabilitados
      (solo lectura)?
- [ ] Como familia que entra este curso, ¿el blog **no** muestra entradas de
      cursos anteriores?
- [ ] Entra con un email que no hayas invitado. Debe rechazarte.
- [ ] Como familia, ¿ves la pestaña *Ajustes* o los enlaces de Drive? **No
      debes.**

---

## 8 · Las dos primeras semanas

- [ ] Nebaí usa Tribu **en paralelo con Tyra**. Es trabajo doble para ella,
      pero es la única forma de descubrir lo que falta sin arriesgar su
      negocio. Díselo así de claro.
- [ ] Pregunta cada viernes una sola cosa: **«¿qué te ha faltado esta
      semana?»**
- [ ] Vigila que el proyecto de Supabase no se pause: el plan gratuito
      duerme los proyectos tras **7 días sin actividad**. Con uso diario no
      pasa, pero ojo en vacaciones.
- [ ] **No hay copias de seguridad en el plan gratuito.** Mientras sea una
      prueba, vale. En cuanto haya datos que duela perder, pasa a Pro
      (25 $/mes) o programa un volcado.
- [ ] **Enséñale a Nebaí a descargarse sus datos** (*Ajustes → Descargar
      todos los datos*) y pídele que lo haga una vez al mes. Es su red de
      seguridad y no depende de ti. Ver `CREDENCIALES.md § 6`.

---

## Si algo falla

| Síntoma | Causa casi segura |
|---|---|
| El enlace del correo lleva a `localhost` | Falta *Site URL* en Authentication → URL Configuration |
| No llega ningún correo | SMTP propio sin configurar, o el límite de 2/hora del servicio interno |
| «Ese correo no está dado de alta» siendo correcto | El email de `invites` no coincide (mayúsculas, espacio, dominio) |
| Entra pero no ve nada | Tiene usuario pero no perfil. Reinvítalo desde la app: la app reclama la invitación al volver a entrar |
| «new row violates row-level security» | Está intentando escribir donde no debe. Es RLS funcionando: mira qué pantalla lo provocó |
| La pantalla de hoy sale vacía para la madre de día | No hay peques dados de alta todavía |
| El build falla con «Secrets scanning found N instance(s)» | Falso positivo: las `VITE_*` son públicas por diseño y acaban en el JS. Ver el recuadro de abajo |
| …y ahora falla por `SECRETS_SCAN_OMIT_KEYS` | Su valor está escrito en algún fichero del repositorio. Debe existir **solo** en el panel de Netlify |
| 404 «Page not found» en la raíz | El repositorio tiene el proyecto dentro de una subcarpeta. Pon *Base directory* en los ajustes de build, o rehaz el `git init` desde dentro de la carpeta |

### El escaneo de secretos de Netlify

Netlify bloquea el despliegue si encuentra el **valor** de alguna variable
de entorno en el repositorio o en el build. Todo lo que empieza por `VITE_`
acaba dentro del JavaScript del navegador —para eso existe ese prefijo—, así
que siempre las va a encontrar. Las tres de Tribu son públicas por diseño:
lo que protege los datos es RLS en Postgres.

En **Site configuration → Environment variables** añade una variable
llamada `SECRETS_SCAN_OMIT_KEYS`, cuyo valor son estos tres nombres
separados por comas, sin espacios ni comillas:

- `VITE_BACKEND`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

⚠️ **Esa variable va solo en el panel, nunca en un fichero del repositorio**
—ni siquiera dentro de un comentario—. Si escribes su valor en `netlify.toml`
o en cualquier documento, el escáner lo encuentra ahí y vuelve a fallar: la
variable que silencia el escáner acaba disparándolo. Por eso en este
documento los tres nombres van en una lista y no en una sola línea.

Y la regla que de verdad importa: **nunca metas un secreto real en una
variable `VITE_`**, porque acabaría en el navegador de cualquiera.

---

## Lo que sigue sin estar

Para que lo tengas presente mientras lo pruebas:

- **No hay notificaciones push.** Las familias tienen que abrir la app.
  Es lo primero que van a pedir.
- **No hay fotos.** Falta resolver el consentimiento por familia primero
  (ver `LEGAL-RGPD.md`).
- **No hay pagos.** La pantalla de suscripción es una maqueta.
- **No hay exportación.** Antes de cobrarle a nadie, hace falta.

---

## 9 · Quedarse en el plan gratuito para siempre

Con una sola casa, sí se puede, **indefinidamente**. La capacidad no es el
problema: el plan gratuito da 500 MB de base de datos y una casa genera unos
**180 KB al año** de registros. Son siglos de margen. Netlify y el Gmail del
negocio tampoco se van a quedar cortos.

Pero hay dos agujeros que hay que tapar, y ninguno cuesta dinero.

### 9.1 El proyecto se pausa en vacaciones

El plan gratuito duerme los proyectos tras **7 días sin actividad**. Con uso
diario no pasa, pero una casa de crianza cierra en agosto. Vuelve Nebaí en
septiembre, abre la app, y no funciona.

Se despausa a mano desde el panel de Supabase y **no se pierde nada**, pero
es un mal momento para un susto. El fichero
`.github/workflows/keepalive.yml` hace una llamada trivial al día y lo
mantiene despierto. Secretos que necesita:

```
SUPABASE_URL       https://xxxxxxxx.supabase.co
SUPABASE_ANON_KEY  la clave anon
```

### 9.2 No hay copias de seguridad

Este es el de verdad. En el plan gratuito **no hay backups automáticos**, y
estamos hablando de los recuerdos del primer año de cuatro niños. Tres capas,
de menos a más esfuerzo:

1. **Que Nebaí se descargue sus datos una vez al mes.** *Ajustes → Descargar
   todos los datos*. Dos toques, y deja de depender de ti. Ponle un
   recordatorio en el móvil.
2. **Copia semanal automática y cifrada**: `.github/workflows/backup.yml`.
   Hace un `pg_dump`, lo cifra con GPG *antes* de que salga del runner
   (GitHub nunca ve datos en claro) y lo guarda 90 días. Secretos:
   ```
   SUPABASE_DB_URL     la cadena del "Session pooler", NO la conexión directa
   BACKUP_PASSPHRASE   frase larga, en tu gestor de contraseñas
   ```
   ⚠️ Dos avisos: **la conexión directa de Supabase es solo IPv6** y los
   runners de GitHub son IPv4, así que hay que usar el *Session pooler*
   (Supabase → Connect → Session pooler → URI). Y **sin la frase de cifrado
   el backup no se puede abrir**: guárdala como si fuera la única copia,
   porque lo es.
3. **Pasar a Supabase Pro** (25 $/mes) el día que esto deje de ser una
   prueba. Da copias diarias y quita la pausa por inactividad.

Con 1 y 2 puestas, el plan gratuito aguanta perfectamente un piloto largo.

### 9.3 Lo que no cambia por ser gratis

- El **contrato de encargado de tratamiento** con Nebaí hace falta igual.
  Que no cobres no te quita la responsabilidad sobre datos de menores.
- La **región UE** sigue siendo obligatoria.
- `npm run test:rls` sigue teniendo que estar en verde.

### 9.4 Un detalle de GitHub

Los workflows programados **se desactivan solos a los 60 días sin actividad
en el repositorio**. Por eso el de copia de seguridad hace un commit semanal
en `backups/registro.md`: con eso el repo nunca queda inactivo y los dos
workflows siguen ejecutándose. Si alguna vez ves que han dejado de correr,
es esto: entra en la pestaña *Actions* y reactívalos.

---

## 10 · Cierre de curso (cada junio, 5 minutos)

**Ajustes → Curso escolar actual → Cerrar curso.** Una sola pantalla:

1. Propone el curso siguiente (`2026-2027` → `2027-2028`), editable.
2. Marca quién **sigue** y quién **se va**.
3. Al confirmar: la casa pasa al curso nuevo, quien se va queda de baja y se
   le anota el curso de salida.

**Nada se borra.** El historial de cada peque se queda donde está y su
familia lo sigue viendo para descargarlo.

### La regla del blog, completa

Una familia ve las entradas **solo de los cursos en los que su peque
estuvo**:

| | Ve el curso |
|---|---|
| Anterior a su llegada | ❌ No |
| Mientras estuvo | ✅ Sí |
| Posterior a su marcha | ❌ No |

Con varios peques vale la unión de sus ventanas. Y es **Postgres** quien lo
aplica (`post_visible`), no el navegador: aunque alguien manipule el
cliente, el servidor devuelve cero filas.

### Lo que te toca a ti en septiembre

- [ ] Dar de alta a los peques nuevos en **Peques** e invitar a sus familias.
- [ ] Avisar a quien se fue de que descargue sus recuerdos
      (*Cuenta → Descargar nuestros datos*). Es el mejor momento del año
      para hacerlo, y es un detalle que las familias agradecen.
- [ ] Quitar el acceso a las familias que se fueron **cuando tú quieras**,
      en *Peques → la familia → Quitar acceso*. Mi recomendación: déjaselo
      un par de meses para que se descarguen las cosas con calma.
- [ ] Si hay que escribir una entrada que vean **todos**, incluidos los que
      se van, publícala **antes** de cerrar el curso.

> Cuidado con el orden: si cierras el curso y luego escribes la despedida,
> las familias que se van ya no la verán. Es el único error fácil de cometer
> aquí.

---

## 11 · Los correos que ven las familias

Supabase manda sus plantillas por defecto: **en inglés** y hablando de
«confirm your email address to finish signing up». Para una madre de día y
cuatro familias eso es confuso y parece phishing. Dos arreglos de cinco
minutos.

### 11.1 El remitente

Gmail **ignora el «Sender name» que pongas en Supabase** y usa el nombre de
la cuenta de Google. Si la cuenta se llama «Nebai», los correos llegan de
«Nebai» aunque en Supabase pongas otra cosa.

Arréglalo en el origen: **myaccount.google.com → Información personal →
Nombre** de `latribudezurbano@gmail.com` → ponlo como **La Tribu de
Zurbano**. A partir de ahí los correos llegan con ese nombre.

### 11.2 Las plantillas

*Authentication → Emails → Templates*. Hay que tocar **dos**, porque
Supabase usa una u otra según el caso:

| Plantilla | Cuándo se usa | Fichero |
|---|---|---|
| **Confirm signup** | La **primera** vez que alguien entra | `supabase/emails/confirmacion.html` |
| **Magic Link** | Todas las veces siguientes | `supabase/emails/enlace-magico.html` |

Para cada una: pega el contenido del fichero en el cuadro del mensaje y
cambia el asunto:

- Confirm signup → `Bienvenida a Tribu`
- Magic Link → `Tu enlace para entrar en Tribu`

Las dos usan `{{ .ConfirmationURL }}`, que es lo que Supabase sustituye por
el enlace real. **No lo toques.**

> Si te saltas la de *Confirm signup*, cada familia recibirá el correo en
> inglés justo en su primer contacto con la app, que es el peor momento
> posible para generar desconfianza.

---

## 12 · El distintivo «Powered by Netlify»

Netlify muestra un distintivo abajo a la derecha en los proyectos **públicos
del plan gratuito** creados a partir del 19 de agosto de 2026. Se superpone a
la barra de pestañas y puede tapar la última.

**No se puede arreglar desde la app**: Netlify lo inyecta en sus servidores y
lo pinta en un marco aislado, así que el CSS del proyecto no lo alcanza. Las
salidas son estas, por orden:

1. **Apagarlo en el panel** — *Project configuration → General → Powered by
   Netlify badge*. Disponible si tu equipo de Netlify se creó **antes del 30
   de octubre de 2026**. Es inmediato, sin redesplegar.
2. **Plan Personal o Pro** — permite apagarlo en todos los proyectos públicos.
3. **Que cada persona lo cierre** — el propio distintivo tiene *Hide this
   badge*. Se guarda en el navegador de esa persona, para ese dominio. Con
   cinco personas es perfectamente viable: un toque y listo.

> Un dominio propio **no** lo quita: la documentación no lo menciona como
> solución y depende del plan, no del dominio.

---

## 13 · Dar de baja o borrar un peque

Pestaña **Peques** → toca el **nombre** del peque (el botón «Ficha» de la
derecha lleva a su perfil, que es otra cosa). Abajo del todo de la ficha de
edición hay dos opciones, y la diferencia importa:

| | Qué hace | Cuándo |
|---|---|---|
| **Dar de baja** | Lo quita del día a día. **Conserva todo el historial**, y su familia lo sigue viendo para descargarlo | Cuando un peque se va de la casa. Es lo normal |
| **Borrar definitivamente** | Elimina el peque, sus días, su caja y sus papeles. Irreversible | Un peque creado por error, o una petición de supresión por RGPD |

El borrado pide escribir el nombre del peque para confirmar. No es por
puntilloso: borra recuerdos que no se pueden recuperar.

Al cerrar curso, lo que hace la app es **dar de baja**, nunca borrar.
