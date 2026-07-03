# Modelo Entidad-Relacion Inicial

## Objetivo

Definir el modelo entidad-relacion base del MVP para que sirva como fundamento de:

- la base de datos,
- los modulos del backend,
- las APIs principales,
- las reglas de negocio iniciales.

Este modelo esta pensado para una `v1` del sistema, priorizando claridad y velocidad de implementacion.

## Criterios De Diseno

- `Appointment` es la entidad central del flujo operativo.
- `Agenda` no se modela como fuente de verdad independiente.
- `Attendance` registra la ejecucion real de una cita.
- `Notification` registra lo enviado al paciente.
- `AuditLog` guarda trazabilidad minima.
- `Prediction` permite persistir calculos de ETA y mejora futura.

## Entidades Principales

### 1. User

Representa cualquier usuario autenticable del sistema.

Campos sugeridos:

- `id`
- `email`
- `password_hash`
- `first_name`
- `last_name`
- `phone`
- `is_active`
- `created_at`
- `updated_at`

Relaciones:

- un `User` pertenece a un `Role`
- un `User` puede estar asociado a un `Patient`
- un `User` puede estar asociado a un `Dentist`
- un `User` puede generar muchos `AuditLog`

### 2. Role

Define permisos funcionales del sistema.

Campos sugeridos:

- `id`
- `name`
- `description`
- `created_at`

Valores iniciales:

- `admin`
- `recepcionista`
- `dentista`
- `paciente`

Relaciones:

- un `Role` tiene muchos `User`

### 3. Patient

Representa al paciente como entidad de negocio.

Campos sugeridos:

- `id`
- `user_id` nullable
- `document_type`
- `document_number`
- `first_name`
- `last_name`
- `birth_date`
- `phone`
- `email`
- `address`
- `notes`
- `is_active`
- `created_at`
- `updated_at`

Relaciones:

- un `Patient` puede tener un `User`
- un `Patient` tiene muchas `Appointment`
- un `Patient` tiene muchos `Device`
- un `Patient` tiene muchas `Notification`

### 4. Dentist

Representa al profesional que atiende citas.

Campos sugeridos:

- `id`
- `user_id`
- `license_number`
- `specialty`
- `first_name`
- `last_name`
- `phone`
- `email`
- `is_active`
- `created_at`
- `updated_at`

Relaciones:

- un `Dentist` pertenece a un `User`
- un `Dentist` tiene muchas `Appointment`
- un `Dentist` tiene muchas `Attendance`
- un `Dentist` tiene muchas `Prediction`

### 5. Procedure

Representa el tipo de procedimiento dental o motivo de atencion.

Campos sugeridos:

- `id`
- `name`
- `description`
- `default_duration_minutes`
- `is_active`
- `created_at`
- `updated_at`

Relaciones:

- un `Procedure` tiene muchas `Appointment`
- un `Procedure` puede alimentar muchas `Prediction`

### 6. Appointment

Es la entidad central del agendamiento.

Campos sugeridos:

- `id`
- `patient_id`
- `dentist_id`
- `procedure_id`
- `status`
- `scheduled_start_at`
- `scheduled_end_at`
- `estimated_start_at` nullable
- `estimated_end_at` nullable
- `reason`
- `source`
- `created_by_user_id`
- `updated_by_user_id`
- `cancelled_at` nullable
- `cancellation_reason` nullable
- `rescheduled_from_appointment_id` nullable
- `created_at`
- `updated_at`

Valores utiles de `source`:

- `recepcion`
- `paciente`
- `sistema`

Relaciones:

- una `Appointment` pertenece a un `Patient`
- una `Appointment` pertenece a un `Dentist`
- una `Appointment` pertenece a un `Procedure`
- una `Appointment` puede tener una `Attendance`
- una `Appointment` puede tener muchas `Prediction`
- una `Appointment` puede tener muchas `Notification`
- una `Appointment` puede generar muchos `AuditLog`

### 7. Attendance

Registra lo que realmente ocurrio durante la atencion.

Campos sugeridos:

- `id`
- `appointment_id`
- `dentist_id`
- `started_at`
- `ended_at` nullable
- `actual_duration_minutes` nullable
- `status`
- `notes`
- `created_at`
- `updated_at`

Estados sugeridos:

- `iniciada`
- `finalizada`

Relaciones:

- una `Attendance` pertenece a una `Appointment`
- una `Attendance` pertenece a un `Dentist`

### 8. Prediction

Guarda resultados del calculo estimado para una cita.

Campos sugeridos:

- `id`
- `appointment_id`
- `dentist_id`
- `predicted_start_at`
- `predicted_end_at`
- `predicted_duration_minutes`
- `delay_minutes`
- `model_version`
- `input_snapshot` JSON
- `created_at`

Relaciones:

- una `Prediction` pertenece a una `Appointment`
- una `Prediction` pertenece a un `Dentist`

Nota:

- para `v1`, el campo `model_version` puede contener algo como `rules-v1`

### 9. Device

Representa un dispositivo movil registrado para recibir notificaciones.

Campos sugeridos:

- `id`
- `patient_id`
- `platform`
- `push_token`
- `device_name`
- `last_seen_at`
- `is_active`
- `created_at`
- `updated_at`

