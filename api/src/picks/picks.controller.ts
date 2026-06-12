import { Controller, Post, Get, Body, Param, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { PicksService } from './picks.service';
import { SubmitPickDto } from './dto/submit-pick.dto';
import { ParticipantTokenGuard } from '../auth/guards/participant-token.guard';
import { Participant } from '../participants/participants.service';

@Controller('pools/:poolId/matches/:matchId/picks')
export class PicksController {
  constructor(private readonly picks: PicksService) {}

  @Post()
  @UseGuards(ParticipantTokenGuard)
  submitPick(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
    @Body() dto: SubmitPickDto,
    @Req() req: Request & { participant: Participant },
  ) {
    return this.picks.submitPick(poolId, matchId, req.participant.participantId, dto);
  }

  @Get('me')
  @UseGuards(ParticipantTokenGuard)
  getOwnPick(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
    @Req() req: Request & { participant: Participant },
  ) {
    return this.picks.getOwnPick(poolId, matchId, req.participant.participantId);
  }
}
