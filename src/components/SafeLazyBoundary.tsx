import React from 'react';
import { SectionErrorBoundary } from './ErrorBoundary';
import { LoadingSkeleton } from './LoadingSkeleton';

interface SafeLazyBoundaryProps {
  label?: string;
  compact?: boolean;
  onDismiss?: () => void;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Combines SectionErrorBoundary + React.Suspense + LoadingSkeleton with recovery actions
 * so no lazy-loaded modal or hub can trap the user on an indefinite spinner or blank error.
 */
export const SafeLazyBoundary: React.FC<SafeLazyBoundaryProps> = ({
  label,
  compact = false,
  onDismiss,
  fallback,
  children,
}) => (
  <SectionErrorBoundary sectionLabel={label} onReset={onDismiss}>
    <React.Suspense
      fallback={
        fallback ? (
          <div role="status" aria-live="polite" aria-busy="true" aria-label={label}>
            {fallback}
          </div>
        ) : (
          <LoadingSkeleton compact={compact} label={label} onDismiss={onDismiss} />
        )
      }
    >
      {children}
    </React.Suspense>
  </SectionErrorBoundary>
);
