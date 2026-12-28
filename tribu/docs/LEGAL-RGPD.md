# Datos personales y RGPD · Tribu

> Esto no es asesoramiento jurídico. Es la lista de lo que hay que resolver
> antes de cobrar a la primera clienta, para que se lo lleves a un abogado
> o a una gestoría ya masticado.

## 1. Por qué esto importa más de lo normal

Tribu trata **datos de salud de menores de 3 años** (alergias, enfermedades,
deposiciones) y potencialmente **fotografías de menores**. Son las dos
categorías que más protege el RGPD. Hacerlo mal no es un fallo menor.

La buena noticia: la v1 está diseñada para minimizar esto. No hay fotos, no
hay geolocalización, no hay analítica, no hay cookies de terceros, no se
comparte nada con nadie.

## 2. Quién es quién

| Figura | Quién | Qué implica |
|---|---|---|
| **Responsable del tratamiento** | La madre de día | Decide qué datos recoge y para qué. Es quien tiene la relación con las familias |
| **Encargado del tratamiento** | Tú, como proveedor de Tribu | Tratas los datos por cuenta de ella. **Necesitas firmar un contrato de encargado (art. 28 RGPD) con cada clienta** |
| **Subencargados** | Supabase, Netlify | Hay que nombrarlos en ese contrato |

**Acción**: redacta un contrato de encargado de una página y hazlo parte del
alta. Es un trámite, pero sin él no deberías cobrar.

## 3. Base jurídica y consentimientos

- **Datos de cuidado diario y salud**: interés legítimo / ejecución del
  contrato de la plaza, más consentimiento explícito para la parte de salud.
  Debe constar en el contrato de plaza que la madre de día ya firma.
- **Fotografías**: consentimiento **separado, específico y revocable** por
  familia. No se puede meter en la letra pequeña del contrato de plaza.
  En la app ya existe el documento "Autorización de imagen" para esto.
  Cuando se implementen las fotos (fase 2), el consentimiento tiene que
  estar en la base de datos y bloquear la publicación si no está.
- **Menores**: el consentimiento lo dan siempre los titulares de la patria
  potestad.

## 4. Lo que ya cumple la v1

- ✅ **Minimización**: solo se recoge lo que se usa a diario.
- ✅ **Aislamiento**: RLS en Postgres, una familia no puede llegar a los
  datos de otra ni forzando la URL.
- ✅ **Separación entre familias**: un padre no ve el email ni el teléfono
  de las demás familias.
- ✅ **Limitación temporal del blog**: quien entra en un curso no ve la
  historia de los cursos anteriores. Esto es minimización aplicada bien.
- ✅ **Sin rastreadores**: cero analítica, cero cookies de terceros, cero
  recursos de dominios externos.
- ✅ **Storage privado**: buckets no públicos, con política por casa.

## 5. Lo que falta

- [ ] **Hosting en la UE.** Al crear el proyecto de Supabase elige región
      `eu-central-1` (Fráncfort) o `eu-west-3` (París). **Es irreversible**:
      si lo creas en EE. UU., hay que migrar. Netlify sirve estáticos, no
      guarda datos personales.
- [ ] **Contrato de encargado** con cada madre de día.
- [ ] **Política de privacidad** y **aviso legal**, enlazados desde la app.
- [ ] **Registro de actividades de tratamiento** (art. 30). Es una tabla,
      no un proyecto.
- [ ] **Derechos ARCO-POL**: acceso, rectificación, supresión, portabilidad.
      El botón "exportar todo" de la fase 2 cubre buena parte.
- [ ] **Política de retención**: ¿qué pasa con los datos de un peque que se
      va? Propuesta: se archivan 12 meses accesibles para la familia, se
      exportan y se borran a los 5 años (plazo fiscal de conservación del
      contrato).
- [ ] **Procedimiento de brecha de seguridad**: 72 h para notificar a la
      AEPD. Ten escrito a quién avisas y cómo.
- [ ] **Copias de seguridad**: el plan free de Supabase tiene backups
      limitados. Con clientas de pago, plan Pro (backups diarios) o un
      volcado programado.

## 6. Decisiones de producto con impacto legal

- **Los comentarios del día son datos personales**, y a veces sensibles
  ("le ha salido un diente", "moquitos, sin fiebre"). Están bien donde
  están, pero conviene que la política de privacidad los mencione.
- **No metas analítica de terceros** (Google Analytics) sin banner de
  cookies. Si necesitas métricas, usa algo sin cookies y alojado en la UE
  (Plausible, Umami). Merece la pena mantener la app sin banner.
- **Cuando llegue el chat, llegarán los problemas.** Otra razón para no
  hacerlo.
- **Nunca borres los datos por impago.** Además de ser una mala práctica
  comercial, la portabilidad es un derecho: da acceso de lectura y
  exportación aunque la suscripción esté cancelada.
