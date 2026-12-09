import React, { useState } from 'react';
import { Mail, X } from 'lucide-react';
import {
  auth,
  FIREBASE_PROJECT_ID,
  googleProvider,
  sendSignInLinkToEmail,
  signInWithPopup,
} from '../firebase';
import { Language } from '../types/report';
import { ROSETTE_PATH } from './SplashScreen';

interface LoginScreenProps {
  lang: Language;
  initialError?: string | null;
}

const EMAIL_STORAGE_KEY = 'productive_muslim_email_signin';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  lang,
  initialError = null,
}) => {
  const [email, setEmail] = useState('');
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [consoleGuideVisible, setConsoleGuideVisible] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMsg(
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার সঠিক ইমেইল ঠিকানা লিখুন।'
          : 'Please enter a valid email address.'
      );
      return;
    }

    setErrorMsg(null);
    setConsoleGuideVisible(false);
    setLoadingEmail(true);

    try {
      const actionCodeSettings = {
        url: window.location.origin + window.location.pathname,
        handleCodeInApp: true,
      };
      await sendSignInLinkToEmail(auth, trimmed, actionCodeSettings);
      window.localStorage.setItem(EMAIL_STORAGE_KEY, trimmed);
      setEmailSentTo(trimmed);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/admin-restricted-operation'
      ) {
        setConsoleGuideVisible(true);
        setErrorMsg(
          lang === 'bn'
            ? 'ইমেইল লিংক লগইন চালু করতে Firebase Console থেকে Email/Password (Email link) সক্রিয় করুন অথবা সরাসরি Google দিয়ে লগইন করুন।'
            : 'Enable Email link (passwordless sign-in) under Firebase Console Authentication, or sign in directly with Google.'
        );
      } else if (code === 'auth/invalid-email') {
        setErrorMsg(
          lang === 'bn'
            ? 'ইমেইল ঠিকানাটি সঠিক নয়। অনুগ্রহ করে যাচাই করুন।'
            : 'Invalid email address format.'
        );
      } else {
        setErrorMsg(
          lang === 'bn'
            ? 'কোড পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা Google দিয়ে লগইন করুন।'
            : 'Could not send sign-in link. Please try again or use Google Sign-In.'
        );
      }
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setConsoleGuideVisible(false);
    setLoadingGoogle(true);

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg(
          lang === 'bn'
            ? 'লগইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।'
            : 'Sign-in popup was closed. Please try again.'
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          lang === 'bn'
            ? 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
            : 'Popup was blocked by browser. Allow popups and try again.'
        );
      } else {
        setErrorMsg(
          lang === 'bn'
            ? 'Google দিয়ে লগইন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Google sign-in failed. Please try again.'
        );
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#151E19] flex flex-col justify-center px-6 py-10">
      <div className="w-full max-w-[380px] mx-auto">
        {/* Brand Badge + App Name */}
        <div className="flex flex-col items-center text-center">
          <div className="w-[86px] h-[86px] rounded-[22px] bg-[#2BB673] flex items-center justify-center shadow-[0_8px_20px_rgba(43,182,115,0.22)]">
            <svg
              viewBox="0 0 400 400"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[62px] h-[62px]"
              aria-hidden="true"
            >
              <path d={ROSETTE_PATH} fill="#FFFFFF" fillRule="evenodd" />
            </svg>
          </div>
          <h1 className="mt-4 text-[26px] font-bold text-[#17784A] tracking-tight">
            {lang === 'bn' ? 'প্রোডাক্টিভ মুসলিম' : 'Productive Muslim'}
          </h1>
        </div>

        {/* Login Header */}
        <div className="mt-10">
          <h2 className="text-[22px] font-bold text-[#151E19]">
            {lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
          </h2>
          <p className="mt-1.5 text-[14.5px] text-[#4E5C54]">
            {lang === 'bn'
              ? 'আপনার ইমেইলে একটি লগইন কোড পাঠানো হবে।'
              : 'A login link will be sent to your email.'}
          </p>

          {/* Email Form */}
          <form onSubmit={handleSendCode} className="mt-6 space-y-4">
            <div className="flex items-center bg-white border border-[#C6D1C9] focus-within:border-[#17784A] focus-within:ring-1 focus-within:ring-[#17784A] rounded-[14px] h-[54px] px-4 transition-colors">
              <Mail className="w-5 h-5 text-[#49554E] shrink-0 mr-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={lang === 'bn' ? 'ইমেইল' : 'Email'}
                autoComplete="email"
                className="w-full bg-transparent outline-none text-[15.5px] text-[#1A241E] placeholder:text-[#5B6860]"
              />
            </div>

            <button
              type="submit"
              disabled={loadingEmail || loadingGoogle}
              className="w-full h-[52px] rounded-[14px] bg-[#17784A] hover:bg-[#12613B] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-[16px] transition-all cursor-pointer"
            >
              {loadingEmail
                ? lang === 'bn'
                  ? 'পাঠানো হচ্ছে...'
                  : 'Sending...'
                : lang === 'bn'
                ? 'কোড পাঠান'
                : 'Send Code'}
            </button>
          </form>

          {/* Email Sent Feedback */}
          {emailSentTo && (
            <div className="mt-4 p-3.5 rounded-[14px] bg-[#E3F3EA] border border-[#B3DFC5] text-[13.5px] text-[#104A2B]">
              <p className="font-medium">
                {lang === 'bn'
                  ? `${emailSentTo} ঠিকানায় লগইন লিংক পাঠানো হয়েছে। ইনবক্স বা স্প্যাম ফোল্ডার চেক করে লিংকটিতে ক্লিক করুন।`
                  : `Sign-in link sent to ${emailSentTo}. Check your inbox and open the link to continue.`}
              </p>
            </div>
          )}

          {/* Error & Console Walkthrough */}
          {errorMsg && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-[14px] bg-red-50 border border-red-200 text-[13px] text-red-800 space-y-1.5"
            >
              <p>{errorMsg}</p>
              {consoleGuideVisible && (
                <p className="text-[12px] text-red-700 leading-relaxed">
                  {lang === 'bn'
                    ? `Firebase Console (${FIREBASE_PROJECT_ID}) → Authentication → Sign-in method → Email/Password → Email link (passwordless sign-in) চালু করে Save করুন।`
                    : `Firebase Console (${FIREBASE_PROJECT_ID}) → Authentication → Sign-in method → Email/Password → Enable Email link (passwordless sign-in) and save.`}
                </p>
              )}
            </div>
          )}

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#DCE4DE]" />
            <span className="text-[13.5px] text-[#5B6860]">
              {lang === 'bn' ? 'অথবা' : 'Or'}
            </span>
            <div className="flex-1 h-px bg-[#DCE4DE]" />
          </div>

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loadingGoogle || loadingEmail}
            className="w-full h-[52px] rounded-[14px] bg-white hover:bg-[#F9FBFA] active:scale-[0.99] disabled:opacity-60 border border-[#C6D1C9] flex items-center justify-center gap-2.5 text-[15.5px] font-semibold text-[#17784A] transition-all cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-[19px] h-[19px] shrink-0"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>
              {loadingGoogle
                ? lang === 'bn'
                  ? 'লগইন হচ্ছে...'
                  : 'Signing in...'
                : lang === 'bn'
                ? 'Google দিয়ে লগইন করুন'
                : 'Sign in with Google'}
            </span>
          </button>

          {/* Footer Links */}
          <div className="mt-8 flex items-center justify-center gap-7">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="min-h-[44px] px-2 text-[13px] font-medium text-[#17784A] hover:underline cursor-pointer"
            >
              {lang === 'bn' ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="min-h-[44px] px-2 text-[13px] font-medium text-[#17784A] hover:underline cursor-pointer"
            >
              {lang === 'bn' ? 'শর্তাবলি' : 'Terms'}
            </button>
          </div>
        </div>
      </div>

      {/* Legal Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setLegalModal(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl p-5 shadow-xl border border-[#DCE6DF]">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8EFE9]">
              <h3 className="text-[17px] font-bold text-[#151E19]">
                {legalModal === 'privacy'
                  ? lang === 'bn'
                    ? 'প্রাইভেসি পলিসি'
                    : 'Privacy Policy'
                  : lang === 'bn'
                  ? 'শর্তাবলি'
                  : 'Terms of Service'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close"
                className="w-10 h-10 rounded-xl hover:bg-[#F3F7F4] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-[#49554E]" />
              </button>
            </div>
            <div className="mt-3 text-[14px] text-[#45524B] leading-relaxed space-y-2.5">
              {legalModal === 'privacy' ? (
                <>
                  <p>
                    {lang === 'bn'
                      ? 'প্রোডাক্টিভ মুসলিম অ্যাপে আপনার দৈনন্দিন আমল, নামাজ, কুরআন-হাদীস অধ্যয়ন, মাসিক পরিকল্পনা এবং টার্গেট তালিকা কেবল আপনার নিজের অ্যাকাউন্টের অধীনেই সুরক্ষিতভাবে সংরক্ষিত থাকে।'
                      : 'Your daily worship logs, prayer tracking, monthly plans, and personal target lists are stored strictly under your authenticated account.'}
                  </p>
                  <p>
                    {lang === 'bn'
                      ? 'আপনার ইমেইল ও ব্যক্তিগত তথ্য কোনো তৃতীয় পক্ষের সাথে শেয়ার করা হয় না।'
                      : 'Your email and private profile data are never shared with third parties.'}
                  </p>
                </>
              ) : (
                <>
                  <p>
                    {lang === 'bn'
                      ? 'এই অ্যাপটি ব্যক্তিগত আত্ম-পর্যালোচনা ও দৈনন্দিন ইবাদত-আমল নিয়মিত করার সহায়ক হিসেবে ব্যবহৃত হবে।'
                      : 'This application is provided to help track personal daily worship, study, and monthly self-improvement goals.'}
                  </p>
                  <p>
                    {lang === 'bn'
                      ? 'আপনি যেকোনো সময় আপনার রিপোর্ট পিডিএফ বা ব্যাকআপ আকারে সংরক্ষণ ও মুছে ফেলতে পারবেন।'
                      : 'You can export your reports as PDF or JSON backup and manage or clear your records anytime.'}
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="mt-5 w-full h-11 rounded-xl bg-[#17784A] hover:bg-[#12613B] text-white text-sm font-semibold cursor-pointer"
            >
              {lang === 'bn' ? 'বুঝেছি' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
