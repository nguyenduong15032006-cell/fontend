'use client';

import React, { useState } from 'react';
import { ShareIcon, CheckIcon } from '@heroicons/react/24/solid';
import { useToast } from '../context/ToastContext';

interface ShareButtonProps {
  /** Relative path (e.g. `/bai-hat/123`) or full URL. Defaults to current page URL. */
  url?: string;
  label?: string;
  title?: string;
  className?: string;
  iconClassName?: string;
  toastMessage?: string;
}

export const copyTextToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

export default function ShareButton({
  url,
  label,
  title = 'Chia sẻ & sao chép liên kết',
  className = 'p-3 rounded-full bg-[#121922] hover:bg-[#182330] border border-[#223041] text-[#8ea0b4] hover:text-[#0df580] transition cursor-pointer',
  iconClassName = 'w-4 h-4',
  toastMessage = 'Đã sao chép liên kết vào bộ nhớ tạm!'
}: ShareButtonProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const targetUrl =
      url && url.startsWith('http')
        ? url
        : typeof window !== 'undefined'
        ? url
          ? `${window.location.origin}${url.startsWith('/') ? '' : '/'}${url}`
          : window.location.href
        : '';

    if (!targetUrl) return;

    const ok = await copyTextToClipboard(targetUrl);
    if (ok) {
      setCopied(true);
      showToast(toastMessage, 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      showToast('Không thể sao chép liên kết lúc này.', 'error');
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      title={copied ? 'Đã sao chép liên kết' : title}
      aria-label={title}
      className={className}
    >
      {copied ? (
        <CheckIcon className={`${iconClassName} text-[#0df580]`} />
      ) : (
        <ShareIcon className={iconClassName} />
      )}
      {label && <span>{copied ? 'Đã sao chép' : label}</span>}
    </button>
  );
}
