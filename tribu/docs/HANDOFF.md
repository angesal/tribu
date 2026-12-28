# Handoff · para continuar el desarrollo con otro modelo o persona

Este fichero es el punto de entrada si retomas el proyecto en frío, con
otra IA o con otro desarrollador. Léelo entero antes de tocar código.

---

## Contexto en 10 líneas

**Tribu** es una web app para **madres de día** (casas de crianza con un
máximo de 4 niños) en España. Sustituye a Tyra, que está pensada para
escuelas infantiles grandes y cobra por alumno.

Dos roles: **admin** (la madre de día) y **parent** (las familias).
Lo importante es el **registro diario** (dormir / comida / caca /
comentario) y la **caja** (ropa de cambio, pañales, toallitas).

Se usa desde el móvil. Se despliega en Netlify. El backend es Supabase,
pero hay un **modo demo con localStorage** para poder enseñar la app sin
montar nada.

Cliente piloto: **La Tribu de Zurbano** (Nebaí, Chamberí, Madrid).

## Estado actual

| | |
|---|---|
| Versión | 0.2.0, lista para el piloto |
| Build | ✅ `npm run build` pasa limpio (~238 kB, 74 kB gzip) |
| Modo demo | ✅ funcionando y probado en navegador |
| Esquema + RLS | ✅ **24 pruebas de privacidad pasando** (`npm run test:rls`) |
| Acceso | ✅ enlace mágico + lista blanca por invitación |
| Subida de ficheros | ✅ conectada a Storage con URLs firmadas |
| Modo Supabase | ⚠️ completo, pero **sin probar contra un proyecto real** |
| Pagos | ⚠️ pantalla maqueta, sin Stripe |
| Notificaciones y fotos | ❌ no existen |
| Tests de interfaz | ❌ ninguno |

## Lo primero que harías al retomar

1. `npm install && npm run dev` → entra como Nebaí. Toca todo.
2. Lee `docs/ARQUITECTURA.md § 2` (el patrón de los dos adaptadores).
   Es la decisión que explica la forma del código.
3. Lee `supabase/schema.sql` de arriba abajo, sobre todo las políticas RLS:
   **ahí está la seguridad de verdad**, no en el cliente.
4. Mira `docs/ROADMAP.md § Fase 1`. Está priorizado.

## Reglas del proyecto (respétalas)

1. **Ninguna pantalla importa `@supabase/supabase-js`.** Todo pasa por
   `DataApi` (`src/lib/data/api.ts`). Si añades un método, va primero al
   interfaz y luego a los **dos** adaptadores.
2. **Cada función nueva se implementa también en `demo.ts`.** Si no, el
   modo demo se rompe y pierdes la capacidad de enseñar la app.
3. **Toda tabla nueva lleva RLS.** Sin excepción. Copia el patrón de las
   existentes: `house_id = public.my_house_id()` + `is_admin()` o
   `my_child_ids()`. Y **añade su caso a `supabase/test-rls.sql`**: una
   tabla sin prueba de aislamiento es una fuga esperando a ocurrir.
4. **Sencillez por encima de funciones.** Si dudas entre añadir algo y no
   añadirlo, no lo añadas. El argumento de venta es que Tyra hace demasiado.
5. **Fechas siempre como `YYYY-MM-DD` en hora local** (`utils.toISODate`).
   Nunca `new Date().toISOString()` para una fecha de calendario.
6. **Castellano correcto** en toda la interfaz, con tildes y eñes. El tono
   es de persona, no de software de gestión.
7. **Objetivos táctiles ≥ 46 px.** Se usa de pie y con un niño en brazos.
8. **Nada de `any`.** `npm run build` tiene que pasar limpio.

## Mapa del código

