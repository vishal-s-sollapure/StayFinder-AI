import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  User,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ApiHttpError } from '../services/apiClient';

const PREFERRED_CITIES = [
  'Bengaluru',
  'Coorg',
  'Goa',
  'Mysuru',
  'Mumbai',
  'Jaipur',
];

export function RegisterPage() {
  const { isAuthenticated, isLoading, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTo = rawFrom || '/profile';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [preferredCity, setPreferredCity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [verificationMessage, setVerificationMessage] = useState('');

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setVerificationMessage('');

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Full name must be at least 2 characters.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
        preferredCity: preferredCity || undefined,
      });

      if (payload.requiresEmailVerification || !payload.session) {
        setVerificationMessage(
          payload.message ||
            'Account created. Please verify your email address before signing in.'
        );
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to create your account right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <div className="rounded-[18px] border border-sand bg-ivory-soft p-6 shadow-card sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-terracotta">
          Join StayFinder AI
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-charcoal-soft">
          Set up your personal StayFinder AI profile tailored to Indian travel.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-terracotta/40 bg-terracotta-light px-3.5 py-3 text-xs font-medium text-terracotta-dark"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {verificationMessage ? (
          <div
            role="status"
            className="mt-6 space-y-4 rounded-2xl border border-sage/40 bg-sage-light p-5 text-sm text-charcoal"
          >
            <p className="flex items-center gap-2 font-semibold text-sage-dark">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              Check your email to confirm
            </p>
            <p className="text-xs leading-relaxed text-charcoal-soft sm:text-sm">
              {verificationMessage}
            </p>
            <Link to="/login" className="btn-primary w-full text-xs">
              Proceed to Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="register-name"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
              >
                <User className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="input-field"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
              >
                <Mail className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
                Email address
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
              />
            </div>

            <div>
              <label
                htmlFor="register-city"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
              >
                <MapPin className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
                Preferred destination (optional)
              </label>
              <select
                id="register-city"
                value={preferredCity}
                onChange={(e) => setPreferredCity(e.target.value)}
                className="input-field"
              >
                <option value="">Select a region</option>
                {PREFERRED_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
              >
                <Lock className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="input-field pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-charcoal-muted transition-colors duration-150 hover:bg-ivory-muted hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="register-confirm"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
              >
                <Lock className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="register-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="input-field pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  aria-pressed={showConfirmPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-charcoal-muted transition-colors duration-150 hover:bg-ivory-muted hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-terracotta w-full rounded-[14px]"
            >
              {submitting ? 'Creating account...' : 'Create account'}
              {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>
        )}

        <p className="mt-6 border-t border-sand/70 pt-5 text-center text-xs text-charcoal-soft">
          Already have an account?{' '}
          <Link
            to="/login"
            state={rawFrom ? { from: rawFrom } : undefined}
            className="font-semibold text-terracotta-dark hover:text-charcoal"
          >
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
