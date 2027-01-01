import React from 'react';
import { SectionErrorBoundary } from './ErrorBoundary';
import { LoadingSkeleton } from './LoadingSkeleton';

interface SafeLazyBoundaryProps {
  label?: string;
  compact?: boolean;
  onDismiss?: () => void;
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
  children,
}) => (
  <SectionErrorBoundary sectionLabel={label} onReset={onDismiss}>
    <React.Suspense
      fallback={<LoadingSkeleton compact={compact} label={label} onDismiss={onDismiss} />}
    >
      {children}
    </React.Suspense>
  </SectionErrorBoundary>
);
