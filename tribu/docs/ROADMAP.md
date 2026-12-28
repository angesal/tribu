# Roadmap · Tribu

## Fase 0 — Hecha ✅

Primera versión completa y desplegable. Ver `REQUISITOS.md § 4`.

- Registro diario, caja, fichas, familias, blog por curso, papeles,
  enlaces privados, personalización de color.
- Modo demo con los datos de La Tribu de Zurbano.
- Esquema SQL con RLS listo para Supabase.
- Build verificado (~72 kB gzip), sin errores de consola.

## Fase 1 — Piloto real (1-2 semanas)

**Objetivo: que Nebaí registre el día de verdad durante dos semanas.**

- [ ] Desplegar la **demo** en Netlify y pasarla por WhatsApp a Nebaí y a
      2-3 familias. Que trasteen sin miedo: no hay datos reales.
- [ ] Recoger feedback con una sola pregunta: *"¿qué te ha faltado hoy?"*
- [ ] Crear el proyecto de Supabase y aplicar `schema.sql`.
- [ ] **Probar las políticas RLS a mano**: entrar como el padre A e intentar
      leer al niño B. Es la prueba más importante de todo el proyecto.
- [ ] Dar de alta a los peques y familias reales.
- [ ] Subida de ficheros real (Storage) para el contrato firmado.
- [ ] Segundo despliegue de Netlify apuntando a Supabase.

**Lo que aprendes aquí decide la fase 2.** No construyas nada de la lista de
abajo antes de tener estas dos semanas.

## Fase 2 — Producto vendible (3-6 semanas)

- [ ] **Cobro**: Stripe Checkout + webhook + portal del cliente
      (`MONETIZACION.md § 7`).
- [ ] **Invitaciones automáticas**: Edge Function con `service_role` que
      llame a `inviteUserByEmail`, para no entrar en el panel de Supabase.
- [ ] **PWA de verdad**: service worker, instalable, caché offline de los
      últimos 7 días.
- [ ] **Notificaciones push** cuando se publica el día o hay un aviso de
      caja. Es *la* función que van a pedir las familias.
- [ ] **Fotos**: una foto al día por peque, con consentimiento por familia
      registrado (`LEGAL-RGPD.md`). Alto valor emocional, alto coste legal
      y de almacenamiento: hacerlo bien o no hacerlo.
- [ ] **Exportar todo** (ZIP con JSON + PDF). RGPD y confianza.
- [ ] **Alta autoservicio** de una casa nueva (hoy es manual en SQL).

## Fase 3 — Crecer (a partir de 10 clientas de pago)

- [ ] **Informe de fin de curso** en PDF por peque: gráfico de sueño y
      comida, los mejores comentarios, fotos. Regalo emocional para las
      familias y el mejor argumento de renovación que vas a tener.
- [ ] Plan **Tribu+** (hasta 8 peques / 2 educadoras).
- [ ] Mini-web pública por casa (hoy usan Carrd, Wix…). Upsell natural.
- [ ] Recordatorios por WhatsApp Business API.
- [ ] Menú semanal, si el piloto lo pide (no antes).
- [ ] Catalán y euskera: hay colectivo fuerte en Cataluña y Euskadi.

## Ideas descartadas (y por qué)

| Idea | Por qué no |
|---|---|
| App nativa iOS/Android | Coste x3, dos tiendas, cero ventaja. La web instalada basta |
| Chat en la app | WhatsApp ya existe, es mejor y es gratis. No pelees esa batalla |
| Control de asistencia con fichaje | Con 4 niños, ruido |
| Facturación a familias | Complejidad fiscal enorme para el valor que aporta |
| Multi-aula, multi-educador | Es lo que convierte a Tyra en un cañón para matar moscas |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Mercado muy pequeño | Ampliar a escuelas de 1 aula y a LatAm si el piloto funciona |
| Datos de menores | `LEGAL-RGPD.md`: consentimientos, contrato de encargado, hosting UE |
| Estacionalidad (bajas en junio) | Facturación alineada con el curso escolar |
| Soporte se come el margen | La app tiene que ser obvia. Cada duda repetida es un bug de diseño |
| Una sola clienta piloto | Buscar 2-3 casas más antes de cobrar, para no diseñar para una sola persona |
