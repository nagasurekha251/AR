import React from "react";

interface StudyLogoProps {
  className?: string;
  size?: number | string;
}

export default function StudyLogo({ className = "", size = 220 }: StudyLogoProps) {
  return (
    <div 
      className={`relative flex items-center justify-center select-none aspect-square bg-[#fbfbf9] rounded-[2rem] p-5 border border-neutral-200/45 overflow-visible ${className}`}
      style={{ 
        width: size, 
        height: size,
        animation: "image-blink-pulse 3s infinite ease-in-out, subtle-float 6s infinite ease-in-out"
      }}
    >
      {/* Subtle organic texture overlay to simulate tactile paper */}
      <div 
        className="absolute inset-0 rounded-[2rem] opacity-[0.035] pointer-events-none mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
        }}
      />

      {/* Thinner gold side-glow shadows on the left and bottom sides only */}
      <div 
        className="absolute top-[15%] bottom-[15%] -left-1.5 w-3 bg-amber-500/25 blur-lg rounded-full pointer-events-none"
        style={{
          animation: "side-glow-left 3s infinite ease-in-out"
        }}
      />
      <div 
        className="absolute left-[15%] right-[15%] -bottom-1.5 h-3 bg-amber-500/25 blur-lg rounded-full pointer-events-none"
        style={{
          animation: "side-glow-bottom 3s infinite ease-in-out"
        }}
      />
      
      {/* SVG Canvas */}
      <svg
        viewBox="0 0 512 512"
        className="w-full h-full relative z-10"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Gradients */}
          <linearGradient id="bulbGlowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="1" />
            <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#d97706" stopOpacity="0.3" />
          </linearGradient>

          <linearGradient id="owlWingsGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>

          <linearGradient id="owlBellyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffedd5" />
            <stop offset="50%" stopColor="#fed7aa" />
            <stop offset="100%" stopColor="#fdba74" />
          </linearGradient>

          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          {/* Glow Filters */}
          <filter id="bulbGlowFilter" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <style>
          {`
            @keyframes bulb-glow-pulse {
              0%, 100% {
                opacity: 0.85;
                filter: drop-shadow(0 0 4px rgba(251, 191, 36, 0.4)) drop-shadow(0 0 15px rgba(251, 191, 36, 0.2));
              }
              50% {
                opacity: 1.0;
                filter: drop-shadow(0 0 14px rgba(251, 191, 36, 0.95)) drop-shadow(0 0 35px rgba(251, 191, 36, 0.5));
              }
            }

            @keyframes spark-twinkle {
              0%, 100% {
                transform: scale(0.8) rotate(0deg);
                opacity: 0.4;
              }
              50% {
                transform: scale(1.2) rotate(45deg);
                opacity: 1.0;
              }
            }

            @keyframes owl-eye-blink {
              0%, 47%, 53%, 100% {
                transform: scaleY(1);
              }
              50% {
                transform: scaleY(0.1);
              }
            }

            @keyframes subtle-float {
              0%, 100% {
                transform: translateY(0) rotate(0deg);
              }
              50% {
                transform: translateY(-8px) rotate(0deg);
              }
            }

            @keyframes image-blink-pulse {
              0%, 100% {
                opacity: 0.96;
                box-shadow: 
                  -12px 12px 20px -8px rgba(245, 158, 11, 0.4),
                  0 4px 10px rgba(0, 0, 0, 0.6);
              }
              50% {
                opacity: 1.0;
                box-shadow: 
                  -20px 20px 35px -10px rgba(245, 158, 11, 0.65),
                  0 8px 20px rgba(0, 0, 0, 0.7);
              }
            }

            @keyframes side-glow-left {
              0%, 100% {
                opacity: 0.4;
                transform: translateX(0) scaleY(0.9);
              }
              50% {
                opacity: 0.8;
                transform: translateX(-2px) scaleY(1.02);
              }
            }

            @keyframes side-glow-bottom {
              0%, 100% {
                opacity: 0.4;
                transform: translateY(0) scaleX(0.9);
              }
              50% {
                opacity: 0.8;
                transform: translateY(2px) scaleX(1.02);
              }
            }

            .bulb-glowing {
              animation: bulb-glow-pulse 1.8s infinite ease-in-out;
              transform-origin: 304px 135px;
            }

            .sparkle-1 {
              animation: spark-twinkle 2.4s infinite ease-in-out;
              transform-origin: 304px 60px;
            }

            .sparkle-2 {
              animation: spark-twinkle 1.8s infinite ease-in-out;
              transform-origin: 345px 120px;
              animation-delay: 0.5s;
            }

            .sparkle-3 {
              animation: spark-twinkle 3s infinite ease-in-out;
              transform-origin: 260px 105px;
              animation-delay: 1s;
            }

            .owl-eye {
              animation: owl-eye-blink 5s infinite ease-in-out;
              transform-origin: 215px 185px;
            }

            .owl-eye-right {
              animation: owl-eye-blink 5s infinite ease-in-out;
              transform-origin: 265px 185px;
            }
          `}
        </style>

        {/* ==================== 1. BOOK BASE & PAGES ==================== */}
        {/* Book cover back */}
        <path
          d="M 120,380 C 180,410 240,410 256,418 C 272,410 332,410 392,380 L 398,310 C 338,340 278,340 256,348 C 234,340 174,340 114,310 Z"
          fill="#c2410c"
          stroke="#0f172a"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        
        {/* Book cover spine edge */}
        <path
          d="M 256,348 L 256,418"
          stroke="#0f172a"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Book open cover margins (Orange) */}
        <path
          d="M 116,303 L 110,380 C 170,414 236,410 256,414 C 276,410 342,414 402,380 L 396,303 C 330,336 268,336 256,338 C 244,336 182,336 116,303 Z"
          fill="#ea580c"
          stroke="#0f172a"
          strokeWidth="7"
          strokeLinejoin="round"
        />

        {/* Bottom pages profile background */}
        <path
          d="M 120,296 L 116,368 C 176,398 236,396 256,398 C 276,396 336,398 396,368 L 392,296 C 332,326 272,326 256,328 C 240,326 180,326 120,296 Z"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* Open book pages spread (White Paper) */}
        {/* Left page */}
        <path
          d="M 126,290 C 180,318 236,318 253,322 C 253,322 250,386 250,388 C 230,384 174,384 122,358 Z"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="7"
          strokeLinejoin="round"
        />
        {/* Right page */}
        <path
          d="M 386,290 C 332,318 276,318 259,322 C 259,322 262,386 262,388 C 282,384 338,384 390,358 Z"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="7"
          strokeLinejoin="round"
        />

        {/* Left Page Lines */}
        <path d="M 150,314 C 180,330 205,330 225,326" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
        <path d="M 145,330 C 175,346 205,346 230,342" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
        <path d="M 142,346 C 172,362 202,362 232,358" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />

        {/* Right Page Lines */}
        <path d="M 362,314 C 332,330 307,330 287,326" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
        <path d="M 367,330 C 337,346 307,346 282,342" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
        <path d="M 370,346 C 340,362 310,362 280,358" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
        

        {/* ==================== 2. OWL BODY ==================== */}
        {/* Owl left wing (rested) */}
        <path
          d="M 148,220 C 130,240 120,280 144,300 C 160,285 168,260 162,230 Z"
          fill="url(#owlWingsGrad)"
          stroke="#0f172a"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Owl right wing raised (holding lightbulb) */}
        {/* This wing is elevated towards the lightbulb */}
        <path
          d="M 292,230 C 322,230 340,190 326,160 C 304,180 292,205 292,230 Z"
          fill="url(#owlWingsGrad)"
          stroke="#0f172a"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Owl core body torso */}
        <rect
          x="160"
          y="155"
          width="120"
          height="160"
          rx="60"
          fill="url(#owlWingsGrad)"
          stroke="#0f172a"
          strokeWidth="7"
          strokeLinejoin="round"
        />

        {/* Owl white/orange belly chest patch */}
        <path
          d="M 175,225 C 175,190 265,190 265,225 C 265,275 175,275 175,225 Z"
          fill="url(#owlBellyGrad)"
          stroke="#0f172a"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />

        {/* Decorative Feathers on belly (little curves) */}
        <path d="M 205,215 C 210,220 215,220 220,215" stroke="#f97316" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M 220,215 C 225,220 230,220 235,215" stroke="#f97316" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M 195,235 C 200,240 205,240 210,235" stroke="#f97316" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M 215,235 C 220,240 225,240 230,235" stroke="#f97316" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M 235,235 C 240,240 245,240 250,235" stroke="#f97316" strokeWidth="3" strokeLinecap="round" fill="none" />

        {/* Cute Owl Feet gripping the book */}
        {/* Left Foot */}
        <circle cx="195" cy="318" r="8" fill="#f97316" stroke="#0f172a" strokeWidth="3" />
        <circle cx="203" cy="319" r="8" fill="#f97316" stroke="#0f172a" strokeWidth="3" />
        <circle cx="211" cy="318" r="8" fill="#f97316" stroke="#0f172a" strokeWidth="3" />
        {/* Right Foot */}
        <circle cx="229" cy="318" r="8" fill="#f97316" stroke="#0f172a" strokeWidth="3" />
        <circle cx="237" cy="319" r="8" fill="#f97316" stroke="#0f172a" strokeWidth="3" />
        <circle cx="245" cy="318" r="8" fill="#f97316" stroke="#0f172a" strokeWidth="3" />


        {/* ==================== 3. OWL FACE ==================== */}
        {/* Big Owl Eyes Outer Rings */}
        <circle cx="195" cy="184" r="28" fill="#ffffff" stroke="#0f172a" strokeWidth="6.5" />
        <circle cx="245" cy="184" r="28" fill="#ffffff" stroke="#0f172a" strokeWidth="6.5" />

        {/* Eye Pupils (with dynamic scaleY natural blink simulation) */}
        <g className="owl-eye">
          <circle cx="195" cy="184" r="16" fill="#0f172a" />
          {/* Shine reflections */}
          <circle cx="189" cy="178" r="5" fill="#ffffff" />
          <circle cx="201" cy="190" r="2" fill="#ffffff" />
        </g>
        
        <g className="owl-eye-right">
          <circle cx="245" cy="184" r="16" fill="#0f172a" />
          {/* Shine reflections */}
          <circle cx="239" cy="178" r="5" fill="#ffffff" />
          <circle cx="251" cy="190" r="2" fill="#ffffff" />
        </g>

        {/* Orange Beak */}
        <polygon
          points="214,192 226,192 220,208"
          fill="#f97316"
          stroke="#0f172a"
          strokeWidth="4"
          strokeLinejoin="round"
        />


        {/* ==================== 4. GRADUATION CAP ==================== */}
        {/* Cap Skull bottom rim */}
        <path
          d="M 180,128 C 180,140 260,140 260,128 Z"
          fill="#1e293b"
          stroke="#0f172a"
          strokeWidth="6"
        />

        {/* Moratarboard Diamond Top */}
        <polygon
          points="220,90 286,112 220,134 154,112"
          fill="#0f172a"
          stroke="#384252"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Outer outline */}
        <polygon
          points="220,90 286,112 220,134 154,112"
          fill="none"
          stroke="#0f172a"
          strokeWidth="6.5"
          strokeLinejoin="round"
        />

        {/* Golden Tassel T-button */}
        <circle cx="220" cy="112" r="5.5" fill="#eab308" stroke="#0f172a" strokeWidth="3" />
        
        {/* Gold Tassel Ribbon holding tassel hanging on the left side */}
        <path
          d="M 215,114 C 185,116 174,136 172,154"
          fill="none"
          stroke="#0f172a"
          strokeWidth="4"
        />
        <path
          d="M 215,114 C 185,116 174,136 172,154"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="1.5"
        />
        {/* Tassel fringe */}
        <rect
          x="167"
          y="152"
          width="10"
          height="16"
          rx="4"
          fill="#eab308"
          stroke="#0f172a"
          strokeWidth="3"
        />


        {/* ==================== 5. LIGHTBULB (THE SOURCE) ==================== */}
        <g>
          {/* Screw thread gold base of bulb */}
          <path
            d="M 292,130 C 292,130 316,130 316,130 L 311,146 C 307,149 301,149 297,146 Z"
            fill="url(#goldGrad)"
            stroke="#0f172a"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <line x1="294" y1="136" x2="314" y2="136" stroke="#0f172a" strokeWidth="4.5" />
          <line x1="297" y1="142" x2="311" y2="142" stroke="#0f172a" strokeWidth="4.5" />
          
          {/* Glass Bulb Dome with dynamic pulsing amber glow classes */}
          <path
            d="M 284,105 C 272,83 285,60 304,60 C 323,60 336,83 324,105 C 322,109 316,116 316,124 L 292,124 C 292,116 286,109 284,105 Z"
            fill="url(#bulbGlowGrad)"
            stroke="#0f172a"
            strokeWidth="6"
            strokeLinejoin="round"
            className="bulb-glowing"
          />

          {/* Glowing internal filament (orange heartbeat) */}
          <path
            d="M 297,112 L 299,94 L 305,100 L 309,94 L 311,112"
            fill="none"
            stroke="#d97706"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="bulb-glowing"
          />
          <path
            d="M 297,112 L 299,94 L 305,100 L 309,94 L 311,112"
            fill="none"
            stroke="#fef08a"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="bulb-glowing"
          />
        </g>


        {/* ==================== 6. SPARKLE STARS (TWINKLING ANIMATED) ==================== */}
        {/* Star 1 - Top middle sparkle */}
        <path
          d="M 304,36 L 307,43 L 315,44 L 309,49 L 311,57 L 304,52 L 297,57 L 299,49 L 293,44 L 301,43 Z"
          fill="#fbbf24"
          className="sparkle-1"
        />

        {/* Star 2 - Right middle sparkle */}
        <path
          d="M 345,104 L 347,108 L 353,109 L 349,112 L 350,117 L 345,114 L 340,117 L 341,112 L 337,109 L 343,108 Z"
          fill="#f59e0b"
          className="sparkle-2"
        />

        {/* Star 3 - Left sparkle */}
        <path
          d="M 258,84 L 260,88 L 266,89 L 262,92 L 263,97 L 258,94 L 253,97 L 254,92 L 250,89 L 256,88 Z"
          fill="#fef08a"
          className="sparkle-3"
        />
      </svg>
    </div>
  );
}
