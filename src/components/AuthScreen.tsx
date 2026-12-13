import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Building2,
  BookOpen,
  User,
  Sparkles,
} from 'lucide-react';
import { AccountRole, UserProfile } from '../types/edugram';
import { api, setAuthToken } from '../api/client';
import { EduGramLogo } from './BrandMark';

interface AuthScreenProps {
  onAuthenticated: (profile: UserProfile) => void;
}

type AuthMode = 'signin' | 'signup' | 'onboarding' | 'forgot';

const TAKEN_USERNAMES = ['admin', 'edugram', 'ethzurich', 'support'];

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('signin');

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('atheek@stu.cmb.ac.lk');
  const [loginPassword, setLoginPassword] = useState('EduGram2026!');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Sign Up state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignUpPass, setShowSignUpPass] = useState(false);
  const [role, setRole] = useState<AccountRole>('student');
  const [agreedTerms, setAgreedTerms] = useState(false);

  // Onboarding state
  const [university, setUniversity] = useState('');
  const [country, setCountry] = useState('Sri Lanka');
  const [major, setMajor] = useState('');
  const [studyLevel, setStudyLevel] = useState('Undergraduate');
  const [skillsInput, setSkillsInput] = useState('Python, React, Machine Learning');

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordStrength = (() => {
    if (!password) return { label: '', score: 0, color: 'bg-slate-200' };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return { label: 'Weak', score: 1, color: 'bg-rose-500' };
    if (score === 2) return { label: 'Good', score: 2, color: 'bg-amber-500' };
    return { label: 'Strong', score: 3, color: 'bg-emerald-500' };
  })();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.includes('@') || !loginPassword.trim()) {
      setError('Please enter a valid registered email address and password.');
      return;
    }
    if (loginPassword.length < 6) {
      setError('Incorrect credentials. Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await api.login(loginEmail.trim(), loginPassword);
      setAuthToken(token);
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      const { token, user } = await api.googleAuth();
      setAuthToken(token);
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !username.trim() || !email.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (TAKEN_USERNAMES.includes(username.trim().toLowerCase())) {
      setError('That username is already taken. Try adding numbers or initials.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters for account security.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreedTerms) {
      setError('Please agree to the Terms & Conditions and Privacy Policy.');
      return;
    }
    setMode('onboarding');
  };

  const handleFinishOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setLoading(true);
    try {
      const { token, user } = await api.register({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase().replace(/\s+/g, '_'),
        email: email.trim(),
        password,
        role,
        university: university.trim() || 'Global Partner University',
        country: country.trim() || 'International',
        major: major.trim() || 'Computer Science & IT',
        studyLevel,
        skills: parsedSkills.length ? parsedSkills : ['Research', 'Collaboration'],
      });
      setAuthToken(token);
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const roles: { id: AccountRole; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'student', label: 'Student', desc: 'Projects, scholarships & courses', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'lecturer', label: 'Lecturer', desc: 'Share research & mentor students', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'university', label: 'University / Institution', desc: 'Verified campus & opportunities', icon: <Building2 className="w-4 h-4" /> },
    { id: 'other', label: 'Other', desc: 'Researcher, alumni or partner', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-[440px] bg-white rounded-[28px] border border-slate-200 shadow-lg shadow-slate-900/5 p-6 sm:p-8">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <EduGramLogo size="md" showTagline />
          <p className="text-xs font-medium text-slate-500 mt-3">
            Connect Globally. Learn Together. Grow Beyond Borders.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'signin' && (
          <div>
            <div className="text-center mb-5">
              <h1 className="text-xl font-bold text-[#0F172A]">Welcome Back</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Log in to continue learning and connecting.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              className="m3-tap w-full flex items-center justify-center gap-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-semibold text-slate-400">OR</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleSignIn} className="space-y-3.5">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-2xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                  required
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showLoginPass ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-2xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass(!showLoginPass)}
                    aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setResetSent(false);
                    setMode('forgot');
                  }}
                  className="text-xs font-semibold text-[#1A73E8] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="m3-tap w-full rounded-full bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-60 text-white font-semibold text-sm py-3 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-[#1A73E8] focus:ring-offset-2"
              >
                {loading ? 'SIGNING IN...' : 'LOG IN'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              Don’t have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('signup');
                }}
                className="font-semibold text-[#1A73E8] hover:underline"
              >
                Join Us
              </button>
            </p>
          </div>
        )}

        {mode === 'signup' && (
          <div>
            <div className="text-center mb-4">
              <h1 className="text-xl font-bold text-[#0F172A]">Create your account</h1>
              <p className="text-sm text-slate-500 mt-0.5">Connect. Learn. Grow together.</p>
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              className="m3-tap w-full flex items-center justify-center gap-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              Continue with Google
            </button>

            <div className="my-3.5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-semibold text-slate-400">OR</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleSignUpSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
                    className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <input
                      type={showSignUpPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 chars"
                      className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 pr-9 text-sm focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPass(!showSignUpPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showSignUpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-1 flex items-center gap-1.5">
                      <div className="h-1 flex-1 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full transition-all ${passwordStrength.color}`}
                          style={{ width: `${(passwordStrength.score / 3) * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {passwordStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                    required
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">I am joining as</span>
                <div className="grid grid-cols-2 gap-2">
                  {roles.map((r) => {
                    const selected = role === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRole(r.id)}
                        className={`m3-tap text-left rounded-2xl border p-2.5 transition ${
                          selected
                            ? 'border-[#1A73E8] bg-[#EFF6FF] ring-1 ring-[#1A73E8]'
                            : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                        }`}
                      >
                        <div className={`flex items-center gap-1.5 text-xs font-bold ${selected ? 'text-[#1A73E8]' : 'text-slate-800'}`}>
                          {r.icon}
                          <span className="truncate">{r.label}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{r.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1A73E8] focus:ring-[#1A73E8]"
                />
                <span>
                  I agree to the <span className="text-[#1A73E8] font-medium">Terms & Conditions</span> and{' '}
                  <span className="text-[#1A73E8] font-medium">Privacy Policy</span>.
                </span>
              </label>

              <button
                type="submit"
                className="m3-tap w-full rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white font-semibold text-sm py-3 shadow-sm transition"
              >
                CREATE ACCOUNT
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('signin');
                }}
                className="font-semibold text-[#1A73E8] hover:underline"
              >
                Log In
              </button>
            </p>
          </div>
        )}

        {mode === 'onboarding' && (
          <form onSubmit={handleFinishOnboarding} className="space-y-4">
            <div className="rounded-2xl bg-[#EFF6FF] border border-blue-100 p-3.5 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#1A73E8] shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700">
                <span className="font-bold text-[#0B1E3D]">
                  {role === 'university'
                    ? 'Institutional Setup'
                    : role === 'lecturer'
                      ? 'Lecturer Profile Setup'
                      : 'Student Profile Setup'}
                </span>
                <p className="text-slate-600 mt-0.5">
                  {role === 'university' || role === 'lecturer'
                    ? 'University and lecturer accounts undergo official institutional email & document verification.'
                    : 'Add your academic details so EduGram AI can match you with verified scholarships and peers.'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {role === 'university' ? 'Institution Name' : 'University / Institution'}
              </label>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g., University of Colombo"
                className="w-full rounded-2xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-2xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Study Level</label>
                <select
                  value={studyLevel}
                  onChange={(e) => setStudyLevel(e.target.value)}
                  className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-[#1A73E8] focus:outline-none"
                >
                  <option>Undergraduate</option>
                  <option>Masters</option>
                  <option>PhD</option>
                  <option>Faculty / Staff</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Major / Focus Area</label>
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                placeholder="e.g., Information Technology, AI"
                className="w-full rounded-2xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Key Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="w-full rounded-2xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="m3-tap w-full flex items-center justify-center gap-2 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-60 text-white font-semibold text-sm py-3 shadow-sm"
            >
              {loading ? 'Creating account...' : 'Enter EduGram'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <div className="space-y-4">
            <div className="text-center">
              <h1 className="text-lg font-bold text-[#0F172A]">Reset your password</h1>
              <p className="text-xs text-slate-500 mt-1">
                Enter your registered email and we’ll send a secure verification link.
              </p>
            </div>
            {resetSent ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center text-xs text-emerald-800 space-y-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                <p className="font-semibold">Password reset link sent to {resetEmail}</p>
                <p>Check your inbox and follow the instructions to regain access.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-2xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!resetEmail.includes('@')) {
                      setError('Enter a valid email address.');
                      return;
                    }
                    setError('');
                    try {
                      await api.forgotPassword(resetEmail);
                      setResetSent(true);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Unable to send reset link.');
                    }
                  }}
                  className="m3-tap w-full rounded-full bg-[#1A73E8] text-white font-semibold text-sm py-2.5"
                >
                  Send Reset Link
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMode('signin')}
              className="w-full text-xs font-semibold text-slate-600 hover:text-[#1A73E8]"
            >
              Back to Log In
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
