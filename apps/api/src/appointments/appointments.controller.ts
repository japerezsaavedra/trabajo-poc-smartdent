import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { AppointmentSource, AppointmentStatus } from '@prisma/client';
import {
  IsDate,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { AppointmentsService } from './appointments.service';

export class CreateAppointmentDto {
  @IsString()
  patientId!: string;

  @IsString()
  dentistId!: string;

  @IsString()
  procedureId!: string;

  @Type(() => Date)
  @IsDate()
  scheduledStartAt!: Date;

  @Type(() => Date)
  @IsDate()
  scheduledEndAt!: Date;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @IsOptional()
  @IsEnum(AppointmentSource)
  source?: AppointmentSource;

  @IsOptional()
  @IsString()
  createdByUserId?: string;
}

export class RescheduleAppointmentDto {
  @Type(() => Date)
  @IsDate()
  scheduledStartAt!: Date;

  @Type(() => Date)
  @IsDate()
  scheduledEndAt!: Date;

  @IsOptional()
  @IsString()
  updatedByUserId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class CancelAppointmentDto {
  @IsString()
  @MaxLength(500)
  cancellationReason!: string;

  @IsOptional()
  @IsString()
  updatedByUserId?: string;
}

export class ListAppointmentsQueryDto {
  @IsOptional()
  @IsString()
  patientId?: string;

  @IsOptional()
  @IsString()
  dentistId?: string;

  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @IsOptional()
  @IsString()
  date?: string;
}

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  create(@Body() dto: CreateAppointmentDto) {
    return this.appointmentsService.create(dto);
  }

  @Get('agenda/day')
  findAgendaByDay(
    @Query('date') date?: string,
    @Query('dentistId') dentistId?: string,
  ) {
    return this.appointmentsService.findAgendaByDay(date, dentistId);
  }

  @Get()
  findAll(@Query() query: ListAppointmentsQueryDto) {
    return this.appointmentsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.appointmentsService.findOne(id);
  }

  @Patch(':id/reschedule')
  reschedule(@Param('id') id: string, @Body() dto: RescheduleAppointmentDto) {
    return this.appointmentsService.reschedule(id, dto);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string, @Body() dto: CancelAppointmentDto) {
    return this.appointmentsService.cancel(id, dto);
  }
}
