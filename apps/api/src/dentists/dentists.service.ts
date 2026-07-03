import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDentistDto, UpdateDentistDto } from './dentists.controller';

@Injectable()
export class DentistsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateDentistDto) {
    return this.prisma.dentist.create({ data: dto });
  }

  findAll(search?: string) {
    const where: Prisma.DentistWhereInput | undefined = search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { specialty: { contains: search, mode: 'insensitive' } },
            { licenseNumber: { contains: search, mode: 'insensitive' } },
          ],
        }
      : undefined;

    return this.prisma.dentist.findMany({
      where,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });
  }

  async findOne(id: string) {
    const dentist = await this.prisma.dentist.findUnique({ where: { id } });

    if (!dentist) {
      throw new NotFoundException(`Dentista ${id} no encontrado`);
    }

    return dentist;
  }

  async update(id: string, dto: UpdateDentistDto) {
    await this.findOne(id);

    return this.prisma.dentist.update({
      where: { id },
      data: dto,
    });
  }
}
