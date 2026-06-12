import { Controller, Post, Get, Param, UseGuards } from '@nestjs/common';
import { ScoresService } from './scores.service';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller()
export class ScoresController {
  constructor(private readonly scores: ScoresService) {}

  @Post('pools/:poolId/matches/:matchId/score')
  @UseGuards(AdminJwtGuard)
  scoreMatch(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
  ) {
    return this.scores.scoreMatch(poolId, matchId);
  }

  @Get('pools/:poolId/leaderboard')
  getLeaderboard(@Param('poolId') poolId: string) {
    return this.scores.getLeaderboard(poolId);
  }
}