Valores utiles de `platform`:

- `ios`
- `android`

Relaciones:

- un `Device` pertenece a un `Patient`

### 10. Notification

Registra las notificaciones generadas y enviadas.

Campos sugeridos:

- `id`
- `patient_id`
- `appointment_id` nullable
- `type`
- `title`
- `message`
- `status`
- `scheduled_for` nullable
- `sent_at` nullable
- `read_at` nullable
- `delivery_error` nullable
- `payload` JSON nullable
- `created_at`

Tipos utiles:

- `confirmacion`
- `recordatorio`
- `retraso`
- `adelanto`
- `reprogramacion`
- `cancelacion`

Estados sugeridos:

- `pendiente`
- `enviada`
- `fallida`
- `leida`

Relaciones:

- una `Notification` pertenece a un `Patient`
- una `Notification` puede pertenecer a una `Appointment`

### 11. AuditLog

Registra trazabilidad de acciones sensibles del sistema.

Campos sugeridos:

- `id`
- `actor_user_id`
- `entity_type`
- `entity_id`
- `action`
- `before_data` JSON nullable
- `after_data` JSON nullable
- `metadata` JSON nullable
- `created_at`

Valores utiles de `action`:

- `create`
- `update`
- `cancel`
- `reschedule`
- `start_attendance`
- `finish_attendance`
- `send_notification`

Relaciones:

- un `AuditLog` pertenece a un `User` actor

## Relacion Entre Entidades

Resumen principal:

- `Role` 1:N `User`
- `User` 1:0..1 `Patient`
- `User` 1:0..1 `Dentist`
- `Patient` 1:N `Appointment`
- `Dentist` 1:N `Appointment`
- `Procedure` 1:N `Appointment`
- `Appointment` 1:0..1 `Attendance`
- `Appointment` 1:N `Prediction`
- `Patient` 1:N `Device`
- `Patient` 1:N `Notification`
- `Appointment` 1:N `Notification`
- `User` 1:N `AuditLog`

## Diagrama ER Simplificado

```text
Role --------< User --------- AuditLog
                | \
                |  \
                |   \------ Dentist ------< Attendance
                |
                \-------- Patient ------< Device
                        |
                        +------< Appointment >------ Procedure
                                 |
                                 +------ Attendance
                                 |
                                 +------< Prediction
                                 |
                                 +------< Notification
```

## Estados De Negocio Relevantes

### Appointment.status

Valores sugeridos:

- `programada`
- `confirmada`
- `en_espera`
- `en_atencion`
- `finalizada`
- `cancelada`
- `reprogramada`
- `no_asistio`

### Reglas Minimas De Transicion

- `programada -> confirmada`
- `programada -> cancelada`
- `programada -> reprogramada`
- `programada -> en_espera`
- `confirmada -> en_espera`
- `en_espera -> en_atencion`
- `en_atencion -> finalizada`
- `confirmada -> no_asistio`

### Attendance.status

- `iniciada`
- `finalizada`

### Notification.status

- `pendiente`
- `enviada`
- `fallida`
- `leida`

## Tablas Minimas Para El MVP

Si se busca arrancar rapido, estas tablas deberian existir desde el primer diseno:

- `roles`
- `users`
- `patients`
- `dentists`
- `procedures`
- `appointments`
- `attendances`
- `predictions`
- `devices`
- `notifications`
- `audit_logs`

## Reglas Importantes De Modelado

- `Appointment` debe guardar tanto horario programado como horario estimado.
- `Attendance` no reemplaza a `Appointment`; la complementa.
- `Prediction` debe guardar historico de calculos, no solo el ultimo valor.
- `Notification` debe guardar resultado de entrega.
- `AuditLog` debe registrar acciones sensibles desde la primera version.
- `Agenda` debe resolverse como consulta o proyeccion, no como tabla obligatoria inicial.

## Indices Recomendados

Para buen rendimiento inicial:

- indice por `appointments.patient_id`
- indice por `appointments.dentist_id`
- indice por `appointments.status`
- indice por `appointments.scheduled_start_at`
- indice compuesto por `appointments.dentist_id + scheduled_start_at`
- indice por `attendances.appointment_id`
- indice por `notifications.patient_id`
- indice por `devices.patient_id`
- indice por `audit_logs.actor_user_id`

## Decisiones Abiertas

Estas decisiones pueden cerrarse despues, pero conviene tenerlas presentes:

- si `Patient` y `Dentist` reutilizan siempre `User` o pueden existir sin cuenta activa
- si la disponibilidad del dentista se modela desde el inicio o se calcula solo por citas
- si `Procedure` sera catalogo fijo o editable por administracion
- si se quiere versionar formalmente las transiciones de estado
- si se necesitara una tabla adicional de historial de cambios de cita

## Recomendacion De Implementacion

El siguiente paso natural despues de este documento es convertirlo en uno de estos dos artefactos:

1. esquema `Prisma`
2. backlog de entidades y endpoints

Si el objetivo es empezar a construir ya, recomiendo avanzar primero con el `schema.prisma`, porque eso obliga a cerrar tipos, relaciones y restricciones reales.
