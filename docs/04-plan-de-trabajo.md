# Plan De Trabajo Para Comenzar

## Objetivo

Convertir la idea del MVP en una secuencia concreta de trabajo para iniciar el proyecto sin bloquearse en definiciones eternas ni perder tiempo en sobreingenieria.

Este plan esta pensado para arrancar de inmediato con foco en:

- decisiones minimas obligatorias,
- primeros entregables reales,
- orden correcto de implementacion,
- criterios para saber si se esta avanzando bien.

## Resultado Esperado Del Arranque

Al terminar esta etapa inicial, el equipo deberia tener:

- alcance del MVP definido,
- stack tecnico acordado,
- estructura base del proyecto creada,
- modelo de datos inicial claro,
- backlog priorizado,
- primer flujo funcional listo para construirse.

## Regla Principal

Antes de desarrollar funcionalidades complejas, primero deben quedar cerradas estas cuatro definiciones:

1. Que incluye el MVP y que queda fuera.
2. Cuales son las entidades principales.
3. Cuales son los estados de una cita.
4. Cual sera el stack tecnologico final.

Si esas cuatro cosas no estan definidas, el desarrollo se va a dispersar.

## Plan De Trabajo Por Etapas

### Etapa 1. Cierre Funcional Del MVP

Duracion sugerida:

- 1 a 2 dias

Objetivo:

- definir exactamente que se construye en la primera version.

Tareas:

- listar funcionalidades obligatorias,
- listar funcionalidades deseables pero no criticas,
- dejar fuera todo lo que no sea necesario para validar el flujo principal,
- definir actores y permisos iniciales,
- definir criterio de exito del MVP.

Entregables:

- alcance del MVP,
- lista de exclusiones,
- actores y permisos base,
- criterio de exito.

Checklist de cierre:

- recepcion puede agendar citas,
- dentista puede iniciar y finalizar atencion,
- sistema puede recalcular una hora estimada basica,
- paciente puede recibir una notificacion por cambio relevante.

### Etapa 2. Definicion Tecnica Base

Duracion sugerida:

- 1 a 2 dias

Objetivo:

- tomar las decisiones tecnicas que afectan toda la construccion.

Tareas:

- confirmar stack del frontend web,
- confirmar stack del backend,
- confirmar stack de la app movil,
- definir estrategia de autenticacion,
- definir base de datos,
- definir integracion de notificaciones,
- acordar estructura del repositorio.

Decision recomendada:

- `React + TypeScript` para web,
- `Flutter` para movil,
- `NestJS + Prisma + PostgreSQL` para backend,
- `JWT` para auth,
- `Firebase Cloud Messaging` para push.

Entregables:

- stack acordado,
- decisiones tecnicas base documentadas,
- estructura inicial del monorepo definida.

### Etapa 3. Modelo De Dominio Y Datos

Duracion sugerida:

- 2 dias

Objetivo:

- modelar correctamente el negocio antes de codificar.

Tareas:

- definir entidades principales,
- definir relaciones,
- definir estados de cita,
- definir eventos relevantes,
- definir campos minimos por entidad,
- identificar datos sensibles y auditables.

Entidades minimas:

- `User`
- `Role`
- `Patient`
- `Dentist`
- `Appointment`
- `Attendance`
- `Notification`
- `Device`
- `AuditLog`

Estados minimos de cita:

- `programada`
- `confirmada`
- `en_espera`
- `en_atencion`
- `finalizada`
- `cancelada`
- `reprogramada`

Entregables:

- modelo entidad-relacion inicial,
- estados y transiciones,
- tabla de eventos de negocio.

### Etapa 4. Preparacion Del Proyecto

Duracion sugerida:

- 1 a 2 dias

Objetivo:

- dejar la base tecnica lista para empezar a construir.

Tareas:

- crear repositorio o monorepo,
- crear apps base,
- configurar TypeScript y herramientas del proyecto,
- preparar entorno local,
- configurar variables de entorno,
- conectar base de datos,
- preparar migraciones,
- dejar CI minima si aplica.

Entregables:

- estructura del proyecto corriendo,
- backend inicial levantado,
- frontend inicial levantado,
- app movil creada,
- base de datos conectada.

### Etapa 5. Primer Vertical Slice

Duracion sugerida:

- 4 a 6 dias

Objetivo:

- construir el primer flujo completo util de punta a punta.

Flujo recomendado:

