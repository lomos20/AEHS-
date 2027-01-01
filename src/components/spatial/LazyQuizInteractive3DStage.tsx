import React from 'react';
import type { QuizInteractive3DStageProps } from './QuizInteractive3DStage';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { SafeLazyBoundary } from '../SafeLazyBoundary';

const LazyStageImpl = lazyWithRetry(() =>
  import('./QuizInteractive3DStage').then((m) => ({ default: m.QuizInteractive3DStage }))
);

class Stage3DErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Non-blocking lazy wrapper for the Three.js 3D quiz stage (~600 KB chunk).
 * Ensures quizzes, exams, and diagnostics open instantly even on slow mobile networks
 * and gracefully omit the 3D decoration if WebGL or chunk loading fails.
 */
export const LazyQuizInteractive3DStage: React.FC<QuizInteractive3DStageProps> = (props) => {
  const heightClass = props.heightClass || 'h-36 sm:h-44';
  return (
    <Stage3DErrorBoundary>
      <SafeLazyBoundary
        compact
        label={props.domainLabel || 'Aperçu interactif'}
        fallback={
          <div
            aria-hidden="true"
            className={`w-full ${heightClass} rounded-xl border border-dashed border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8]/60 dark:bg-[#0B121E]/60 flex items-center justify-center text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]`}
          >
            {props.domainLabel || 'Aperçu interactif'}
          </div>
        }
      >
        <LazyStageImpl {...props} />
      </SafeLazyBoundary>
    </Stage3DErrorBoundary>
  );
};
