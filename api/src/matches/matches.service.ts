import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { UpsertMatchDto } from './dto/upsert-match.dto';

export interface MatchScorer {
  name: string;
  team: 'home' | 'away';
  minute: number;
}

export interface H2HRecord {
  homeWins: number;
  awayWins: number;
  draws: number;
  recentMatches: { date: string; homeTeam: string; awayTeam: string; homeScore: number; awayScore: number }[];
}

export interface MatchContext {
  h2h?: H2HRecord;
  homeForm?: ('W' | 'D' | 'L')[];
  awayForm?: ('W' | 'D' | 'L')[];
  scorers?: MatchScorer[];
}

export interface Match {
  matchId: string;
  homeTeam: { id: string; name: string };
  awayTeam: { id: string; name: string };
  kickoffTime: unknown;
  competition: string;
  stage: string;
  status: 'PRE' | 'LIVE' | 'POST';
  post?: { result: { homeScore: number; awayScore: number } };
  externalId?: number;
  context?: MatchContext;
}

@Injectable()
export class MatchesService {
  constructor(private readonly firebase: FirebaseService) {}

  private serialize(id: string, data: FirebaseFirestore.DocumentData): Match {
    return {
      ...data,
      matchId: id,
      kickoffTime: data.kickoffTime?.toDate?.()?.toISOString?.() ?? data.kickoffTime,
    } as Match;
  }

  async listMatches(): Promise<Match[]> {
    const snap = await this.firebase.db
      .collection('match_content')
      .orderBy('kickoffTime')
      .get();

    return snap.docs.map((doc) => this.serialize(doc.id, doc.data()));
  }

  async listLiveMatchesWithExternalId(): Promise<Match[]> {
    const snap = await this.firebase.db
      .collection('match_content')
      .where('status', '==', 'LIVE')
      .get();

    return snap.docs
      .map((doc) => this.serialize(doc.id, doc.data()))
      .filter((m) => m.externalId !== undefined);
  }

  async getMatch(matchId: string): Promise<Match> {
    const snap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!snap.exists) throw new NotFoundException(`Match ${matchId} not found`);
    return this.serialize(snap.id, snap.data()!);
  }

  async upsertMatch(matchId: string, dto: UpsertMatchDto): Promise<{ matchId: string }> {
    const data: Record<string, unknown> = {
      homeTeam: dto.homeTeam,
      awayTeam: dto.awayTeam,
      kickoffTime: new Date(dto.kickoffTime),
      competition: dto.competition,
      stage: dto.stage,
      status: dto.status,
    };
    if (dto.post !== undefined) data.post = dto.post;
    if (dto.externalId !== undefined) data.externalId = dto.externalId;

    await this.firebase.db
      .collection('match_content')
      .doc(matchId)
      .set(data, { merge: true });

    return { matchId };
  }

  async updateContext(matchId: string, context: Partial<MatchContext>): Promise<void> {
    const existing = await this.firebase.db.collection('match_content').doc(matchId).get();
    const currentContext = (existing.data()?.context ?? {}) as MatchContext;
    await this.firebase.db
      .collection('match_content')
      .doc(matchId)
      .update({ context: { ...currentContext, ...context } });
  }
}
