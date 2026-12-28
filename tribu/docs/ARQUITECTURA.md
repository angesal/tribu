# Arquitectura · Tribu

## 1. Stack y porqués

| Pieza | Elección | Por qué |
|---|---|---|
| UI | React 18 + TypeScript + Vite | Estándar, rápido, sin sorpresas |
| Rutas | react-router-dom 6 | SPA con URLs reales |
| Estilos | CSS propio (`src/styles.css`) | El tema por casa son 6 variables CSS. Un framework sobraba |
| Backend | Supabase (Postgres + Auth + Storage) | Auth, base de datos y ficheros con seguridad a nivel de fila. Plan free suficiente para ~20 casas |
| Hosting | Netlify | Estático + redirect SPA. Gratis |
| Pagos | Stripe (fase 2) | Ver `MONETIZACION.md` |

Total del bundle: **~232 kB, 72 kB gzip**. Arranca instantáneo en 3G.

## 2. El patrón clave: un contrato, dos adaptadores

```
        ┌────────────── screens/ ──────────────┐
        │  Hoy · Caja · Peques · Blog · …      │
        └──────────────┬───────────────────────┘
                       │  solo habla con
              ┌────────▼─────────┐
              │  DataApi (api.ts)│      interfaz TypeScript
              └────────┬─────────┘
             ┌─────────┴──────────┐
     ┌───────▼──────┐    ┌────────▼────────┐
     │  demo.ts     │    │  supabase.ts    │
     │ localStorage │    │ Postgres + RLS  │
     └──────────────┘    └─────────────────┘
```

`src/lib/data/index.ts` elige uno según `VITE_BACKEND`.

**Ninguna pantalla importa `@supabase/supabase-js`.** Eso permite:

- enseñar la app sin montar nada (`VITE_BACKEND=demo`);
- cambiar de backend sin tocar la UI;
- escribir tests contra el adaptador demo.

Si añades un método, añádelo **primero a `api.ts`** y TypeScript te obligará
a implementarlo en los dos adaptadores.

## 3. Modelo de datos

Multi-tenant por `house_id`. Una *casa* = una madre de día.

```
houses ──┬─< profiles ──< guardians >── children ──┬─< daily_logs
         │                                          ├─< supplies
         ├─< posts                                  └─< documents (child_id nullable)
         └─< invites
```

- `guardians` es la tabla N:M que decide **quién ve a qué peque**. Es la
  pieza de privacidad más importante de la app.
- `daily_logs` tiene `unique (child_id, date)`: un registro por niño y día,
  se hace `upsert`.
- `supplies` tiene `unique (child_id, item)`.
- `documents.child_id = null` significa "para todas las familias".
- `houses.admin_links` es un `jsonb` con los enlaces privados del admin.
  Es un array pequeño y sin consultas: no merecía tabla propia.

### Curso escolar
`schoolYearOf()` en `utils.ts`: septiembre abre curso.
`2026-09-01 → "2026-2027"`, `2026-06-01 → "2025-2026"`.
El formato `AAAA-AAAA` ordena bien alfabéticamente, así que las comparaciones
de cursos son comparaciones de texto, en JS y en SQL por igual.

Cada peque tiene una **ventana**: `joined_school_year` y, si se fue,
`left_school_year`. Su familia ve del blog solo lo que cae dentro, y con
varios peques vale la unión de las ventanas. La decide
`public.post_visible(year)` en Postgres, y `Blog.tsx` repite la misma regla
para que la UI tenga sentido. **Si tocas una, toca la otra**, y añade el caso
a `supabase/test-rls.sql`.

El cierre de curso (`closeSchoolYear`) es la única operación que toca varias
cosas a la vez: mueve `houses.current_school_year` y marca de baja a quien se
va anotándole el curso de salida.

## 4. Seguridad

La seguridad **no** está en el cliente. Está en las políticas RLS de
`supabase/schema.sql`. El cliente solo filtra para que la UI tenga sentido.

Funciones auxiliares (`SECURITY DEFINER` para evitar recursión de RLS al
consultar `profiles` desde una política sobre `profiles`):

- `my_house_id()` — la casa del usuario actual
- `is_admin()` — si es la madre de día
- `my_child_ids()` — sus peques
- `my_first_school_year()` — el curso más antiguo de sus peques

Resumen de lo que garantizan:

- Nadie ve nada fuera de su `house_id`.
- Un padre solo ve `children`, `daily_logs`, `supplies` y `documents` de
  los peques a los que está vinculado en `guardians`.
