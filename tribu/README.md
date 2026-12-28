# Tribu 🏡

**La app sencilla para madres de día.** El día de tu peque, en dos toques.

Primera versión funcional, pensada para enseñarla y recoger feedback.
Cliente piloto: **La Tribu de Zurbano** (Nebaí, Chamberí, Madrid).

---

## Qué es

Las apps de gestión para escuelas infantiles (Tyra y similares) están pensadas
para centros con decenas de niños y varias aulas. Una madre de día tiene
**4 plazas**, y acaba usando el 5 % de una herramienta que le cobra por alumno.

Tribu hace solo lo que una casa de crianza necesita, y lo hace rápido desde el móvil:

| Para la madre de día | Para las familias |
|---|---|
| Registrar el día de los 4 peques en ~30 segundos | Ver cómo ha ido el día al recoger |
| Avisar de que faltan pañales sin mandar un WhatsApp | Saber qué hay que reponer |
| Publicar en el blog de la casa | Leer el blog de **su** curso |
| Guardar contratos, notas y autorizaciones | Firmar y subir el contrato |
| Fichas con alergias siempre a mano | Ficha del peque, historial |
| Sus enlaces privados (Drive, modelo 130) | — |

---

## Arrancar en local

```bash
npm install
npm run dev          # http://localhost:5173
```

Arranca en **modo demo**: sin backend, datos de ejemplo en el navegador.
Perfecto para enseñárselo a alguien sin montar nada.

```bash
npm run build        # genera dist/
npm run preview      # sirve dist/
```

## Desplegar en Netlify

1. Sube el repo a GitHub.
2. En Netlify: *Add new site → Import from Git*.
   Build command `npm run build`, publish directory `dist`
   (ya está en `netlify.toml`, así que lo detecta solo).
3. Variables de entorno (*Site settings → Environment variables*):

   **Para la demo que vas a compartir:**
   ```
   VITE_BACKEND=demo
   ```

   **Para el piloto real:**
   ```
   VITE_BACKEND=supabase
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbG...
   ```

4. El `netlify.toml` ya incluye el redirect SPA (`/* → /index.html`), sin él
   las rutas internas dan 404 al recargar.

> Consejo: despliega **dos sitios** desde el mismo repo —
> `tribu-demo.netlify.app` (demo, para enseñar) y `tribu-zurbano.netlify.app`
> (piloto real). Cambian solo en las variables de entorno.

## Montar el backend (Supabase)

Resumen; el paso a paso con capturas mentales y los fallos típicos está en
**[`docs/PUESTA-EN-MARCHA.md`](docs/PUESTA-EN-MARCHA.md)**.

1. Proyecto nuevo en [supabase.com](https://supabase.com), **región UE**
   (no se puede cambiar después).
2. SQL Editor → pega **`supabase/schema.sql`**, cambia las 6 líneas de
   `configura aquí` (sobre todo el email de la madre de día) → *Run*.
3. Configura un **SMTP propio** (Brevo o Resend) y el *Site URL*. Sin esto
   los enlaces de acceso no llegan ni funcionan.
4. Variables de entorno en Netlify → *Trigger deploy*.
5. La madre de día entra con su email. A partir de ahí da de alta peques y
   familias desde la app, sin tocar SQL nunca más.

### Cómo se entra

No hay contraseñas. Escribes tu email, te llega un enlace y entras.

Y hay **lista blanca**: solo puede crear cuenta quien tenga una invitación
escrita por la madre de día. Un email desconocido es rechazado por Postgres
antes de que exista el usuario.

### Probar la privacidad

```bash
npm run test:rls
```

Levanta un Postgres temporal, aplica el esquema y corre **24
comprobaciones** de aislamiento entre familias. Todas tienen que decir `OK`.
Necesita `postgresql` instalado en local; no toca Supabase.

---

## Estructura

```
src/
  lib/
    types.ts          modelo de datos (una sola fuente de verdad)
    utils.ts          fechas, curso escolar, edad, color
    session.tsx       contexto de sesión + tema de la casa
    data/
      api.ts          interfaz DataApi  ← toda la UI habla solo con esto
      demo.ts         adaptador localStorage (modo demo)
      supabase.ts     adaptador Postgres + Auth + Storage
      seed.ts         datos de ejemplo de La Tribu de Zurbano
  components/
    AppShell.tsx      cabecera + barra de pestañas
    DayCard.tsx       tarjeta del día (editable / solo lectura)
    ui.tsx            avatar, pills, sheet, toast, iconos
  screens/            una pantalla por fichero
supabase/schema.sql   esquema + RLS + storage + semilla
docs/                 requisitos, arquitectura, monetización, roadmap, RGPD
```

## Documentación

| Fichero | Para qué |
|---|---|
| [`docs/PUESTA-EN-MARCHA.md`](docs/PUESTA-EN-MARCHA.md) | **Empieza aquí para lanzar.** De cero a Nebaí usándolo, en 45 min |
| [`docs/CREDENCIALES.md`](docs/CREDENCIALES.md) | Qué clave va dónde, qué es público y qué no, y qué hacer si se filtra |
| [`docs/REQUISITOS.md`](docs/REQUISITOS.md) | Qué hace la v1, qué no, y por qué |
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Stack, modelo de datos, RLS, cómo añadir cosas |
| [`docs/MONETIZACION.md`](docs/MONETIZACION.md) | Precio, Stripe vs Bizum, prueba gratuita |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Fases y decisiones pendientes |
| [`docs/LEGAL-RGPD.md`](docs/LEGAL-RGPD.md) | Datos de menores, consentimientos, contrato de encargado |
| [`docs/HANDOFF.md`](docs/HANDOFF.md) | Contexto para seguir el desarrollo con otro modelo/IA |
| [`docs/COMPARTIR.md`](docs/COMPARTIR.md) | Cómo enseñárselo a una madre de día y conseguir feedback |

---

## Decisiones que ya están tomadas (y por qué)

- **Web app, no app nativa.** Se añade a la pantalla de inicio y se comporta
  como una app. Cero fricción de instalación, cero tiendas, un solo código.
- **Modo demo de verdad.** Poder enseñar la app sin cuentas ni backend es lo
  que hace que el feedback llegue en horas y no en semanas.
- **Una interfaz de datos, dos adaptadores.** Cambiar de demo a Supabase es
  una variable de entorno, no una reescritura.
- **Sin framework de CSS.** ~400 líneas propias y seis variables. La
  personalización por casa (color) sale gratis.
- **Sin botón de guardar en el registro diario.** Cada toque guarda. Es el
  flujo que hace que registrar 4 peques cueste 30 segundos.
- **Tarifa plana anual.** Cobrar por niño penaliza justo cuando llenas plazas.

## Licencia

Privado / propiedad del autor. Pendiente de decidir si se abre.