```
src/lib/types.ts        El modelo. Empieza siempre aquí.
src/lib/utils.ts        Fechas, curso escolar, edad, contraste de color.
src/lib/session.tsx     Sesión + aplicación del tema de la casa.
src/lib/data/api.ts     👈 EL CONTRATO. La pieza central.
src/lib/data/demo.ts    Adaptador localStorage.
src/lib/data/supabase.ts Adaptador Postgres.
src/lib/data/seed.ts    Datos de ejemplo (La Tribu de Zurbano).

src/components/AppShell.tsx  Cabecera + pestañas (distintas por rol).
src/components/DayCard.tsx   Tarjeta del día, editable o de solo lectura.
src/components/ui.tsx        Avatar, pills, choices, sheet, toast, iconos.

src/screens/Hoy.tsx          Dos vistas en un fichero: admin y familia.
src/screens/Caja.tsx         Stock por peque.
src/screens/Ninos.tsx        Alta de peques y familias (solo admin).
src/screens/PerfilNino.tsx   Ficha + historial.
src/screens/Blog.tsx         Blog con filtro por curso escolar.
src/screens/Documentos.tsx   Contratos, notas, firmas.
src/screens/Ajustes.tsx      Personalización, enlaces privados (admin).
src/screens/Cuenta.tsx       Cuenta de la familia.
src/screens/Suscripcion.tsx  Maqueta de planes.
src/screens/Login.tsx        Acceso; en demo, lista de cuentas de ejemplo.

supabase/schema.sql          Tablas + RLS + Storage + triggers + semilla.
```

## Detalles que no son obvios

- **Guardado sin botón**: en `DayCard`, cada toque llama a `saveLog`. El
  comentario se guarda con un *debounce* de 700 ms. Si cambias esto,
  cambias lo que hace que la app se sienta rápida.
- **Curso escolar**: formato `AAAA-AAAA`, ordena bien alfabéticamente. La
  regla del blog es `post.school_year >= child.joined_school_year`, y está
  implementada **dos veces**: en `Blog.tsx` (para la UI) y en la política
  `posts_select` de Postgres (para la seguridad). Si cambias una, cambia
  la otra.
- **Tema**: `applyTheme()` en `session.tsx` escribe variables CSS. El color
  del texto sobre la marca se calcula por luminancia (`utils.readableOn`),
  así que cualquier color elegido por la usuaria sigue siendo legible.
- **Invitaciones**: no se pueden crear usuarios de auth desde el cliente.
  Se escribe en `invites` y el trigger `handle_new_user` crea el perfil
  cuando esa persona se registra. En la UI aparecen con id `invite:<uuid>`.
- **Alergias**: `hasAllergy()` en `DayCard.tsx` evita pintar en rojo un
  "Ninguna conocida".
- **Demo**: los datos viven en `localStorage` bajo `tribu.demo.v4`. Si
  cambias la forma de los datos de ejemplo, **sube el número de versión de
  la clave** o los navegadores con datos viejos petarán.

## Cosas que te van a pedir y cómo deberías responder

| Petición | Respuesta recomendada |
|---|---|
| "Añade un chat" | No. WhatsApp ya lo hace mejor. `ROADMAP.md` |
| "Añade fotos" | Sí, pero con el consentimiento en base de datos primero. `LEGAL-RGPD.md` |
| "Que sea app nativa" | No. PWA instalable, fase 2 |
| "Multi-aula" | No. Es justo lo que hace a Tyra inadecuada |
| "Notificaciones" | Sí, es lo primero que pedirán las familias. Fase 2 |

## Prompt sugerido para arrancar con otra IA

```
Voy a seguir desarrollando "Tribu", una web app para madres de día en España.
Es React 18 + TypeScript + Vite, CSS propio, Supabase de backend y Netlify
de hosting.

Antes de proponer nada, lee estos ficheros del repo:
  - docs/HANDOFF.md      (reglas del proyecto)
  - docs/ARQUITECTURA.md (el patrón de los dos adaptadores de datos)
  - docs/REQUISITOS.md   (qué entra y qué no, y por qué)
  - src/lib/data/api.ts  (el contrato de datos)
  - supabase/schema.sql  (tablas y políticas RLS)

Reglas innegociables: ninguna pantalla importa supabase directamente; toda
función nueva se implementa en los dos adaptadores (demo y supabase); toda
tabla nueva lleva RLS; la interfaz va en castellano; la sencillez manda.

Quiero que hagas: <lo que sea>
```
