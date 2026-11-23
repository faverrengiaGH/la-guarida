import React from "react";

export function LaGuaridaLogo() {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      {/* Official Brand Logo Image uploaded by Fausto */}
      <img
        src="/logo-la-guarida.png"
        alt="Logo La Guarida"
        width={40}
        height={40}
        className="w-10 h-10 object-contain shrink-0"
      />
      <div className="leading-tight">
        <span className="block font-display text-lg font-bold tracking-tight text-[#26211D]">
          La Guarida
        </span>
        <span className="block text-xs font-medium text-[#635A52]">
          Tienda de Mascotas · Santa Fe
        </span>
      </div>
    </div>
  );
}

export function TextbookMascotSpot() {
  return (
    <svg
      viewBox="0 0 88 80"
      aria-hidden="true"
      className="w-16 h-16 md:w-20 md:h-20 shrink-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Warm circular stationery backing matching approved cream/mustard tones */}
      <circle cx="44" cy="40" r="36" fill="#FCFBF8" stroke="#D4B24C" strokeWidth="1.5" />
      {/* Friendly Irasutoya-style Cat & Dog duo */}
      <path d="M18 52C18 40 24 34 32 34C40 34 44 40 44 52H18Z" fill="#E8B87D" />
      <path d="M20 37L18 26L27 33Z" fill="#E8B87D" />
      <path d="M42 37L44 26L35 33Z" fill="#E8B87D" />
      <circle cx="27" cy="41" r="1.8" fill="#26211D" />
      <circle cx="35" cy="41" r="1.8" fill="#26211D" />
      <path d="M29 45C30 46 32 46 33 45" stroke="#26211D" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="24" cy="44" r="2.2" fill="#E5989B" opacity="0.65" />
      <circle cx="38" cy="44" r="2.2" fill="#E5989B" opacity="0.65" />
      <path d="M44 54C44 39 50 32 59 32C68 32 72 39 72 54H44Z" fill="#D99B66" />
      <path d="M46 34C43 34 41 39 42 44C44 43 46 39 46 34Z" fill="#A86E3E" />
      <path d="M70 34C73 34 75 39 74 44C72 43 70 39 70 34Z" fill="#A86E3E" />
      <ellipse cx="58" cy="44" rx="6" ry="4.5" fill="#FCFBF8" />
      <circle cx="53.5" cy="39.5" r="1.9" fill="#26211D" />
      <circle cx="62.5" cy="39.5" r="1.9" fill="#26211D" />
      <ellipse cx="58" cy="42.5" rx="2.2" ry="1.6" fill="#26211D" />
      <path d="M48 52H68" stroke="#9F195B" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
