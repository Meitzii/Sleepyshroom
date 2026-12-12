import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  CheckCircle,
  Download,
  Sparkles,
  Smartphone,
  Monitor,
  Clock,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Lock,
  Loader2,
  RotateCcw,
  Copy,
  Check,
  Mail,
  HelpCircle,
  Search,
  Send,
} from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import type { Order } from '../types/index.ts';
import { downloadAuthorizedOrderFile } from '../utils/downloadHelper.ts';
import { parseJsonResponse, getOptionalSupabaseAuthHeader } from '../utils/apiClient.ts';
import { formatOrderMoney } from '../utils/currency.ts';
import {
  PaypalIcon,
  GooglePayIcon,
  GcashIcon,
  MayaIcon,
  ShieldLockIcon,
} from '../components/common/Icons.tsx';
import { SectionHeading } from '../components/common/SectionHeading.tsx';
import { FormattedText } from '../components/common/FormattedText.tsx';
import { stripRichFormatting } from '../utils/richText.ts';
import { OptimizedImage } from '../components/common/OptimizedImage.tsx';

interface OrderConfirmationPageProps {
  token: string;
}

export const OrderConfirmationPage: React.FC<OrderConfirmationPageProps> = ({ token }) => {
  const {
    navigateTo,
    clearCart,
    setLatestOrder,
    paypalReturnOrderId,
    clearPaypalReturnOrderId,
    products,
  } = useShop();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [verifying, setVerifying] = useState(false);
  const [downloadingProductId, setDownloadingProductId] = useState<string | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [setupTab, setSetupTab] = useState<'iphone' | 'android' | 'mac' | 'windows'>('iphone');
  const [copiedToken, setCopiedToken] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendResult, setResendResult] = useState<{ success: boolean; message: string } | null>(null);

  // Recovery lookup state when order token is missing or not found
  const [lookupOrderNumber, setLookupOrderNumber] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const clearedCartForTokenRef = useRef<string | null>(null);
  const attemptedCaptureKeyRef = useRef<string | null>(null);
  const autoPollCountRef = useRef(0);

  const handleResendEmail = async () => {
    if (!order?.downloadToken || resendingEmail) return;
    setResendingEmail(true);
    setResendResult(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.downloadToken)}/resend-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: order.downloadToken }),
      });
      const data = await res.json();
      if (data.success) {
        setResendResult({
          success: true,
          message: data.message || `Confirmation email and individual download links resent to ${order.customerEmail}!`,
        });
      } else {
        setResendResult({
          success: false,
          message: data.error || 'Failed to resend confirmation email. Please try again shortly or contact support.',
        });
      }
    } catch {
      setResendResult({
        success: false,
        message: 'Network error while attempting to resend email.',
      });
    } finally {
      setResendingEmail(false);
    }
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupOrderNumber.trim() || !lookupEmail.trim() || lookingUp) return;
    setLookingUp(true);
    setLookupError(null);
    try {
      const res = await fetch('/api/orders/lookup-downloads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: lookupOrderNumber.trim(),
          customerEmail: lookupEmail.trim(),
        }),
      });
      const data = await res.json();
      if (data.success && data.downloadToken) {
        navigateTo('confirmation', data.downloadToken);
      } else {
        setLookupError(data.error || 'Could not find a verified order matching that Order Number and Email.');
      }
    } catch {
      setLookupError('Network error while looking up order. Please check your connection.');
    } finally {
      setLookingUp(false);
    }
  };

  const fetchVerifiedOrder = useCallback(async (showSpinner = false) => {
    if (!token) {
      setLoading(false);
      return null;
    }
    if (showSpinner) setVerifying(true);
    try {
      const authHeaders = await getOptionalSupabaseAuthHeader();
      const res = await fetch(`/api/orders/${encodeURIComponent(token)}?verify=1`, {
        headers: authHeaders,
      });
      const parsed = await parseJsonResponse<Order & { error?: string }>(res);
      if (parsed.ok && parsed.isJson && parsed.data && !parsed.data.error) {
        setOrder(parsed.data);
        return parsed.data;
      }
      return null;
    } catch (err) {
      console.error('Order verification lookup error:', err);
      return null;
    } finally {
      setLoading(false);
      setVerifying(false);
    }
  }, [token]);

  useEffect(() => {
    autoPollCountRef.current = 0;
    setLoading(Boolean(token));
    setOrder(null);
    setDownloadFeedback(null);

    if (!token) {
      setLoading(false);
      return;
    }

    let storedReturnOrderId = paypalReturnOrderId || '';
    try {
      const fromStorage = sessionStorage.getItem(`sleepyshroom_paypal_return_${token}`);
      if (fromStorage && !storedReturnOrderId) {
        storedReturnOrderId = fromStorage;
      }
      sessionStorage.removeItem(`sleepyshroom_paypal_return_${token}`);
    } catch {
      // Ignore storage errors
    }

    const captureAttemptKey = storedReturnOrderId ? `${token}:${storedReturnOrderId}` : '';

    if (storedReturnOrderId && attemptedCaptureKeyRef.current !== captureAttemptKey) {
      attemptedCaptureKeyRef.current = captureAttemptKey;
      clearPaypalReturnOrderId();

      (async () => {
        try {
          const authHeaders = await getOptionalSupabaseAuthHeader();
          const captureRes = await fetch(`/api/orders/${encodeURIComponent(token)}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...authHeaders,
            },
            body: JSON.stringify({
              action: 'capture',
              paypalOrderId: storedReturnOrderId,
            }),
          });
          const captureParsed = await parseJsonResponse<{
            success?: boolean;
            order?: Order;
            error?: string;
          }>(captureRes);
          if (captureParsed.isJson && captureParsed.data?.order) {
            setOrder(captureParsed.data.order);
            setLoading(false);
            return;
          }
        } catch (err) {
          console.error('PayPal return capture error:', err);
        }
        await fetchVerifiedOrder(false);
      })();
      return;
    }

    void fetchVerifiedOrder(false);
  }, [token, paypalReturnOrderId, clearPaypalReturnOrderId, fetchVerifiedOrder]);

  const statusLower = String(order?.paymentStatus || 'pending').toLowerCase();
  const isVerifiedPaid = statusLower === 'paid' || statusLower === 'completed';

  // Clear shopping bag once payment is genuinely verified by PayPal
  useEffect(() => {
    if (!order || !isVerifiedPaid) return;
    setLatestOrder(order);
    if (clearedCartForTokenRef.current !== order.downloadToken) {
      clearedCartForTokenRef.current = order.downloadToken;
      clearCart();
    }
  }, [order, isVerifiedPaid, clearCart, setLatestOrder]);

  // Brief retry check if user landed immediately before PayPal webhook/capture settled
  useEffect(() => {
    if (!order || statusLower !== 'pending' || autoPollCountRef.current >= 2) {
      return;
    }
    const timer = window.setTimeout(() => {
      autoPollCountRef.current += 1;
      void fetchVerifiedOrder(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [order, statusLower, fetchVerifiedOrder]);

  const handleManualVerify = async () => {
    setDownloadFeedback(null);
    if (!token) return;
    setVerifying(true);
    try {
      const authHeaders = await getOptionalSupabaseAuthHeader();
      const res = await fetch(`/api/orders/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ action: 'verify' }),
      });
      const parsed = await parseJsonResponse<{ order?: Order; error?: string }>(res);
      if (parsed.ok && parsed.isJson && parsed.data?.order) {
        setOrder(parsed.data.order);
      } else {
        await fetchVerifiedOrder(false);
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleDownloadFile = async (productId: string, title: string, fallbackFile?: string) => {
    if (!order || !isVerifiedPaid) return;
    setDownloadingProductId(productId);
    setDownloadFeedback(null);

    const res = await downloadAuthorizedOrderFile(
      order.downloadToken,
      productId,
      fallbackFile || `${title.toLowerCase().replace(/\s+/g, '_')}.jpg`
    );

    setDownloadingProductId(null);
    if (res.ok) {
      setDownloadFeedback({
        text: `Download started for "${title}"! Check your downloads folder.`,
      });
      setTimeout(() => setDownloadFeedback(null), 5000);
    } else {
      setDownloadFeedback({
        text: res.error || 'Could not authorize download for this wallpaper.',
        isError: true,
      });
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center max-w-md mx-auto space-y-3">
        <Loader2 className="w-7 h-7 text-[#A64B3C] animate-spin mx-auto" />
        <p className="text-sm font-semibold text-[#A64B3C]">
          Verifying order &amp; payment status...
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="py-14 sm:py-20 bg-[#FFFDFB]">
        <div className="max-w-lg mx-auto px-4 sm:px-6">
          <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#EAE1DA] shadow-xs text-center space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-[#FDF1EE] text-[#B04E45] flex items-center justify-center mx-auto">
              <Download className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <SectionHeading as="h1" size="md">
                Find Your Digital Downloads
              </SectionHeading>
              <p className="text-xs sm:text-sm text-[#7A6F6B] leading-relaxed">
                Need to access your files or lost your download link? Enter your Order Number and Email to open your on-site download portal and resend your download links.
              </p>
            </div>

            <form onSubmit={handleLookupSubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-semibold text-[#26201F] mb-1.5">
                  Order Number
                </label>
                <input
                  type="text"
                  required
                  value={lookupOrderNumber}
                  onChange={(e) => setLookupOrderNumber(e.target.value)}
                  placeholder="e.g. CHM-1001"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF5F0] border border-[#EAE1DA] text-sm text-[#26201F] placeholder:text-[#A89F9B] focus:outline-none focus:border-[#B04E45] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26201F] mb-1.5">
                  Customer Email
                </label>
                <input
                  type="email"
                  required
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF5F0] border border-[#EAE1DA] text-sm text-[#26201F] placeholder:text-[#A89F9B] focus:outline-none focus:border-[#B04E45] transition-colors"
                />
              </div>

              {lookupError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{lookupError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={lookingUp}
                className="w-full py-3 bg-[#B04E45] hover:bg-[#913D36] text-[#FFFFFF] text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {lookingUp ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Searching Order...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Find &amp; Unlock Downloads</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-[#EAE1DA] flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-[#7A6F6B]">
              <button
                type="button"
                onClick={() => navigateTo('account')}
                className="hover:text-[#B04E45] transition-colors cursor-pointer"
              >
                View Account Order History
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="hover:text-[#B04E45] transition-colors cursor-pointer"
              >
                Need Help? Contact Support
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const billingLocation = [
    order.billingDetails?.city,
    order.billingDetails?.postalCode,
    order.billingDetails?.country,
  ]
    .filter(Boolean)
    .join(', ');

  const providerKey = String(order.paymentProvider || 'paypal').toLowerCase();
  const isGcashOrder = providerKey === 'gcash';
  const isMayaOrder = providerKey === 'maya';
  const isGooglePayOrder = providerKey === 'google_pay';
  const isFreePromoOrder = providerKey === 'free_promo';
  const isPhQrOrder = isGcashOrder || isMayaOrder;
  const providerDisplay = isGcashOrder
    ? 'GCash QR'
    : isMayaOrder
      ? 'Maya QR'
      : isGooglePayOrder
        ? 'Google Pay via PayPal'
        : isFreePromoOrder
          ? 'Promo / Free Checkout'
          : 'PayPal';

  // Strict enforcement: NEVER show digital download buttons unless server verified paymentStatus === 'paid' | 'completed'
  if (!isVerifiedPaid) {
    const isPending = statusLower === 'pending';
    const isRefunded = statusLower === 'refunded';
    const statusTitle = isPending
      ? isPhQrOrder
        ? `${providerDisplay} Reference Received · Awaiting Verification`
        : `Awaiting ${providerDisplay} Confirmation`
      : isRefunded
      ? 'Order Refunded via PayPal'
      : statusLower === 'cancelled'
      ? 'Checkout Cancelled Before Payment'
      : statusLower === 'expired'
      ? 'Checkout Session Expired'
      : isPhQrOrder
      ? `${providerDisplay} Verification Failed`
      : 'Payment Not Completed';

    const statusDescription = isPending
      ? isPhQrOrder
        ? `Finishing confirmation for your ${providerDisplay} order (${order.paymentReference || order.transactionId}). Click Check Order Status below if downloads do not appear automatically.`
        : 'We created your order and are waiting for payment capture confirmation. Digital downloads unlock automatically once verification finishes.'
      : isRefunded
      ? order.refundReason ||
        'This order has been refunded via PayPal. Digital wallpaper download access is now locked.'
      : order.failureReason ||
        'Because payment has not been completed for this order, digital wallpaper downloads remain locked.';

    return (
      <div className="py-10 sm:py-16 bg-[#FFFFFF]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-neutral-200 shadow-xs text-center space-y-4">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-sm ${
                isPending
                  ? 'bg-amber-100 text-amber-800'
                  : isRefunded
                  ? 'bg-stone-200 text-stone-700'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {isPending ? (
                <Clock className="w-8 h-8" />
              ) : isRefunded ? (
                <RotateCcw className="w-8 h-8" />
              ) : (
                <AlertCircle className="w-8 h-8" />
              )}
            </div>

            <SectionHeading as="h1" size="md">
              {statusTitle}
            </SectionHeading>

            <p className="text-sm text-[#777777] font-medium leading-relaxed max-w-lg mx-auto">
              {statusDescription}
            </p>

            <div className="bg-neutral-50/70 rounded-2xl p-4 border border-neutral-200 text-xs text-left space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#777777] font-medium">Order Number</span>
                <span className="font-bold text-[#292929]">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777777] font-medium">Payment Method</span>
                <span className="font-bold text-[#292929] inline-flex items-center gap-1.5">
                  {isGcashOrder && <GcashIcon size={14} />}
                  {isMayaOrder && <MayaIcon size={14} />}
                  {isGooglePayOrder && <GooglePayIcon width={28} height={14} />}
                  {!isPhQrOrder && !isGooglePayOrder && <PaypalIcon size={14} />}
                  <span>{providerDisplay}</span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777777] font-medium">Payment Status</span>
                <span className="font-bold uppercase text-[#A64B3C]">{statusLower}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777777] font-medium">Order Total</span>
                <span className="font-bold text-[#292929] tabular-nums">
                  {formatOrderMoney(order.total, order.currency)}
                  {order.usdTotal !== undefined && String(order.currency || '').toUpperCase() === 'PHP'
                    ? ` (${formatOrderMoney(order.usdTotal, 'USD')})`
                    : ''}
                </span>
              </div>
              {(order.paymentReference || order.transactionId) && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#777777] font-medium">
                    {isPhQrOrder ? `${providerDisplay} Reference No.` : 'Payment Reference'}
                  </span>
                  <span className="font-mono font-bold text-[#292929] truncate">
                    {order.paymentReference || order.transactionId}
                  </span>
                </div>
              )}
              {order.senderName && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#777777] font-medium">Sender Account</span>
                  <span className="font-semibold text-[#292929] truncate">{order.senderName}</span>
                </div>
              )}
              {order.paypalOrderId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#777777] font-medium">PayPal Order ID</span>
                  <span className="font-mono text-[#292929] truncate">{order.paypalOrderId}</span>
                </div>
              )}
              {order.paypalRefundId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#777777] font-medium">PayPal Refund ID</span>
                  <span className="font-mono text-[#292929] truncate">{order.paypalRefundId}</span>
                </div>
              )}
            </div>

            <div className="p-3.5 bg-[#FFFCF7] rounded-2xl border border-[#EADCC8] flex items-center justify-center gap-2 text-xs font-semibold text-[#777777]">
              <Lock className="w-4 h-4 text-[#A64B3C] shrink-0" />
              <span>
                {isRefunded
                  ? 'Downloads are disabled on refunded orders.'
                  : isPhQrOrder
                    ? 'Confirming your order status so your digital files can unlock automatically.'
                    : 'Downloads remain locked until payment capture completes.'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {!isRefunded && (
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleManualVerify}
                  className="px-5 py-3 bg-[#A64B3C] hover:bg-[#8E3E30] text-[#FFFCF7] rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
                  <span>
                    {verifying ? 'Checking Status...' : 'Check Order Status'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('checkout')}
                className="px-5 py-3 bg-[#FFFCF7] hover:bg-[#EADCC8]/40 text-[#292929] border border-[#EADCC8] rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Checkout</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10 sm:py-16 bg-[#FFFFFF]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Celebration Header */}
        <div className="text-center max-w-xl mx-auto mb-10 space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle className="w-8 h-8" />
          </div>

          <SectionHeading as="h1" size="lg">
            Thank you for your order!
          </SectionHeading>

          <p className="text-sm sm:text-base text-[#777777] font-medium">
            {isFreePromoOrder || Number(order.total || 0) === 0
              ? `Confirmed via ${providerDisplay}. Your digital creations are unlocked for `
              : `Payment verified via ${providerDisplay}. Your digital creations are unlocked for `}
            <strong className="text-[#292929] font-bold">{order.customerEmail}</strong>.
          </p>
        </div>

        {/* Download notification feedback */}
        {downloadFeedback && (
          <div
            className={`mb-6 p-4 rounded-2xl flex items-center gap-3 text-xs font-medium border ${
              downloadFeedback.isError
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            {downloadFeedback.isError ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
            ) : (
              <Sparkles className="w-4 h-4 shrink-0 text-emerald-700" />
            )}
            <span>{downloadFeedback.text}</span>
          </div>
        )}

        {/* Dual Delivery Card: Automated Email + On-Site Access */}
        <div className="bg-[#FAF5F0] rounded-2xl p-4 sm:p-5 border border-[#EAE1DA] mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#EAE1DA] text-[#B04E45] flex items-center justify-center shrink-0 mt-0.5">
              <Mail className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-heading font-bold text-sm text-[#26201F]">
                  Automated Email &amp; Backup Delivery
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Sent to Inbox
                </span>
              </div>
              <p className="text-xs text-[#7A6F6B] leading-relaxed">
                Individual download links for every purchased item have been sent to{' '}
                <strong className="text-[#26201F] font-semibold">{order.customerEmail}</strong>. Keep this on-site page bookmarked as your permanent backup!
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              disabled={resendingEmail}
              onClick={handleResendEmail}
              className="w-full sm:w-auto px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#FDF1EE] text-[#26201F] border border-[#EAE1DA] hover:border-[#B04E45]/40 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {resendingEmail ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B04E45]" />
                  <span>Resending Email...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 text-[#B04E45]" />
                  <span>Resend Download Email</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Email Resend Feedback Notification */}
        {resendResult && (
          <div
            className={`mb-6 p-4 rounded-2xl flex items-center gap-3 text-xs font-medium border ${
              resendResult.success
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {resendResult.success ? (
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
            )}
            <span>{resendResult.message}</span>
          </div>
        )}

        {/* Main Digital Downloads Card */}
        <div className="bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-neutral-200 shadow-xs mb-8 space-y-6">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Verified Digital Download Package
              </span>
              <h2 className="font-heading font-bold text-xl text-[#292929]">
                Order {order.orderNumber}
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#777777] tabular-nums">
              {isFreePromoOrder || Number(order.total || 0) === 0 ? 'Confirmed on' : 'Paid on'}{' '}
              {new Date(order.paidAt || order.createdAt).toLocaleDateString()}
            </span>
          </div>

          {/* Purchased Items with Server-Enforced Download buttons */}
          <div className="space-y-4">
            {order.items.map(item => {
              const isBusy = downloadingProductId === item.productId;
              const catalogProd = products.find(p => p.id === item.productId);
              const childIds =
                Array.isArray(item.bundleProductIds) && item.bundleProductIds.length > 0
                  ? item.bundleProductIds
                  : Array.isArray(catalogProd?.bundleProductIds)
                    ? catalogProd.bundleProductIds
                    : [];
              const childProducts = childIds
                .map(cid => products.find(p => p.id === cid))
                .filter((p): p is NonNullable<typeof p> => Boolean(p));

              return (
                <div
                  key={item.productId}
                  className="p-4 bg-[#FFFCF7] rounded-2xl border border-[#EADCC8] space-y-3"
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
                        referrerPolicy="no-referrer"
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
                        <div className="flex items-center gap-2 text-xs text-[#777777] font-medium mt-0.5">
                          <span>Lossless 300 DPI</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.deviceTypes.join(', ')}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      disabled={isBusy}
                      onClick={() => handleDownloadFile(item.productId, stripRichFormatting(item.title), item.downloadFileName)}
                      className="px-5 py-3 bg-[#A64B3C] hover:bg-[#8E3E30] active:scale-98 text-[#FFFCF7] text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>{isBusy ? 'Preparing File...' : (item.isBundle || childProducts.length > 0 ? 'Download Bundle Archive' : 'Download Files')}</span>
                    </button>
                  </div>

                  {childProducts.length > 0 && (
                    <div className="pt-3 border-t border-[#EADCC8]/80 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                        Included Bundle Downloads ({childProducts.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {childProducts.map(child => {
                          const isChildBusy = downloadingProductId === child.id;
                          return (
                            <div
                              key={child.id}
                              className="flex items-center justify-between gap-2 p-2.5 bg-[#FCF3E2]/60 rounded-xl border border-[#EADCC8]"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <OptimizedImage
                                  src={child.images[0]}
                                  alt={stripRichFormatting(child.title)}
                                  variant="thumb"
                                  loading="eager"
                                  width={36}
                                  height={36}
                                  referrerPolicy="no-referrer"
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
                                onClick={() => handleDownloadFile(child.id, stripRichFormatting(child.title), child.downloadFileName)}
                                className="px-2.5 py-1.5 bg-[#FFFCF7] hover:bg-[#A64B3C] text-[#292929] hover:text-[#FFFCF7] border border-[#EADCC8] rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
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

          {/* Interactive Device Setup Guide */}
          <div className="bg-[#FFFCF7] rounded-2xl p-5 border border-[#EADCC8] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#292929] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#A64B3C]" />
                <span>Cozy Wallpaper Setup Guide</span>
              </h4>
              <div className="flex items-center gap-1 bg-[#FCF3E2] p-1 rounded-xl border border-[#EADCC8] text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSetupTab('iphone')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    setupTab === 'iphone'
                      ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                      : 'text-[#777777] hover:text-[#292929]'
                  }`}
                >
                  iPhone / iPad
                </button>
                <button
                  type="button"
                  onClick={() => setSetupTab('android')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    setupTab === 'android'
                      ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                      : 'text-[#777777] hover:text-[#292929]'
                  }`}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setSetupTab('mac')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    setupTab === 'mac'
                      ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                      : 'text-[#777777] hover:text-[#292929]'
                  }`}
                >
                  Mac
                </button>
                <button
                  type="button"
                  onClick={() => setSetupTab('windows')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    setupTab === 'windows'
                      ? 'bg-[#A64B3C] text-[#FFFCF7] shadow-xs'
                      : 'text-[#777777] hover:text-[#292929]'
                  }`}
                >
                  Windows
                </button>
              </div>
            </div>

            <div className="text-xs text-[#555555] font-medium leading-relaxed bg-[#FCF3E2]/50 p-4 rounded-xl border border-[#EADCC8]/80">
              {setupTab === 'iphone' && (
                <div className="space-y-1.5">
                  <p className="font-bold text-[#292929] flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#A64B3C]" />
                    <span>iOS Setup Steps</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#666666]">
                    <li>Tap <strong>Download Files</strong> above and save to your Photos app.</li>
                    <li>Open <strong>Settings &gt; Wallpaper &gt; Add New Wallpaper</strong>.</li>
                    <li>Select Photos, pinch to crop or center, and tap <strong>Add</strong> to set Home &amp; Lock screens.</li>
                  </ol>
                </div>
              )}

              {setupTab === 'android' && (
                <div className="space-y-1.5">
                  <p className="font-bold text-[#292929] flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#A64B3C]" />
                    <span>Android Setup Steps</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#666666]">
                    <li>Tap <strong>Download Files</strong> to save the high-resolution file to your Gallery or Files.</li>
                    <li>Tap and hold any empty area on your home screen, then tap <strong>Wallpaper &amp; Style</strong>.</li>
                    <li>Choose your downloaded Cheumeitzii wallpaper and apply to Home or Lock Screen.</li>
                  </ol>
                </div>
              )}

              {setupTab === 'mac' && (
                <div className="space-y-1.5">
                  <p className="font-bold text-[#292929] flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-[#A64B3C]" />
                    <span>macOS Setup Steps</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#666666]">
                    <li>Click <strong>Download Files</strong> and locate the image in your Downloads folder.</li>
                    <li>Right-click (or Control-click) the image file and select <strong>Set Desktop Picture</strong>.</li>
                    <li>Alternatively, open <strong>System Settings &gt; Wallpaper</strong> and add the folder.</li>
                  </ol>
                </div>
              )}

              {setupTab === 'windows' && (
                <div className="space-y-1.5">
                  <p className="font-bold text-[#292929] flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-[#A64B3C]" />
                    <span>Windows 10 &amp; 11 Setup Steps</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#666666]">
                    <li>Click <strong>Download Files</strong> and open the folder in File Explorer.</li>
                    <li>Right-click the image and choose <strong>Set as desktop background</strong>.</li>
                    <li>In Settings &gt; Personalization &gt; Background, set Choose a fit to <strong>Fill</strong> or <strong>Fit</strong>.</li>
                  </ol>
                </div>
              )}
            </div>
          </div>

          {/* Official Payment Receipt Card */}
          <div className="bg-[#FFFCF7] rounded-2xl p-5 border border-[#EADCC8] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EADCC8]/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FCF3E2] flex items-center justify-center shrink-0 border border-[#EADCC8]">
                  {isGcashOrder ? (
                    <GcashIcon size={18} />
                  ) : isMayaOrder ? (
                    <MayaIcon size={18} />
                  ) : isGooglePayOrder ? (
                    <GooglePayIcon width={30} height={15} />
                  ) : (
                    <PaypalIcon className="w-4 h-4 text-[#003087]" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-heading font-bold text-sm text-[#292929]">
                      {providerDisplay} Official Receipt
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-300">
                      <ShieldLockIcon className="w-3 h-3 text-emerald-700" />
                      <span>Verified &amp; Unlocked</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-[#777777] font-medium">
                    Transaction processed via {providerDisplay}{order.isTestOrder ? ' (Sandbox)' : ''}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[11px] text-[#777777] font-semibold block">
                  {isFreePromoOrder || Number(order.total || 0) === 0 ? 'Order Total' : 'Total Paid'}
                </span>
                <span className="text-lg font-extrabold text-[#A64B3C] tabular-nums">
                  {formatOrderMoney(order.total, order.currency)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#555555]">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#777777] block">
                  Customer Information
                </span>
                <p className="font-bold text-[#292929]">{order.customerName}</p>
                <p className="text-[11px] text-[#777777]">{order.customerEmail}</p>
                {billingLocation && (
                  <p className="text-[11px] text-[#777777]">{billingLocation}</p>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#777777] block">
                  Payment References
                </span>
                <p className="text-[11px]">
                  <span className="text-[#777777]">Payment Method:</span>{' '}
                  <strong className="text-[#292929] font-bold capitalize">{order.paymentMethod}</strong>
                </p>
                {(order.paypalCaptureId || order.paypalOrderId || order.paymentReference) && (
                  <p className="text-[11px] flex items-center gap-1.5">
                    <span className="text-[#777777]">
                      {isPhQrOrder ? `${providerDisplay} Ref:` : 'Reference ID:'}
                    </span>{' '}
                    <code className="font-mono text-[10px] bg-[#FCF3E2] text-[#292929] px-1.5 py-0.5 rounded border border-[#EADCC8]">
                      {order.paypalCaptureId || order.paypalOrderId || order.paymentReference}
                    </code>
                  </p>
                )}
                <div className="flex items-center gap-1.5 text-[11px] pt-0.5">
                  <span className="text-[#777777]">Download Token:</span>
                  <code className="font-mono text-[10px] bg-[#FCF3E2] text-[#292929] px-1.5 py-0.5 rounded border border-[#EADCC8] truncate max-w-[140px]">
                    {order.downloadToken}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(order.downloadToken);
                      setCopiedToken(true);
                      setTimeout(() => setCopiedToken(false), 2000);
                    }}
                    className="p-1 rounded-md text-[#777777] hover:text-[#A64B3C] hover:bg-[#FCF3E2] transition-colors cursor-pointer"
                    title="Copy Download Token"
                  >
                    {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#EADCC8]/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#777777] font-medium">
              <span>
                Saved permanently in Cheumeitzii Supabase database.
              </span>
              <span>
                14-day duplicate purchase guarantee active.
              </span>
            </div>
          </div>

        </div>

        {/* Dedicated Support Contact Box */}
        <div className="bg-[#FAF5F0] rounded-2xl p-5 border border-[#EAE1DA] mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#EAE1DA] text-[#B04E45] flex items-center justify-center shrink-0 mt-0.5">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h4 className="font-heading font-bold text-sm text-[#26201F]">
                Need help with your downloads or didn't receive your files?
              </h4>
              <p className="text-xs text-[#7A6F6B] leading-relaxed">
                Contact Mei at <strong className="text-[#26201F]">shop.sleepyshroom@gmail.com</strong> with Order <strong className="text-[#B04E45]">#{order.orderNumber}</strong>. We'll make sure you get your high-resolution files right away!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('contact')}
            className="px-4 py-2.5 bg-[#B04E45] hover:bg-[#913D36] text-[#FFFFFF] text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap text-center"
          >
            Contact Support
          </button>
        </div>

        {/* Next Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => navigateTo('account')}
            className="w-full sm:w-auto px-6 py-3 bg-[#FFFFFF] hover:bg-neutral-50 text-[#292929] rounded-xl text-xs sm:text-sm font-bold transition-all border border-neutral-200 cursor-pointer whitespace-nowrap"
          >
            View in My Account
          </button>
          <button
            onClick={() => navigateTo('collections')}
            className="w-full sm:w-auto px-6 py-3 bg-[#A64B3C] text-[#FFFCF7] rounded-xl text-xs sm:text-sm font-bold hover:bg-[#8E3E30] transition-all cursor-pointer whitespace-nowrap"
          >
            Explore More Wallpapers
          </button>
        </div>

      </div>
    </div>
  );
};
