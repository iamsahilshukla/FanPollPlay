import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { UpsertMatchDto } from './dto/upsert-match.dto';

@Injectable()
export class MatchesService {
  constructor(private readonly firebase: FirebaseService) {}

  async listMatches(): Promise<Array<{ matchId: string } & Record<string, unknown>>> {
    const snap = await this.firebase.db
      .collection('match_content')
      .orderBy('kickoffTime')
      .get();

    return snap.docs.map((doc) => ({ matchId: doc.id, ...doc.data() }));
  }

  async getMatch(matchId: string): Promise<{ matchId: string } & Record<string, unknown>> {
    const snap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!snap.exists) throw new NotFoundException(`Match ${matchId} not found`);
    return { matchId: snap.id, ...snap.data() };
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
