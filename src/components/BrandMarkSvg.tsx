import React from 'react';
import { BrandKey } from '../types/store';

interface BrandMarkSvgProps {
  brandKey: BrandKey;
  className?: string;
}

const VECTOR_SHEET_URL = '/assets/aistudio/marcas_favoritas_vector__1__15c72e4b.svg';

const VECTOR_LOGO_MAP: Partial<
  Record<BrandKey, { id: string; viewBox: string; sizeClass: string }>
> = {
  nike: {
    id: 'logo-nike',
    viewBox: '43.8 109.6 32.1 12.9',
    sizeClass: 'h-6 sm:h-7 w-auto max-w-[78px]',
  },
  adidas: {
    id: 'logo-adidas',
    viewBox: '148.8 104.5 34.5 22.6',
    sizeClass: 'h-7 sm:h-8 w-auto max-w-[78px]',
  },
  nb: {
    id: 'logo-nb',
    viewBox: '254.4 106.5 34.5 18.3',
    sizeClass: 'h-6 sm:h-7 w-auto max-w-[80px]',
  },
  jordan: {
    id: 'logo-jordan',
    viewBox: '359.5 99.3 34.6 32.5',
    sizeClass: 'h-8 sm:h-9 w-auto',
  },
  'on-cloud': {
    id: 'logo-on-cloud',
    viewBox: '472.6 99.3 17.9 33.2',
    sizeClass: 'h-8 sm:h-9 w-auto',
  },
  bape: {
    id: 'logo-bape',
    viewBox: '49.7 197.5 23.2 33.3',
    sizeClass: 'h-8 sm:h-9 w-auto',
  },
  puma: {
    id: 'logo-puma',
    viewBox: '148.7 200.4 35.0 27.4',
    sizeClass: 'h-7 sm:h-8 w-auto max-w-[80px]',
  },
  asics: {
    id: 'logo-asics',
    viewBox: '241.3 203.4 58.7 21.2',
    sizeClass: 'h-6 sm:h-7 w-auto max-w-[105px]',
  },
  vans: {
    id: 'logo-vans',
    viewBox: '347.2 201.4 59.5 25.6',
    sizeClass: 'h-7 sm:h-8 w-auto max-w-[105px]',
  },
  salomon: {
    id: 'logo-salomon',
    viewBox: '450.4 209.3 62.7 9.3',
    sizeClass: 'h-3.5 sm:h-4 w-auto max-w-[110px]',
  },
  dg: {
    id: 'logo-d-g',
    viewBox: '31.3 297.5 60.1 30.4',
    sizeClass: 'h-7 sm:h-8 w-auto max-w-[100px]',
  },
  lv: {
    id: 'logo-lv',
    viewBox: '149.1 296.1 34.1 33.4',
    sizeClass: 'h-8 sm:h-9 w-auto',
  },
  'off-white': {
    id: 'logo-off-white',
    viewBox: '240.2 306.3 62.8 13.2',
    sizeClass: 'h-4 sm:h-5 w-auto max-w-[110px]',
  },
  'hugo-boss': {
    id: 'logo-hugo-boss',
    viewBox: '347.1 301.5 59.6 22.8',
    sizeClass: 'h-6 sm:h-7 w-auto max-w-[105px]',
  },
  versace: {
    id: 'logo-versace',
    viewBox: '467.4 295.5 28.4 34.4',
    sizeClass: 'h-8 sm:h-10 w-auto',
  },
};

export const BrandMarkSvg: React.FC<BrandMarkSvgProps> = ({ brandKey, className = '' }) => {
  const vectorLogo = VECTOR_LOGO_MAP[brandKey];

  if (vectorLogo) {
    return (
      <svg
        viewBox={vectorLogo.viewBox}
        aria-hidden="true"
        className={`${vectorLogo.sizeClass} ${className}`}
      >
        <use href={`${VECTOR_SHEET_URL}#${vectorLogo.id}`} />
      </svg>
    );
  }

  if (brandKey === 'golden-goose') {
    return (
      <svg viewBox="0 0 100 100" fill="#111111" className={`h-8 sm:h-9 w-auto ${className}`}>
        <polygon points="50,15 60,36 83,36 65,51 71,73 50,59 29,73 35,51 17,36 40,36" />
      </svg>
    );
  }

  const TEXT_MARKS: Partial<Record<BrandKey, string>> = { 'onitsuka-tiger': 'Onitsuka Tiger', saucony: 'SAUCONY' };
  const texto = TEXT_MARKS[brandKey];
  return (
    <span
      className={`font-display font-extrabold uppercase text-[#111111] leading-none text-center ${
        brandKey === 'onitsuka-tiger' ? 'text-[11px] sm:text-sm tracking-tight' : 'text-sm sm:text-lg tracking-wide'
      } ${className}`}
    >
      {texto ?? brandKey}
    </span>
  );
};
