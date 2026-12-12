import React, { useState, useEffect } from 'react';
import { 
  User, 
  Download, 
  ShoppingBag, 
  Lock, 
  Mail, 
  LogOut, 
  KeyRound, 
  Sparkles, 
  CheckCircle, 
  AlertCircle,
  ShieldCheck,
  Loader2,
  Send
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import type { Order } from '../types/index.ts';
import { downloadAuthorizedOrderFile } from '../utils/downloadHelper.ts';
import { parseJsonResponse, getOptionalSupabaseAuthHeader } from '../utils/apiClient.ts';
import { formatOrderMoney } from '../utils/currency.ts';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { FormattedText } from '../components/common/FormattedText.tsx';
import { OptimizedImage } from '../components/common/OptimizedImage.tsx';
import { stripRichFormatting } from '../utils/richText.ts';

export const CustomerAccountPage: React.FC = () => {
  const {
    user,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    sendPasswordResetEmail,
    signInWithGoogle,
    logout,
    oauthError,
    clearOAuthError,
    navigateTo,
    products,
  } = useShop();

  const [isLoginTab, setIsLoginTab] = useState(true);
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [verificationFromSignup, setVerificationFromSignup] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  // User orders state
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [resendingOrderToken, setResendingOrderToken] = useState<string | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
    setGoogleLoading(false);
  }, [user]);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setGoogleLoading(false);
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  useEffect(() => {
    if (!user?.email) {
      setUserOrders([]);
      return;
    }

    let cancelled = false;
    setLoadingOrders(true);

    (async () => {
      try {
        const authHeaders = await getOptionalSupabaseAuthHeader();
        const res = await fetch(`/api/orders?email=${encodeURIComponent(user.email)}`, {
          headers: authHeaders,
        });
        const parsed = await parseJsonResponse<Order[]>(res);
        const serverOrders =
          parsed.ok && parsed.isJson && Array.isArray(parsed.data) ? parsed.data : [];
        if (!cancelled) {
          setUserOrders(serverOrders);
        }
      } catch (err) {
        console.error('Error loading customer orders:', err);
        if (!cancelled) {
          setUserOrders([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingOrders(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    clearOAuthError();
    setResendMessage(null);
    setVerificationFromSignup(false);

    if (!emailInput.trim()) {
      setAuthError('Please enter your email.');
      return;
    }

    if (!passwordInput) {
      setAuthError('Please enter your password.');
      return;
    }

    setAuthLoading(true);

    try {
      if (isLoginTab) {
        setPendingVerificationEmail(null);
        const result = await signInWithEmail(emailInput.trim(), passwordInput);
        if (!result.success) {
          setAuthError(result.error || 'Sign in failed. Please check your email and password.');
          if (result.needsEmailVerification && result.pendingEmail) {
            setPendingVerificationEmail(result.pendingEmail);
          }
        } else {
          setPasswordInput('');
        }
      } else {
        if (!nameInput.trim()) {
          setAuthError('Please enter your name.');
          setAuthLoading(false);
          return;
        }
        if (passwordInput.length < 6) {
          setAuthError('Password must be at least 6 characters long.');
          setAuthLoading(false);
          return;
        }

        const result = await signUpWithEmail(nameInput.trim(), emailInput.trim(), passwordInput);
        if (!result.success) {
          setAuthError(result.error || 'Registration failed.');
        } else if (result.needsEmailVerification && result.pendingEmail) {
          setPendingVerificationEmail(result.pendingEmail);
          setVerificationFromSignup(true);
          setPasswordInput('');
        } else {
          setPasswordInput('');
        }
      }
    } catch {
      setAuthError('An error occurred during authentication.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = pendingVerificationEmail || emailInput.trim();
    if (!targetEmail) return;
    setResendLoading(true);
    setResendMessage(null);
    try {
      const result = await resendVerificationEmail(targetEmail);
      if (result.success) {
        setResendMessage(`Confirmation email resent to ${targetEmail}.`);
      } else {
        setAuthError(result.error || 'Could not resend verification email.');
      }
    } finally {
      setResendLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setForgotError(null);
    setForgotLoading(true);
    try {
      const result = await sendPasswordResetEmail(emailInput);
      if (result.success) {
        setForgotSent(true);
      } else {
        setForgotError(result.error || 'Unable to send reset email.');
      }
    } finally {
      setForgotLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    clearOAuthError();
    setGoogleLoading(true);

    try {
      const result = await signInWithGoogle();
      if (!result.success) {
        if (!result.cancelled) {
          setAuthError(result.error || 'Unable to sign in with Google.');
        }
        setGoogleLoading(false);
      } else if (result.completedInPopup) {
        setGoogleLoading(false);
      }
    } catch {
      setAuthError('An error occurred while connecting to Google.');
      setGoogleLoading(false);
    }
  };

  const handleDownloadFile = async (token: string, productId: string, title: string) => {
    const prod = products.find(p => p.id === productId);
    const filename = prod?.downloadFileName || `${title.toLowerCase().replace(/\s+/g, '_')}.jpg`;
    const key = `${token}:${productId}`;
    setDownloadingKey(key);
    setDownloadNotice(null);

    const result = await downloadAuthorizedOrderFile(token, productId, filename);
    setDownloadingKey(null);

    if (result.ok) {
      setDownloadNotice({ text: `Download started for "${title}"!` });
      setTimeout(() => setDownloadNotice(null), 5000);
    } else {
      setDownloadNotice({
        text: result.error || 'Download is locked until payment is confirmed.',
        isError: true,
      });
    }
  };

  const handleResendOrderEmail = async (downloadToken: string, orderNumber: string) => {
    if (!downloadToken || resendingOrderToken) return;
    setResendingOrderToken(downloadToken);
    setDownloadNotice(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(downloadToken)}/resend-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: downloadToken }),
      });
      const parsed = await parseJsonResponse<{ success?: boolean; message?: string; error?: string }>(res);
      if (parsed.ok && parsed.data?.success) {
        setDownloadNotice({
          text:
            parsed.data.message ||
            `Download links & receipt for Order ${orderNumber} resent to your email!`,
        });
      } else {
        setDownloadNotice({
          text: parsed.data?.error || 'Could not resend download email right now.',
          isError: true,
        });
      }
    } catch {
      setDownloadNotice({
        text: 'Network error while resending download email.',
        isError: true,
      });
    } finally {
      setResendingOrderToken(null);
    }
  };

  // If user is NOT logged in: Show Auth Form
  if (!user) {
    return (
      <div className="py-12 sm:py-16 bg-[#FFFFFF]">
        <div className="max-w-md mx-auto px-4 sm:px-6">
          
          <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-neutral-200 shadow-xs">
            
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-full bg-[#A64B3C]/10 text-[#A64B3C] flex items-center justify-center mx-auto mb-2">
                <User className="w-6 h-6" />
              </div>
              <SectionHeading as="h1" size="sm">
                {isLoginTab ? 'Welcome Back!' : 'Create an Account'}
              </SectionHeading>
              <p className="text-xs text-[#777777] font-medium mt-1">
                Access your permanent digital downloads anytime.
              </p>
            </div>

            {/* Tab switch */}
            <div className="flex bg-neutral-50 p-1 rounded-2xl mb-6 border border-neutral-200">
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(true);
                  setAuthError(null);
                  clearOAuthError();
                  setPendingVerificationEmail(null);
                  setVerificationFromSignup(false);
                  setResendMessage(null);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  isLoginTab ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs' : 'text-[#292929]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(false);
                  setAuthError(null);
                  clearOAuthError();
                  setPendingVerificationEmail(null);
                  setVerificationFromSignup(false);
                  setResendMessage(null);
                  setForgotOpen(false);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  !isLoginTab ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs' : 'text-[#292929]'
                }`}
              >
                New Customer
              </button>
            </div>

            {/* Email Confirmation Prompt (when Sign Up requires email verification) */}
            {verificationFromSignup && pendingVerificationEmail && (
              <div className="mb-5 p-4 bg-[#FFFCF7] border border-[#EADCC8] rounded-2xl space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#A64B3C] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-[#292929]">
                      Verify your email to finish creating your account
                    </p>
                    <p className="text-[#777777] font-medium leading-relaxed">
                      We sent a confirmation link to{' '}
                      <strong className="text-[#292929]">{pendingVerificationEmail}</strong>. Please open your inbox and click the verification link before signing in.
                    </p>
                  </div>
                </div>
                {resendMessage && (
                  <p className="text-emerald-800 font-semibold flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{resendMessage}</span>
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoginTab(true);
                      setVerificationFromSignup(false);
                      setAuthError(null);
                    }}
                    className="px-3.5 py-2 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    Go to Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { void handleResendVerification(); }}
                    disabled={resendLoading}
                    className="px-3.5 py-2 bg-[#FCF3E2] hover:bg-[#EADCC8]/40 text-[#292929] border border-[#EADCC8] rounded-xl font-bold cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {resendLoading ? 'Sending...' : 'Resend Confirmation Email'}
                  </button>
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {!isLoginTab && (
                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Clara"
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#EADCC8] rounded-xl text-[#292929] font-medium focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/40"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="clara@example.com"
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#EADCC8] rounded-xl text-[#292929] font-medium focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-[#292929]">
                    Password
                  </label>
                  {isLoginTab && (
                    <button
                      type="button"
                      onClick={() => setForgotOpen(true)}
                      className="text-[11px] font-bold text-[#A64B3C] hover:underline cursor-pointer"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={isLoginTab ? undefined : 6}
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#EADCC8] rounded-xl text-[#292929] font-medium focus:outline-none focus:ring-2 focus:ring-[#A64B3C]/40"
                />
              </div>

              {(authError || oauthError) && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-2 text-xs text-red-700 font-medium">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authError || oauthError}</span>
                  </div>
                  {pendingVerificationEmail && !verificationFromSignup && (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => { void handleResendVerification(); }}
                        disabled={resendLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFCF7] hover:bg-[#FCF3E2] text-[#A64B3C] border border-[#EADCC8] rounded-lg text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <span>{resendLoading ? 'Sending...' : 'Resend Verification Email'}</span>
                      </button>
                      {resendMessage && (
                        <p className="text-emerald-800 font-semibold">{resendMessage}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || googleLoading}
                className="w-full py-3 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {authLoading
                    ? isLoginTab
                      ? 'Signing in...'
                      : 'Creating account...'
                    : isLoginTab
                    ? 'Sign In to Account'
                    : 'Create My Account'}
                </span>
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-5 flex items-center">
              <div className="flex-grow border-t border-[#EADCC8]" />
              <span className="mx-3 shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                or
              </span>
              <div className="flex-grow border-t border-[#EADCC8]" />
            </div>

            {/* Continue with Google (Shown on both Login & Sign Up sections) */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={authLoading || googleLoading}
              aria-label={isLoginTab ? 'Continue with Google to sign in' : 'Continue with Google to sign up'}
              className="w-full py-3 px-4 bg-[#FFFFFF] hover:bg-neutral-50 border border-neutral-200 hover:border-[#A64B3C]/60 text-[#292929] text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2.5"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#A64B3C]" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            {/* Forgot password popup */}
            {forgotOpen && (
              <div className="mt-4 p-4 bg-[#FFFCF7] rounded-2xl border border-[#EADCC8] text-xs space-y-2">
                <div className="flex justify-between items-center font-bold text-[#292929]">
                  <span>Reset Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(false);
                      setForgotSent(false);
                      setForgotError(null);
                    }}
                    className="text-[#292929] font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                {forgotSent ? (
                  <p className="text-emerald-800 font-semibold">
                    Password reset instructions have been sent to {emailInput.trim()}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[#777777] font-medium">
                      Enter your email above and click send to receive a password reset link.
                    </p>
                    {forgotError && (
                      <p className="text-red-700 font-semibold">{forgotError}</p>
                    )}
                    <button
                      type="button"
                      disabled={forgotLoading}
                      onClick={() => { void handleForgotPassword(); }}
                      className="px-3 py-1.5 bg-[#A64B3C] text-[#FFFCF7] rounded-lg text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {forgotLoading ? 'Sending...' : 'Send Reset Email'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-[#EAE1DA] text-center">
              <button
                type="button"
                onClick={() => navigateTo('confirmation', '')}
                className="text-xs font-bold text-[#B04E45] hover:underline cursor-pointer"
              >
                Checked out as a guest? Find your digital downloads &rarr;
              </button>
            </div>

          </div>

        </div>
      </div>
    );
  }

  // If user IS logged in: Show Account Dashboard
  return (
    <div className="py-10 sm:py-14 bg-[#FFFFFF]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Account Header */}
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user.avatarUrl && !avatarFailed ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-14 h-14 rounded-2xl object-cover border border-neutral-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#A64B3C] text-[#FFFCF7] flex items-center justify-center font-heading font-bold text-xl shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-heading font-bold text-2xl text-[#292929]">
                Hello, {user.name}!
              </h1>
              <p className="text-xs text-[#777777] font-medium mt-0.5">
                {user.email} · Customer since {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {(user.role === 'admin' || user.isAdmin || user.email.toLowerCase() === 'shop.sleepyshroom@gmail.com' || user.email.toLowerCase() === 'angelmusniosida376@gmail.com') && (
              <button
                onClick={() => navigateTo('admin')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#FFFCF7] bg-[#A64B3C] hover:bg-[#8E3E30] rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Dashboard</span>
              </button>
            )}
            <button
              onClick={() => { void logout(); }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#292929] hover:bg-neutral-50 rounded-xl transition-colors border border-neutral-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Purchased Downloads Section (Strictly Verified Paid Orders) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-xl text-[#292929] flex items-center gap-2">
              <Download className="w-5 h-5 text-[#A64B3C]" />
              <span>Purchased Wallpapers</span>
            </h2>
            <button
              onClick={() => navigateTo('collections')}
              className="text-xs font-bold text-[#A64B3C] hover:underline cursor-pointer"
            >
              Explore more
            </button>
          </div>

          {downloadNotice && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2 ${
                downloadNotice.isError
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}
            >
              {downloadNotice.isError ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{downloadNotice.text}</span>
            </div>
          )}

          {(() => {
            const paidOrders = userOrders.filter(o => {
              const st = String(o.paymentStatus || '').toLowerCase();
              return st === 'paid' || st === 'completed';
            });

            if (loadingOrders) {
              return (
                <div className="p-8 bg-[#FFFFFF] rounded-3xl border border-neutral-200 text-center text-xs text-[#777777] font-medium">
                  Loading your purchased files...
                </div>
              );
            }

            if (paidOrders.length === 0) {
              return (
                <div className="p-8 bg-[#FFFFFF] rounded-3xl border border-neutral-200 text-center space-y-3">
                  <p className="text-3xl">🍄</p>
                  <h3 className="font-heading font-bold text-base text-[#292929]">
                    No verified paid downloads yet
                  </h3>
                  <p className="text-xs text-[#777777] font-medium max-w-sm mx-auto">
                    Wallpapers you purchase with this email unlock here automatically once payment is verified (PayPal, Cards, or GCash/Maya QR).
                  </p>
                  <button
                    onClick={() => navigateTo('collections')}
                    className="px-5 py-2.5 bg-[#A64B3C] text-[#FFFCF7] text-xs font-bold rounded-xl hover:bg-[#8E3E30] cursor-pointer"
                  >
                    Browse Collections
                  </button>
                </div>
              );
            }

            return (
              <div className="space-y-4">
                {paidOrders
                  .flatMap(o => o.items.map(item => ({ ...item, order: o })))
                  .map(item => {
                    const key = `${item.order.downloadToken}:${item.productId}`;
                    const isDownloading = downloadingKey === key;
                    const catalogProduct = products.find(p => p.id === item.productId);
                    const childIds = Array.isArray(item.bundleProductIds) && item.bundleProductIds.length > 0
                      ? item.bundleProductIds
                      : Array.isArray(catalogProduct?.bundleProductIds)
                        ? catalogProduct.bundleProductIds
                        : [];
                    const childProducts = childIds
                      .map(cid => products.find(p => p.id === cid))
                      .filter((p): p is NonNullable<typeof p> => Boolean(p));

                    return (
                      <div
                        key={key}
                        className="p-4 bg-[#FFFFFF] rounded-2xl border border-neutral-200 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <OptimizedImage
                              src={item.image}
                              alt={stripRichFormatting(item.title)}
                              variant="thumb"
                              loading="eager"
                              width={64}
                              height={64}
                              className="w-16 h-16 object-cover rounded-xl shrink-0 border border-[#EADCC8]"
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-heading font-bold text-sm sm:text-base text-[#292929]">
                                  <FormattedText text={item.title} inline disableLinks />
                                </h3>
                                {(item.isBundle || childProducts.length > 0) && (
                                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#A64B3C]/10 text-[#A64B3C] border border-[#A64B3C]/20">
                                    Bundle
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#777777] font-medium mt-0.5">
                                From Order {item.order.orderNumber} · Verified {new Date(item.order.paidAt || item.order.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          <button
                            disabled={isDownloading}
                            onClick={() =>
                              handleDownloadFile(item.order.downloadToken, item.productId, stripRichFormatting(item.title))
                            }
                            className="px-4 py-2.5 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 self-start sm:self-auto shrink-0 disabled:opacity-60 cursor-pointer"
                          >
                            {isDownloading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Download className="w-4 h-4" />
                            )}
                            <span>{isDownloading ? 'Preparing...' : (item.isBundle || childProducts.length > 0 ? 'Download Bundle Archive' : 'Download Files')}</span>
                          </button>
                        </div>

                        {childProducts.length > 0 && (
                          <div className="pt-3 border-t border-[#EADCC8]/80 space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                              Included Bundle Downloads ({childProducts.length})
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {childProducts.map(child => {
                                const childKey = `${item.order.downloadToken}:${child.id}`;
                                const isChildBusy = downloadingKey === childKey;
                                return (
                                  <div
                                    key={childKey}
                                    className="flex items-center justify-between gap-2 p-2.5 bg-[#FFFCF7] rounded-xl border border-[#EADCC8]"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <OptimizedImage
                                        src={child.images[0]}
                                        alt={stripRichFormatting(child.title)}
                                        variant="thumb"
                                        loading="eager"
                                        width={36}
                                        height={36}
                                        className="w-9 h-9 rounded-lg object-cover border border-[#EADCC8] shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-[#292929] truncate">
                                          <FormattedText text={child.title} inline disableLinks />
                                        </p>
                                        <p className="text-[10px] text-[#777777] capitalize truncate">
                                          {child.deviceTypes.join(', ')}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={isChildBusy}
                                      onClick={() =>
                                        handleDownloadFile(item.order.downloadToken, child.id, stripRichFormatting(child.title))
                                      }
                                      className="px-2.5 py-1.5 bg-[#FCF3E2] hover:bg-[#A64B3C] text-[#292929] hover:text-[#FFFCF7] border border-[#EADCC8] rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      {isChildBusy ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Download className="w-3 h-3" />
                                      )}
                                      <span>Download</span>
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            );
          })()}
        </section>

        {/* Order History */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading font-bold text-xl text-[#292929] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#A64B3C]" />
              <span>Order History</span>
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('confirmation', '')}
              className="text-xs font-bold text-[#B04E45] hover:underline cursor-pointer"
            >
              Find Guest Order / Downloads
            </button>
          </div>

          {userOrders.length > 0 ? (
            <div className="bg-[#FFFFFF] rounded-3xl border border-neutral-200 divide-y divide-neutral-200 overflow-hidden">
              {userOrders.map(ord => {
                const st = String(ord.paymentStatus || 'pending').toLowerCase();
                const isPaid = st === 'paid' || st === 'completed';
                const isResendingThis = resendingOrderToken === ord.downloadToken;
                const badgeClass = isPaid
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  : st === 'pending'
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : st === 'refunded'
                  ? 'bg-stone-200 text-stone-800 border-stone-300'
                  : 'bg-red-50 text-red-700 border-red-200';
                return (
                  <div key={ord.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#292929]">
                          {ord.orderNumber}
                        </span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${badgeClass}`}>
                          {isPaid ? 'Paid' : st}
                        </span>
                        <span className="text-xs text-[#777777] font-medium tabular-nums">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#777777] font-medium mt-0.5">
                        {ord.items.length} item{ord.items.length > 1 ? 's' : ''} · {ord.paymentMethod}
                        {ord.paymentReference ? ` · Ref: ${ord.paymentReference}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                      <div className="text-left sm:text-right">
                        <span className="text-base font-extrabold text-[#A64B3C] tabular-nums block">
                          {formatOrderMoney(ord.total, ord.currency)}
                        </span>
                        {ord.currency === 'PHP' && typeof ord.usdTotal === 'number' && (
                          <span className="text-[10px] text-[#777777] font-medium tabular-nums">
                            ({formatOrderMoney(ord.usdTotal, 'USD')})
                          </span>
                        )}
                      </div>
                      {isPaid && ord.downloadToken && (
                        <button
                          type="button"
                          disabled={isResendingThis}
                          onClick={() => void handleResendOrderEmail(ord.downloadToken, ord.orderNumber)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF5F0] hover:bg-[#FDF1EE] border border-[#EAE1DA] text-[11px] font-bold text-[#26201F] hover:text-[#B04E45] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isResendingThis ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Send className="w-3 h-3 text-[#B04E45]" />
                          )}
                          <span>{isResendingThis ? 'Sending...' : 'Resend Email'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigateTo('confirmation', ord.downloadToken)}
                        className="text-xs font-bold text-[#B04E45] hover:underline cursor-pointer"
                      >
                        {isPaid ? 'Download Page' : 'Verify Status'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#777777] font-medium">No orders recorded for this account.</p>
          )}
        </section>

      </div>
    </div>
  );
};
