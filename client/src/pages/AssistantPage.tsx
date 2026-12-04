import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  GitCompareArrows,
  Info,
  Loader2,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PropertyCard } from '../components/PropertyCard';
import { StayComparePanel } from '../components/StayComparePanel';
import { ApiHttpError } from '../services/apiClient';
import {
  DEFAULT_ASSISTANT_PROMPTS,
  fetchAssistantSuggestions,
  queryStayAssistant,
} from '../services/assistantService';
import { formatInr } from '../services/stayService';
import type {
  AssistantConversationTurn,
  AssistantQueryResult,
  ExtractedStayPreferences,
} from '../types/assistant';
import type { Property } from '../types/stay';

interface AssistantMessageEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  result?: AssistantQueryResult;
}

interface AssistantLocationState {
  preloadedPrompt?: string;
  preloadedResult?: AssistantQueryResult;
}

const AMENITY_LABELS: Record<string, string> = {
  wifi: 'Wi-Fi',
  workspace: 'Workspace',
  kitchen: 'Kitchen',
  ac: 'Air Conditioning',
  outdoor: 'Balcony / Courtyard',
  breakfast: 'Coffee / Breakfast',
  parking: 'Parking / EV',
};

const FALLBACK_REFINEMENT_CHIPS = [
  'Lower my budget',
  'Show villas only',
  'Include Wi-Fi',
  'Find similar stays',
  'Change destination to Goa',
];

function buildSearchUrl(prefs: ExtractedStayPreferences): string {
  const params = new URLSearchParams();
  if (prefs.destination) params.set('destination', prefs.destination);
  if (prefs.checkIn) params.set('checkIn', prefs.checkIn);
  if (prefs.checkOut) params.set('checkOut', prefs.checkOut);
  if (prefs.guests) params.set('guests', String(prefs.guests));
  if (prefs.minPriceInr !== null) params.set('minPrice', String(prefs.minPriceInr));
  if (prefs.maxPriceInr !== null) params.set('maxPrice', String(prefs.maxPriceInr));
  if (prefs.category) params.set('category', prefs.category);
  if (prefs.amenities.length > 0) params.set('amenities', prefs.amenities.join(','));
  if (prefs.sortPreference) params.set('sort', prefs.sortPreference);
  const qs = params.toString();
  return qs ? `/search?${qs}` : '/search';
}

function summarizeExtractedChips(prefs: ExtractedStayPreferences): string[] {
  const chips: string[] = [];
  if (prefs.destination) {
    chips.push(
      prefs.nearDestination ? `Near ${prefs.destination}` : prefs.destination
    );
  }
  if (prefs.guests) {
    chips.push(`${prefs.guests} ${prefs.guests === 1 ? 'guest' : 'guests'}`);
  }
  if (prefs.minPriceInr !== null && prefs.maxPriceInr !== null) {
    chips.push(
      `${formatInr(prefs.minPriceInr)} – ${formatInr(prefs.maxPriceInr)}/night`
    );
  } else if (prefs.maxPriceInr !== null) {
    chips.push(`Up to ${formatInr(prefs.maxPriceInr)}/night`);
  } else if (prefs.minPriceInr !== null) {
    chips.push(`From ${formatInr(prefs.minPriceInr)}/night`);
  }
  if (prefs.category) chips.push(prefs.category);
  for (const amenity of prefs.amenities) {
    chips.push(AMENITY_LABELS[amenity] ?? amenity);
  }
  if (prefs.checkIn || prefs.checkOut) {
    chips.push(
      `Dates: ${prefs.checkIn ?? 'flexible'} → ${prefs.checkOut ?? 'flexible'}`
    );
  }
  return chips;
}

