import { Controller, Get } from '@nestjs/common';
import { ImpactService } from './impact.service.js';

@Controller('impact')
export class ImpactController {
  constructor(private readonly impactService: ImpactService) {}

  @Get()
  getDashboard() {
    return this.impactService.getDashboard();
  }
}
