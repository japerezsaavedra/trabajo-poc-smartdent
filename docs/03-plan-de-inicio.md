# Plan De Inicio Del Proyecto

## Objetivo

Definir una ruta concreta para iniciar el desarrollo del MVP del sistema inteligente de gestion de citas dentales sin perder foco ni caer en sobreingenieria.

## Enfoque General

La estrategia recomendada es construir primero el `nucleo transaccional`, luego cerrar el `flujo operativo real` y despues incorporar el `valor diferencial` del producto: estimaciones y notificaciones inteligentes.

Orden de prioridad:

1. Operar el negocio.
2. Registrar la atencion real.
3. Calcular tiempos estimados.
4. Notificar cambios al paciente.

## Fases Recomendadas

### Fase 1. Aterrizaje Y Definicion

Objetivo:

- convertir el concepto en decisiones implementables.

Trabajo esperado:

- definir alcance real del MVP,
- cerrar modelo de dominio,
- definir estados y transiciones,
- decidir stack tecnico final,
- acordar roles y permisos,
- bosquejar interfaces minimas.

Entregables:

- documento de alcance,
- definicion de entidades,
- mapa de modulos,
- estados del negocio,
- backlog inicial.

### Fase 2. Base Del Sistema

Objetivo:

- dejar operativa la base del sistema para que recepcion pueda trabajar.

Trabajo esperado:

- crear estructura de repositorios o monorepo,
- configurar backend,
- configurar base de datos y migraciones,
- implementar autenticacion,
- crear modulo de usuarios y roles,
- crear modulo de pacientes,
- crear modulo de dentistas,
- crear modulo de citas,
- construir agenda diaria simple.

Entregables:

- login funcional,
- gestion basica de pacientes,
- gestion basica de dentistas,
- creacion y edicion de citas,
- agenda diaria visible.

### Fase 3. Flujo Operativo Real

Objetivo:

- reflejar lo que realmente pasa durante la atencion.

Trabajo esperado:

- registrar inicio de atencion,
- registrar fin de atencion,
- actualizar estados de cita,
- recalcular agenda,
- emitir eventos internos,
- almacenar datos historicos utiles para prediccion.

Entregables:

- panel de dentista con flujo de atencion,
- estados actualizados en agenda,
- historial basico de duracion real de atenciones.

### Fase 4. Valor Diferencial Del Producto

Objetivo:

- incorporar inteligencia operativa y comunicacion al paciente.

Trabajo esperado:

- implementar ETA `v1`,
- definir umbrales de cambio relevante,
- integrar notificaciones push,
- registrar dispositivos moviles,
- mostrar proxima cita y actualizaciones en app paciente.

Entregables:

- calculo de hora estimada,
- envio de notificaciones,
- visualizacion de cambios en app movil.

### Fase 5. Validacion Y Mejora

Objetivo:

- mejorar precision, estabilidad y visibilidad del sistema.

Trabajo esperado:

- medir precision del ETA,
- revisar tiempos reales por procedimiento y dentista,
- afinar reglas,
- agregar auditoria mas completa,
- fortalecer logs y monitoreo,
- priorizar backlog de `v2`.

Entregables:

- metricas iniciales,
- mejoras de precision,
- backlog validado para evolucion del producto.

## Orden Recomendado De Construccion

Si el proyecto empezara de inmediato, este seria el orden sugerido:

1. Modelo de datos
2. Auth y roles
3. Pacientes
4. Dentistas
5. Citas
6. Agenda
7. Inicio y fin de atencion
8. ETA `v1`
9. Notificaciones push
10. App paciente

## Backlog Inicial Priorizado

Historias o capacidades base:

- crear usuario y autenticarse por rol,
- registrar paciente,
- registrar dentista,
- crear cita con validacion de disponibilidad,
- listar agenda del dia,
- reprogramar cita,
- cancelar cita,
- iniciar atencion,
- finalizar atencion,
- recalcular hora estimada,
- notificar al paciente si cambia su horario,
- mostrar proxima cita en la app.

## Propuesta De Sprints

### Sprint 1. Nucleo Transaccional

Objetivo:

- dejar el sistema util para recepcion aunque aun no exista inteligencia ni push.

Alcance:

- estructura del proyecto,
- base de datos,
- migraciones,
- autenticacion,
- usuarios y roles,
- pacientes,
- dentistas,
- crear y listar citas,
- agenda diaria simple.

Resultado esperado:

- recepcion ya puede operar con el sistema.

### Sprint 2. Operacion Clinica

Objetivo:

- capturar la realidad de la atencion y actualizar agenda.

Alcance:

- inicio de atencion,
- fin de atencion,
- cambios de estado,
- auditoria basica,
- vista de dentista,
- historico de duraciones.

Resultado esperado:

- el sistema ya entiende retrasos y progreso operativo.

### Sprint 3. Inteligencia Y Comunicacion

Objetivo:

- entregar la propuesta de valor diferencial.

Alcance:

- ETA `v1`,
- reglas de recalculo,
- umbrales de alerta,
- registro de dispositivo movil,
- integracion `FCM`,
- app paciente con proxima cita,
- notificaciones por cambio relevante.

Resultado esperado:

- el paciente recibe informacion actualizada de forma automatica.

## Criterios De Diseno Que No Deben Perderse

- `Citas` es la fuente de verdad del agendamiento.
- `Agenda` es una vista operativa derivada.
- `Atenciones` modifica estados y produce datos historicos.
- `Prediccion` propone ETA, no reemplaza el dominio transaccional.
- `Notificaciones` consume eventos y registra resultado de envio.
- `Auditoria` debe existir desde el inicio, aunque sea en forma simple.

## Riesgos De Ejecucion

- intentar construir ML complejo demasiado temprano,
- separar servicios antes de validar el MVP,
- duplicar logica entre citas y agenda,
- no definir estados antes del desarrollo,
- postergar seguridad y auditoria hasta demasiado tarde.

## Recomendacion Final De Inicio

Para comenzar de forma solida:

1. Cerrar el modelo de dominio y estados.
2. Crear la base del backend y la base de datos.
3. Construir el flujo de citas y agenda.
4. Agregar atenciones y datos historicos.
5. Incorporar ETA y notificaciones.

## Definicion De Exito Del MVP

Se puede considerar que el MVP esta listo cuando:

- recepcion agenda y modifica citas,
- dentista registra inicio y fin de atencion,
- el sistema recalcula una hora estimada basica,
- el paciente recibe notificaciones cuando su horario cambia,
- el equipo puede medir si las estimaciones ayudan a mejorar la operacion.
