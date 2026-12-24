import type { RosterPages, RosterQuery } from "./paging";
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
export interface RosterPage extends EventSummary, RosterQuery {
  count: number;
  guests: Guest[];
}
export interface EventView extends EventInfo {
  guests: Guest[];
  total: number;
  personal: Guest[];
  personalTotal: number;
  pages: RosterPages;
}
export interface DirectoryPage {
  items: EventSummary[];
  page: number;
  limit: number;
  nextPage: number | null;
}
