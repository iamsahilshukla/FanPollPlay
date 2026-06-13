import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { FootballDataService } from './football-data.service';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('football-data')
export class FootballDataController {
  constructor(private readonly fd: FootballDataService) {}

  @Get('competitions/:code/matches')
  @UseGuards(AdminJwtGuard)
  getCompetitionMatches(
    @Param('code') code: string,
    @Query('status') status?: string,
  ) {
    return this.fd.getCompetitionMatches(code.toUpperCase(), status);
  }
}
