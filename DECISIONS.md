# DECISIONS: registro de decisiones

## D-001 · Seguir con Vite en lugar de Next.js

- **Fecha:** 2026-12-21
- **Decisión:** La app se queda en React + Vite, aunque el documento maestro menciona Next.js.
- **Motivo:** Contas vive detrás de un inicio de sesión y habla directo con Supabase, así que no aprovecha lo principal de Next.js (páginas generadas en el servidor). Migrar costaría rehacer rutas, sesión y PWA sin que se note al usarla.
- **Cuándo revisarla:** si hace falta código de servidor propio (avisos push, tareas programadas) que no convenga poner en Supabase.

## D-002 · Escala de espacios original de Tailwind

- **Fecha:** 2026-12-21
- **Decisión:** Se quitaron los valores propios de `--spacing-1` a `--spacing-8`.
- **Motivo:** En Tailwind 4 esos valores también controlan anchos y altos. Al cambiar solo algunos, `p-4` medía 32 px y `p-10` 40 px; de ahí las tarjetas apretadas y los montos cortados en el celular. La escala original ya sigue el sistema de 8 puntos.

## D-003 · Fechas en la hora local

- **Fecha:** 2026-12-21
- **Decisión:** Las fechas se calculan con `src/lib/dates.ts`, en la hora del dispositivo.
- **Motivo:** `toISOString()` usa UTC: en México, un gasto registrado después de las 6 de la tarde quedaba con fecha de mañana.

## D-004 · Los ahorros cuentan en el patrimonio

- **Fecha:** 2026-12-21
- **Decisión:** Patrimonio = cuentas − lo que se debe en tarjetas + dinero apartado en ahorros. La pantalla de Deudas **no** se resta.
- **Motivo:** Apartar dinero lo descuenta de la cuenta, pero sigue siendo de la persona. Las deudas no se restan porque una compra a meses suele estar ya en el saldo de la tarjeta y se contaría dos veces.

## D-005 · Si falta el tipo de cambio, se avisa

- **Fecha:** 2026-12-21
- **Decisión:** Se usa el último tipo de cambio guardado; si no hay ninguno, esa moneda no se suma y la pantalla lo dice.
- **Motivo:** Antes, 100 dólares se sumaban como 100 pesos sin avisar.

## D-006 · Caché con TanStack Query

- **Fecha:** 2026-12-21
- **Decisión:** Las consultas pasan por TanStack Query y, después de guardar, se refresca todo lo que está en pantalla.
- **Motivo:** Volver a una pantalla ya no muestra "Cargando…", y registrar un gasto actualiza saldos, presupuestos y totales a la vez. La caché se borra al cerrar sesión.
- **Alternativa descartada:** una caché propia; es fácil equivocarse y habría que mantenerla.

## D-007 · Gráficas propias, sin Recharts

- **Fecha:** 2026-12-21
- **Decisión:** Las tres gráficas son HTML y SVG propios. El pastel de categorías pasó a barras ordenadas.
- **Motivo:** Recharts pesaba más que el resto de Inicio junto. Las barras se comparan mejor que un pastel y no necesitan un color por categoría (el sistema de diseño pide máximo cuatro).

## D-008 · Tema guardado en el dispositivo

- **Fecha:** 2026-12-21
- **Decisión:** Claro, oscuro o automático se guarda en el dispositivo; claro es el inicial.
- **Motivo:** Se aplica antes de pintar la pantalla, sin destellos, y permite usar oscuro en el celular y claro en la computadora.

## D-009 · Los archivos se crean en el dispositivo

- **Fecha:** 2026-12-21
- **Decisión:** CSV, Excel (`write-excel-file`) y PDF (`jsPDF`) se generan en el navegador. Lo de Excel y PDF se descarga hasta que se usa y no se guarda para abrir sin conexión.
- **Motivo:** Los datos financieros no pasan por ningún servicio externo y no hace falta un servidor propio. El código para PDF pesa cerca de 390 kB; cargarlo siempre haría más lenta la app.
- **Detalles:** Cada movimiento es una fila y su monto lleva signo visto desde "Cuenta", así que un traspaso aparece como salida. El PDF usa siempre los colores claros, definidos en `pdf.ts`, y omite emojis porque su fuente no los incluye.
- **Alternativa descartada:** imprimir la pantalla como PDF; en la app instalada en iPhone es poco confiable.

