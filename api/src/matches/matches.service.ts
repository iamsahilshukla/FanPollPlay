import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { UpsertMatchDto } from './dto/upsert-match.dto';

export interface Match {
  matchId: string;
  homeTeam: { id: string; name: string };
  awayTeam: { id: string; name: string };
  kickoffTime: unknown;
  competition: string;
  stage: string;
  status: 'PRE' | 'LIVE' | 'POST';
  post?: { result: { homeScore: number; awayScore: number } };
}

@Injectable()
export class MatchesService {
  constructor(private readonly firebase: FirebaseService) {}

  async listMatches(): Promise<Match[]> {
    const snap = await this.firebase.db
      .collection('match_content')
      .orderBy('kickoffTime')
      .get();

    return snap.docs.map((doc) => ({ matchId: doc.id, ...doc.data() } as Match));
  }

  async getMatch(matchId: string): Promise<Match> {
    const snap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!snap.exists) throw new NotFoundException(`Match ${matchId} not found`);
    return { matchId: snap.id, ...snap.data() } as Match;
  }

  async upsertMatch(matchId: string, dto: UpsertMatchDto): Promise<{ matchId: string }> {
    await this.firebase.db
      .collection('match_content')
      .doc(matchId)
      .set(
        {
          ...dto,
          kickoffTime: new Date(dto.kickoffTime),
        },
        { merge: true },
      );

    return { matchId };
  }
}
