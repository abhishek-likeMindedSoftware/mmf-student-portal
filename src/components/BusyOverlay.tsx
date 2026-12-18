import { useEffect } from 'react';

/**
 * Full-screen "please wait" layer for actions that must not be repeated or interrupted (submit a claim, save the profile, upload a file).
 * It blocks clicks on the page underneath and announces the message to screen readers.
 */
export function BusyOverlay({ show, message }: { show: boolean; message: string }) {
  useEffect(() => {
    if (!show) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [show]);

  if (!show) return null;
  return (
    <div className="mmf-busy-overlay" role="status" aria-live="polite" aria-busy="true">
      <div className="mmf-busy-box">
        <span className="spinner-border text-primary" aria-hidden="true" />
        <span className="fw-semibold">{message}</span>
      </div>
    </div>
  );
}