## D-010 · Importar siempre pasa por una revisión

- **Fecha:** 2026-12-21
- **Decisión:** El archivo se lee en el dispositivo y nada se guarda hasta que la persona ve los movimientos, los posibles repetidos y el saldo final de cada cuenta. Se guarda todo o nada, y al terminar se puede deshacer.
- **Repetidos:** Es repetido lo que tiene la misma cuenta, fecha y monto que algo ya registrado, sin mirar la descripción: lo que una persona anota como "Café", el banco lo llama de otra forma. Se cuentan, así que dos cafés iguales el mismo día no se confunden si solo uno estaba registrado.
- **Lo que no hace:** no crea cuentas ni categorías, para no llenar la app de nombres del banco. Pregunta a qué cuenta corresponde cada nombre y deja sin categoría lo que no reconoce.
- **Alternativa descartada:** leer también Excel; obliga a otra librería y cualquier hoja se puede guardar como CSV.

## D-011 · Los pagos se registran en una función de la base

- **Fecha:** 2026-12-21
- **Decisión:** Pagar una suscripción o una deuda llama a `pay_subscription` o `pay_debt`, que cambian todas las tablas en una sola operación.
- **Motivo:** La app hacía dos o tres cambios seguidos. Si la conexión fallaba en medio, quedaba el gasto sin avanzar la fecha, y al reintentar se cobraba dos veces.
- **Pagos repetidos:** la app envía la fecha de pago que muestra; si en la base ya es otra, el pago se rechaza.
- **Permisos:** las funciones corren con los permisos de quien las llama, no con los de administración.

## D-012 · Un traspaso entre monedas guarda los dos montos

- **Fecha:** 2026-12-21
- **Decisión:** `movements.transfer_amount` guarda lo que llega, en la moneda de la cuenta destino. Vacío significa que llegó lo mismo que salió.
- **Motivo:** Con un solo monto, uno de los dos saldos quedaba mal. Guardar lo que llegó de verdad incluye la comisión y el tipo de cambio del banco.
- **Alternativas descartadas:** guardar el tipo de cambio, porque el redondeo no siempre da el saldo del banco; registrar un gasto y un ingreso, porque infla los gastos del mes.

## D-013 · Los recorridos usan una base de verdad, no respuestas simuladas

- **Fecha:** 2026-12-21
- **Decisión:** Playwright recorre la app contra un Postgres con nuestras migraciones, abierto con PostgREST, que es lo que usa Supabase. Solo se simulan el inicio de sesión, el tipo de cambio y la fecha.
- **Motivo:** Los errores más serios que ha tenido la app estaban entre ella y la base: la moneda que no se guardaba y el límite que se borraba. Con respuestas simuladas no se habrían visto.
- **Alternativa descartada:** el Supabase local completo; levanta una docena de servicios y aquí hacen falta dos.

## D-014 · Vidrio y animaciones hechos con CSS

- **Fecha:** 2026-12-21
- **Decisión:** Antía pidió animaciones vistosas y el estilo Liquid Glass de Apple. Reemplaza la regla anterior de animaciones muy sutiles; la paleta cálida no cambia.
- **Cómo:** todo es CSS, sin librería de animación. El desenfoque real va solo en lo que flota (menú y hojas); las tarjetas son translúcidas sin desenfoque y el fondo está quieto, para no gastar batería ni trabar el deslizamiento.
- **Límite:** Safari no permite a una página doblar la imagen de atrás como el vidrio de iOS. Se imita con desenfoque, brillo en el filo y sombra.
- **Cifras:** corren desde cero solo la primera vez; después, únicamente si el dinero cambió. Ver el patrimonio sigue tomando menos de un segundo.
- **Alternativa descartada:** Motion (antes Framer Motion); pesa más de lo que aporta para estos efectos.

## D-015 · Las etiquetas son texto dentro del movimiento

