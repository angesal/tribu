# Monetización · Tribu

Opinión razonada, no un catálogo de opciones. Al final hay una
recomendación concreta y lo que hay que construir para ejecutarla.

---

## 1. El tamaño del negocio, sin autoengaños

Las madres de día en España son un colectivo **pequeño y disperso**: no hay
registro estatal, la figura solo está regulada en algunas comunidades
(Navarra y País Vasco la tienen desarrollada; en Madrid operan como negocio
privado), y las estimaciones razonables hablan de **entre 1.000 y 3.000
casas activas**.

Cuentas a la cara:

| Penetración | Casas | A 96 €/año |
|---|---|---|
| 2 % | ~40 | 3.840 € |
| 10 % | ~200 | 19.200 € |
| 25 % | ~500 | 48.000 € |

Conclusión honesta: **esto no es un SaaS que vaya a sustituir un sueldo**
a menos que se amplíe el público (escuelas infantiles de 1 aula, ludotecas,
campamentos, cuidadoras compartidas, y Latinoamérica). Pero sí es un
producto que puede llegar a 10-20 k€/año con muy poco mantenimiento, y eso
es un negocio excelente para un proyecto paralelo.

**Implicación de producto**: el coste de adquisición tiene que ser casi
cero (Instagram, boca a boca, asociaciones) y el coste de soporte también
(la app tiene que ser obvia). Todo lo que complique la app te cuesta dinero
dos veces.

## 2. Precio: tarifa plana anual. Sin discusión.

El modelo de Tyra —**fee por alumno**— está pensado para centros que crecen
en número de niños. Una madre de día **no crece**: tiene 4 plazas y punto.
Cobrarle por niño significa cobrarle más justo cuando llena, que es cuando
más valor le da la app. Es un modelo mal alineado para este cliente, y es
exactamente el ángulo comercial de Tribu:

> *"Pagas lo mismo con 1 peque que con 4. Y las familias no cuestan: invita
> a los dos progenitores, a los abuelos y a quien recoja."*

### El número

**96 € al año, IVA incluido. 8 € al mes, cobrados de una vez.**

Por qué ese número y no otro:

- Una casa de crianza factura del orden de **1.300-1.800 €/mes** con 4
  plazas. 96 €/año es **~0,5 % de su facturación anual**: irrelevante en su
  P&L, no requiere pensárselo.
- Está por debajo del **umbral psicológico de los 100 €**, que es donde una
  autónoma deja de pedir presupuesto y decide sola.
- 8 €/mes suena a "menos que Netflix" al contarlo, pero cobrado anual evita
  12 cargos, 12 facturas y 12 oportunidades de darse de baja.
- Es **deducible** como gasto de su actividad, y se lo vas a facilitar con
  factura automática.

No bajes de ahí. Por debajo de ~60 €/año el producto parece un juguete y
tú no puedes permitirte darle soporte.

### Escalera de precios (para más adelante)

| Plan | Precio | Para quién |
|---|---|---|
| **Tribu** | 96 €/año | Una casa, hasta 4 peques, familias ilimitadas |
| **Tribu+** | 180 €/año | Hasta 8 peques o 2 educadoras. Escuelas de 1 aula |
| **Fundadoras** | 69 €/año de por vida | Las 20 primeras. Se cierra y no vuelve |

El plan Fundadoras no es un descuento: es una herramienta para conseguir
testimonios, casos y boca a boca en los tres primeros meses. Dilo así:
*"precio de fundadora, congelado mientras sigas con nosotras"*.

**La Tribu de Zurbano: gratis de por vida.** Es el piloto, va a aguantar los
fallos y te va a dar el mejor feedback que vas a tener. Que lo sepa desde el
principio.

## 3. Prueba gratuita: 30 días, sin tarjeta

La pantalla actual dice 10 días. **Súbelo a 30.** Razones:

- El momento "ajá" no es instalar la app: es el día que **un padre le dice
  que le encanta ver cómo ha ido la tarde**. Eso tarda una semana o dos.
- 10 días pueden caer enteros en un puente, una gripe o el cierre de agosto.
- No hay coste marginal: un usuario de prueba consume céntimos.
- Sin tarjeta por delante elimina la única fricción real que tiene el alta.
  Con un producto de 96 € no necesitas el truco del "card upfront".

Y un detalle que importa más que la duración: **el mejor momento para cobrar
es septiembre**, porque es cuando ella cobra matrículas y piensa en gastos
del curso. Alinea la renovación con el curso escolar, no con la fecha de
alta. Quien entre en febrero paga prorrateado hasta el 31 de agosto y
renueva el 1 de septiembre.

Esto tiene un efecto secundario muy bueno: **mata la estacionalidad de la
baja**. Nadie cancela en junio "porque ya acaba el curso" si su ciclo de
facturación ya termina ahí.

## 4. Cómo cobrar: Stripe, y Bizum como muleta

### Stripe — el camino por defecto

- **Stripe Checkout** en modo suscripción anual. Es una página alojada por
  Stripe: cero PCI, cero formularios de tarjeta en tu código.
