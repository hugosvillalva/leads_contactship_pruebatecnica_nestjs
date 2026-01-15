import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { LeadsRepository } from './leads.repository';
import { AiService } from '../ai/ai.service'; // ✅ Inyecta AiService
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { QueryLeadDto } from './dto/query-lead.dto';
import { Lead } from './entities/lead.entity';
import { RedisService } from 'src/common/redis.service';

@Injectable()
export class LeadsService {
  private readonly ttl = 300;
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    private readonly leadsRepository: LeadsRepository,
    private readonly redisService: RedisService,
    private readonly aiService: AiService, // ✅ Inyecta AiService
  ) {}

  async create(createLeadDto: CreateLeadDto): Promise<Lead> {
    // Verificar si el email ya existe
    const existingLead = await this.leadsRepository.findByEmail(createLeadDto.email);
    if (existingLead) {
      throw new ConflictException('Email already exists');
    }

    return this.leadsRepository.create({
      ...createLeadDto,
      source: 'manual',
    });
  }

  async findAll(query: QueryLeadDto) {
    const { page = 1, limit = 10, search, gender, source } = query;
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;


    const cached = await this.redisService.get<{ data: Lead[]; meta: any }>(`leads:page=${page}:limit=${limit}:search=${search || ''}:gender=${gender || ''}:source=${source || ''}`);

    if (cached) { 
      return cached;
    }
    // Construir filtros
    const where: any = {};

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (gender) {
      where.gender = gender;
    }

    if (source) {
      where.source = source;
    } 


    const [leads, total] = await Promise.all([
      this.leadsRepository.findAll({ skip, take: limitNum, where }),
      this.leadsRepository.count(where),
    ]);


    await this.redisService.set(`leads:page=${pageNum}:limit=${limitNum}:search=${search || ''}:gender=${gender || ''}:source=${source || ''}`, { data: leads, meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      } }, 300);
    return {
      data: leads,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  async findOne(id: string): Promise<Lead> {

    const cached = await this.redisService.get<Lead>(`lead:${id}`);
    if (cached) {
      return cached;
    }
    const lead = await this.leadsRepository.findOne(id);
    if (!lead) {
      throw new NotFoundException(`Lead with ID ${id} not found`);
    }

    await this.redisService.set(`lead:${id}`, lead, 300);
    return lead;
  }

  async update(id: string, updateLeadDto: UpdateLeadDto): Promise<Lead> {
    await this.findOne(id); // Verifica que existe
    
    // Si se actualiza el email, verificar que no exista
    if (updateLeadDto.email) {
      const existingLead = await this.leadsRepository.findByEmail(updateLeadDto.email);
      if (existingLead && existingLead.id !== id) {
        throw new ConflictException('Email already exists');
      }
    }

    const updated = await this.leadsRepository.update(id, updateLeadDto);
    await this.redisService.del(`lead:${id}`);
    return updated;
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id); // Verifica que existe
    await this.leadsRepository.delete(id);
    await this.redisService.del(`lead:${id}`);
  }

  async updateSummary(id: string, summary: string, nextAction?: string): Promise<Lead> {
    const updated = await this.leadsRepository.updateSummary(id, summary, nextAction ?? null);
    await this.redisService.del(`lead:${id}`);
    return updated;
  }


  async summarizeWithAi(id: string): Promise<{ summary: string; nextAction: string }> {
    this.logger.log(`Generando resumen con IA para lead: ${id}`);

    const lead = await this.findOne(id);

    const { summary, next_action } = await this.aiService.generateSummary(lead);

    await this.leadsRepository.updateSummary(id, summary, next_action);

    await this.redisService.del(`lead:${id}`);

    this.logger.log(`Resumen generado exitosamente para: ${lead.email}`);

    return {
      summary: summary,
      nextAction: next_action,
    };
  }
}
