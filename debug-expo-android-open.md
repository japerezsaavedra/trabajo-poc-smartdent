# Debug Session: expo-android-open

Status: [OPEN]

## Sintoma
- La app React Native en Expo Go no abre correctamente en el emulador Android.
- Se observa pantalla de carga o pantalla azul de error en Expo Go.

## Contexto
- Proyecto: `/Users/jperez/Documents/Magister`
- App movil: `apps/mobile`
- Emulador detectado: `emulator-5554`

## Hipotesis iniciales
1. Expo Go no logra resolver o descargar el bundle desde la URL usada por Metro.
2. La app carga el bundle, pero falla en runtime por una excepcion JavaScript temprana.
3. La redirección `adb reverse` o la conectividad del emulador hacia Metro/API no está estable.
4. Expo Go entra en estado inconsistente por relanzamientos previos y necesita evidencia directa del proceso de carga.
5. La conexión a la API desde Android provoca un error inicial que deja la experiencia bloqueada.

## Evidencia pendiente
- Estado real de Metro durante apertura desde Expo Go.
- Logs filtrados del runtime JS de la app.
- Estado de conectividad del emulador hacia `127.0.0.1:8082` y `10.0.2.2:3010`.

## Proximo paso
- Agregar instrumentacion minima en la app movil para reportar el punto exacto de arranque, carga de citas y fallos de red.
