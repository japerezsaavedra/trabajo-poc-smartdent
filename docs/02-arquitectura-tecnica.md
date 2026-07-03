# Arquitectura Tecnica Implementable

## Objetivo

Traducir la arquitectura conceptual del MVP a una estructura tecnica concreta, implementable y mantenible.

La recomendacion general es construir un `monolito modular` con eventos internos, una sola base de datos transaccional y servicios desacoplados a nivel logico.

## Principios De Diseno

1. `Una sola fuente de verdad`: las citas viven en el dominio de citas; la agenda deriva de ellas.
2. `Separacion por modulos`: cada modulo encapsula reglas y casos de uso del negocio.
3. `Eventos internos`: los cambios relevantes emiten eventos para recalculo, auditoria y notificaciones.
4. `Simplicidad primero`: evitar microservicios en el MVP.
5. `Escalabilidad evolutiva`: dejar limites de dominio suficientemente claros para extraer servicios mas adelante si el producto crece.

## Arquitectura Propuesta

### Capas

#### 1. Capa De Presentacion

- `Web Clinica`: interfaz para recepcionista y administracion.
- `Web Dentista`: interfaz para el dentista.
- `App Paciente`: aplicacion movil para consulta de citas y recepcion de notificaciones.

Nota recomendada para MVP:

- puede implementarse una sola `web React` con vistas por rol en lugar de dos frontends separados.

#### 2. Capa De Aplicacion

Backend monolitico con:

- autenticacion,
- autorizacion,
- endpoints REST,
- casos de uso,
- validaciones,
- orquestacion de reglas,
- emision de eventos internos.

#### 3. Capa De Infraestructura

- `PostgreSQL` para persistencia principal,
- `Firebase Cloud Messaging` para notificaciones push,
- scheduler o cola para jobs internos,
- sistema de logs estructurados,
- almacenamiento de configuracion y secretos.

## Modulos Del Backend

### 1. Auth Y Usuarios

Responsabilidades:

- login,
- renovacion de sesion,
- gestion de usuarios,
- asignacion de roles,
- control de permisos.

Roles iniciales:

- `admin`
- `recepcionista`
- `dentista`
- `paciente`

### 2. Pacientes

Responsabilidades:

- datos personales,
- medios de contacto,
- relacion con citas,
- datos basicos necesarios para notificaciones.

### 3. Dentistas

Responsabilidades:

- perfil profesional,
- especialidad,
- disponibilidad base,
- asociacion con agenda y atenciones.

### 4. Citas

Responsabilidades:

- crear cita,
- editar cita,
- cancelar cita,
- reprogramar cita,
- validar disponibilidad,
- mantener el estado oficial de la cita.

### 5. Agenda

Responsabilidades:

- mostrar agenda diaria y semanal,
- proyectar ocupacion,
- reflejar estado operativo,
- exponer disponibilidad derivada de citas y bloqueos.

Regla importante:

- `Agenda` no deberia ser otra fuente de verdad distinta de `Citas`.

### 6. Atenciones

Responsabilidades:

- registrar inicio de atencion,
- registrar fin de atencion,
- medir duracion real,
- producir informacion para historicos y predicciones.

### 7. Prediccion

Responsabilidades:

- estimar duracion esperada de proximas atenciones,
- recalcular hora estimada de citas futuras,
- detectar desviaciones relevantes,
- alimentar alertas y notificaciones.

Recomendacion MVP:

- comenzar con reglas heuristicas e historicos, no con ML avanzado.

### 8. Notificaciones

Responsabilidades:

- generar solicitudes de notificacion,
- aplicar plantillas,
- enviar push,
- registrar resultado del envio.

### 9. Auditoria

Responsabilidades:

- guardar quien hizo un cambio,
- guardar cuando lo hizo,
- registrar antes y despues en eventos sensibles,
- soportar trazabilidad minima del negocio.

## Modelo De Dominio Sugerido

Entidades principales:

- `User`
- `Role`
- `Patient`
- `Dentist`
- `Appointment`
- `AppointmentStatus`
- `Attendance`
- `Procedure`
- `Prediction`
- `Notification`
- `Device`
- `AuditLog`

