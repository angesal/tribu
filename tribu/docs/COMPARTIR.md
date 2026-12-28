# Cómo enseñarle Tribu a una madre de día

Guía práctica para pasar de "tengo una app" a "quiero esto para septiembre".

---

## 1. Lo que hay que conseguir en 60 segundos

No estás vendiendo software. Estás vendiendo **dejar de escribir cuatro
WhatsApps cada tarde**. El momento en que se convence no es cuando ve la
pantalla de inicio: es cuando **registra el día de los 4 peques ella misma
en el móvil y tarda medio minuto**.

Así que el objetivo de cualquier canal es el mismo: que **toque la app**,
no que la vea.

## 2. El canal: una URL pública, abierta en su móvil

En orden, de mejor a peor:

| Canal | Cuándo usarlo |
|---|---|
| **URL pública de la demo** por WhatsApp | Siempre. Es la opción por defecto |
| **Vídeo de 25 segundos** | Para quien no va a pinchar un enlace de alguien que no conoce |
| **Enseñárselo en persona**, en tu móvil | El que más convierte. Reserva para las 3-4 primeras |
| Captura de pantalla suelta | Solo como anzuelo dentro del mensaje |
| PDF o presentación | No. Nadie abre un PDF de una app |

Cosas que **no** funcionan aquí: pedirle que se registre antes de ver nada,
mandarle un repositorio de GitHub, o pedirle que instale algo.

### Importante sobre el enlace de esta conversación

La demo publicada en Claude es **privada**: solo se abre si le das acceso
desde el menú *Share*, y requiere cuenta. Sirve para enseñárselo a alguien
de confianza, **no** para un cliente potencial. Para eso, despliega la demo
pública como se explica abajo.

## 3. Publicar la demo (5 minutos, gratis, sin git)

1. Entra en **netlify.com/drop**.
2. Arrastra el fichero **`tribu-demo-netlify.zip`**.
3. Te da una URL del tipo `algo-random-12345.netlify.app`.
4. *Site settings → Change site name* → ponle `tribu-demo`.
   Queda `https://tribu-demo.netlify.app`.

Ya está. Es pública, no pide contraseña, funciona en cualquier móvil, y
los datos que ella toque se guardan solo en su teléfono.

> Si prefieres hacerlo desde Git (para que se actualice sola al hacer push),
> está en el `README.md`.

## 4. El truco: un enlace personalizado para cada una

La demo acepta parámetros. Añádelos **antes** del `#`:

```
https://tribu-demo.netlify.app/?casa=La%20Casita%20de%20Ana&lema=Casa%20de%20crianza%20en%20Malasa%C3%B1a&color=6f8060
```

| Parámetro | Qué hace |
|---|---|
| `casa` | El nombre que sale en la cabecera y en la pantalla de acceso |
| `lema` | La frase pequeña de debajo |
| `color` | Color de marca en hex, sin `#` (ej. `6f8060`, `c06b4d`, `5b7fa6`) |

Abre la app **con su nombre y su color ya puestos**. Cuesta 20 segundos
prepararlo y cambia por completo la reacción: deja de ser "una app" y pasa
a ser "mi app". Es lo que mejor funciona de todo esto.

Para elegir color, mira su Instagram y copia el tono que más use.

## 5. El mensaje de WhatsApp

Corto, con una pregunta al final, y sin vender.

> Hola Ana 👋 Soy Ángel, el padre de una peque de la tribu de Nebaí.
>
> He montado una app pequeñita para madres de día, porque las que hay están
> pensadas para escuelas de 40 niños y os cobran por niño.
>
> Te he preparado una demo con el nombre de tu casa, para que la toques sin
> instalar nada ni registrarte: [enlace]
>
> Entra como "Nebaí" para ver lo que verías tú, y luego como "Ángel" para
> ver lo que ven los padres. Son datos de ejemplo, puedes tocar lo que
> quieras.
>
> ¿Me dices qué te falta? Es lo único que necesito 🙏

Tres cosas que hacen que funcione:

- **Dices quién eres y por qué lo has hecho.** No eres una empresa.
- **"Sin instalar nada ni registrarte"** elimina la única objeción real.
- **Pides feedback, no dinero.** Nadie se pone a la defensiva ante eso.

Y una que no debes hacer: **no menciones el precio en el primer mensaje**.
Que primero lo toque.

## 6. Qué decirle si te contesta

- *"¿Cuánto cuesta?"* → 96 € al año, sin límite de niños ni de familias.
  Un mes de prueba. Si entras ahora, precio de fundadora: 69 € congelados.
- *"¿Y mis datos?"* → Están en servidores europeos, no se comparten con
  nadie, y te los puedes llevar cuando quieras. Firmamos el contrato de
  protección de datos que necesitas tener como responsable.
- *"Me falta X"* → **Anótalo y dile cuándo lo tendrá.** Si tres madres de
  día piden lo mismo, constrúyelo. Si lo pide una sola, espera.
- *"Ya uso Tyra"* → No intentes ganar la comparación de funciones. Pregunta
  cuánto paga y cuántas pantallas usa de verdad.

## 7. Sé honesto sobre en qué punto está

Estás enseñando una **demo**, no un producto terminado: no guarda datos en
la nube todavía, no manda notificaciones y no tiene fotos. Dilo.

Decirlo no resta: convierte a la persona en cómplice del proyecto en vez de
en clienta decepcionada dentro de dos semanas. Y a una madre de día, que
trabaja sola, le gusta que la traten como a alguien que ayuda a construir
algo.

## 8. Dónde encontrarlas

- **Instagram**, buscando `#madrededia`, `#casadecrianza`, `#maredediaBCN`.
  Casi todas tienen cuenta y contestan a los DM.
- **Asociaciones**: la red de madres de día Waldorf (`madresdedia.org`) y
  las asociaciones de Navarra, Euskadi y Cataluña.
- **Nebaí**. Las madres de día de un mismo barrio se conocen todas, se
  cubren las bajas entre ellas y se recomiendan familias. Una presentación
  suya vale por veinte mensajes fríos.

## 9. Objetivo realista de la primera tanda

No busques ventas. Busca **cinco conversaciones**. De ahí salen:

- las dos o tres cosas que faltan de verdad (y te ahorras construir diez
  que no),
- una o dos que quieren ser piloto,
- y la frase con la que describen ellas el problema, que es la que deberías
  usar en la web.
