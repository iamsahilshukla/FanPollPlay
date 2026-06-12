import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { SubmitPickDto } from './dto/submit-pick.dto';

export interface Pick {
  result: 'HOME' | 'DRAW' | 'AWAY';
  exactScore: { home: number; away: number } | null;
  submittedAt: Date;
}

@Injectable()
export class PicksService {
  constructor(private readonly firebase: FirebaseService) {}

  private async getKickoffTime(matchId: string): Promise<Date> {
    const snap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!snap.exists) throw new NotFoundException(`Match ${matchId} not found`);
    const data = snap.data() as { kickoffTime: { toDate: () => Date } };
    return data.kickoffTime.toDate();
  }

  async submitPick(
    poolId: string,
    matchId: string,
    participantId: string,
    dto: SubmitPickDto,
  ): Promise<void> {
    const kickoff = await this.getKickoffTime(matchId);
    if (new Date() >= kickoff) {
      throw new BadRequestException('Pick window closed — match has already started');
    }

    await this.firebase.db
      .collection('picks')
      .doc(poolId)
      .collection(matchId)
      .doc(participantId)
      .set(
        {
          result: dto.result,
          exactScore: dto.exactScore ?? null,
          submittedAt: new Date(),
        },
        { merge: true },
      );
  }

  async getOwnPick(poolId: string, matchId: string, participantId: string): Promise<Pick | null> {
    const snap = await this.firebase.db
      .collection('picks')
      .doc(poolId)
      .collection(matchId)
      .doc(participantId)
      .get();

    if (!snap.exists) return null;
    return snap.data() as Pick;
  }

  async getAllPicksForMatch(poolId: string, matchId: string): Promise<Record<string, Pick>> {
    const snap = await this.firebase.db
      .collection('picks')
      .doc(poolId)
      .collection(matchId)
      .get();

    const picks: Record<string, Pick> = {};
    snap.docs.forEach((doc) => {
      picks[doc.id] = doc.data() as Pick;
    });
    return picks;
  }
}
