import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ApiHttpError } from '../services/apiClient';

const INDIAN_CITIES = [
  'Bengaluru',
  'Coorg',
  'Goa',
  'Mysuru',
  'Mumbai',
  'Jaipur',
];

export function ProfilePage() {
  const {
    user,
    profile,
    isAuthenticated,
    isLoading,
    logout,
    updateProfile,
  } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCity, setPreferredCity] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || user?.fullName || '');
      setPhone(profile.phone || '');
      setPreferredCity(profile.preferredCity || '');
    } else if (user) {
      setFullName(user.fullName || '');
    }
  }, [profile, user]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="h-72 animate-pulse rounded-3xl border border-sand bg-ivory-soft" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: '/profile' }} replace />;
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setSavedNotice('');

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        fullName: trimmedName,
        phone: phone.trim(),
        preferredCity: preferredCity.trim(),
      });
      setSavedNotice('Your StayFinder AI profile has been updated.');
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to save your profile right now.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
            Authenticated Account
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Your StayFinder AI Profile
          </h1>
          <p className="mt-1.5 text-sm text-charcoal-soft">
            Protected by Supabase Auth and Row Level Security—only your
            verified session can view or update these details.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="btn-secondary shrink-0 text-xs"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-12">
        {/* Account Overview */}
        <div className="space-y-4 rounded-3xl border border-sand bg-ivory-soft p-6 md:col-span-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-charcoal text-base font-semibold text-ivory">
              {(fullName || user.email || 'S').slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-charcoal">
                {fullName || 'StayFinder Member'}
              </p>
              <p className="truncate text-xs text-charcoal-muted">
                {user.email}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-sand/70 pt-4 text-xs text-charcoal-soft">
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              <span className="truncate">{user.email}</span>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-sage-dark" aria-hidden="true" />
              <span>RLS-isolated profile active</span>
            </p>
            {profile?.createdAt && (
              <p className="text-charcoal-muted">
                Joined{' '}
                {new Date(profile.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-sand/70 pt-4">
            <Link
              to="/my-bookings"
              className="text-xs font-semibold text-terracotta-dark hover:text-charcoal"
            >
              My simulated bookings →
            </Link>
            <Link
              to="/search"
              className="text-xs font-semibold text-charcoal-soft hover:text-charcoal"
            >
              Browse Indian stays →
            </Link>
          </div>
        </div>

        {/* Editable Profile Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-sand bg-ivory-soft p-6 shadow-card md:col-span-7"
          noValidate
        >
          <h2 className="font-display text-2xl font-semibold text-charcoal">
            Personal preferences
          </h2>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-terracotta/40 bg-terracotta-light px-3.5 py-2.5 text-xs font-medium text-terracotta-dark"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-2xl border border-sage/40 bg-sage-light px-3.5 py-2.5 text-xs font-medium text-sage-dark"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{savedNotice}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="profile-fullname"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <User className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Full name
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setSavedNotice('');
              }}
              className="input-field"
              required
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <Phone className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Phone number (optional)
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setSavedNotice('');
              }}
              placeholder="+91 98765 43210"
              className="input-field"
            />
          </div>

          <div>
            <label
              htmlFor="profile-city"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <MapPin className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Preferred Indian destination
            </label>
            <select
              id="profile-city"
              value={preferredCity}
              onChange={(e) => {
                setPreferredCity(e.target.value);
                setSavedNotice('');
              }}
              className="input-field"
            >
              <option value="">No preference</option>
              {INDIAN_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full sm:w-auto"
          >
            {saving ? 'Saving profile...' : 'Save profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
