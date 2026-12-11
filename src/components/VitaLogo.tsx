import React from "react";

interface VitaLogoProps {
  className?: string;
  showText?: boolean;
  showSlogan?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  logoUrl?: string;
  noBackground?: boolean;
}

export default function VitaLogo({ 
  className = "", 
  showText = true, 
  showSlogan = false, 
  size = "md",
  logoUrl = "",
  noBackground = false
}: VitaLogoProps) {
  // Compute container bounds based on sizes
  const sizes = {
    sm: "h-8 w-8",
    md: "h-12 w-12",
    lg: "h-20 w-20",
    xl: "h-32 w-32"
  };

  return (
    <div className={`flex flex-col items-center ${noBackground ? "" : ""} ${className}`}>
      {/* Crisp vector rendering of the slanted Green and Orange V emblem or custom logoUrl */}
      {logoUrl ? (
        <img 
          src={logoUrl} 
          className={`${sizes[size]} object-contain`} 
          alt="Vita Logo" 
          referrerPolicy="no-referrer" 
        />
      ) : (
        <svg 
          viewBox="0 0 100 100" 
          className={sizes[size]} 
          fill="none" 
          stroke="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Left Green Slanted block */}
          <path 
            d="M20 20 L40 20 L58 75 L38 75 Z" 
            fill="#22C55E" 
          />
          {/* Right Orange Slanted block */}
          <path 
            d="M75 10 L55 10 L45 38 L65 38 Z" 
            fill="#EA580C" 
          />
          <path 
            d="M61 48 L51 48 L42 75 L52 75 Z" 
            fill="#EA580C" 
          />
        </svg>
      )}
      
      {showText && (
        <div className="text-center mt-2">
          <h2 className="text-xl font-bold tracking-tight text-[#1319c9] dark:text-blue-400 font-sans leading-none">
            VITA
          </h2>
          <h3 className="text-[10px] font-semibold tracking-[0.25em] text-[#1319c9] dark:text-blue-300 font-sans leading-none mt-1">
            DATA
          </h3>
        </div>
      )}

      {showSlogan && (
        <p className="text-xs italic text-gray-500 dark:text-gray-400 font-serif mt-2 text-center max-w-xs leading-relaxed">
          Data from the ground. Decisions from the heart.
        </p>
      )}
    </div>
  );
}
