import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateNotificationDto,
  ListNotificationsQueryDto,
} from './notifications.controller';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: ListNotificationsQueryDto) {
    const where: Prisma.NotificationWhereInput = {};

    if (query.patientId) {
      where.patientId = query.patientId;
    }

    if (query.status) {
      where.status = query.status;
    }

    return this.prisma.notification.findMany({
      where,
      include: {
        patient: true,
        appointment: {
          include: {
            dentist: true,
            procedure: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async create(dto: CreateNotificationDto) {
    await this.assertReferences(dto.patientId, dto.appointmentId);

    return this.prisma.notification.create({
      data: {
        patientId: dto.patientId,
        appointmentId: dto.appointmentId,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        scheduledFor: dto.scheduledFor,
        status: NotificationStatus.enviada,
        sentAt: new Date(),
        payload: {
          channel: 'smartdent-mobile-demo',
          source: 'web-recepcion',
        },
      },
      include: {
        patient: true,
        appointment: {
          include: {
            dentist: true,
            procedure: true,
          },
        },
      },
    });
  }

  async markAsRead(id: string) {
    await this.findOne(id);

    return this.prisma.notification.update({
      where: { id },
      data: {
        status: NotificationStatus.leida,
        readAt: new Date(),
      },
    });
  }

  private async findOne(id: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException(`Notificacion ${id} no encontrada`);
    }

    return notification;
  }

  private async assertReferences(patientId: string, appointmentId?: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Paciente ${patientId} no encontrado`);
    }

    if (!appointmentId) {
      return;
    }

    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      throw new NotFoundException(`Cita ${appointmentId} no encontrada`);
    }
  }
}
