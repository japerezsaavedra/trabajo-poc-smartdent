import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProcedureDto,
  UpdateProcedureDto,
} from './procedures.controller';

@Injectable()
export class ProceduresService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateProcedureDto) {
    return this.prisma.procedure.create({ data: dto });
  }

  findAll() {
    return this.prisma.procedure.findMany({
      orderBy: [{ name: 'asc' }],
    });
  }

  async findOne(id: string) {
    const procedure = await this.prisma.procedure.findUnique({ where: { id } });

    if (!procedure) {
      throw new NotFoundException(`Procedimiento ${id} no encontrado`);
    }

    return procedure;
  }

  async update(id: string, dto: UpdateProcedureDto) {
    await this.findOne(id);

    return this.prisma.procedure.update({
      where: { id },
      data: dto,
    });
  }
}
