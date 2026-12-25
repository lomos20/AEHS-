import React from 'react';

export const AEHS_LOGO_SRC =
  '/assets/aistudio/file_000000000fe8920e835edb7032326c0c_37417cf8.png';

interface BrandLogoProps {
  sizeClass?: string;
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  sizeClass = 'w-10 h-10',
  className = '',
  alt = 'Logo Académie d’Excellence & Hautes Sciences (AEHS)',
}) => {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl overflow-hidden shrink-0 bg-[#0B1F3A] ring-1 ring-[#D97706]/40 shadow-xs ${sizeClass} ${className}`}
    >
      <img
        src={AEHS_LOGO_SRC}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover scale-[1.09] select-none pointer-events-none"
        draggable={false}
      />
    </span>
  );
};
