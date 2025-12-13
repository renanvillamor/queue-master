import { Team } from "./Team";

export interface Queue {
  id?: string;
  name?: string;
  teams?: Team[];
  isActive?: boolean;
  autoStart?: boolean;
}
