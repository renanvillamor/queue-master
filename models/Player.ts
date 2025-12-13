import { PlayerLevel, PlayerStatus } from "@/app.constants";

export class Player {
  id!: string;
  name!: string;
  level!: PlayerLevel;
  matches?: number;
  status?: PlayerStatus;
  isActive?: boolean;
  wins?: number;
  lastPlayed?: Date;
  nonPaying?: boolean;
  idle?: boolean;
}
