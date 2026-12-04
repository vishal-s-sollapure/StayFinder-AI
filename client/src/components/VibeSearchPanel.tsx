import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiHttpError } from '../services/apiClient';
import { queryStayAssistant } from '../services/assistantService';

const VIBE_EXAMPLES: Array<{ label: string; prompt: string }> = [
  {
    label: 'Coorg villa · 4 guests < ₹8,000',
    prompt: 'A peaceful villa in Coorg for four guests under ₹8,000 per night',
  },
  {
    label: 'Jaipur courtyard haveli',
    prompt: 'A heritage homestay in Jaipur with a courtyard',
  },
  {
    label: 'Bengaluru loft with Wi-Fi',
    prompt: 'A work-friendly apartment in Bengaluru with reliable Wi-Fi',
  },
];

export function VibeSearchPanel() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runVibeSearch = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (trimmed.length < 2) {
      setError('Describe your ideal trip in a few words (at least 2 characters).');
      return;
    }

    setError('');
    setLoading(true);
    setQuery(trimmed);

    try {
      const result = await queryStayAssistant({
        message: trimmed,
        history: [],
      });
      navigate('/assistant', {
        state: {
          preloadedPrompt: trimmed,
          preloadedResult: result,
        },
      });
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setError(err.message);
      } else {
        setError(
          'AI Vibe Search could not connect right now. Use conventional filters above or open the AI Concierge directly.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    void runVibeSearch(query);
  };

  return (
    <div className="rounded-[18px] border border-sand bg-ivory-soft p-3 shadow-card sm:p-3.5">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="AI Vibe Search"
        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2.5 rounded-[14px] border border-sand bg-ivory px-3.5 py-2 focus-within:border-terracotta">
          <Sparkles
            className="h-4 w-4 shrink-0 text-terracotta"
            aria-hidden="true"
          />
          <label htmlFor="vibe-search-input" className="sr-only">
            AI Vibe Search — describe your ideal stay in plain language
          </label>
          <input
            id="vibe-search-input"
            type="text"
            maxLength={500}
            disabled={loading}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (error) setError('');
            }}
            placeholder="AI Vibe Search: e.g. A peaceful villa in Coorg for 4 guests under ₹8,000..."
            className="w-full bg-transparent text-sm text-charcoal placeholder:text-charcoal-muted focus:outline-none disabled:opacity-60"
          />
          {query && !loading && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setError('');
              }}
              aria-label="Clear vibe search text"
              className="rounded-full p-1 text-charcoal-muted transition-colors hover:bg-ivory-muted hover:text-charcoal"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-[14px] bg-charcoal px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta sm:text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Matching stays...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 text-terracotta-light" aria-hidden="true" />
              <span>Find with AI</span>
            </>
          )}
        </button>
      </form>

      {/* Concise Responsive Example Vibe Chips */}
      <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none sm:flex-wrap">
        <span className="mr-1 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
          Try a vibe:
        </span>
        {VIBE_EXAMPLES.map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={loading}
            onClick={() => {
              void runVibeSearch(item.prompt);
            }}
            className="shrink-0 rounded-full border border-sand bg-ivory-muted px-3 py-1 text-left text-[11px] font-medium text-charcoal transition-colors duration-150 hover:border-terracotta hover:bg-ivory hover:text-terracotta-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-terracotta/40 bg-terracotta-light px-3.5 py-2 text-xs font-medium text-terracotta-dark"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <div className="flex items-center gap-3">
            <Link
              to={`/assistant?q=${encodeURIComponent(query.trim())}`}
              className="inline-flex items-center gap-1 font-semibold underline hover:text-charcoal"
            >
              Open Concierge
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
            <Link
              to="/search"
              className="font-semibold underline hover:text-charcoal"
            >
              Browse Search
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
