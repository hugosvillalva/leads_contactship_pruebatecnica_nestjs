import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './auth/public.decorator';
import { LeadsService } from './leads/leads.service';
import { CreateLeadDto } from './leads/dto/create-lead.dto';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly leadsService: LeadsService,
  ) {}

  @Get()
  @Public()
  getHello(): string {
    return this.appService.getHello();
  }

  // Alias requerido por la consigna
  @Post('create-lead')
  @HttpCode(HttpStatus.CREATED)
  createLead(@Body() dto: CreateLeadDto) {
    return this.leadsService.create(dto);
  }
}
