'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface GoogleAuthButtonProps {
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  onError?: (message: string) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: any) => void;
          renderButton: (element: HTMLElement, options: any) => void;
        };
      };
    };
  }
}

export default function GoogleAuthButton({
  text = 'continue_with',
  onError
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  useEffect(() => {
    if (!googleClientId || typeof window === 'undefined') return;

    let cancelled = false;

    const handleCredentialResponse = async (response: { credential?: string }) => {
      if (!response?.credential) return;
      setSubmitting(true);
      try {
        const res = await fetch(`${apiUrl}/users/oauth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential: response.credential })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Đăng nhập Google thất bại');
        }
        login(data.token, data.user);
        showToast('Đăng nhập Google thành công!', 'success');
        router.push('/');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Đăng nhập Google thất bại';
        onError?.(msg);
        showToast(msg, 'error');
      } finally {
        setSubmitting(false);
      }
    };

    const initializeButton = () => {
      if (cancelled || !buttonContainerRef.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleCredentialResponse
      });
      buttonContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text,
        width: Math.min(360, buttonContainerRef.current.offsetWidth || 340),
        locale: 'vi'
      });
    };

    if (window.google?.accounts?.id) {
      initializeButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (existingScript) {
      existingScript.addEventListener('load', initializeButton);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', initializeButton);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeButton;
    document.body.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [apiUrl, googleClientId, login, onError, router, showToast, text]);

  if (!googleClientId) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div
        ref={buttonContainerRef}
        className={`flex min-h-[44px] w-full items-center justify-center overflow-hidden rounded-full ${
          submitting ? 'pointer-events-none opacity-60' : ''
        }`}
      />
      {submitting && (
        <p className="text-center text-xs font-semibold text-[#0df580]">
          Đang xác thực tài khoản Google...
        </p>
      )}
    </div>
  );
}