- **Stripe Tax** para el IVA español (21 %) y **facturas automáticas**.
  Esto no es opcional: tu cliente es autónoma y quiere la factura para
  deducirla. Es una de las razones por las que te va a comprar.
- **Customer Portal** de Stripe para que cambie la tarjeta o cancele sin
  escribirte. Ahorra el 80 % del soporte de facturación.
- Comisión en tarjeta europea: ~**1,5 % + 0,25 €** → unos **1,70 € sobre
  96 €**. Un 1,8 %. Perfectamente asumible.
- Acepta también **SEPA Direct Debit** (domiciliación): más barato aún y
  muy natural para una autónoma española.

### Bizum — sí, pero fuera de la app

Hay que decirlo claro: **Stripe no soporta Bizum**. Para aceptar Bizum de
forma integrada necesitarías otra pasarela (MONEI, Redsys a través de tu
banco, PayPal), lo que significa un segundo proveedor, otra integración,
otro juego de webhooks y otro sitio donde puede fallar algo. Por 96 € al
año, no compensa.

Lo que sí compensa, y mucho, es esto:

> Botón **"Prefiero pagar por Bizum"** → se abre un WhatsApp o un email a
> ti → le mandas una solicitud de cobro de 96 € desde tu móvil → cuando
> llega, le pones `plan = 'active'` y `trial_ends_at = 31 de agosto` a mano
> y le emites la factura.

Es manual, tarda dos minutos y **funciona perfectamente hasta 30-40
clientas**. Cuando llegues ahí, tendrás datos de sobra para decidir si
merece la pena integrar MONEI. Ojo: siendo manual, **la factura la tienes
que emitir tú**; no te olvides.

Mi apuesta: ofrécelo, pero no lo pongas al mismo nivel visual que la
tarjeta. Menos del 20 % lo va a usar, y los que lo usen lo agradecerán
mucho.

### Lo que NO recomiendo

- **Freemium.** Lo único que puedes regalar sin vaciar el producto es
  justo lo que hace que lo usen a diario (registro y caja). Regalarlo mata
  la conversión; no regalarlo mata la adopción. No hay versión buena.
- **Pago por familia.** Reintroduce el problema de Tyra por la puerta de
  atrás y desincentiva invitar a los abuelos, que es donde está el encanto.
- **Suscripción mensual como opción principal.** 12 cargos de 8 € = 12
  momentos de duda y ~3 € de comisiones frente a 1,70 €.

## 5. Qué cuesta mantener esto

### 5.1 Infraestructura: casi nada, y escalona bien

| Fase | Qué incluye | Coste/año |
|---|---|---|
| **Piloto (hoy)** | Supabase free + Netlify free + Gmail + `netlify.app` | **0 €** |
| **Datos que duele perder** | Supabase Pro (25 $/mes, backups diarios, sin pausa) + dominio | **~290 €** |
| **50 casas** | Lo mismo, con algo más de compute | **~300-400 €** |

El salto de 0 € a ~290 € no lo marca el número de clientas: lo marca el día
que los datos dejan de ser una prueba. El plan gratuito **no tiene copias de
seguridad** y **pausa el proyecto tras 7 días sin actividad**.

**El diseño multi-tenant es lo que hace que esto escale bien**: todas las
casas viven en el mismo proyecto de Supabase, separadas por `house_id` y por
RLS. Una casa o cincuenta cuestan prácticamente lo mismo en infraestructura.

A 96 €/año, **4 clientas cubren toda la infraestructura**.

### 5.2 Tu tiempo: ese es el coste de verdad

| Concepto | Horas/año |
|---|---|
| Actualizar dependencias (1-2 h al trimestre) | 4-8 |
| Incidencias (casi siempre, el correo) | 3-6 |
| Soporte: ~30 min al mes por clienta | 6 por clienta |
| **Total con 1 clienta** | **~15 h** |
| **Total con 10 clientas** | **~50 h** |

Con 10 clientas: 960 € de ingresos − 290 € de infraestructura = 670 € por
unas 50 horas. Unos **13 €/hora**. Esa es la cuenta real, y explica por qué
la sencillez no es una preferencia estética sino el modelo de negocio: cada
hora de soporte se come el margen de dos clientas. **Cada duda que se repite
dos veces es un fallo de diseño**, y arreglarlo en la app sale más barato
que contestarla.

El punto más frágil del mantenimiento es el **correo del enlace mágico**: si
Gmail bloquea la cuenta o caduca la contraseña de aplicación, nadie puede
entrar. Es el único fallo que deja la app inservible, así que vigílalo.

### 5.3 El elefante: ser autónomo

Esto no es infraestructura, pero multiplica por diez el coste de cobrar.
Para facturar en España hay que darse de alta como autónomo:

| Momento | Cuota mensual | Al año |
|---|---|---|
| Primeros 12 meses (tarifa plana) | 80 € (~88 € con el MEI) | ~1.060 € |
| Segundos 12 meses (prórroga, si los rendimientos netos no llegan al SMI de 17.094 €) | 80 € | ~1.060 € |
| A partir del tercer año, con rendimientos bajos (<670 €/mes) | 205-227 € | ~2.500-2.700 € |

