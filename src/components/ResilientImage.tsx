import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ResilientImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  ...rest
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-container to-surface-container-high text-on-surface-variant p-4 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'Store Champions producto'}
      >
        <Package className="w-8 h-8 mb-2 opacity-60" />
        <span className="text-xs font-semibold leading-tight line-clamp-2">
          {fallbackTitle || alt || 'Store Champions'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      {...rest}
    />
  );
};