1. Recepcion inicia sesion.
2. Recepcion registra paciente.
3. Recepcion crea cita.
4. Sistema valida disponibilidad.
5. Agenda muestra la cita creada.

Tareas:

- login por rol,
- CRUD minimo de pacientes,
- CRUD minimo de dentistas,
- crear cita,
- listar agenda diaria,
- manejo de errores basicos,
- persistencia real en base de datos.

Entregables:

- primer flujo funcional real,
- backend persistiendo datos,
- pantalla de agenda visible,
- validaciones iniciales funcionando.

### Etapa 6. Flujo Clinico

Duracion sugerida:

- 3 a 5 dias

Objetivo:

- capturar la operacion clinica real.

Tareas:

- dentista ve pacientes del dia,
- registrar inicio de atencion,
- registrar fin de atencion,
- actualizar estado de cita,
- guardar duracion real,
- registrar auditoria basica.

Entregables:

- flujo clinico funcional,
- historico basico de atenciones,
- cambios de estado visibles en agenda.

### Etapa 7. Inteligencia Operativa v1

Duracion sugerida:

- 3 a 5 dias

Objetivo:

- agregar el primer valor diferencial del sistema.

Tareas:

- definir logica ETA `v1`,
- calcular retraso acumulado,
- recalcular horario estimado para siguientes citas,
- definir umbral de cambio relevante,
- registrar evento de recalculo.

Regla recomendada para iniciar:

- tiempo base por procedimiento,
- ajuste por dentista,
- ajuste por retraso acumulado del dia,
- ajuste por historico reciente.

Entregables:

- ETA `v1` funcionando,
- recalculo disparado por atenciones,
- datos historicos utilizables para mejora futura.

### Etapa 8. Notificaciones Al Paciente

Duracion sugerida:

- 3 a 4 dias

Objetivo:

- cerrar el ciclo de comunicacion con el paciente.

Tareas:

- registrar dispositivo movil,
- integrar `FCM`,
- crear plantilla de notificacion,
- disparar notificacion cuando el ETA cambie sobre el umbral,
- mostrar proxima cita en la app.

Entregables:

- envio de notificaciones,
- app paciente mostrando datos utiles,
- historial basico de notificaciones.

## Plan De La Primera Semana

Si el trabajo empieza hoy, esta es la mejor secuencia para la primera semana:

### Dia 1

- cerrar alcance del MVP,
- acordar stack tecnico,
- definir modulos principales.

### Dia 2

- definir entidades,
- definir estados de cita,
- definir relaciones y reglas de transicion.

### Dia 3

- crear repositorio o monorepo,
- levantar backend base,
- configurar base de datos y migraciones.

### Dia 4

- crear frontend web base,
- implementar auth inicial,
- crear estructura de modulos.

### Dia 5

- implementar pacientes,
- implementar dentistas,
- dejar listo el modulo de citas.

## Priorizacion Del Backlog Inicial

### Prioridad Alta

- autenticacion,
- usuarios y roles,
- pacientes,
- dentistas,
- citas,
- agenda diaria.

### Prioridad Media

- atenciones,
- auditoria basica,
- ETA `v1`.

### Prioridad Baja Dentro Del MVP Inicial

- mejoras visuales,
- reportes avanzados,
- metricas complejas,
- modelo de ML avanzado.

## Riesgos A Evitar Desde El Inicio

- intentar resolver IA compleja sin datos reales,
- separar servicios demasiado temprano,
- no definir estados del negocio,
- empezar por la app paciente antes de tener el flujo interno estable,
- construir agenda y citas como si fueran dominios independientes.

## Criterios Para Saber Si Vamos Bien

- cada semana debe cerrar con algo visible funcionando,
- la base de datos debe evolucionar con migraciones claras,
- cada modulo debe tener una responsabilidad definida,
- el flujo `crear cita -> ver agenda -> iniciar atencion -> recalcular ETA -> notificar` debe mantenerse como eje del producto.

## Siguiente Paso Recomendado

Lo mas conveniente despues de este plan es crear cualquiera de estos tres artefactos:

1. `modelo entidad-relacion`
2. `backlog en epicas e historias de usuario`
3. `estructura inicial del monorepo`

Si se quiere empezar a construir ya, el siguiente mejor paso es el `modelo entidad-relacion`, porque de ahi salen la base de datos, los modulos y gran parte de las APIs.