A 96 €/año por casa, eso significa:

- **11 clientas** solo para cubrir la tarifa plana.
- **26 clientas** para cubrir la cuota normal a partir del tercer año.

Sobre un mercado de 1.000-3.000 casas, 26 clientas es un 1-2 % de
penetración: alcanzable, pero cambia la conversación. Dos salidas:

1. **Subir el precio.** A 180 €/año hacen falta 14 clientas en vez de 26.
   Sigue siendo el 1 % de lo que factura una casa llena.
2. **No cobrar todavía.** Regalárselo a las 3-5 primeras no cuesta nada
   (la infraestructura es 0-290 €/año) y evita el alta de autónomo entero.
   Es I+D pagada de tu bolsillo, y barata.

> No soy asesor fiscal y estas cifras cambian cada año. Antes de facturar el
> primer euro, confírmalo con una gestoría — también la pregunta de qué pasa
> con una actividad muy esporádica, que es terreno discutido.

**Fuentes**: [tarifa plana 2026 · Calcuota](https://calcuota.es/guias/tarifa-plana-autonomos-2026/),
[cuotas de autónomos 2026 · Wolters Kluwer](https://www.wolterskluwer.com/es-es/expert-insights/cuotas-autonomos-2026).

## 6. Distribución (lo verdaderamente difícil)

El producto es la parte fácil. Ideas por orden de coste/beneficio:

1. **Instagram.** Las madres de día viven ahí. Un carrusel de
   *"lo que ven los padres de mis peques cada tarde"* con capturas reales
   de La Tribu vale más que cualquier anuncio.
2. **Asociaciones.** La red de madres de día Waldorf (`madresdedia.org`),
   y las asociaciones autonómicas de Navarra, Euskadi y Cataluña
   (*mares de dia*). Ofréceles el plan Fundadoras para sus socias.
3. **El testimonio de Nebaí.** Un vídeo de 40 segundos suyo registrando el
   día en el móvil convierte más que una landing.
4. **Referidos**: *"un año gratis por cada casa que traigas"*. El coste real
   para ti es cero y en un colectivo tan conectado funciona muy bien.
5. **Las familias como canal.** Un padre que usa Tribu con su hija pequeña
   se lo cuenta a la madre de día de su sobrino. Pon un discretísimo
   *"funciona con Tribu"* en el pie de la app.

## 7. Qué hay que construir para cobrar (fase 2)

Está aislado a propósito: hoy la app funciona entera sin nada de esto.

1. **Función serverless de checkout** (Netlify Function o Supabase Edge
   Function) que cree una sesión de Stripe Checkout para el `house_id`
   actual y devuelva la URL.
2. **Webhook de Stripe** que escuche
   `checkout.session.completed`, `customer.subscription.updated` y
   `customer.subscription.deleted`, y actualice
   `houses.plan` / `houses.trial_ends_at` / `houses.stripe_customer_id`.
   Las columnas ya existen en el esquema.
3. **Portal del cliente**: un botón que abra el Stripe Customer Portal.
4. **Bloqueo suave al expirar**: si `plan = 'canceled'`, las familias siguen
   viendo el histórico en solo lectura y la madre de día no puede registrar
   días nuevos. **Nunca borres datos ni cortes el acceso de golpe**: son
   recuerdos de la infancia de un niño, y una app que los secuestra se gana
   una reseña terrible con razón.
5. **Exportación**: un botón que genere un ZIP con todo (JSON + PDF del
   curso). Es a la vez un requisito del RGPD (portabilidad) y el mejor
   argumento de confianza que puedes dar.

---

## Resumen ejecutable

- **96 €/año**, tarifa plana, familias y peques ilimitados hasta 4 plazas.
- **30 días de prueba** sin tarjeta; renovación alineada con el curso
  escolar (1 de septiembre).
- **Stripe Checkout + Stripe Tax + Customer Portal**. Bizum manual como
  alternativa amable.
- **20 plazas de fundadora a 69 €** congeladas, para arrancar con
  testimonios.
- **La Tribu de Zurbano, gratis de por vida.**

---

### Fuentes consultadas

- [Tyra · La app para escuelas infantiles](https://tyra.io/es/tyra/) — no publica tarifas; el modelo por alumno se describe en sus canales comerciales.
- [Plazas máximas de una madre de día · TopNanny](https://topnanny.es/info/plazas-maximas-madre-de-dia) — máximo habitual de 4 niños por casa, 3 si alguno es menor de 12 meses.
- [Madres de día Waldorf](https://www.madresdedia.org/) — red y comunidad del colectivo.
- [Madre de día · Alternativas Económicas](https://alternativaseconomicas.coop/articulo/actualidad/24-madre-de-dia) — contexto del sector en España.

> Las estimaciones de tamaño de mercado y de facturación por casa son
> aproximaciones propias, no datos oficiales. Conviene validarlas con las
> asociaciones antes de tomar decisiones grandes.