- Un padre **no** ve el email ni el teléfono de las otras familias.
- Un padre solo ve entradas publicadas y de su curso en adelante.
- Un padre puede actualizar un documento **solo** para subir el firmado:
  la política permite el `UPDATE` y el trigger `guard_document_update`
  rechaza cualquier cambio en título, enlace, tipo o destinatario.
- Storage: las rutas empiezan por `<house_id>/`, y la política comprueba
  la primera carpeta.

### Acceso: enlace mágico + lista blanca

No hay contraseñas. `signInWithOtp` manda un enlace al email y al pulsarlo
el usuario entra. Para una app que se abre una vez al día desde el móvil,
una contraseña solo genera soporte.

El alta funciona como una **lista blanca**, y es importante entender por qué:
con la clave anónima cualquiera puede llamar a `signInWithOtp`, así que sin
más medidas cualquier desconocido tendría cuenta en el sistema. La defensa
está en Postgres:

1. La madre de día invita desde la app → fila en `invites`.
2. Esa persona entra en la web y pide su enlace.
3. `trg_handle_new_user` se dispara al crear el usuario de auth:
   `provision_from_invite()` busca la invitación por email. Si **no** la
   encuentra, **lanza una excepción y el alta se aborta**. Si la encuentra,
   crea el `profile` y las filas de `guardians` y la marca aceptada.
4. `claim_invite()` es la red de seguridad: si alguien ya tenía usuario de
   auth y se le reinvita después, el trigger no vuelve a dispararse, así que
   la app llama a esta función tras iniciar sesión.

Nadie envía correos de invitación desde la app: la madre de día le pasa el
enlace de la web por WhatsApp (hay un botón que copia el mensaje) y la
familia pide su enlace sola. Un sistema menos que mantener.

En la UI las invitaciones pendientes se ven con id `invite:<uuid>` y la
etiqueta «Sin entrar».

> **Importante**: con Supabase hay que usar `BrowserRouter`. El enlace del
> email vuelve con los tokens en el hash (`#access_token=…`) y `HashRouter`
> se los comería. `main.tsx` lo fuerza.

### Ficheros

`uploadFile(bucket, path, file)` sube a Storage bajo `<house_id>/<path>` y
devuelve una referencia `"<bucket>:<ruta>"` que es lo que se guarda en la
base de datos. `fileUrl(ref)` la convierte en una URL firmada de 10 minutos;
si la referencia es una URL `http(s)` (un enlace de Drive, por ejemplo) la
devuelve tal cual. Los buckets son privados y la política comprueba que la
primera carpeta de la ruta sea la casa del usuario.

## 5. Tema por casa

`session.tsx → applyTheme()` escribe variables CSS en `:root`:

```
--brand         color de marca
--brand-ink     blanco o negro, calculado por contraste (utils.readableOn)
--brand-soft / --brand-softer / --brand-deep   derivados (utils.shade)
--bg            fondo
```

Cambiar de color en Ajustes repinta la app entera al instante, sin recargar.
También actualiza `<meta name="theme-color">`, que es lo que colorea la
barra del navegador en Android.

## 6. Convenciones

- Una pantalla por fichero en `src/screens/`, exportación por defecto.
- Los componentes compartidos viven en `src/components/ui.tsx`.
- Las fechas se manejan **siempre** como `YYYY-MM-DD` en hora local
  (`utils.toISODate`), nunca con `Date` cruda, para no bailar de día con UTC.
- Textos de usuario en castellano, dentro del JSX. No hay i18n: si algún día
  hace falta (catalán, euskera), se extraen a un diccionario.
- Nada de `any`. Si algo no encaja, se arregla el tipo.

## 7. Cómo añadir una función nueva

1. Modelo → `src/lib/types.ts`.
2. Contrato → `src/lib/data/api.ts`.
3. Implementa en `demo.ts` (rápido, para poder enseñarlo) y en `supabase.ts`.
4. SQL → tabla + políticas RLS en `supabase/schema.sql`.
5. Pantalla en `src/screens/`, ruta en `App.tsx`, pestaña en `AppShell.tsx`
   si lleva.
6. `npm run build` tiene que pasar sin avisos.

## 8. Deuda técnica conocida

- El esquema y las políticas RLS **sí** están probados: `npm run test:rls`
  levanta un Postgres temporal y corre 24 comprobaciones de aislamiento.
  Lo que **no** se ha probado todavía contra un proyecto de Supabase real
  es el adaptador: auth por enlace mágico, Storage y los `upsert`.
- No hay tests de la interfaz.
- No hay paginación en blog ni historial; con 4 familias no hace falta.
- Sin service worker: la app no es instalable "de verdad" ni funciona
  offline en modo Supabase.
