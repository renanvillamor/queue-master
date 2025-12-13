import { Team } from "@/models/Team";

export interface Match {
  id: string;
  courtId: string;
  teams: Team[];
  shuttleUsed: number;
  completedAt: Date;
  winnerTeamIndex?: number;
}
