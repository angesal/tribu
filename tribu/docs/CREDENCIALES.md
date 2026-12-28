# Credenciales y custodia de datos · Tribu

Quién tiene qué, dónde vive cada cosa, y qué hacer cuando algo se filtra.

Decisión tomada: **las cuentas son de Ángel**, como proveedor. Nebaí es la
dueña de los datos; tú los custodias por ella.

---

## 1 · Quién es quién (esto no es burocracia, define responsabilidades)

| Figura | Quién | Qué significa en la práctica |
|---|---|---|
| **Responsable del tratamiento** | Nebaí | Decide qué datos se recogen y para qué. Es quien responde ante las familias y ante la AEPD |
| **Encargado del tratamiento** | Tú | Tratas los datos por cuenta de ella. **Hay que firmar un contrato de encargado (art. 28 RGPD)** |
| **Subencargados** | Supabase, Netlify, Google (SMTP) | Van nombrados en ese contrato |

El contrato es un folio. No lo dejes para después: es lo que convierte
«un amigo me monta una app» en algo defendible si un día hay un problema.

---

## 2 · Dónde vive cada cosa

```
Móvil de la familia ──HTTPS──▶  Netlify (EE. UU./CDN global)
                                 └─ solo HTML, CSS y JS. CERO datos personales
                                        │
                                        ▼
                                Supabase · región UE (Fráncfort o París)
                                 ├─ Postgres  → peques, día a día, caja, blog, papeles
                                 ├─ Auth      → emails y sesiones
                                 └─ Storage   → contratos firmados (bucket privado)

Google / Gmail (UE-EE. UU.)  →  solo el envío de los correos de acceso
```

Lo importante: **Netlify no guarda ni un dato de ningún niño.** Sirve
ficheros estáticos. Todo lo personal está en Supabase, en la UE. Por eso la
región de Supabase es la única decisión de este proyecto que no se puede
deshacer.

---

## 3 · Inventario de credenciales

| Credencial | Quién la tiene | Dónde se guarda | Si se filtra |
|---|---|---|---|
| Cuenta **Supabase** (email + contraseña + 2FA) | Solo tú | Gestor de contraseñas | 🔴 Crítico. Acceso total a los datos |
| **Contraseña de la base de datos** (la del `initdb` de Supabase) | Solo tú | Gestor de contraseñas | 🔴 Crítico. Acceso directo a Postgres |
| **`service_role` key** de Supabase | Nadie la usa hoy | 🚫 **En ningún sitio.** No la copies | 🔴 Crítico. Salta todas las políticas RLS |
| **`anon` key** de Supabase | Pública | Variables de Netlify, y acaba en el JS del navegador | 🟢 **No pasa nada.** Está diseñada para ser pública |
| Cuenta **Netlify** | Solo tú | Gestor de contraseñas | 🟠 Pueden desplegar código malicioso |
| Cuenta **GitHub** | Solo tú | Gestor de contraseñas + 2FA | 🟠 Igual que Netlify |
| **Gmail del negocio** + contraseña de aplicación (SMTP) | Tú, y Nebaí si quiere | Gestor de contraseñas | 🟠 Pueden enviar correos haciéndose pasar por la casa |
| **El email de Nebaí** | Ella | Su cabeza | 🟢 Es su llave, y punto |

### Las dos claves de Supabase, que es donde todo el mundo se confunde

- **`anon`**: va en el navegador, cualquiera puede verla abriendo el código
  fuente, y **está bien así**. No da acceso a nada: lo que decide qué filas
  ve cada uno son las políticas RLS de Postgres. Si alguien copia esa clave
  y pregunta por los datos de un niño, Postgres le devuelve cero filas.
- **`service_role`**: se salta RLS entera. Es la llave maestra. **Nunca** en
  el repositorio, nunca en una variable `VITE_*` (todo lo que empieza por
  `VITE_` acaba en el navegador), nunca en un WhatsApp. Hoy la app no la
  necesita para nada. Si algún día hace falta (webhook de Stripe), irá en
  una función serverless, nunca en el front.

