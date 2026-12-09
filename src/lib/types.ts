export type FortCategory = "hill" | "sea" | "land" | "historical" | "trek";
export type FortTheme = "royal" | "trek" | "sea";

export interface TimelineEntry {
  year: string;
  title: string;
  text: string;
}

export interface Person {
  name: string;
  role: string;
  text: string;
}

export interface Structure {
  name: string;
  text: string;
}

export interface Landmark {
  id: string;
  name: string;
  lat: number;
  lng: number;
  image?: string;
  description: string;
  story?: string;
  people?: string[];
  era?: string;
  archivalImage?: string;
  audio?: string;
}

export interface Memory {
  visitDate?: string;
  companions?: string;
  experience?: string;
  special?: string;
  favouriteSpot?: string;
  funny?: string;
  unforgettable?: string;
  challenges?: string;
  thoughts?: string;
  rating?: number;
  voiceUrl?: string;
}

export interface MediaItem {
  id: string;
  type: "photo" | "video";
  url: string;
  caption?: string;
  date?: string;
  description?: string;
  favourite?: boolean;
  credit?: string;
}

export interface TrekInfo {
  difficulty?: string;
  distance?: string;
  duration?: string;
  route?: string;
  baseVillage?: string;
  bestSeason?: string;
}

export interface Fort {
  id: string;
  slug: string;
  name: string;
  marathiName?: string;
  district: string;
  region: string;
  category: FortCategory;
  theme: FortTheme;
  lat: number;
  lng: number;
  elevation: number;
  visited: boolean;
  visitDate?: string;
  wishlisted: boolean;
  tagline: string;
  intro: string;
  history: string;
  specialty: string;
  builtBy?: string;
  era?: string;
  timeline: TimelineEntry[];
  people: Person[];
  structures: Structure[];
  facts: string[];
  trek?: TrekInfo;
  heroImage: string;
  heroCredit?: string;
  gallery: MediaItem[];
  memory: Memory;
  landmarks: Landmark[];
  status: "published" | "draft";
  researchNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteStats {
  totalForts: number;
  visited: number;
  wishlist: number;
  districts: number;
  adventures: number;
  photos: number;
  videos: number;
  landmarks: number;
}

export const CATEGORY_LABELS: Record<FortCategory, string> = {
  hill: "Hill Fort",
  sea: "Sea Fort",
  land: "Land Fort",
  historical: "Historical Fort",
  trek: "Trekking Fort & Peak",
};

export const CATEGORY_FILTERS: { id: "all" | "visited" | "unvisited" | FortCategory; label: string }[] = [
  { id: "all", label: "All Forts" },
  { id: "visited", label: "Visited" },
  { id: "unvisited", label: "Unvisited" },
  { id: "hill", label: "Hill Forts" },
  { id: "sea", label: "Sea Forts" },
  { id: "land", label: "Land Forts" },
  { id: "historical", label: "Historical Forts" },
  { id: "trek", label: "Trekking Forts & Peaks" },
];
