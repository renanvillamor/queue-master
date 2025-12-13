import { Team } from "./Team";

export interface Court {
  id?: string;
  queueId?: string;
  name: string;
  timeStart?: Date;
  timeEnd?: Date;
  shuttleUsed?: number;
  teams?: Team[];
}
