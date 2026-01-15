import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { Lead } from './entities/lead.entity';
import { RedisService } from 'src/common/redis.service';

@Injectable()
export class LeadsRepository {
  constructor(private readonly prisma: PrismaService, private readonly redisService: RedisService) {}
  async create(data: CreateLeadDto & { source?: string }): Promise<Lead> {
    return this.prisma.lead.create({
      data,
    });
  }

  async findAll(params?: {
    skip?: number;
    take?: number;
    where?: any;
  }): Promise<Lead[]> {
    return this.prisma.lead.findMany({
      skip: params?.skip,
      take: params?.take,
      where: params?.where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async count(where?: any): Promise<number> {
    return this.prisma.lead.count({ where });
  }

  async findOne(id: string): Promise<Lead | null> {
    return this.prisma.lead.findUnique({
      where: { id },
    });
  }

  async findByEmail(email: string): Promise<Lead | null> {
    return this.prisma.lead.findUnique({
      where: { email },
    });
  }

  async update(id: string, data: UpdateLeadDto): Promise<Lead> {
    return this.prisma.lead.update({
      where: { id },
      data,
    });
  }

  async updateSummary(id: string, summary: string, nextAction: string | null): Promise<Lead> {
    return (this.prisma.lead as any).update({
      where: { id },
      data: { summary, nextAction } as any,
    });
  }

  async delete(id: string): Promise<Lead> {
    return this.prisma.lead.delete({
      where: { id },
    });
  }

  async bulkCreate(leads: (CreateLeadDto & { source?: string })[]): Promise<number> {
    const result = await this.prisma.lead.createMany({
      data: leads,
      skipDuplicates: true,
    });
    return result.count;
  }
}
