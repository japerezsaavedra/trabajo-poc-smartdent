import {
  AppointmentSource,
  AppointmentStatus,
  PrismaClient,
  RoleName,
} from '@prisma/client';

const prisma = new PrismaClient();

function addBusinessDays(date: Date, days: number) {
  const result = new Date(date);
  let remaining = days;

  while (remaining > 0) {
    result.setUTCDate(result.getUTCDate() + 1);
    const day = result.getUTCDay();

    if (day >= 1 && day <= 5) {
      remaining -= 1;
    }
  }

  return result;
}

function adjustEtaOffset(baseOffset: number, cycle: number, index: number) {
  if (cycle === 0) {
    return baseOffset;
  }

  const pattern = [4, -3, 6, -2, 5, -4];
  const variation = pattern[(cycle + index) % pattern.length];

  return Math.max(-12, Math.min(32, baseOffset + variation));
}

async function main() {
  const roles = [
    { name: RoleName.admin, description: 'Administrador del sistema' },
    {
      name: RoleName.recepcionista,
      description: 'Gestiona agenda y coordinacion de citas',
    },
    { name: RoleName.dentista, description: 'Registra atenciones clinicas' },
    { name: RoleName.paciente, description: 'Consulta sus citas y avisos' },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  await prisma.procedure.createMany({
    data: [
      {
        name: 'Limpieza dental',
        description: 'Higiene y profilaxis general',
        defaultDurationMinutes: 30,
      },
      {
        name: 'Revision general',
        description: 'Control preventivo y evaluacion inicial',
        defaultDurationMinutes: 20,
      },
      {
        name: 'Endodoncia',
        description: 'Tratamiento de conducto',
        defaultDurationMinutes: 60,
      },
      {
        name: 'Ortodoncia',
        description: 'Control y ajuste de ortodoncia',
        defaultDurationMinutes: 45,
      },
    ],
    skipDuplicates: true,
  });

  const dentists = [
    {
      licenseNumber: 'DEN-1001',
      firstName: 'Maria',
      lastName: 'Soto',
      specialty: 'Odontologia general',
      email: 'maria.soto@clinica.local',
      phone: '+56911111111',
    },
    {
      licenseNumber: 'DEN-1002',
      firstName: 'Carlos',
      lastName: 'Rios',
      specialty: 'Endodoncia',
      email: 'carlos.rios@clinica.local',
      phone: '+56922222222',
    },
    {
      licenseNumber: 'DEN-1003',
      firstName: 'Valentina',
      lastName: 'Mora',
      specialty: 'Ortodoncia',
      email: 'valentina.mora@clinica.local',
      phone: '+56923333333',
    },
  ];

  for (const dentist of dentists) {
    await prisma.dentist.upsert({
      where: { licenseNumber: dentist.licenseNumber },
      update: dentist,
      create: dentist,
    });
  }

  const patients = [
    {
      documentType: 'rut',
      documentNumber: 'PAC-1001',
      firstName: 'Maria',
      lastName: 'Lopez',
      email: 'maria.lopez@clinica.local',
      phone: '+56933333333',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1002',
      firstName: 'Juan',
      lastName: 'Perez',
      email: 'juan.perez@clinica.local',
      phone: '+56944444444',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1003',
      firstName: 'Ana',
      lastName: 'Torres',
      email: 'ana.torres@clinica.local',
      phone: '+56955555555',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1004',
      firstName: 'Camila',
      lastName: 'Fuentes',
      email: 'camila.fuentes@clinica.local',
      phone: '+56966666661',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1005',
      firstName: 'Luis',
      lastName: 'Medina',
      email: 'luis.medina@clinica.local',
      phone: '+56966666662',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1006',
      firstName: 'Daniela',
      lastName: 'Araya',
      email: 'daniela.araya@clinica.local',
      phone: '+56966666663',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1007',
      firstName: 'Tomas',
      lastName: 'Silva',
      email: 'tomas.silva@clinica.local',
      phone: '+56966666664',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1008',
      firstName: 'Fernanda',
      lastName: 'Navarro',
      email: 'fernanda.navarro@clinica.local',
      phone: '+56966666665',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1009',
      firstName: 'Sebastian',
      lastName: 'Vega',
      email: 'sebastian.vega@clinica.local',
      phone: '+56966666666',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1010',
      firstName: 'Paula',
      lastName: 'Herrera',
      email: 'paula.herrera@clinica.local',
      phone: '+56966666667',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1011',
      firstName: 'Ignacia',
      lastName: 'Campos',
      email: 'ignacia.campos@clinica.local',
      phone: '+56966666668',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1012',
      firstName: 'Matias',
      lastName: 'Contreras',
      email: 'matias.contreras@clinica.local',
      phone: '+56966666669',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1013',
      firstName: 'Josefa',
      lastName: 'Ramirez',
      email: 'josefa.ramirez@clinica.local',
      phone: '+56966666670',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1014',
      firstName: 'Nicolas',
      lastName: 'Pizarro',
      email: 'nicolas.pizarro@clinica.local',
      phone: '+56966666671',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1015',
      firstName: 'Catalina',
      lastName: 'Saez',
      email: 'catalina.saez@clinica.local',
      phone: '+56966666672',
    },
    {
      documentType: 'rut',
      documentNumber: 'PAC-1016',
      firstName: 'Vicente',
      lastName: 'Molina',
      email: 'vicente.molina@clinica.local',
      phone: '+56966666673',
    },
  ];

  for (const patient of patients) {
    await prisma.patient.upsert({
      where: { documentNumber: patient.documentNumber },
      update: patient,
      create: patient,
    });
  }

  const patientRows = await prisma.patient.findMany({
    where: {
      documentNumber: {
        in: patients.map((patient) => patient.documentNumber),
      },
    },
    orderBy: { documentNumber: 'asc' },
  });

  const dentistRows = await prisma.dentist.findMany({
    where: {
      licenseNumber: {
        in: dentists.map((dentist) => dentist.licenseNumber),
      },
    },
    orderBy: { licenseNumber: 'asc' },
  });

  const procedureRows = await prisma.procedure.findMany({
    orderBy: { name: 'asc' },
  });

  await prisma.notification.deleteMany({
    where: {
      title: {
        startsWith: '[seed]',
      },
    },
  });

  await prisma.prediction.deleteMany({
    where: {
      modelVersion: 'rules-v1-seed',
    },
  });

  await prisma.appointment.deleteMany({
    where: {
      reason: {
        startsWith: '[seed]',
      },
    },
  });

  const baseDate = new Date();
  baseDate.setUTCHours(0, 0, 0, 0);
  baseDate.setUTCDate(baseDate.getUTCDate() + 1);

  while (baseDate.getUTCDay() === 0 || baseDate.getUTCDay() === 6) {
    baseDate.setUTCDate(baseDate.getUTCDate() + 1);
  }

  const appointmentBlueprints = [
    {
      patientCode: 'PAC-1001',
      dentistCode: 'DEN-1001',
      procedureName: 'Limpieza dental',
      hour: 9,
      minute: 0,
      duration: 30,
      status: 'confirmada' as const,
      etaOffsetMinutes: 0,
      title: 'Cita confirmada',
      notificationType: 'confirmacion' as const,
      justification:
        'Sin desvio relevante. El historial del dentista muestra tiempos consistentes para este procedimiento.',
      factors: [
        ['Historial estable del dentista', '+0'],
        ['Procedimiento de baja complejidad', '+0'],
      ],
    },
    {
      patientCode: 'PAC-1002',
      dentistCode: 'DEN-1002',
      procedureName: 'Endodoncia',
      hour: 9,
      minute: 30,
      duration: 60,
      status: 'en_espera' as const,
      etaOffsetMinutes: 18,
      title: 'Actualizacion de horario',
      notificationType: 'retraso' as const,
      justification:
        'El sistema detecta una endodoncia previa con duracion superior al promedio y proyecta retraso acumulado.',
      factors: [
        ['Duracion historica del procedimiento', '+9'],
        ['Atraso acumulado del box clinico', '+6'],
        ['Carga de agenda del dentista', '+3'],
      ],
    },
    {
      patientCode: 'PAC-1003',
      dentistCode: 'DEN-1001',
      procedureName: 'Revision general',
      hour: 10,
      minute: 0,
      duration: 20,
      status: 'programada' as const,
      etaOffsetMinutes: 6,
      title: 'Recordatorio de cita',
      notificationType: 'recordatorio' as const,
      justification:
        'El paciente anterior registra check-in tardio y el modelo ajusta un pequeno desfase de seguridad.',
      factors: [
        ['Llegada tardia paciente anterior', '+4'],
        ['Margen preventivo del motor', '+2'],
      ],
    },
    {
      patientCode: 'PAC-1004',
      dentistCode: 'DEN-1003',
      procedureName: 'Ortodoncia',
      hour: 10,
      minute: 15,
      duration: 45,
      status: 'confirmada' as const,
      etaOffsetMinutes: -5,
      title: 'Hora disponible antes de lo previsto',
      notificationType: 'adelanto' as const,
      justification:
        'El dentista esta recuperando tiempo y la ortodoncia previa termino antes de lo esperado.',
      factors: [
        ['Atencion previa termino antes', '-3'],
        ['Baja variabilidad del procedimiento', '-2'],
      ],
    },
    {
      patientCode: 'PAC-1005',
      dentistCode: 'DEN-1001',
      procedureName: 'Limpieza dental',
      hour: 10,
      minute: 30,
      duration: 30,
      status: 'programada' as const,
      etaOffsetMinutes: 9,
      title: 'Recordatorio de cita',
      notificationType: 'recordatorio' as const,
      justification:
        'Se observa cola de dos pacientes consecutivos y el motor agrega tiempo de absorcion.',
      factors: [
        ['Presion de cola', '+5'],
        ['Variabilidad por higienizacion profunda', '+4'],
      ],
    },
    {
      patientCode: 'PAC-1006',
      dentistCode: 'DEN-1002',
      procedureName: 'Revision general',
      hour: 11,
      minute: 0,
      duration: 20,
      status: 'programada' as const,
      etaOffsetMinutes: 14,
      title: 'Horario actualizado',
      notificationType: 'retraso' as const,
      justification:
        'La agenda de endodoncia de la manana mantiene una cola de retraso que impacta las revisiones posteriores.',
      factors: [
        ['Retraso heredado del bloque anterior', '+8'],
        ['Cambio de box clinico', '+3'],
        ['Buffer operativo', '+3'],
      ],
    },
    {
      patientCode: 'PAC-1007',
      dentistCode: 'DEN-1003',
      procedureName: 'Ortodoncia',
      hour: 11,
      minute: 15,
      duration: 45,
      status: 'en_atencion' as const,
      etaOffsetMinutes: 7,
      title: 'Seguimiento en tiempo real',
      notificationType: 'recordatorio' as const,
      justification:
        'La atencion esta en curso con pequenas pausas operativas; se recalcula ETA en tiempo real.',
      factors: [
        ['Atencion en curso', '+4'],
        ['Ajuste de instrumental', '+3'],
      ],
    },
    {
      patientCode: 'PAC-1008',
      dentistCode: 'DEN-1001',
      procedureName: 'Revision general',
      hour: 11,
      minute: 30,
      duration: 20,
      status: 'programada' as const,
      etaOffsetMinutes: 3,
      title: 'Cita confirmada',
      notificationType: 'confirmacion' as const,
      justification:
        'El modelo mantiene una variacion minima porque la agenda vuelve a rango normal.',
      factors: [
        ['Desvio menor normalizado', '+1'],
        ['Disponibilidad del dentista', '+2'],
      ],
    },
    {
      patientCode: 'PAC-1009',
      dentistCode: 'DEN-1002',
      procedureName: 'Endodoncia',
      hour: 12,
      minute: 0,
      duration: 60,
      status: 'reprogramada' as const,
      etaOffsetMinutes: 25,
      title: 'Horario actualizado',
      notificationType: 'reprogramacion' as const,
      justification:
        'El motor marca alta complejidad clinica y recomienda mover la cita a una ventana con menor saturacion.',
      factors: [
        ['Complejidad del tratamiento', '+11'],
        ['Disponibilidad restringida del especialista', '+8'],
        ['Redistribucion de agenda', '+6'],
      ],
    },
    {
      patientCode: 'PAC-1010',
      dentistCode: 'DEN-1003',
      procedureName: 'Limpieza dental',
      hour: 12,
      minute: 30,
      duration: 30,
      status: 'cancelada' as const,
      etaOffsetMinutes: 0,
      title: 'Cancelacion registrada',
      notificationType: 'cancelacion' as const,
      justification:
        'La cita se libera por cancelacion del paciente y el sistema propone reasignar el bloque disponible.',
      factors: [
        ['Cancelacion informada por paciente', '+0'],
      ],
    },
    {
      patientCode: 'PAC-1011',
      dentistCode: 'DEN-1001',
      procedureName: 'Limpieza dental',
      hour: 13,
      minute: 0,
      duration: 30,
      status: 'confirmada' as const,
      etaOffsetMinutes: -8,
      title: 'Hora disponible antes de lo previsto',
      notificationType: 'adelanto' as const,
      justification:
        'Se detecta hueco operativo despues de una cancelacion y el motor anticipa la atencion.',
      factors: [
        ['Bloque liberado en agenda', '-5'],
        ['Dentista disponible', '-3'],
      ],
    },
    {
      patientCode: 'PAC-1012',
      dentistCode: 'DEN-1002',
      procedureName: 'Revision general',
      hour: 13,
      minute: 15,
      duration: 20,
      status: 'programada' as const,
      etaOffsetMinutes: 11,
      title: 'Recordatorio de cita',
      notificationType: 'recordatorio' as const,
      justification:
        'El check-in probable del paciente y la cola del especialista sugieren una espera moderada.',
      factors: [
        ['Probabilidad de llegada justa', '+4'],
        ['Cola de especialista', '+5'],
        ['Margen de recepcion', '+2'],
      ],
    },
    {
      patientCode: 'PAC-1013',
      dentistCode: 'DEN-1003',
      procedureName: 'Ortodoncia',
      hour: 13,
      minute: 30,
      duration: 45,
      status: 'programada' as const,
      etaOffsetMinutes: 16,
      title: 'Actualizacion de horario',
      notificationType: 'retraso' as const,
      justification:
        'El motor detecta secuencia de controles largos de ortodoncia y aumenta el tiempo esperado.',
      factors: [
        ['Controles previos extensos', '+7'],
        ['Cambio de sillin clinico', '+4'],
        ['Riesgo de ajuste adicional', '+5'],
      ],
    },
    {
      patientCode: 'PAC-1014',
      dentistCode: 'DEN-1001',
      procedureName: 'Revision general',
      hour: 14,
      minute: 0,
      duration: 20,
      status: 'programada' as const,
      etaOffsetMinutes: 5,
      title: 'Recordatorio de cita',
      notificationType: 'recordatorio' as const,
      justification:
        'La agenda entra en zona estable, pero el motor conserva un pequeno buffer por limpieza previa.',
      factors: [
        ['Buffer por cierre parcial del box', '+3'],
        ['Variacion ligera del flujo', '+2'],
      ],
    },
    {
      patientCode: 'PAC-1015',
      dentistCode: 'DEN-1002',
      procedureName: 'Endodoncia',
      hour: 14,
      minute: 30,
      duration: 60,
      status: 'confirmada' as const,
      etaOffsetMinutes: 20,
      title: 'Actualizacion de horario',
      notificationType: 'retraso' as const,
      justification:
        'El sistema combina alta duracion esperada, especialista con retraso y pausa clinica previa.',
      factors: [
        ['Duracion historica extendida', '+10'],
        ['Atraso del especialista', '+7'],
        ['Pausa clinica', '+3'],
      ],
    },
    {
      patientCode: 'PAC-1016',
      dentistCode: 'DEN-1003',
      procedureName: 'Limpieza dental',
      hour: 15,
      minute: 0,
      duration: 30,
      status: 'programada' as const,
      etaOffsetMinutes: -4,
      title: 'Cita confirmada',
      notificationType: 'confirmacion' as const,
      justification:
        'El motor anticipa un cierre de jornada eficiente y sugiere leve adelanto de atencion.',
      factors: [
        ['Agenda con hueco final', '-2'],
        ['Salida anticipada del bloque anterior', '-2'],
      ],
    },
  ];

  const demoAppointmentBlueprints = Array.from({ length: 3 }, (_, cycle) =>
    appointmentBlueprints.map((blueprint, index) => ({
      ...blueprint,
      status:
        cycle === 0
          ? blueprint.status
          : blueprint.status === 'cancelada'
            ? ('programada' as const)
            : blueprint.status,
      etaOffsetMinutes: adjustEtaOffset(blueprint.etaOffsetMinutes, cycle, index),
      title:
        cycle === 0
          ? blueprint.title
          : `${blueprint.title} ${cycle === 1 ? 'seguimiento' : 'ajuste'}`,
    })),
  ).flat();

  const createdAppointments = [];

  for (const [index, blueprint] of demoAppointmentBlueprints.entries()) {
    const patient = patientRows.find(
      (item) => item.documentNumber === blueprint.patientCode,
    );
    const dentist = dentistRows.find(
      (item) => item.licenseNumber === blueprint.dentistCode,
    );
    const procedure = procedureRows.find((item) => item.name === blueprint.procedureName);

    if (!patient || !dentist || !procedure) {
      continue;
    }

    const scheduledStartAt = addBusinessDays(baseDate, index % 30);
    scheduledStartAt.setUTCHours(blueprint.hour, blueprint.minute, 0, 0);

    const scheduledEndAt = new Date(scheduledStartAt);
    scheduledEndAt.setUTCMinutes(
      scheduledEndAt.getUTCMinutes() + blueprint.duration,
    );

    const estimatedStartAt = new Date(scheduledStartAt);
    estimatedStartAt.setUTCMinutes(
      estimatedStartAt.getUTCMinutes() + blueprint.etaOffsetMinutes,
    );

    const estimatedEndAt = new Date(estimatedStartAt);
    estimatedEndAt.setUTCMinutes(
      estimatedEndAt.getUTCMinutes() + blueprint.duration,
    );

    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        dentistId: dentist.id,
        procedureId: procedure.id,
        status: blueprint.status as AppointmentStatus,
        scheduledStartAt,
        scheduledEndAt,
        estimatedStartAt,
        estimatedEndAt,
        reason: `[seed] ${blueprint.procedureName} de ${patient.firstName}`,
        source: AppointmentSource.recepcion,
        cancelledAt:
          blueprint.status === 'cancelada' ? new Date(baseDate) : null,
        cancellationReason:
          blueprint.status === 'cancelada'
            ? 'Paciente reagenda por viaje laboral'
            : null,
      },
      include: {
        patient: true,
        dentist: true,
        procedure: true,
      },
    });

    await prisma.prediction.create({
      data: {
        appointmentId: appointment.id,
        dentistId: dentist.id,
        predictedStartAt: estimatedStartAt,
        predictedEndAt: estimatedEndAt,
        predictedDurationMinutes: blueprint.duration,
        delayMinutes: blueprint.etaOffsetMinutes,
        modelVersion: 'rules-v1-seed',
        inputSnapshot: {
          justification: blueprint.justification,
          factors: blueprint.factors.map(([label, impact]) => ({
            label,
            impact,
          })),
          confidence: Math.max(
            64,
            Math.min(96, 76 + Math.abs(blueprint.etaOffsetMinutes)),
          ),
          thresholdMinutes: 10,
        },
      },
    });

    createdAppointments.push(appointment);
  }

  const notifications = createdAppointments.map((appointment, index) => {
    const blueprint = demoAppointmentBlueprints[index];
    const messages = {
      confirmacion: `Hola ${appointment.patient.firstName}, tu cita de ${appointment.procedure.name} fue confirmada para las ${appointment.scheduledStartAt.toISOString().slice(11, 16)}. El horario se mantiene estable.`,
      recordatorio: `Recordatorio: ${appointment.patient.firstName}, te esperamos a las ${appointment.scheduledStartAt.toISOString().slice(11, 16)} para ${appointment.procedure.name}. Puedes revisar tu hora estimada en la app.`,
      retraso: `${appointment.patient.firstName}, tu hora estimada cambia a las ${appointment.estimatedStartAt?.toISOString().slice(11, 16)} por ajuste en la agenda clinica.`,
      adelanto: `${appointment.patient.firstName}, tu atencion podria adelantarse. Nuevo horario estimado: ${appointment.estimatedStartAt?.toISOString().slice(11, 16)}.`,
      reprogramacion: `${appointment.patient.firstName}, tu cita fue movida a una nueva ventana para reducir tu espera esperada.`,
      cancelacion: `${appointment.patient.firstName}, registramos la cancelacion de tu cita y pronto te contactaremos para reagendar.`,
    };

    return {
      patientId: appointment.patientId,
      appointmentId: appointment.id,
      type: blueprint.notificationType,
      title: blueprint.title,
      message: messages[blueprint.notificationType],
      status: 'enviada' as const,
      scheduledFor: appointment.scheduledStartAt,
      sentAt: new Date(appointment.createdAt.getTime() + index * 60000),
      payload: {
        channel: 'push',
        patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
        procedureName: appointment.procedure.name,
        predictiveJustification: blueprint.justification,
      },
    };
  });

  await prisma.notification.createMany({
    data: notifications,
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