---

## 4 · Reglas de higiene

1. **Gestor de contraseñas desde el primer día.** Bitwarden es gratis.
   Crea una carpeta «Tribu» y mete ahí todo. Nada de notas sueltas.
2. **2FA en Supabase, Netlify, GitHub y el Gmail del negocio.** Las cuatro.
3. **El repositorio, privado.** Aunque no haya secretos dentro.
4. **`.env.local` nunca se sube.** Ya está en el `.gitignore`; no lo toques.
   Las credenciales de producción viven **solo** en las variables de entorno
   de Netlify.
5. **Nada de credenciales por WhatsApp ni por email.** Si hay que compartir
   algo con Nebaí, se comparte desde el gestor de contraseñas.
6. **Una cuenta por persona.** Si algún día entra alguien más, se le invita
   a Supabase y Netlify con su propio usuario, no se le pasa el tuyo.

---

## 5 · Qué tiene que saber Nebaí

Casi nada, y eso es parte del diseño:

- **Su email.** Es su única llave. No hay contraseña que recordar ni perder.
- Que si cambia de correo, hay que avisarte para cambiarlo en el sistema.
- Que las familias entran igual: con su correo, sin contraseña.
- Que **no debe reenviar a nadie el enlace de acceso que le llega**. Ese
  enlace es una sesión: quien lo abra, entra como ella. Caduca en una hora,
  pero conviene que lo sepa.

Eso es todo. Ni una clave, ni un panel de Supabase.

---

## 6 · El punto que casi nadie mira: ¿y si te pasa algo a ti?

Hoy mismo, si tú desapareces, **Nebaí se queda sin los datos y sin forma de
recuperarlos**. Eso no es aceptable tratándose de los recuerdos del primer
año de cuatro niños. Tres medidas, por orden de esfuerzo:

1. **Que ella se descargue sus datos una vez al mes.** Está en
   *Ajustes → Descargar todos los datos*. Dos toques. Con eso ya nunca
   depende de ti del todo. Es la medida más barata y la más efectiva.
2. **Un sobre de recuperación**: un documento (en el gestor de contraseñas,
   compartido con una persona de tu confianza, o impreso en un cajón) que
   diga qué cuentas existen, con qué email, y qué hay que hacer para
   recuperarlas. Media página.
3. Cuando esto deje de ser un favor y pase a ser un negocio: cuenta de
   empresa en Supabase y Netlify, no personal.

---

## 7 · Si algo se filtra

| Qué | Qué haces |
|---|---|
| La `anon` key | Nada. Es pública por diseño |
| Contraseña de Supabase o del Gmail | Cámbiala, revisa la actividad reciente de la cuenta, y comprueba la lista de usuarios en *Authentication* por si hay alguno que no reconozcas |
| La `service_role` key | *Project Settings → API → Reset*. Ahora mismo, no mañana |
| Acceso indebido a datos de niños | **Tienes 72 horas** para notificar a la AEPD, y Nebaí tiene que avisar a las familias. Es ella quien notifica (es la responsable), pero quien va a tener que explicar qué pasó eres tú. Ver `LEGAL-RGPD.md` |

Un apunte: una familia que ve datos de otra **también es una brecha**, no
solo un fallo de la app. Por eso `npm run test:rls` existe y por eso se
ejecuta cada vez que se toca el esquema.

---

## 8 · Checklist antes de meter datos reales

- [ ] Proyecto de Supabase **en región UE** (irreversible)
- [ ] 2FA en Supabase, Netlify, GitHub y el Gmail del negocio
- [ ] Todo en el gestor de contraseñas, nada en notas sueltas
- [ ] La `service_role` key no está copiada en ningún sitio
- [ ] Repositorio privado y sin `.env` dentro (`git log -p -- .env*` vacío)
- [ ] Contrato de encargado firmado con Nebaí
- [ ] Ella sabe descargarse sus datos y ha probado a hacerlo una vez
- [ ] `npm run test:rls` en verde
