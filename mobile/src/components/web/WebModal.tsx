import React, { useEffect, useRef, useCallback } from 'react';
import { COLORS } from '../../lib/constants';

type ModalSize = 'sm' | 'md' | 'lg';

interface WebModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  maxWidth?: number;
  loading?: boolean;
}

const SIZE_MAP: Record<ModalSize, number> = {
  sm: 380,
  md: 500,
  lg: 640,
};

export default function WebModal({
  visible,
  title,
  onClose,
  children,
  footer,
  size = 'md',
  maxWidth,
  loading = false,
}: WebModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  const resolvedMaxWidth = maxWidth || SIZE_MAP[size];

  useEffect(() => {
    if (visible) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [visible]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    if (visible) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => window.removeEventListener('keydown', handleEsc);
  }, [visible, onClose, loading]);

  useEffect(() => {
    if (visible && contentRef.current) {
      contentRef.current.focus();
    }
  }, [visible]);

  const handleOverlayClick = useCallback(() => {
    if (!loading) onClose();
  }, [loading, onClose]);

  if (!visible) return null;

  return (
    <div style={styles.overlay} onClick={handleOverlayClick}>
      <div
        ref={contentRef}
        tabIndex={-1}
        style={{ ...styles.content, maxWidth: resolvedMaxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.header}>
          <h2 style={styles.title}>{title}</h2>
          <button
            style={styles.closeBtn}
            onClick={onClose}
            disabled={loading}
            aria-label="Cerrar"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div style={styles.body}>{children}</div>
        {footer && <div style={styles.footer}>{footer}</div>}
      </div>
      <style>{`
        @keyframes modalFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalSlideIn { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
      `}</style>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.4)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: 16,
    animation: 'modalFadeIn 0.2s ease-out',
  },
  content: {
    background: COLORS.surface,
    borderRadius: 12,
    width: '100%',
    maxHeight: 'calc(100vh - 32px)',
    overflow: 'auto',
    boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
    animation: 'modalSlideIn 0.25s ease-out',
    outline: 'none',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: `1px solid ${COLORS.borderLight}`,
  },
  title: {
    fontSize: 16,
    fontWeight: 600,
    color: COLORS.text,
    margin: 0,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: COLORS.textMuted,
    cursor: 'pointer',
    padding: 4,
    borderRadius: 6,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color 0.15s, background 0.15s',
  },
  body: {
    padding: 16,
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
    padding: '10px 16px',
    borderTop: `1px solid ${COLORS.borderLight}`,
  },
};
