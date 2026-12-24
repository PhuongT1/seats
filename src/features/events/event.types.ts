export interface EventInfo {
  id: number;
  title: string;
  capacity: number;
  cover: number;
  startsAt: string;
}
export interface EventSummary extends EventInfo {
  total: number;
}
export interface Guest {
  id: number;
  name: string;
  position: number;
  mine: boolean;
}
export interface EventView extends EventInfo {
  guests: Guest[];
}