- **Fecha:** 2026-12-21
- **Decisión:** `movements.tags` guarda una lista de palabras, en minúsculas. No hay tabla ni pantalla de etiquetas.
- **Motivo:** Se crean al escribirlas, sin nada que administrar. Para ordenar los gastos ya están las categorías; las etiquetas sirven para encontrar cosas que las cruzan, como un viaje.
- **Al registrar:** nota y etiquetas empiezan escondidas, para que un gasto siga tomando menos de 5 segundos.
- **Alternativa descartada:** una tabla de etiquetas; permitiría cambiarles el nombre de una vez, pero pide otra pantalla y más consultas.

## D-016 · Los recordatorios los da el calendario del teléfono

- **Fecha:** 2026-12-21
- **Decisión:** Contas crea un archivo `.ics` con un evento que se repite por cada suscripción y deuda. El teléfono avisa aunque la app esté cerrada.
- **Motivo:** No necesita servidor, permisos ni cambios en la base, y sirve en iPhone, Android y computadora.
- **Límite:** es una copia. Si un pago cambia o se cancela en Contas, hay que cambiarlo también en el calendario.
- **Alternativas descartadas:** avisos push, porque piden un servidor que los mande cada día (queda para después); un calendario al que suscribirse, porque deja los pagos en una dirección que cualquiera con el enlace puede leer.

## D-017 · El día de pago se guarda aparte de la fecha

- **Fecha:** 2026-12-21
- **Decisión:** `payment_day` guarda el día del mes en que toca pagar una suscripción o deuda. Solo se usa cuando la próxima fecha es fin de mes; en los demás casos manda la fecha.
- **Motivo:** Un pago del 31 cae el 28 en febrero. Con la fecha sola no se sabe que era del 31, y los siguientes se quedaban en 28.
- **Alternativa descartada:** tratar todo fin de mes como "último día"; movería al 31 los pagos que de verdad son del 28 o del 30.

## D-018 · Las fotos de comprobantes viven en Storage de Supabase

- **Fecha:** 2026-12-21
- **Decisión:** Cada foto va a un espacio privado, en la carpeta de su dueño, y el movimiento guarda solo la ruta. Para verla se pide un enlace que caduca en una hora.
- **Antes de subirla:** el teléfono la reduce a 1600 px y la convierte a JPEG. Pesa menos y pierde los datos de la cámara, como la ubicación.
- **Límite:** si se borra una cuenta completa, las fotos de sus movimientos se quedan guardadas, sin nada que las muestre.
- **Alternativa descartada:** guardar la foto dentro de la base; la haría crecer rápido y volvería lenta la lista de movimientos.

## D-019 · El límite de crédito avisa, no bloquea

- **Fecha:** 2026-12-22
- **Decisión:** Una tarjeta puede deber más que su límite, al darla de alta y al registrar gastos. Contas muestra por cuánto se pasó.
- **Motivo:** Antía tiene tarjetas así por los intereses. Contas anota lo que ya pasó en el banco; si no lo acepta, los saldos quedan mal.

## D-020 · Pagar una compra a meses es un traspaso a la tarjeta

- **Fecha:** 2026-12-22
- **Decisión:** `debts.card_id` dice en qué tarjeta está una deuda. Su pago se guarda como traspaso de la cuenta a la tarjeta; el de una deuda aparte sigue siendo un gasto.
- **Motivo:** La compra ya está en el saldo de la tarjeta. Como gasto se contaba dos veces y la tarjeta nunca bajaba.
- **Pagar todo junto:** quien paga la tarjeta completa registra un solo traspaso y marca la mensualidad con "Con toda la tarjeta", que no crea otro movimiento.
- **Sin llave foránea:** con dos llaves hacia `accounts`, la versión publicada dejaría de mostrar las deudas mientras se une el PR.

## D-021 · El logo de un servicio se busca por su nombre

- **Fecha:** 2026-12-22
- **Decisión:** Si un servicio no está en la lista de Contas, su nombre se manda a logo.dev para pedir el logo. Si no existe, se ven las iniciales.
- **Motivo:** Antía quiere ver el logo de todo lo que paga, y una lista propia nunca estaría completa.
- **Privacidad:** logo.dev recibe el nombre escrito, nunca montos, fechas ni cuentas. Los nombres comunes, como "Renta" o "Psicóloga", no se mandan.
- **Límite:** logo.dev elige la empresa de nombre más parecido y a veces se equivoca ("CFE" daba el logo de otra). Se corrige agregando el servicio a `services.ts` con su página.

