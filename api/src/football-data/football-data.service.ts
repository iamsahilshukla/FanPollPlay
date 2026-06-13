import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface FDGoal {
  scorer: { name: string };
  team: { id: number };
  minute: number;
}

export interface FDCompetitionMatch {
  id: number;
  utcDate: string;
  status: string;
  stage: string;
  group: string | null;
  homeTeam: { id: number; name: string };
  awayTeam: { id: number; name: string };
  competition: { name: string; code: string };
}

export interface FDMatch {
  id: number;
  status: string;
  score: {
    fullTime: { home: number | null; away: number | null };
  };
  homeTeam: { id: number; name: string };
  awayTeam: { id: number; name: string };
  goals: FDGoal[];
  utcDate: string;
}

export interface FDH2HMatch {
  homeTeam: { id: number };
  awayTeam: { id: number };
  score: { fullTime: { home: number | null; away: number | null } };
  utcDate: string;
}

export interface FDH2H {
  aggregates: {
    homeTeam: { wins: number };
    awayTeam: { wins: number };
    numberOfMatches: number;
  };
  matches: FDH2HMatch[];
}

@Injectable()
export class FootballDataService {
  private readonly logger = new Logger(FootballDataService.name);
  private readonly baseUrl = 'https://api.football-data.org/v4';
  private readonly apiKey: string;

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('FOOTBALL_DATA_API_KEY') ?? '';
  }

  private get headers() {
    return { 'X-Auth-Token': this.apiKey };
  }

  async getCompetitionMatches(
    competitionCode: string,
    status: string = 'SCHEDULED,TIMED',
  ): Promise<FDCompetitionMatch[]> {
    try {
      const { data } = await axios.get<{ matches: FDCompetitionMatch[] }>(
        `${this.baseUrl}/competitions/${competitionCode}/matches?status=${status}`,
        { headers: this.headers },
      );
      return data.matches ?? [];
    } catch (err) {
      this.logger.warn(`Failed to fetch matches for ${competitionCode}: ${(err as Error).message}`);
      return [];
    }
  }

  async getMatch(externalId: number): Promise<FDMatch | null> {
    try {
      const { data } = await axios.get<FDMatch>(`${this.baseUrl}/matches/${externalId}`, {
        headers: this.headers,
      });
      return data;
    } catch (err) {
      this.logger.warn(`Failed to fetch match ${externalId}: ${(err as Error).message}`);
      return null;
    }
  }

  async getHeadToHead(externalId: number): Promise<FDH2H | null> {
    try {
      const { data } = await axios.get<{ aggregates: FDH2H['aggregates']; matches: FDH2HMatch[] }>(
        `${this.baseUrl}/matches/${externalId}/head2head?limit=5`,
        { headers: this.headers },
      );
      return data as FDH2H;
    } catch (err) {
      this.logger.warn(`Failed to fetch H2H for match ${externalId}: ${(err as Error).message}`);
      return null;
    }
  }

  async getTeamRecentMatches(teamId: number): Promise<FDH2HMatch[]> {
    try {
      const { data } = await axios.get<{ matches: FDH2HMatch[] }>(
        `${this.baseUrl}/teams/${teamId}/matches?status=FINISHED&limit=5`,
        { headers: this.headers },
      );
      return data.matches ?? [];
    } catch (err) {
      this.logger.warn(`Failed to fetch form for team ${teamId}: ${(err as Error).message}`);
      return [];
    }
  }
}
