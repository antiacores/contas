# Changelog

Sigue [Semantic Versioning](https://semver.org/lang/es/).

## Sin publicar

### Nuevo

- Versión demo con datos ficticios, sin registro y sin conexión a Supabase (`npm run dev:demo`).

## 0.25.0 · 2026-12-22

### Nuevo

- Importa el estado de cuenta en PDF, tal como lo da el banco, también si tiene contraseña. Se lee en el dispositivo. Está en Movimientos → Importar.
- Contas reconoce de qué cuenta es, comprueba que lo leído sume los totales del banco cuando el archivo los trae, y agrega los intereses del periodo.
- Al revisar se elige movimiento por movimiento, se cambia la categoría y se marca como traspaso lo que fue a otra cuenta propia, como el pago de una tarjeta.
- No agrega lo que no cambia tu dinero: las compras a meses que ya están en el saldo y lo que mueves a las Cajitas de Nu.
- Sugiere la categoría que usaste la última vez en el mismo comercio.
- Avisa si hay pagos con Apple Pay por completar, para no anotarlos dos veces.

### Cambiado

- Un movimiento ya anotado se reconoce aunque el banco lo registre hasta cinco días antes o después. Antes pedía la misma fecha.
- Lo anterior a la fecha en que agregaste la cuenta se aparta, porque ya está dentro de su saldo inicial.

## 0.24.0 · 2026-12-22

### Nuevo

- Los pagos con Apple Pay se anotan solos. En Configuración → Pagos con Apple Pay están los pasos para crear, una sola vez, una automatización de Atajos en el iPhone.
- La primera vez que llega un pago de una tarjeta, Contas pregunta de qué cuenta es y lo recuerda. Inicio avisa si hay pagos por completar.
- Cada pago toma la categoría que le pusiste la última vez a ese comercio.
- Cada persona tiene su propia clave, que solo sirve para anotar gastos y se puede quitar.

## 0.23.0 · 2026-12-22

### Cambiado

- Inicio muestra los tres presupuestos con más movimientos en el mes, de más a menos. Antes mostraba los más cercanos a su límite; ahora eso solo desempata.

## 0.22.1 · 2026-12-22

### Corregido

- Un abono a una tarjeta de crédito ya no cuenta como ingreso en Inicio, Movimientos, Estadísticas ni en el reporte PDF, aunque se haya registrado como ingreso o venga de un CSV.
- Si otra persona paga tu tarjeta, regístralo como ingreso en la tarjeta: baja lo que debes sin tocar tus cuentas. Si lo pagaste tú, "Pasar a traspaso" lo resta también de tu cuenta.

## 0.22.0 · 2026-12-22

### Nuevo

- Cada persona elige los colores de su app en Configuración → Colores: siete combinaciones listas, o el fondo, la letra y los botones a su gusto. Los neutros siguen siendo los predeterminados.
- Cada color tiene su versión clara y su versión oscura, y se ajusta para que todo se lea bien.
- Los colores se guardan en la cuenta, así que son los mismos en el celular y en la computadora.

## 0.21.0 · 2026-12-22

### Nuevo

- "Ya pagué este mes" en las tarjetas de crédito: la quita de Próximos pagos aunque solo hayas abonado una parte. Lo que falte se suma al siguiente pago, y se puede desmarcar.
- Al tocar una tarjeta en Próximos pagos o en el calendario se abre directo.

## 0.20.0 · 2026-12-22

### Nuevo

- Cada categoría tiene un icono. Contas sugiere uno según el nombre y puedes elegir otro.
- Los movimientos muestran el icono de su categoría, con una flecha verde hacia adentro si es ingreso o terracota hacia afuera si es gasto. También se ve al elegir la categoría.

## 0.19.0 · 2026-12-22

### Nuevo

- Las tarjetas de crédito pueden llevar su día de corte y su día de pago. Contas calcula las siguientes fechas y un aproximado de lo que te tocará pagar.
- El aproximado cuenta lo comprado hasta el corte y, de las compras a meses, solo la mensualidad. No incluye intereses ni comisiones.
- El pago de cada tarjeta aparece en Próximos pagos, en el calendario y en los recordatorios, con sus mensualidades ya incluidas.

## 0.18.0 · 2026-12-22

### Nuevo

- Las suscripciones muestran el logo de casi cualquier servicio, aunque no esté en la lista de sugerencias, como Fitpass. También aparece al escribir el nombre.
- Más servicios sugeridos, como ChatGPT, ViX, Telcel, Totalplay y Rappi Pro.

### Corregido

- Los nombres parecidos ya encuentran su logo, como "Spotify Familiar" o "Disney Plus".

## 0.17.0 · 2026-12-22

### Nuevo

- Una deuda puede estar dentro de una tarjeta, como una compra a meses o un plan de pagos. Al pagarla, el dinero pasa de tu cuenta a la tarjeta y baja lo que debes en las dos, sin contarse como gasto nuevo.
- Si pagaste toda la tarjeta de una vez, elige "Con toda la tarjeta" y solo avanza la deuda.

## 0.16.1 · 2026-12-22

### Corregido

- Ya se puede registrar una tarjeta que debe más que su límite, por ejemplo por intereses, y agregarle más cargos. En vez de impedirlo, Contas dice por cuánto pasas tu límite.

## 0.16.0 · 2026-12-21

### Nuevo

- Foto del comprobante en los movimientos: se toma o se elige en "Agregar nota, etiquetas o foto", y al tocarla se abre completa.
- Las fotos son privadas y se guardan ligeras, sin el lugar donde se tomaron.

## 0.15.1 · 2026-12-21

### Corregido

- Una suscripción o deuda que se paga el 29, 30 o 31 ya no se queda en el 28 después de febrero: vuelve a su día.

## 0.15.0 · 2026-12-21

### Nuevo

- Calendario de pagos: el mes con los días en que toca pagar suscripciones y deudas, y cuánto suman. Se abre desde "Próximos pagos" en Inicio y desde Más.
- Recordatorios: agrega tus pagos al calendario del teléfono, con aviso ese día, 1 día antes o 3 días antes.

## 0.14.0 · 2026-12-21

### Nuevo

- Notas y etiquetas en los movimientos. Aparecen al tocar "Agregar nota o etiquetas", y las etiquetas que más usas se eligen con un toque.
- La búsqueda de movimientos también encuentra por nota y por etiqueta.
- CSV y Excel incluyen nota y etiquetas, y al importar un respaldo de Contas se recuperan.

## 0.13.0 · 2026-12-21

### Nuevo

- Vidrio inspirado en Liquid Glass de Apple, en tonos cálidos: el menú del celular flota en una cápsula, y las hojas, tarjetas, botones y avisos tienen brillo y transparencia.
- Una gota se desliza a la pestaña o la opción elegida.
- Las hojas suben con resorte y se cierran jalándolas hacia abajo desde el título.
- Las pantallas entran por bloques, las cifras principales corren hasta su valor, y las barras y gráficas se dibujan.
- Al guardar, el aviso salta y dibuja su palomita.

### Accesibilidad

- Con "reducir movimiento" no hay animaciones, y con "reducir transparencia" el vidrio se vuelve sólido.
- El texto secundario es un poco más oscuro para leerse bien sobre el fondo nuevo.

## 0.12.1 · 2026-12-21

### Interno

- Once recorridos automáticos en un navegador, contra una base con las migraciones y los permisos de verdad: sesión, privacidad, moneda, tarjetas, gasto con presupuesto, traspaso, suscripción, deuda, ahorro, importar y exportar.

## 0.12.0 · 2026-12-21

### Nuevo

- Traspasos entre cuentas de distinta moneda: se guarda cuánto sale y cuánto llega. Contas propone el monto con el tipo de cambio del día y se puede corregir.
- Al exportar a CSV o Excel aparece el monto recibido, y al importar ese archivo se recupera.

### Mejorado

- La app pide al navegador que conserve la sesión iniciada en el dispositivo.

## 0.11.1 · 2026-12-21

### Corregido

- Los pagos de suscripciones y deudas se guardan completos o no se guardan: ya no pueden quedar a medias si falla la conexión.
- Un mismo pago ya no se puede registrar dos veces desde dos dispositivos.

### Interno

- La estructura de la base de datos está en el repositorio, con pruebas automáticas de pagos y permisos.

## 0.11.0 · 2026-12-21

### Nuevo

- Importar movimientos desde un CSV de tu banco o de un respaldo de Contas.
- Antes de guardar se ve qué se importará, qué parece repetido, qué filas no se pudieron leer y cómo quedarán tus saldos.
- Una importación se puede deshacer completa al terminar.

### Corregido

- El cambio de moneda principal no se guardaba.
- El límite de las tarjetas de crédito no aparecía y se borraba al editar la tarjeta.

## 0.10.0 · 2026-12-21

### Nuevo

- Pantalla Exportar: tus movimientos de un mes, un año o todo el historial, en PDF, Excel o CSV.
- En el celular se abre el menú para compartir o guardar el archivo; en computadora se descarga.

### Seguridad

- Se actualizaron Vite, React Router y otros paquetes con avisos conocidos.

## 0.9.0 · 2026-12-21

### Nuevo

- El botón + registra un movimiento encima de cualquier pantalla: monto primero, categorías más usadas a un toque y tu última cuenta ya elegida.
- Inicio muestra patrimonio, el mes, próximos pagos, presupuestos más apretados y ahorros.
- Buscador en todo el historial, por descripción, categoría, cuenta o monto.
- Pantalla de Estadísticas y pantalla "Más" en el celular.
- Modo oscuro: claro, oscuro o automático.
- Primeros pasos para una cuenta nueva.
- Los ahorros con fecha dicen cuánto apartar al mes; las suscripciones, cuánto suman al mes.

### Cambiado

- Rediseño de todas las pantallas: listas agrupadas, textos más sencillos y mejor contraste.
- Tocar un elemento lo abre para editarlo o eliminarlo.
- El patrimonio ahora incluye lo apartado en ahorros.
- Pagar una suscripción pide confirmación.

### Corregido

- Montos cortados y tarjetas apretadas en el celular.
- Lo registrado después de las 6 p. m. (hora de México) quedaba con fecha de mañana.
- Presupuestos y estadísticas sumaban dólares o euros como si fueran pesos.
- Pagar una suscripción en otra moneda usaba la moneda principal en vez de la de la cuenta.
- Los pagos del día 31 se saltaban los meses cortos.
- Editar un ajuste negativo lo volvía positivo.
- Filtrar por cuenta no mostraba los traspasos recibidos.
- El patrimonio histórico habría salido mal al pasar de 1,000 movimientos.