export function AssistantPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const locationState = (location.state ?? null) as AssistantLocationState | null;

  const [suggestions, setSuggestions] = useState<string[]>(
    DEFAULT_ASSISTANT_PROMPTS
  );
  const [messages, setMessages] = useState<AssistantMessageEntry[]>(() => {
    if (locationState?.preloadedPrompt && locationState?.preloadedResult) {
      return [
        {
          id: 'user-preloaded',
          role: 'user',
          text: locationState.preloadedPrompt,
        },
        {
          id: 'assistant-preloaded',
          role: 'assistant',
          text: locationState.preloadedResult.reply,
          result: locationState.preloadedResult,
        },
      ];
    }
    return [];
  });
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string>('');

  const [compareMap, setCompareMap] = useState<Record<string, Property>>({});
  const [compareOpen, setCompareOpen] = useState<boolean>(false);
  const [compareNotice, setCompareNotice] = useState<string>('');

  const initialQueryTriggeredRef = useRef(false);
  const resultsTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetchAssistantSuggestions().then(setSuggestions);
  }, []);

  const historyForApi = useMemo<AssistantConversationTurn[]>(() => {
    return messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.text.slice(0, 600),
    }));
  }, [messages]);

  const latestAssistantResult = useMemo<AssistantQueryResult | undefined>(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.result) return messages[i].result;
    }
    return undefined;
  }, [messages]);

  const latestExtractedPrefs = latestAssistantResult?.extractedPreferences;
  const activeRecommendations = latestAssistantResult?.recommendations ?? [];
  const activeSearchUrl = latestExtractedPrefs
    ? buildSearchUrl(latestExtractedPrefs)
    : '/search';

  const selectedCompareList = useMemo(
    () => Object.values(compareMap),
    [compareMap]
  );

  const toggleCompareProperty = (property: Property) => {
    setCompareNotice('');
    setCompareMap((prev) => {
      if (prev[property.slug]) {
        const next = { ...prev };
        delete next[property.slug];
        return next;
      }
      if (Object.keys(prev).length >= 3) {
        setCompareNotice('You can compare up to 3 stays at a time. Remove one first.');
        return prev;
      }
      return {
        ...prev,
        [property.slug]: property,
      };
    });
  };

  const removeCompareSlug = (slug: string) => {
    setCompareNotice('');
    setCompareMap((prev) => {
      const next = { ...prev };
      delete next[slug];
      if (Object.keys(next).length < 2) {
        setCompareOpen(false);
      }
      return next;
    });
  };

  const submitPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 2) {
      setErrorMessage('Please enter at least 2 characters to ask the assistant.');
      return;
    }
    if (trimmed.length > 500) {
      setErrorMessage('Please keep your question within 500 characters.');
      return;
    }

    setErrorMessage('');
    setLastFailedPrompt('');

    const userMsg: AssistantMessageEntry = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const result = await queryStayAssistant({
        message: trimmed,
        history: historyForApi,
        previousPreferences: latestExtractedPrefs,
      });

      const assistantMsg: AssistantMessageEntry = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: result.reply,
        result,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => prev.filter((item) => item.id !== userMsg.id));
      setLastFailedPrompt(trimmed);
      setInput(trimmed);
      if (err instanceof ApiHttpError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'Unable to reach the AI Stay Assistant right now. Please try again or browse Search.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialQ = searchParams.get('q')?.trim();
    if (
      initialQ &&
      !initialQueryTriggeredRef.current &&
      !locationState?.preloadedResult
    ) {
      initialQueryTriggeredRef.current = true;
      setSearchParams(new URLSearchParams(), { replace: true });
      void submitPrompt(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    void submitPrompt(input);
  };

  const handleResetConversation = () => {
    setMessages([]);
    setInput('');
    setErrorMessage('');
    setLastFailedPrompt('');
    setCompareMap({});
    setCompareOpen(false);
    setCompareNotice('');
  };

  const latestDataSource =
    latestAssistantResult?.dataSource === 'demo-fallback' ? 'fallback' : 'api';

  const activeChips = latestExtractedPrefs
    ? summarizeExtractedChips(latestExtractedPrefs)
    : [];

  const refinementChips =
    latestAssistantResult?.refinementChips &&
    latestAssistantResult.refinementChips.length > 0
      ? latestAssistantResult.refinementChips
      : FALLBACK_REFINEMENT_CHIPS;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-sand pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-sand bg-ivory-soft px-3.5 py-1 text-xs font-semibold text-terracotta-dark">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI Concierge · Grounded in Verified Catalogue
          </span>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-charcoal sm:text-5xl">
            Personalized Stay Discovery
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-soft sm:text-base">
            Describe your ideal Indian trip in plain language, refine filters
            conversationally, and compare verified stays side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetConversation}
              disabled={loading}
              className="btn-secondary text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New conversation
            </button>
          )}
          <Link to={activeSearchUrl} className="btn-secondary text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Manual Search
          </Link>
        </div>
      </div>

      <div className="mt-5">
        <DemoNoticeBanner source={latestDataSource} compact />
      </div>

      {/* Split-Screen Concierge: Left Conversation & Controls | Right Recommended Stays */}
      <div className="mt-6 grid gap-7 lg:grid-cols-12 lg:items-start">
        {/* LEFT PANE: Conversation & Preference Controls */}
        <section
          aria-label="Conversation and preference refinement"
          className="space-y-4 lg:sticky lg:top-24 lg:col-span-5"
        >
          {/* Active Extracted Preferences Card */}
          {latestExtractedPrefs && activeChips.length > 0 && (
            <div className="rounded-[18px] border border-sand bg-ivory-soft p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                  Active Preferences
                </span>
                <Link
                  to={activeSearchUrl}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
                >
                  Open in Search
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {activeChips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-sand bg-ivory px-2.5 py-0.5 text-xs font-medium text-charcoal"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Conversation Stream */}
          <div className="rounded-[18px] border border-sand bg-ivory-soft p-4 shadow-card sm:p-5">
            {messages.length === 0 && !loading ? (
              <div className="space-y-4 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-sand bg-ivory text-terracotta">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-semibold text-charcoal">
                      Start a conversation
                    </h2>
                    <p className="text-xs text-charcoal-muted">
                      Works without login across all 6 Indian regions.
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-charcoal-soft">
                  Tell us your destination vibe, guest count, or nightly INR
                  budget. Ask follow-up questions to adjust budget, add
                  amenities, or change cities.
                </p>
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                    Try a curated prompt
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {suggestions.slice(0, 4).map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          void submitPrompt(prompt);
                        }}
                        className="rounded-[12px] border border-sand bg-ivory px-3 py-2 text-left text-xs font-medium text-charcoal-soft transition-colors hover:border-terracotta hover:text-terracotta-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
                {messages.map((entry) => {
                  if (entry.role === 'user') {
                    return (
                      <div key={entry.id} className="flex justify-end">
                        <div className="max-w-[90%] rounded-[16px] rounded-br-sm border border-sand bg-ivory-muted px-4 py-2.5 text-xs leading-relaxed text-charcoal sm:text-sm">
                          {entry.text}
                        </div>
                      </div>
                    );
                  }

                  const res = entry.result;
                  return (
                    <div
                      key={entry.id}
                      className="space-y-2.5 rounded-[16px] border border-sand bg-ivory-soft p-3.5"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sage">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        StayFinder AI
                      </span>
                      <p className="text-xs leading-relaxed text-charcoal sm:text-sm">
                        {entry.text}
                      </p>

                      {res?.availabilityNote && (
                        <p className="flex items-start gap-2 rounded-[12px] border border-sand bg-ivory-soft px-3 py-2 text-[11px] text-charcoal-soft">
                          <Calendar
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta"
                            aria-hidden="true"
                          />
                          <span>{res.availabilityNote}</span>
                        </p>
                      )}

                      {res?.limitationNote && (
                        <p className="flex items-start gap-2 rounded-[12px] border border-terracotta/30 bg-terracotta-light/60 px-3 py-2 text-[11px] font-medium text-terracotta-dark">
                          <Info
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{res.limitationNote}</span>
                        </p>
                      )}
                    </div>
                  );
                })}

                {loading && (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-[14px] border border-sand bg-ivory px-3.5 py-2.5 text-xs font-medium text-terracotta-dark"
                  >
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Matching stays against catalogue...</span>
                  </div>
                )}
              </div>
            )}

            {/* Contextual Refinement Chips */}
            {messages.length > 0 && !loading && (
              <div className="mt-4 border-t border-sand pt-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                  Refine results
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {refinementChips.map((chipPrompt) => (
                    <button
                      key={chipPrompt}
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        void submitPrompt(chipPrompt);
                      }}
                      className="rounded-full border border-sand bg-ivory-muted px-3 py-1 text-left text-[11px] font-medium text-charcoal transition-colors duration-150 hover:border-terracotta hover:bg-ivory hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                    >
                      {chipPrompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-terracotta/40 bg-terracotta-light px-3.5 py-2.5 text-xs font-medium text-terracotta-dark"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {errorMessage}
                </span>
                <div className="flex items-center gap-2.5">
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => {
                        void submitPrompt(lastFailedPrompt);
                      }}
                      className="font-semibold underline hover:text-charcoal"
                    >
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setErrorMessage('')}
                    className="underline hover:text-charcoal"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Prompt Input Form */}
            <form
              onSubmit={handleFormSubmit}
              className="mt-4 border-t border-sand pt-3.5"
              aria-label="Ask StayFinder AI Stay Assistant"
            >
              <label htmlFor="assistant-input" className="sr-only">
                Ask about stays in India
              </label>
              <div className="flex flex-col gap-2.5">
                <input
                  id="assistant-input"
                  type="text"
                  maxLength={500}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Describe destination, guests, INR budget, or vibe..."
                  className="input-field rounded-[14px]"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-charcoal-muted">
                    {input.length}/500
                  </span>
                  <button
                    type="submit"
                    disabled={loading || input.trim().length < 2}
                    className="btn-terracotta rounded-[14px] px-4 py-2 text-xs sm:text-sm"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{loading ? 'Searching...' : 'Ask AI'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* RIGHT PANE: Grounded Recommended Properties & Compare */}
        <section
          ref={resultsTopRef}
          aria-label="Recommended stays"
          className="space-y-5 lg:col-span-7"
        >
          {/* Sticky Compare Tray when selections exist */}
          <StayComparePanel
            selectedProperties={selectedCompareList}
            isOpen={compareOpen}
            onOpen={() => setCompareOpen(true)}
            onClose={() => setCompareOpen(false)}
            onRemove={removeCompareSlug}
            onClear={() => {
              setCompareMap({});
              setCompareOpen(false);
              setCompareNotice('');
            }}
          />

          {compareNotice && (
            <p
              role="status"
              className="rounded-[12px] border border-terracotta/30 bg-terracotta-light/70 px-3.5 py-2 text-xs font-medium text-terracotta-dark"
            >
              {compareNotice}
            </p>
          )}

          {loading && activeRecommendations.length === 0 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-[16px] border border-sand bg-ivory-soft"
                />
              ))}
            </div>
          ) : activeRecommendations.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-sand bg-ivory-soft px-4 py-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-charcoal">
                    {latestAssistantResult?.matchType === 'alternatives'
                      ? 'Closest Catalogue Alternatives'
                      : 'Recommended Stays'}
                  </h2>
                  <p className="text-xs text-charcoal-muted">
                    {activeRecommendations.length} verified catalogue{' '}
                    {activeRecommendations.length === 1 ? 'stay' : 'stays'} · Select up to 3 to compare
                  </p>
                </div>

                <Link
                  to={activeSearchUrl}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
                >
                  Open filtered results
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {activeRecommendations.map(
                  ({ property, matchReason, matchedCriteria }) => {
                    const isCompared = Boolean(compareMap[property.slug]);
                    return (
                      <div
                        key={property.id}
                        className="flex flex-col gap-3 rounded-[18px] border border-sand bg-ivory-soft p-3.5 shadow-card"
                      >
                        <PropertyCard
                          property={property}
                          searchContext={{
                            checkIn:
                              latestExtractedPrefs?.checkIn ?? undefined,
                            checkOut:
                              latestExtractedPrefs?.checkOut ?? undefined,
                            guests: latestExtractedPrefs?.guests ?? undefined,
                          }}
                        />

                        {/* Grounded Recommendation Reason */}
                        <div className="rounded-[14px] border border-sage/35 bg-sage-light px-3 py-2.5 text-xs leading-relaxed text-charcoal">
                          <span className="font-semibold text-sage">
                            AI match note:{' '}
                          </span>
                          {matchReason}
                        </div>

                        {/* Factual Matched Criteria Pills + Compare Action */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap gap-1">
                            {(matchedCriteria ?? []).slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-sage/35 bg-sage-light px-2.5 py-0.5 text-[10px] font-semibold text-sage"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleCompareProperty(property)}
                            aria-pressed={isCompared}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                              isCompared
                                ? 'border-charcoal bg-charcoal text-ivory'
                                : 'border-sand bg-ivory text-charcoal hover:border-terracotta hover:text-terracotta-dark'
                            }`}
                          >
                            {isCompared ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>Selected</span>
                              </>
                            ) : (
                              <>
                                <GitCompareArrows
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>Compare</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </>
          ) : latestAssistantResult?.matchType === 'none' ? (
            <div className="rounded-[18px] border border-sand bg-ivory-soft p-6 text-center shadow-card sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-charcoal">
                No catalogue stays matched every constraint
              </h2>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-charcoal-soft sm:text-sm">
                {latestAssistantResult.limitationNote ??
                  'Our demo catalogue spans Bengaluru, Coorg, Goa, Mysuru, Mumbai, and Jaipur. Try broadening your criteria or using one of the refinement chips.'}
              </p>
              <Link to="/search" className="btn-terracotta mt-5 text-xs">
                Browse all demo stays
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="rounded-[18px] border border-sand bg-ivory-soft p-6 shadow-card sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-sage-dark">
                Grounded Recommendations
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-charcoal sm:text-3xl">
                Matched properties appear here
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-charcoal-soft">
                Once you submit a travel vibe on the left, every stay shown here
                resolves directly to our Supabase/demo property catalogue with
                transparent INR pricing, criteria explanations, and side-by-side
                comparison for up to 3 stays.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      void submitPrompt(prompt);
                    }}
                    className="flex items-center justify-between gap-2 rounded-[14px] border border-sand bg-ivory p-3.5 text-left text-xs font-medium text-charcoal transition-colors hover:border-terracotta hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                  >
                    <span>{prompt}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-terracotta"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