## D-022 · Lo que tocará pagar de una tarjeta se calcula, no se guarda

- **Fecha:** 2026-12-22
- **Decisión:** Se guardan solo el día de corte y el de pago (`cutoff_day`, `due_day`). El aproximado es lo que se debe, menos lo comprado después del corte y menos las mensualidades que aún no llegan.
- **Qué representa:** el pago para no generar intereses, no el mínimo. No adivina intereses ni comisiones, porque cada banco los cobra distinto.
- **Compras a meses:** en el calendario y los recordatorios, su mensualidad va dentro del pago de la tarjeta; aparte se contaría dos veces.
- **Si no cuadra:** cuando la tarjeta debe menos que lo que falta de sus compras a meses, no se muestra un monto. Se explica qué revisar y las mensualidades siguen apareciendo aparte.
- **Pago vencido:** pasada la fecha, lo que no se registró como pagado se suma al siguiente pago.

## D-023 · El icono de una categoría se sugiere por su nombre

- **Fecha:** 2026-12-22
- **Decisión:** `categories.icon` guarda solo el icono elegido a mano. Vacío, la app muestra el sugerido por el nombre, así que las categorías que ya existían tienen icono sin tocar sus datos.
- **Sugerencia:** es una lista de palabras en `src/features/categories/icons.ts`, sin servicios externos. Gana la primera palabra conocida del nombre; si no hay ninguna, se ve una etiqueta.
- **Gasto o ingreso:** en los movimientos, una flecha pequeña junto al icono lo distingue por forma y color. El monto de un gasto sigue sin color, para que la lista no parezca una alarma.
- **Alternativa descartada:** emojis; son muy coloridos y cambian en cada teléfono.

## D-024 · Una tarjeta se marca como pagada a mano

- **Fecha:** 2026-12-22
- **Decisión:** `paid_through` guarda la fecha límite del pago que la persona dio por hecho. Mientras no llegue la siguiente, la tarjeta no sale en los pagos pendientes, aunque se haya abonado solo una parte.
- **Lo que falta:** no se perdona ni se esconde. Sigue en el saldo y se suma al siguiente pago.
- **Alternativa descartada:** quitarla sola al detectar un abono; quien paga en dos partes dejaría de ver lo que le falta.

## D-025 · Cada persona elige tres colores y Contas calcula el resto

- **Fecha:** 2026-12-22
- **Decisión:** `user_settings` guarda el color del fondo, de la letra y de los botones. Con ellos, `src/lib/colors/palette.ts` calcula toda la paleta, en claro y en oscuro. Vacíos, se ven los neutros de `index.css`, que son los predeterminados.
- **Siempre se lee:** se respeta el tono elegido, pero su luz se ajusta hasta tener contraste 4.5 sobre cualquier fondo de la app. Las pruebas lo revisan con combinaciones malas a propósito, como amarillo sobre blanco.
- **Qué no cambia:** los tonos de éxito, aviso y error, porque significan algo, y el PDF.
- **Dónde se guarda:** los colores van en la cuenta, porque son de la persona. Claro u oscuro sigue en el dispositivo (D-008), que además guarda una copia de los colores para abrir sin un destello neutro; se borra al cerrar sesión.
- **Alternativa descartada:** elegir por separado los colores del modo oscuro; duplica las decisiones y casi nadie las afinaría.

## D-026 · Lo que entra a una tarjeta no es un ingreso

- **Fecha:** 2026-12-22
- **Decisión:** Un movimiento de tipo ingreso en una tarjeta de crédito baja lo que se debe, pero no suma en los ingresos. Tampoco resta de los gastos.
- **Motivo:** Es un pago con dinero que ya se contó al recibirlo, o que puso otra persona directo en la tarjeta. Las devoluciones y bonificaciones tampoco son dinero ganado.
- **Cómo registrarlo:** si lo pagó otra persona, como ingreso en la tarjeta: ninguna cuenta propia baja. Si salió de una cuenta propia, como traspaso. La app ofrece el cambio, pero no lo hace sola porque no sabe quién pagó.

