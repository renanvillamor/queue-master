import { Queue } from "@/models/Queue";

export function isQueueFull(queue: Queue): boolean {
  return !!queue.teams && queue.teams.every((team) => team.players.length >= 2);
}

export function getOpenTeams(queue: Queue) {
  return queue.teams?.filter((team) => team.players.length < 2) || [];
}

export function generateSessionCode(length: number) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
