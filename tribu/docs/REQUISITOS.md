# Requisitos · Tribu

Documento vivo. Recoge lo pedido, lo interpretado y lo decidido.
Última revisión: 30 de septiembre de 2026.

---

## 1. Contexto

- **Usuario objetivo**: madres de día / casas de crianza en España.
  Máximo **4 niños** por casa (práctica habitual del sector; la regulación
  concreta varía por comunidad autónoma).
- **Problema**: hoy usan Tyra, pensada para escuelas infantiles con decenas
  de niños, varias aulas, menús, recibos, ausencias, encontrados… Es "matar
  moscas a cañonazos", y además cobra por alumno.
- **Piloto**: La Tribu de Zurbano — Nebaí, Chamberí (Madrid), 0-3 años,
  comida ecológica diseñada por nutricionista, Instagram `@la_tribu_de_zurbano`.
- **Uso real**: móvil, de pie, con un niño en brazos. La madre de día
  registra al final de la jornada; los padres miran al recoger o en el metro.

## 2. Principios de diseño

1. **Dos toques y ya.** Cualquier información importante a un toque o dos
   desde la pantalla de inicio.
2. **Nada de formularios largos.** El registro diario son botones grandes,
   sin botón de guardar: cada toque persiste.
3. **Sin decisiones para el usuario.** Personalización mínima: nombre, frase,
   color e Instagram. Nada más.
4. **Si una función no la usan las 4 familias, fuera de la v1.**
5. **El texto habla como una persona**, no como un software de gestión.

## 3. Roles

| Rol | Quién | Puede |
|---|---|---|
| `admin` | La madre de día. Una por casa. | Todo dentro de su casa |
| `parent` | Padres, madres, abuelos, cuidadores. Varios por niño. | Ver lo de **sus** peques; firmar documentos |

No hay superadmin en la v1: el alta de una casa nueva se hace en Supabase.

## 4. Alcance de la v1 (implementado)

### 4.1 Gestión de usuarios
- Alta/edición/baja de peques: nombre corto, nombre completo, fecha de
  nacimiento, alergias o enfermedades, otra información, contacto de
  emergencia, curso de entrada, activo/baja.
- **Baja** (conserva el historial) y **borrado definitivo** (lo elimina todo,
  con confirmación escribiendo el nombre) como operaciones distintas.
- Alta de familias por email, con selección de a qué peques acceden.
  Un adulto puede tener varios peques; un peque, varios adultos.
- Aviso al llegar a 4 plazas.

### 4.2 Registro diario ⭐ (el corazón de la app)
- Por niño y día: **dormir** (nada/poco/bien), **comida** (nada/poco/bien),
  **caca** (sí/no) y **comentario libre**.
- La madre de día ve a los 4 peques en una sola pantalla y navega por días.
- Aviso de "te faltan N por completar" mientras el día está a medias.
- La familia ve la tarjeta de su peque en solo lectura + historial de 30 días.
- Guardado automático, incluido el comentario (con retardo de 0,7 s).

### 4.3 Caja ⭐
- Por niño: **ropa de cambio**, **pañales**, **toallitas** con nivel
  nada/poco/mucho y fecha de última actualización.
- La madre de día puede añadir artículos propios (crema, leche de fórmula…).
- Marcar "poco" o "nada" hace que la familia lo vea en su pantalla de inicio.
  **Sustituye al WhatsApp de "traed pañales".**

### 4.4 Perfil del peque
- Foto, nombre, fecha de nacimiento y edad calculada.
- Alergias o enfermedades (destacado en rojo, y también en la tarjeta diaria).
- Otra información.
- Contacto de emergencia.
- Estado de su caja, sus papeles e historial de días.

### 4.5 Personalización de la casa
- Nombre, frase corta, Instagram, curso escolar actual.
- Color de marca y de fondo: 6 paletas predefinidas + selector libre.
  Se aplica a cabecera, botones y acentos al instante.

### 4.6 Blog
- Entradas con título, texto, curso y estado (borrador/publicada).
- **Regla de privacidad**: una familia ve las entradas **solo de los cursos
  en los que su peque estuvo**. Ni antes de llegar ni después de irse.
  Implementado en el cliente **y** en las políticas RLS de Postgres.
- **Cierre de curso** en una pantalla: pasa al curso siguiente y marca quién
  se va. Nada se borra; las familias que se van conservan el historial de su
  peque para descargarlo.
- Enlace a Instagram.

### 4.7 Papeles (contratos y notas)
- Documentos de la casa (visibles para todos) o de un peque concreto.
- Tipos: contrato, nota, factura, otro.
- Estado: solo leer / pendiente de firma / firmado.
- La familia descarga, firma y sube el firmado.
- Las pendientes de firma salen arriba del todo.

### 4.8 Enlaces privados del admin
- Lista de enlaces que solo ve la madre de día: carpeta de Drive con
  contratos, modelo 130 trimestral, seguro de responsabilidad civil,
  licencias… Pensado para tenerlo a mano en una inspección o auditoría.

### 4.9 Suscripción
- Pantalla con el plan y los días de prueba restantes. **Maqueta**: el
  checkout real está en la fase 2 (ver `MONETIZACION.md`).

## 5. Fuera de la v1 (decidido conscientemente)

| Función | Por qué no |
|---|---|
| Fichar entrada/salida | En 4 niños no aporta; se sabe quién ha venido |
| Menús | La Tribu tiene menú fijo de temporada; va como nota o entrada de blog |
| Recibos / facturación | Complejidad fiscal alta; mejor enlace a Drive en la v1 |
| Ausencias como flujo | Un comentario en el día lo resuelve |
| Objetos encontrados | Con 4 niños no existe el problema |
| Chat | El WhatsApp ya existe y funciona. No competimos con él |
| Álbum de fotos | Hay que resolver antes consentimientos y coste de almacenamiento |
| Notificaciones push | Necesita PWA con service worker + permisos. Fase 2 |
| Multi-aula / multi-educador | Es lo que convierte a Tyra en un cañón |

## 6. Requisitos no funcionales

- **Móvil primero**, ancho máximo 560 px centrado; funciona también en
  escritorio.
- Objetivos táctiles ≥ 46 px.
- Sin dependencias pesadas: ~72 kB gzip de JS total.
- Funciona sin conexión para leer en modo demo (localStorage).
- Textos en castellano, con tildes y eñes correctas.
- Accesibilidad básica: roles ARIA en los grupos de botones, `aria-pressed`,
  contraste calculado automáticamente sobre el color de marca elegido,
  respeto a `prefers-reduced-motion`.

## 7. Criterios de aceptación del piloto

1. Nebaí registra el día de los 4 peques en **menos de 60 segundos**.
2. Un padre entiende cómo ha ido el día **sin leer instrucciones**.
3. Nadie tiene que mandar un WhatsApp para pedir pañales durante 2 semanas.
4. Cero datos de un peque visibles para la familia equivocada.