## Estados De Negocio

### Estados De Cita

Estados sugeridos:

- `programada`
- `confirmada`
- `en_espera`
- `en_atencion`
- `finalizada`
- `cancelada`
- `reprogramada`
- `no_asistio`

### Estados De Atencion

- `iniciada`
- `finalizada`

### Estados De Notificacion

- `pendiente`
- `enviada`
- `fallida`
- `leida` si en el futuro se requiere seguimiento en cliente

## Flujo Tecnico Principal

1. Recepcion crea una cita.
2. El backend valida disponibilidad y reglas.
3. La cita se guarda en base de datos.
4. Se emite un evento interno `AppointmentCreated`.
5. La agenda se actualiza como proyeccion del estado.
6. Si corresponde, se genera una confirmacion al paciente.
7. El dentista inicia atencion.
8. Se emite `AttendanceStarted`.
9. El modulo de prediccion recalcula tiempos estimados.
10. Si el cambio supera un umbral, se emite `NotificationRequested`.
11. El modulo de notificaciones envia el mensaje via `FCM`.
12. El sistema registra auditoria y resultado del envio.

## Eventos Internos Recomendados

- `AppointmentCreated`
- `AppointmentRescheduled`
- `AppointmentCancelled`
- `AttendanceStarted`
- `AttendanceFinished`
- `EtaRecalculated`
- `NotificationRequested`
- `NotificationSent`
- `NotificationFailed`

## APIs Iniciales Recomendadas

### Auth

- `POST /auth/login`
- `POST /auth/refresh`
- `GET /me`

### Pacientes

- `GET /patients/:id`
- `POST /patients`
- `PATCH /patients/:id`

### Dentistas

- `GET /dentists`
- `POST /dentists`
- `PATCH /dentists/:id`

### Citas

- `POST /appointments`
- `GET /appointments/:id`
- `PATCH /appointments/:id`
- `PATCH /appointments/:id/reschedule`
- `PATCH /appointments/:id/cancel`

### Agenda

- `GET /agenda/day`
- `GET /agenda/week`

### Atenciones

- `POST /attendances/:appointmentId/start`
- `POST /attendances/:appointmentId/end`

### Notificaciones

- `POST /devices/register`
- `GET /notifications`

## Stack Tecnologico Recomendado

### Frontend

- `React + TypeScript` para web
- `Flutter` para app movil

### Backend

- `NestJS` como recomendacion principal por modularidad y velocidad de arranque
- alternativa viable: `Fastify` o `Express` con TypeScript

### Persistencia

- `PostgreSQL`
- `Prisma` como ORM

### Seguridad

- `JWT` con refresh token
- autorizacion basada en roles

### Integraciones

- `Firebase Cloud Messaging` para push

### Jobs Y Procesos Internos

- scheduler simple para MVP
- `BullMQ` o equivalente si crece la necesidad de trabajos asincronos

## Version Inicial Del Motor Predictivo

Para `v1`, se recomienda una estrategia hibrida basada en reglas:

- tiempo base por procedimiento,
- ajuste por dentista,
- ajuste por historico reciente,
- ajuste por retraso acumulado del dia,
- ajuste por horario o franja.

Esto permite:

- entregar valor rapido,
- generar dataset real,
- medir precision,
- preparar una futura `v2` con modelo mas sofisticado.

## Criterios De Implementacion

- El sistema debe soportar trazabilidad basica desde el primer despliegue.
- Todo cambio de estado critico debe quedar auditado.
- Las notificaciones no deben bloquear el flujo principal.
- Los modulos deben comunicarse por servicios internos y eventos.
- La agenda debe reflejar la realidad operativa sin duplicar logica innecesaria.

## Resultado Esperado

Con esta traduccion tecnica, la arquitectura conceptual se convierte en una base clara para:

- definir entidades,
- crear el backlog,
- dividir trabajo por modulos,
- iniciar implementacion sin sobreingenieria,
- evolucionar el sistema con bajo costo de cambio.
