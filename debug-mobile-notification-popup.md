[OPEN] Debug session: `mobile-notification-popup`

## Sintoma
- La notificacion se crea en la API y aparece en la web, pero no se ve en la app movil como popup o no se refleja al llegar.

## Alcance
- App movil Expo / React Native
- Flujo web -> API -> movil

## Hipotesis
- A. La app movil no esta consultando la API real y queda usando datos `fallback`.
- B. La app si consulta la API, pero no detecta la nueva notificacion por el estado de `primedNotificationsRef` o por IDs ya marcados.
- C. La app detecta la notificacion, pero `scheduleNotificationAsync()` no se ejecuta por permisos/canal de Android.
- D. La app ejecuta la notificacion local, pero el emulador/dispositivo no la muestra visualmente en foreground.
- E. El `patientId` consultado por la app no coincide con el paciente al que se envia la notificacion desde web/API.

## Plan
- Instrumentar recepcion de citas, consulta de notificaciones, deteccion de nuevas notificaciones y disparo local.
- Reproducir con una notificacion nueva enviada desde la web/API.
- Analizar evidencia y aplicar el ajuste minimo solo despues de confirmar la causa.
