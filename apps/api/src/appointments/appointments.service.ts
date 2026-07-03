import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CancelAppointmentDto,
  CreateAppointmentDto,
  ListAppointmentsQueryDto,
  RescheduleAppointmentDto,
} from './appointments.controller';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAppointmentDto) {
    this.validateRange(dto.scheduledStartAt, dto.scheduledEndAt);
    await this.assertReferences(dto.patientId, dto.dentistId, dto.procedureId);
    await this.assertDentistAvailability(
      dto.dentistId,
      dto.scheduledStartAt,
      dto.scheduledEndAt,
    );

    return this.prisma.appointment.create({
      data: {
        patientId: dto.patientId,
        dentistId: dto.dentistId,
        procedureId: dto.procedureId,
        scheduledStartAt: dto.scheduledStartAt,
        scheduledEndAt: dto.scheduledEndAt,
        estimatedStartAt: dto.scheduledStartAt,
        estimatedEndAt: dto.scheduledEndAt,
        reason: dto.reason,
        source: dto.source,
        status: AppointmentStatus.programada,
        createdByUserId: dto.createdByUserId,
        updatedByUserId: dto.createdByUserId,
      },
      include: this.defaultInclude,
    });
  }

  findAll(query: ListAppointmentsQueryDto) {
    const where: Prisma.AppointmentWhereInput = {};

    if (query.patientId) {
      where.patientId = query.patientId;
    }

    if (query.dentistId) {
      where.dentistId = query.dentistId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.date) {
      const { startAt, endAt } = this.getDayRange(query.date);

      where.scheduledStartAt = {
        gte: startAt,
        lt: endAt,
      };
    }

    return this.prisma.appointment.findMany({
      where,
      include: this.defaultInclude,
      orderBy: [{ scheduledStartAt: 'asc' }],
    });
  }

  findAgendaByDay(date?: string, dentistId?: string) {
    const { startAt, endAt } = this.getDayRange(date);

    return this.prisma.appointment.findMany({
      where: {
        dentistId: dentistId || undefined,
        scheduledStartAt: {
          gte: startAt,
          lt: endAt,
        },
      },
      include: this.defaultInclude,
      orderBy: [{ scheduledStartAt: 'asc' }],
    });
  }

  async findOne(id: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: this.defaultInclude,
    });

    if (!appointment) {
      throw new NotFoundException(`Cita ${id} no encontrada`);
    }

    return appointment;
  }

  async reschedule(id: string, dto: RescheduleAppointmentDto) {
    const current = await this.findOne(id);
    this.validateRange(dto.scheduledStartAt, dto.scheduledEndAt);

    await this.assertDentistAvailability(
      current.dentistId,
      dto.scheduledStartAt,
      dto.scheduledEndAt,
      id,
    );

    return this.prisma.appointment.update({
      where: { id },
      data: {
        scheduledStartAt: dto.scheduledStartAt,
        scheduledEndAt: dto.scheduledEndAt,
        estimatedStartAt: dto.scheduledStartAt,
        estimatedEndAt: dto.scheduledEndAt,
        reason: dto.reason ?? current.reason,
        status: AppointmentStatus.reprogramada,
        updatedByUserId: dto.updatedByUserId,
      },
      include: this.defaultInclude,
    });
  }

  async cancel(id: string, dto: CancelAppointmentDto) {
    await this.findOne(id);

    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.cancelada,
        cancelledAt: new Date(),
        cancellationReason: dto.cancellationReason,
        updatedByUserId: dto.updatedByUserId,
      },
      include: this.defaultInclude,
    });
  }

  private validateRange(startAt: Date, endAt: Date) {
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      throw new BadRequestException('Las fechas de la cita deben ser validas');
    }

    if (endAt <= startAt) {
      throw new BadRequestException(
        'La hora de termino debe ser posterior a la hora de inicio',
      );
    }
  }

  private getDayRange(date?: string) {
    const selectedDate = date ? new Date(date) : new Date();

    if (Number.isNaN(selectedDate.getTime())) {
      throw new BadRequestException('La fecha debe tener un formato valido');
    }

    const isDateOnly = Boolean(date && /^\d{4}-\d{2}-\d{2}$/.test(date));
    const startAt = new Date(selectedDate);
    const endAt = new Date(selectedDate);

    if (isDateOnly) {
      startAt.setUTCHours(0, 0, 0, 0);
      endAt.setUTCHours(0, 0, 0, 0);
      endAt.setUTCDate(endAt.getUTCDate() + 1);
    } else {
      startAt.setHours(0, 0, 0, 0);
      endAt.setHours(0, 0, 0, 0);
      endAt.setDate(endAt.getDate() + 1);
    }

    return { startAt, endAt };
  }

  private async assertReferences(
    patientId: string,
    dentistId: string,
    procedureId: string,
  ) {
    const [patient, dentist, procedure] = await Promise.all([
      this.prisma.patient.findUnique({ where: { id: patientId } }),
      this.prisma.dentist.findUnique({ where: { id: dentistId } }),
      this.prisma.procedure.findUnique({ where: { id: procedureId } }),
    ]);

    if (!patient) {
      throw new NotFoundException(`Paciente ${patientId} no encontrado`);
    }

    if (!dentist) {
      throw new NotFoundException(`Dentista ${dentistId} no encontrado`);
    }

    if (!procedure) {
      throw new NotFoundException(
        `Procedimiento ${procedureId} no encontrado`,
      );
    }
  }

  private async assertDentistAvailability(
    dentistId: string,
    scheduledStartAt: Date,
    scheduledEndAt: Date,
    excludeAppointmentId?: string,
  ) {
    const overlap = await this.prisma.appointment.findFirst({
      where: {
        dentistId,
        id: excludeAppointmentId ? { not: excludeAppointmentId } : undefined,
        status: {
          in: [
            AppointmentStatus.programada,
            AppointmentStatus.confirmada,
            AppointmentStatus.en_espera,
            AppointmentStatus.en_atencion,
            AppointmentStatus.reprogramada,
          ],
        },
        scheduledStartAt: {
          lt: scheduledEndAt,
        },
        scheduledEndAt: {
          gt: scheduledStartAt,
        },
      },
      select: { id: true },
    });

    if (overlap) {
      throw new BadRequestException(
        'El dentista ya tiene una cita asignada en ese rango horario',
      );
    }
  }

  private readonly defaultInclude = {
    patient: true,
    dentist: true,
    procedure: true,
    predictions: {
      orderBy: [{ createdAt: 'desc' }],
      take: 1,
    },
  } satisfies Prisma.AppointmentInclude;
}
