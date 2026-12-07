import React from 'react';

interface SectionHeadingProps {
  children: React.ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  subtitle?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  align?: 'center' | 'left';
  className?: string;
  headingClassName?: string;
  subtitleClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<SectionHeadingProps['size']>, string> = {
  sm: 'text-2xl sm:text-[28px]',
  md: 'text-2xl sm:text-3xl lg:text-[36px]',
  lg: 'text-3xl sm:text-4xl lg:text-[44px]',
  xl: 'text-3xl sm:text-4xl lg:text-[50px]',
};

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  children,
  as: Tag = 'h2',
  subtitle,
  size = 'md',
  align = 'center',
  className = '',
  headingClassName = '',
  subtitleClassName = '',
}) => {
  const isLeft = align === 'left';

  return (
    <div className={`${isLeft ? 'text-left' : 'text-center mx-auto'} ${className}`}>
      <Tag
        className={`font-section-serif font-medium tracking-[-0.015em] leading-[1.15] text-[#242120] text-balance ${SIZE_CLASSES[size]} ${headingClassName}`}
      >
        {children}
      </Tag>
      {subtitle && (
        <p
          className={`mt-2 text-sm sm:text-[15px] text-[#6E6863] font-normal leading-relaxed ${
            isLeft ? 'max-w-2xl' : 'max-w-2xl mx-auto'
          } ${subtitleClassName}`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};
