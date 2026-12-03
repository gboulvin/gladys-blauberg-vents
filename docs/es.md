# Blauberg / Vents

Ventilación Blauberg VentoExpert

Controle su ventilación Blauberg VentoExpert (también vendida con la marca Vents) desde Gladys, **en local**: Gladys habla con la unidad por UDP en su red doméstica, sin cuenta en la nube.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Blauberg / Vents** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección IP**: la dirección local de la unidad (asígnele una fija en su router).
- **Identificador** y **Contraseña**: los valores de fábrica son `DEFAULT_DEVICEID` y `1111`; use los suyos si los cambió en la app Vents.
- **Puerto UDP**: 4000 salvo cambio.
- **Intervalo de actualización**: frecuencia de lectura (mínimo un minuto).

El botón **Probar la conexión** comprueba que la unidad responde.

## Dispositivos

Un dispositivo, **Blauberg VentoExpert**, aparece en el descubrimiento en cuanto se indica la dirección IP. Incluye: Encendido/Apagado, Velocidad (1-3), Velocidad manual (%), Modo (ventilación, recuperación de calor, impulsión) y dos sensores de solo lectura: Filtro por cambiar y Alarma.

## Escenas y paneles

- **Disparadores**: _Filtro por cambiar_ y _Alarma de ventilación_ (alarma o advertencia, filtrable por nivel). Se activan cuando aparece el aviso, no en cada lectura.
- **Acciones**: encender/apagar, ajustar la velocidad, ajustar el modo, actualizar el estado.
- **Widget** _Ventilación_: estado, velocidad, modo, filtro y alarma, con botones Encender/Apagar y velocidades 1 a 3.

## Notas

- La unidad debe ser accesible desde la máquina de Gladys por el puerto UDP 4000 (misma red, sin aislamiento de clientes Wi-Fi).
- Los números de parámetro siguen el protocolo público de Blauberg; algunos modelos no admiten todos los parámetros y los no admitidos se omiten.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-blauberg-vents/issues).
