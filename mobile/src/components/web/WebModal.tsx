import React, { useEffect } from 'react';
import { webModal } from '../../lib/webStyles';

interface WebModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: number;
}

export default function WebModal({ visible, title, onClose, children, footer, maxWidth }: WebModalProps) {
  useEffect(() => {
    if (visible) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [visible]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (visible) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => window.removeEventListener('keydown', handleEsc);
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div style={webModal.overlay} onClick={onClose}>
      <div
        style={{ ...webModal.content, ...(maxWidth ? { maxWidth } : {}) }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={webModal.header}>
          <h2 style={webModal.title}>{title}</h2>
          <button style={webModal.closeBtn} onClick={onClose}>
            ✕
          </button>
        </div>
        <div style={webModal.body}>
          {children}
        </div>
        {footer && (
          <div style={webModal.footer}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
