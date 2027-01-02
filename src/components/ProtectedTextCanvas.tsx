import React, { useEffect, useRef } from 'react';

interface ProtectedTextCanvasProps {
  text: string;
  className?: string;
  fontSize?: number;
}

/**
 * Renders sensitive quiz/exam stems directly onto a high-DPI HTML5 canvas
 * so text cannot be selected, copied from the DOM, or scraped by extensions.
 * Automatically adapts ink contrast when html.dark is toggled.
 */
export const ProtectedTextCanvas: React.FC<ProtectedTextCanvasProps> = ({
  text,
  className = '',
  fontSize = 15,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const lastDrawRef = useRef<string>('');

  useEffect(() => {
    const draw = (force = false) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const isDark = document.documentElement.classList.contains('dark');
      const width = Math.max(260, container.clientWidth);
      const signature = `${isDark ? 1 : 0}|${width}|${fontSize}|${text}`;
      if (!force && lastDrawRef.current === signature) return;
      lastDrawRef.current = signature;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const lineHeight = Math.round(fontSize * 1.48);
      const paddingX = 4;
      const paddingY = 6;
      const maxWidth = width - paddingX * 2;
      const font = `700 ${fontSize}px "Plus Jakarta Sans", "DM Sans", sans-serif`;

      ctx.font = font;
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      const height = lines.length * lineHeight + paddingY * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Faint anti-OCR noise lines behind text
      ctx.strokeStyle = isDark
        ? 'rgba(56, 189, 248, 0.12)'
        : 'rgba(2, 132, 199, 0.08)';
      ctx.lineWidth = 1;
      for (let y = 8; y < height; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y + 4);
        ctx.stroke();
      }

      ctx.font = font;
      ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
      ctx.textBaseline = 'top';
      lines.forEach((line, idx) => {
        ctx.fillText(line, paddingX, paddingY + idx * lineHeight);
      });
    };

    draw(true);
    const onResize = () => draw(false);
    window.addEventListener('resize', onResize);

    let lastDark = document.documentElement.classList.contains('dark');
    const observer = new MutationObserver(() => {
      const nextDark = document.documentElement.classList.contains('dark');
      if (nextDark === lastDark) return;
      lastDark = nextDark;
      draw(false);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      window.removeEventListener('resize', onResize);
      observer.disconnect();
    };
  }, [text, fontSize]);

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      className={`w-full select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full pointer-events-none" />
    </div>
  );
};
