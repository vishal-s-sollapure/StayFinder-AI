import type {
  DataSourceMode,
  Property,
  PropertyCategory,
  PropertySortOption,
} from './stay';

export interface ExtractedStayPreferences {
  intent: 'search' | 'compare' | 'budget_alternatives' | 'clarify' | 'off_topic';
  destination: string | null;
  nearDestination: boolean;
  checkIn: string | null;
  checkOut: string | null;
  guests: number | null;
  minPriceInr: number | null;
  maxPriceInr: number | null;
  category: PropertyCategory | null;
  amenities: string[];
  travelPreferences: string[];
  sortPreference: PropertySortOption;
  keywords: string | null;
}

export interface MatchedPropertyRecommendation {
  property: Property;
  matchReason: string;
  matchedCriteria?: string[];
}

export interface AssistantQueryResult {
  reply: string;
  matchType: 'exact' | 'alternatives' | 'none' | 'off_topic';
  extractedPreferences: ExtractedStayPreferences;
  recommendations: MatchedPropertyRecommendation[];
  dataSource: 'supabase' | 'demo-fallback';
  availabilityNote: string | null;
  limitationNote?: string | null;
  refinementChips?: string[];
}

export interface AssistantConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type AssistantClientSource = DataSourceMode;
