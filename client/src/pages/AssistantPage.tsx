import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Info,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PropertyCard } from '../components/PropertyCard';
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

interface AssistantMessageEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  result?: AssistantQueryResult;
}

const AMENITY_LABELS: Record<string, string> = {
  wifi: 'Wi-Fi',
  workspace: 'Workspace',
  kitchen: 'Kitchen',
  ac: 'Air Conditioning',
  outdoor: 'Balcony / Outdoor',
  breakfast: 'Coffee / Breakfast',
  parking: 'Parking / EV',
};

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
  const [searchParams, setSearchParams] = useSearchParams();
  const [suggestions, setSuggestions] = useState<string[]>(
    DEFAULT_ASSISTANT_PROMPTS
  );
  const [messages, setMessages] = useState<AssistantMessageEntry[]>([]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string>('');

  const initialQueryTriggeredRef = useRef(false);

  useEffect(() => {
    void fetchAssistantSuggestions().then(setSuggestions);
  }, []);

  const historyForApi = useMemo<AssistantConversationTurn[]>(() => {
    return messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.text.slice(0, 600),
    }));
  }, [messages]);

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

    const nextHistory = [
      ...historyForApi,
      { role: 'user' as const, content: trimmed },
    ].slice(-8);

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const result = await queryStayAssistant({
        message: trimmed,
        history: historyForApi,
      });

      const assistantMsg: AssistantMessageEntry = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: result.reply,
        result,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      // Remove the failed user bubble or keep history clean and allow instant retry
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
      void nextHistory;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialQ = searchParams.get('q')?.trim();
    if (initialQ && !initialQueryTriggeredRef.current) {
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
  };

  const latestDataSource =
    messages
      .slice()
      .reverse()
      .find((m) => m.result)?.result?.dataSource === 'demo-fallback'
      ? 'fallback'
      : 'api';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-sand bg-ivory-soft px-3.5 py-1 text-xs font-semibold text-terracotta-dark">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Gemini-Powered · Grounded in Supabase Catalogue
          </span>
          <h1 className="mt-3 font-display text-3xl font-semibold text-charcoal sm:text-5xl leading-tight">
            AI Stay Assistant
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-soft sm:text-base">
            Describe your ideal Indian getaway in plain language—budget in INR,
            guest count, city, or amenities—and compare verified stays from our
            catalogue. Available without login.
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
          <Link to="/search" className="btn-secondary text-xs">
            Manual Search
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-6">
        <DemoNoticeBanner source={latestDataSource} compact />
      </div>

      {/* Starter Prompt Suggestions */}
      <div className="mt-6 rounded-3xl border border-sand bg-ivory-soft p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
          {messages.length === 0 ? 'Try asking' : 'Follow-up ideas'}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => {
                void submitPrompt(prompt);
              }}
              className="rounded-full border border-sand bg-ivory px-3.5 py-1.5 text-left text-xs font-medium text-charcoal-soft transition-colors hover:border-terracotta hover:text-terracotta-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation & Recommendations */}
      <div className="mt-6 space-y-6">
        {messages.length === 0 && !loading && (
          <div className="rounded-3xl border border-sand bg-ivory-soft p-8 text-center sm:p-10">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sand bg-ivory text-terracotta-dark">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-semibold text-charcoal">
              Start a conversation
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-charcoal-soft">
              Ask about stays in Bengaluru, Coorg, Goa, Mysuru, Mumbai, or
              Jaipur, then ask follow-up questions to compare options or explore
              budget alternatives.
            </p>
          </div>
        )}

        {messages.map((entry) => {
          if (entry.role === 'user') {
            return (
              <div key={entry.id} className="flex justify-end">
                <div className="max-w-2xl rounded-3xl rounded-br-md bg-charcoal px-5 py-3.5 text-sm text-ivory shadow-card">
                  {entry.text}
                </div>
              </div>
            );
          }

          const res = entry.result;
          const chips = res
            ? summarizeExtractedChips(res.extractedPreferences)
            : [];

          return (
            <div
              key={entry.id}
              className="space-y-5 rounded-3xl border border-sand bg-ivory-soft p-5 shadow-card sm:p-6"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-terracotta-dark">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    StayFinder AI
                  </span>

                  {res && res.recommendations.length > 0 && (
                    <Link
                      to={buildSearchUrl(res.extractedPreferences)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
                    >
                      Open in Search
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-charcoal sm:text-base">
                  {entry.text}
                </p>

                {chips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                      Understood:
                    </span>
                    {chips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border border-sand bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-charcoal-soft"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}

                {res?.availabilityNote && (
                  <p className="flex items-start gap-2 rounded-2xl border border-sand bg-ivory px-3.5 py-2 text-xs text-charcoal-soft">
                    <Calendar
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta-dark"
                      aria-hidden="true"
                    />
                    <span>{res.availabilityNote}</span>
                  </p>
                )}

                {res?.matchType === 'alternatives' && (
                  <p className="flex items-start gap-2 rounded-2xl border border-sand bg-ivory-muted/70 px-3.5 py-2 text-xs font-medium text-charcoal">
                    <Info
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta-dark"
                      aria-hidden="true"
                    />
                    <span>
                      Closest catalog alternatives — no stay matched every
                      exact constraint.
                    </span>
                  </p>
                )}

                {res?.matchType === 'none' && (
                  <div className="rounded-2xl border border-sand bg-ivory p-4 text-xs text-charcoal-soft">
                    No suitable properties were found in our 6-city Indian demo
                    catalogue for those exact criteria. Try adjusting your
                    budget, guest count, or browsing{' '}
                    <Link
                      to="/search"
                      className="font-semibold text-terracotta-dark underline"
                    >
                      all demo stays
                    </Link>
                    .
                  </div>
                )}
              </div>

              {res && res.recommendations.length > 0 && (
                <div className="grid gap-6 border-t border-sand/70 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                  {res.recommendations.map(({ property, matchReason }) => (
                    <div key={property.id} className="flex flex-col gap-2.5">
                      <div className="rounded-2xl border border-sage/30 bg-sage-light px-3.5 py-2 text-xs leading-relaxed text-charcoal">
                        <span className="font-semibold text-sage-dark">
                          Why it matches:{' '}
                        </span>
                        {matchReason}
                      </div>
                      <PropertyCard
                        property={property}
                        searchContext={{
                          checkIn:
                            res.extractedPreferences.checkIn ?? undefined,
                          checkOut:
                            res.extractedPreferences.checkOut ?? undefined,
                          guests: res.extractedPreferences.guests ?? undefined,
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div
            role="status"
            className="space-y-4 rounded-3xl border border-sand bg-ivory-soft p-6"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-terracotta-dark">
              <Sparkles className="h-4 w-4 animate-pulse" aria-hidden="true" />
              Understanding preferences & querying Supabase catalogue...
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-3xl border border-sand bg-ivory"
                />
              ))}
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-terracotta/40 bg-terracotta-light px-4 py-3 text-xs font-medium text-terracotta-dark"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {errorMessage}
            </span>
            <div className="flex items-center gap-3">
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
      </div>

      {/* Prompt Input Form */}
      <form
        onSubmit={handleFormSubmit}
        className="sticky bottom-4 mt-8 rounded-3xl border border-sand bg-ivory-soft p-3 shadow-card sm:p-4"
        aria-label="Ask StayFinder AI Stay Assistant"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="assistant-input" className="sr-only">
              Ask about stays in India
            </label>
            <input
              id="assistant-input"
              type="text"
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Find a peaceful villa in Coorg for four people under ₹8,000 per night..."
              className="input-field"
            />
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-[11px] text-charcoal-muted">
              {input.length}/500
            </span>
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              className="btn-primary py-2.5 px-5 text-xs sm:text-sm"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Searching...' : 'Ask AI'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
