import React from 'react';

interface ClassicDeskPhoneIconProps {
  size?: number;
  className?: string;
}

/**
 * Icône de téléphone fixe classique (« standard ») avec combiné posé sur le socle et cadran rond.
 */
const ClassicDeskPhoneIcon: React.FC<ClassicDeskPhoneIconProps> = ({
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Combiné classique arqué */}
    <path
      d="M4.2 9.4C3.3 9.4 2.6 8.7 2.8 7.8C3.5 5.1 7.2 3.5 12 3.5C16.8 3.5 20.5 5.1 21.2 7.8C21.4 8.7 20.7 9.4 19.8 9.4H17.3C16.6 9.4 16 8.9 15.8 8.2C15.5 7.2 14.1 6.7 12 6.7C9.9 6.7 8.5 7.2 8.2 8.2C8 8.9 7.4 9.4 6.7 9.4H4.2Z"
      fill="currentColor"
    />
    {/* Fourches de repos du combiné */}
    <rect x="7.4" y="9" width="2" height="2" rx="0.6" fill="currentColor" opacity="0.88" />
    <rect x="14.6" y="9" width="2" height="2" rx="0.6" fill="currentColor" opacity="0.88" />
    {/* Socle trapézoïdal du téléphone standard */}
    <path
      d="M7.2 10.6H16.8C17.6 10.6 18.3 11.1 18.6 11.9L20.5 17.5C21 18.9 19.9 20.4 18.4 20.4H5.6C4.1 20.4 3 18.9 3.5 17.5L5.4 11.9C5.7 11.1 6.4 10.6 7.2 10.6Z"
      fill="currentColor"
    />
    {/* Cadran rond classique */}
    <circle cx="12" cy="15.5" r="3.45" fill="#ffffff" fillOpacity="0.92" />
    <circle cx="12" cy="15.5" r="1.35" fill="currentColor" />
    {/* Repères du cadran rotatif */}
    <circle cx="12" cy="13.2" r="0.45" fill="currentColor" />
    <circle cx="13.8" cy="14" r="0.45" fill="currentColor" />
    <circle cx="14.2" cy="16" r="0.45" fill="currentColor" />
    <circle cx="12.9" cy="17.6" r="0.45" fill="currentColor" />
    <circle cx="11.1" cy="17.6" r="0.45" fill="currentColor" />
    <circle cx="9.8" cy="16" r="0.45" fill="currentColor" />
    <circle cx="10.2" cy="14" r="0.45" fill="currentColor" />
  </svg>
);

export default ClassicDeskPhoneIcon;