## D-027 · Inicio muestra los presupuestos más usados

- **Fecha:** 2026-12-22
- **Decisión:** De los presupuestos, Inicio enseña los tres cuya categoría tiene más gastos registrados en el mes. Si empatan, va primero el más cerca de su límite.
- **Motivo:** Antía quiere ver a la mano las categorías que usa todos los días. Antes salían los más apretados, y un pago único como la renta ocupaba el primer lugar todo el mes.
- **Consecuencia:** un presupuesto rebasado con pocos movimientos puede no verse en Inicio; sigue en Presupuestos.

## D-028 · Los pagos con Apple Pay llegan por Atajos

- **Fecha:** 2026-12-22
- **Decisión:** Una automatización de Atajos manda cada compra directo a la función `register_wallet_payment` de la base, y queda como un gasto normal. No hay otro servidor.
- **Quién es:** el iPhone no tiene sesión, así que manda una clave personal (`wallet_access`). La inventa la base y solo sirve para agregar gastos. Se guarda sin cifrar para poder copiarla otra vez; solo la ve su dueño.
- **Qué cuenta es:** Wallet manda el nombre de la tarjeta, no el de la cuenta. La persona la elige con el primer pago y queda en `wallet_cards`.
- **Si falta algo:** un pago sin cuenta, sin monto o en otra moneda espera en `wallet_payments` y no cuenta hasta completarlo. Contas no convierte la moneda, porque el banco cobra con su propio tipo de cambio.
- **Límites:** Atajos solo avisa al acercar el iPhone a la terminal; no cubre compras en línea ni la tarjeta física. También puede avisar de pagos rechazados, y no los distingue.
- **Alternativas descartadas:** conectarse al banco, porque esos servicios son para empresas y cuestan demasiado; pedir la sesión en el iPhone, porque caduca y daría acceso a todo.

## D-029 · El estado de cuenta en PDF se lee en el dispositivo

- **Fecha:** 2026-12-22
- **Decisión:** `pdf.js` saca el texto y su posición; `statement.ts` lo convierte en la misma tabla que un CSV, así que la revisión de D-010 es una sola. Se descarga hasta que alguien elige un PDF.
- **Motivo:** Los bancos de Antía entregan PDF, no CSV. El archivo y su contraseña no salen del dispositivo.
- **Sin reglas por banco, mientras se pueda:** un renglón que empieza con fecha y termina con monto. Las tarjetas de crédito en México comparten un formato oficial, y eso ayuda. Lo particular de un banco está comentado en su lugar.
- **Comprobación:** si el archivo trae totales, se comparan al centavo con lo leído. Si no cuadran, se avisa.
- **Repetidos:** cambia D-010. Es repetido lo que tiene la misma cuenta y monto con hasta cinco días de diferencia, empezando por la fecha más cercana. Un pago de tarjeta también se reconoce si se hizo en varios traspasos. En un respaldo de Contas la fecha sigue siendo exacta.
- **Lo que no se agrega solo:** las compras a meses y sus mensualidades, porque ya están en el saldo (D-020), y lo anterior a la cuenta, porque está en su saldo inicial.
- **Traspasos:** se sugieren, no se deciden, porque el banco no dice de quién es la tarjeta que se pagó (D-026).
- **Alternativa descartada:** mandar el PDF a un servicio que lo interprete; sacaría datos financieros del dispositivo.

## D-030 · La demo simula el servidor en el navegador

- **Fecha:** 2026-12-28
- **Decisión:** `src/demo/` reemplaza `fetch` y contesta las consultas a Supabase desde tablas en memoria. Las pantallas y sus consultas son las mismas de la app, sin cambios.
- **Motivo:** Que alguien pueda probar Contas sin registrarse, sin tocar la base real y sin mantener otra app.
- **Seguro:** la demo usa una dirección que no existe (`.env.demo`) y no abre si encuentra otra. La app normal no incluye nada de esta carpeta.
- **Costo:** las vistas y las funciones de la base están repetidas en `src/demo/database.ts`; hay que cambiarlas en los dos lados.
- **Alternativa descartada:** una cuenta compartida en Supabase; cualquiera podría cambiar lo que ven los demás.
