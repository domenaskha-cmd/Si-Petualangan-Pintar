"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  getAvatarPreset,
  type AvatarPreset,
} from "@/data/avatars";
import type { AvatarConfig, AvatarId, ShirtStyle } from "@/types/game";

/* ------------------------------------------------------------------ */
/* Colour helpers                                                      */
/* ------------------------------------------------------------------ */

type RGB = [number, number, number];
const parse = (hex: string): RGB => {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as RGB;
};
const toHex = (rgb: RGB) =>
  "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (from: string, to: string, amount: number) => {
  const a = parse(from), b = parse(to);
  return toHex(a.map((v, i) => v + (b[i] - v) * amount) as RGB);
};
const lighten = (hex: string, amount: number) => mix(hex, "#ffffff", amount);
const darken = (hex: string, amount: number) => mix(hex, "#151d19", amount);

const starPath = (cx: number, cy: number, outer: number, inner: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
};

const shoeColors: Record<AvatarId, string> = {
  boy_1: "#2C6091",
  girl_1: "#D95F53",
  boy_2: "#F7F4E9",
  girl_2: "#8262A6",
  boy_3: "#E8A05A",
  girl_3: "#DFAF4A",
};

const hairStyleFor = (preset: AvatarPreset): string => preset.hairStyle;

/* ------------------------------------------------------------------ */
/* Fallback head (shown while DiceBear loads, or if remote fails)       */
/* ------------------------------------------------------------------ */

function FallbackHead({
  preset,
  cfg,
  visible,
}: {
  preset: AvatarPreset;
  cfg: AvatarConfig;
  visible: boolean;
}) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const skin = cfg.skinColor;
  const skinLight = lighten(skin, 0.3);
  const skinShade = darken(skin, 0.14);
  const hair = cfg.hairColor;
  const hairLight = lighten(hair, 0.28);
  const hairDark = darken(hair, 0.25);
  const style = hairStyleFor(preset);
  const isGirl = preset.gender === "girl";
  const isPigtails = style === "long14";
  const isBuns = style === "long10";
  const isLongWavy = style === "long24";
  const isCurly = style === "short17";

  return (
    <svg
      className="avatar-fallback-head"
      viewBox="0 0 240 240"
      aria-hidden="true"
      style={{ display: visible ? "block" : "none" }}
    >
      <defs>
        <radialGradient id={`${rawId}-skin`} cx=".36" cy=".27" r=".9">
          <stop stopColor={skinLight} />
          <stop offset=".62" stopColor={skin} />
          <stop offset="1" stopColor={skinShade} />
        </radialGradient>
        <radialGradient id={`${rawId}-hair`} cx=".32" cy=".12" r=".95">
          <stop stopColor={hairLight} />
          <stop offset=".48" stopColor={hair} />
          <stop offset="1" stopColor={hairDark} />
        </radialGradient>
        <radialGradient id={`${rawId}-iris`} cx=".45" cy=".35" r=".7">
          <stop stopColor="#7A5C3B" />
          <stop offset=".7" stopColor="#3B261D" />
          <stop offset="1" stopColor="#1F1612" />
        </radialGradient>
      </defs>

      {/* ears */}
      <ellipse cx="45" cy="126" rx="16" ry="19" fill={skinShade} />
      <ellipse cx="195" cy="126" rx="16" ry="19" fill={skinShade} />

      {/* hair behind the face */}
      {isLongWavy && (
        <path
          d="M44 128 C22 164 26 198 34 222 C48 234 70 228 72 212 L76 142Z M196 128 C218 164 214 198 206 222 C192 234 170 228 168 212 L164 142Z"
          fill={`url(#${rawId}-hair)`}
        />
      )}
      {isBuns && (
        <>
          <circle cx="79" cy="48" r="30" fill={`url(#${rawId}-hair)`} />
          <circle cx="161" cy="48" r="30" fill={`url(#${rawId}-hair)`} />
        </>
      )}
      {isPigtails && (
        <>
          <path d="M54 128 C19 136 12 178 34 204 C48 216 67 198 67 172Z" fill={`url(#${rawId}-hair)`} />
          <path d="M186 128 C221 136 228 178 206 204 C192 216 173 198 173 172Z" fill={`url(#${rawId}-hair)`} />
          <path d="M47 148 C28 147 19 164 24 174 C32 178 50 165 58 152Z" fill="#E36659" />
          <path d="M193 148 C212 147 221 164 216 174 C208 178 190 165 182 152Z" fill="#E36659" />
        </>
      )}

      {/* face */}
      <ellipse cx="120" cy="124" rx="76" ry="84" fill={`url(#${rawId}-skin)`} />
      {/* warm cheek blush */}
      <ellipse cx="72" cy="147" rx="17" ry="10" fill="#F17E78" opacity=".25" />
      <ellipse cx="168" cy="147" rx="17" ry="10" fill="#F17E78" opacity=".25" />

      {/* hair top + fringe */}
      {isCurly ? (
        <path
          d="M40 113 C28 100 26 81 36 68 C34 49 52 39 67 41 C76 22 101 17 115 29 C135 16 160 29 163 45 C184 46 199 65 192 84 C207 98 201 118 185 122 C170 96 148 88 126 96 C104 87 77 95 63 116 C54 122 45 119 40 113Z"
          fill={`url(#${rawId}-hair)`}
        />
      ) : (
        <>
          <path
            d="M43 122 C36 74 68 37 120 35 C174 37 205 76 197 122 C189 106 173 94 154 89 C143 101 127 105 112 101 C88 106 63 111 43 122Z"
            fill={`url(#${rawId}-hair)`}
          />
          {isGirl && (
            <path
              d="M64 116 C86 85 145 76 180 108 C161 95 133 93 111 101 C94 107 77 112 64 116Z"
              fill={hairDark}
              opacity=".55"
            />
          )}
        </>
      )}
      {isCurly && (
        <path
          d="M76 114 C98 96 144 95 167 115 C146 105 112 104 86 123Z"
          fill={hairDark}
          opacity=".55"
        />
      )}

      {/* eyebrows */}
      <path d="M74 95 Q91 85 108 93" fill="none" stroke={darken(hair, 0.1)} strokeWidth="6" strokeLinecap="round" />
      <path d="M132 93 Q149 85 166 95" fill="none" stroke={darken(hair, 0.1)} strokeWidth="6" strokeLinecap="round" />

      {/* big cartoon eyes */}
      <g>
        <ellipse cx="93" cy="122" rx="20" ry="22" fill="#FFFDF7" />
        <ellipse cx="147" cy="122" rx="20" ry="22" fill="#FFFDF7" />
        <ellipse cx="93" cy="123" rx="13" ry="14" fill={`url(#${rawId}-iris)`} />
        <ellipse cx="147" cy="123" rx="13" ry="14" fill={`url(#${rawId}-iris)`} />
        <circle cx="93" cy="123" r="8" fill="#1A1310" />
        <circle cx="147" cy="123" r="8" fill="#1A1310" />
        <circle cx="88" cy="117" r="4" fill="#FFFFFF" />
        <circle cx="142" cy="117" r="4" fill="#FFFFFF" />
        <circle cx="98" cy="129" r="2" fill="#FFFFFF" opacity=".75" />
        <circle cx="152" cy="129" r="2" fill="#FFFFFF" opacity=".75" />
        <path d="M74 112 Q93 99 112 111" fill="none" stroke="#3A2A20" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M128 111 Q147 99 166 112" fill="none" stroke="#3A2A20" strokeWidth="4.2" strokeLinecap="round" />
        {isGirl && (
          <>
            <path d="M72 111 L64 106 M168 111 L176 106" stroke="#2F211A" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
      </g>

      {/* button nose */}
      <ellipse cx="120" cy="139" rx="8" ry="5" fill={skinShade} opacity=".65" />
      <path d="M114 141 Q120 146 126 141" fill="none" stroke="#B36F56" strokeWidth="2.7" strokeLinecap="round" />

      {/* open friendly smile */}
      <path d="M91 158 Q120 180 149 158 Q139 185 120 186 Q101 185 91 158Z" fill="#8C3B42" />
      <path d="M99 163 Q120 173 141 163 Q137 176 120 177 Q103 176 99 163Z" fill="#FFFFFF" />
      <path d="M91 158 Q120 180 149 158" fill="none" stroke="#7C2D34" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Full-body 3D-cartoon toy box around the DiceBear head               */
/* ------------------------------------------------------------------ */

function Arm({
  uid,
  mirrored = false,
  sleeve,
  sleeveDark,
  skin,
  skinShade,
  sleeveStyle,
}: {
  uid: string;
  mirrored?: boolean;
  sleeve: string;
  sleeveDark: string;
  skin: string;
  skinShade: string;
  sleeveStyle: ShirtStyle;
}) {
  const shortSleeve = sleeveStyle === "sporty";
  const uniform = sleeveStyle === "uniform";
  return (
    <g transform={mirrored ? "translate(240 0) scale(-1 1)" : undefined}>
      {shortSleeve ? (
        <>
          <path d="M66 202 C51 213 40 238 35 260 C32 271 39 279 47 280 L67 279 L77 213Z" fill={`url(#${uid}-sleeve)`} />
          <path d="M46 259 C36 269 32 285 36 295 C40 305 54 306 60 296 C65 285 63 270 67 262Z" fill={`url(#${uid}-skin)`} />
          <ellipse cx="47" cy="300" rx="14" ry="13" fill={`url(#${uid}-skin)`} />
          <path d="M37 296 Q45 308 57 300" fill="none" stroke={skinShade} strokeWidth="2.4" opacity=".6" />
        </>
      ) : (
        <>
          <path d="M66 203 C50 215 39 241 34 266 C31 280 38 290 47 291 C59 292 67 280 69 264 L78 214Z" fill={`url(#${uid}-sleeve)`} />
          <path d="M40 274 C40 265 45 260 55 260 L66 264 L64 282 C63 291 56 297 48 294 C43 292 40 284 40 274Z" fill={uniform ? "#F4F3E8" : sleeveDark} />
          <ellipse cx="48" cy="300" rx="14" ry="13" fill={`url(#${uid}-skin)`} />
          <path d="M38 297 Q46 308 58 301" fill="none" stroke={skinShade} strokeWidth="2.4" opacity=".55" />
        </>
      )}
      {sleeveStyle === "sporty" && (
        <path d="M52 207 C57 203 65 203 70 207" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity=".9" />
      )}
      {sleeveStyle === "jacket" && (
        <path d="M43 226 L40 264" fill="none" stroke="#E1C078" strokeWidth="2.5" strokeLinecap="round" opacity=".7" />
      )}
    </g>
  );
}

function AvatarBody({ preset, cfg }: { preset: AvatarPreset; cfg: AvatarConfig }) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const skin = cfg.skinColor;
  const skinShade = darken(skin, 0.17);
  const skinLight = lighten(skin, 0.25);
  const shirt = cfg.shirtColor;
  const shirtLight = lighten(shirt, 0.26);
  const shirtDark = darken(shirt, 0.28);
  const pants = cfg.pantsColor;
  const pantsLight = lighten(pants, 0.22);
  const pantsDark = darken(pants, 0.3);
  const shoe = shoeColors[preset.id];
  const shoeDark = darken(shoe, 0.24);
  const shoeLight = lighten(shoe, 0.3);
  const sole = "#F7F3E8";
  const soleShadow = "#D4CCBB";
  const style = cfg.shirtStyle;
  const isHoodie = style === "hoodie";
  const isJacket = style === "jacket";
  const isSporty = style === "sporty";
  const isUniform = style === "uniform";
  const shirtBase = isUniform ? "#FAF7EB" : shirt;
  const shirtBaseDark = isUniform ? "#D8D5C6" : shirtDark;
  const shirtBaseLight = isUniform ? "#FFFFFF" : shirtLight;
  const sleeveBase = isUniform ? "#FAF7EB" : shirt;

  return (
    <svg className="avatar-body" viewBox="0 0 240 420" aria-hidden="true">
      <defs>
        <radialGradient id={`${rawId}-skin`} cx=".34" cy=".2" r=".9">
          <stop stopColor={skinLight} />
          <stop offset=".6" stopColor={skin} />
          <stop offset="1" stopColor={skinShade} />
        </radialGradient>
        <linearGradient id={`${rawId}-shirt`} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor={shirtBaseDark} />
          <stop offset=".15" stopColor={shirtBase} />
          <stop offset=".43" stopColor={shirtBaseLight} />
          <stop offset=".72" stopColor={shirtBase} />
          <stop offset="1" stopColor={shirtBaseDark} />
        </linearGradient>
        <linearGradient id={`${rawId}-sleeve`} x1="0" y1="0" x2="1" y2=".2">
          <stop stopColor={lighten(sleeveBase, 0.16)} />
          <stop offset=".48" stopColor={sleeveBase} />
          <stop offset="1" stopColor={darken(sleeveBase, 0.25)} />
        </linearGradient>
        <linearGradient id={`${rawId}-pants`} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor={pantsDark} />
          <stop offset=".3" stopColor={pants} />
          <stop offset=".54" stopColor={pantsLight} />
          <stop offset=".8" stopColor={pants} />
          <stop offset="1" stopColor={pantsDark} />
        </linearGradient>
        <linearGradient id={`${rawId}-shoe`} x1="0" y1="0" x2=".2" y2="1">
          <stop stopColor={shoeLight} />
          <stop offset=".5" stopColor={shoe} />
          <stop offset="1" stopColor={shoeDark} />
        </linearGradient>
        <linearGradient id={`${rawId}-sole`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={sole} />
          <stop offset="1" stopColor={soleShadow} />
        </linearGradient>
        <radialGradient id={`${rawId}-shadow`} cx=".5" cy=".5" r=".5">
          <stop stopColor="#1B3026" stopOpacity=".34" />
          <stop offset=".7" stopColor="#1B3026" stopOpacity=".11" />
          <stop offset="1" stopColor="#1B3026" stopOpacity="0" />
        </radialGradient>
        <filter id={`${rawId}-soft`} colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
      </defs>

      {/* soft 3D floor shadow */}
      <ellipse cx="120" cy="407" rx="83" ry="12" fill={`url(#${rawId}-shadow)`} />

      {/* neck (hidden partly by the big head image) */}
      <path d="M102 167 L138 167 L140 198 C133 208 107 208 100 198Z" fill={`url(#${rawId}-skin)`} />
      <path d="M102 184 C111 192 129 192 138 184" fill="none" stroke={skinShade} strokeWidth="4" opacity=".35" />

      {/* legs: rounded, gradient-shaded */}
      <path
        d="M82 292 C75 311 75 340 79 365 L81 384 L112 384 L115 362 C119 338 118 312 114 292Z"
        fill={`url(#${rawId}-pants)`}
      />
      <path
        d="M126 292 C122 312 121 338 125 362 L128 384 L159 384 L161 365 C165 340 165 311 158 292Z"
        fill={`url(#${rawId}-pants)`}
      />
      {/* inner leg shadow + knee highlight */}
      <path d="M112 320 L114 384 L108 384 L106 320Z" fill={pantsDark} opacity=".35" />
      <path d="M128 320 L134 320 L132 384 L126 384Z" fill={pantsDark} opacity=".35" />
      <path d="M88 312 C90 329 91 346 92 360" fill="none" stroke={pantsLight} strokeWidth="4" strokeLinecap="round" opacity=".38" />
      <path d="M150 312 C149 329 148 346 148 360" fill="none" stroke={pantsLight} strokeWidth="4" strokeLinecap="round" opacity=".38" />
      {/* trouser cuffs */}
      <rect x="79" y="372" width="36" height="13" rx="6" fill={pantsDark} opacity=".55" />
      <rect x="125" y="372" width="36" height="13" rx="6" fill={pantsDark} opacity=".55" />
      {/* socks */}
      <rect x="85" y="382" width="27" height="8" rx="4" fill="#F7F4E9" />
      <rect x="128" y="382" width="27" height="8" rx="4" fill="#F7F4E9" />

      {/* chunky 3D sneakers */}
      <g>
        <path
          d="M79 386 C72 391 70 401 76 408 C83 414 111 414 118 407 C123 400 121 390 116 384 C106 380 88 380 79 386Z"
          fill={`url(#${rawId}-shoe)`}
        />
        <path d="M77 403 C87 409 111 409 120 403 L120 412 C109 419 86 419 76 411Z" fill={`url(#${rawId}-sole)`} />
        <path d="M82 402 C92 407 108 407 118 401" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity=".62" />
        <path d="M86 418 C96 421 108 421 116 417" fill="none" stroke={shoeDark} strokeWidth="3" strokeLinecap="round" opacity=".45" />
        <path d="M88 391 C97 394 108 394 114 390" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity=".6" />
        <path d="M86 388 C90 386 94 385 98 386" fill="none" stroke={shoeLight} strokeWidth="2" strokeLinecap="round" opacity=".8" />
      </g>
      <g>
        <path
          d="M161 386 C168 391 170 401 164 408 C157 414 129 414 122 407 C117 400 119 390 124 384 C134 380 152 380 161 386Z"
          fill={`url(#${rawId}-shoe)`}
        />
        <path d="M163 403 C153 409 129 409 120 403 L120 412 C131 419 154 419 164 411Z" fill={`url(#${rawId}-sole)`} />
        <path d="M158 402 C148 407 132 407 122 401" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity=".62" />
        <path d="M154 418 C144 421 132 421 124 417" fill="none" stroke={shoeDark} strokeWidth="3" strokeLinecap="round" opacity=".45" />
        <path d="M152 391 C143 394 132 394 126 390" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity=".6" />
        <path d="M154 388 C150 386 146 385 142 386" fill="none" stroke={shoeLight} strokeWidth="2" strokeLinecap="round" opacity=".8" />
      </g>

      {/* back of hoodie hood */}
      {isHoodie && (
        <path
          d="M78 193 C72 167 92 154 120 157 C148 154 168 167 162 193 C149 202 135 205 120 201 C105 205 91 202 78 193Z"
          fill={shirtDark}
        />
      )}

      {/* torso: big toy-like rounded hoodie/jacket shape */}
      <path
        d="M84 190 C69 195 54 207 50 224 C48 238 53 294 57 305 C60 313 72 317 84 318 L156 318 C168 317 180 313 183 305 C187 294 192 238 190 224 C187 207 171 195 156 190 C147 201 137 207 120 207 C103 207 93 201 84 190Z"
        fill={`url(#${rawId}-shirt)`}
      />
      {/* soft highlights and side shading */}
      <path
        d="M68 213 C62 234 63 276 71 302 C65 297 60 288 58 273 L55 229 C56 219 60 214 68 213Z"
        fill="#FFFFFF"
        opacity=".15"
      />
      <path
        d="M172 213 C182 238 181 284 170 307 C178 303 184 294 184 282 L187 230 C186 219 181 214 172 213Z"
        fill={shirtBaseDark}
        opacity=".55"
      />

      {/* style-specific shirt details */}
      {isHoodie && (
        <>
          <path d="M87 263 C98 255 142 255 153 263 L155 296 C136 305 104 305 85 296Z" fill={shirtDark} opacity=".72" />
          <path d="M87 263 C98 255 142 255 153 263" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity=".28" />
          <path d="M95 297 C109 302 131 302 145 297" fill="none" stroke={shirtLight} strokeWidth="2" opacity=".35" />
          <path d="M109 197 C108 211 111 226 111 238" fill="none" stroke="#FFF9E9" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M131 197 C132 211 129 226 129 238" fill="none" stroke="#FFF9E9" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="111" cy="242" r="4" fill="#FFF9E9" />
          <circle cx="129" cy="242" r="4" fill="#FFF9E9" />
          <rect x="64" y="303" width="112" height="17" rx="8.5" fill={shirtDark} />
          <path d="M74 306 V318 M88 306 V319 M102 306 V319 M118 306 V319 M134 306 V319 M150 306 V318" stroke={shirtLight} strokeWidth="2" opacity=".24" />
        </>
      )}

      {isJacket && (
        <>
          <path d="M104 190 C109 206 131 206 136 190 L145 198 L138 316 L102 316 L95 198Z" fill="#FAF5E9" />
          <path d="M103 207 C110 218 130 218 137 207 L133 304 C123 310 111 310 102 304Z" fill="#FFFDF6" opacity=".72" />
          <path d="M100 203 L103 315 M140 203 L137 315" fill="none" stroke="#CEC7B7" strokeWidth="4" strokeLinecap="round" />
          <path d="M101 212 V307" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="3 4" opacity=".8" />
          <path d="M84 190 C91 199 99 204 106 206 L99 221 L83 206Z" fill={shirtDark} />
          <path d="M156 190 C149 199 141 204 134 206 L141 221 L157 206Z" fill={shirtDark} />
          <rect x="64" y="303" width="112" height="17" rx="8.5" fill={shirtDark} />
          <path d="M78 307 V318 M94 307 V319 M114 307 V319 M140 307 V318 M156 307 V318" stroke={shirtLight} strokeWidth="2" opacity=".25" />
          <path d={starPath(160, 236, 12, 5.5)} fill="#F3C85B" stroke="#B8872D" strokeWidth="1.4" />
        </>
      )}

      {isSporty && (
        <>
          <path d="M54 222 C84 235 156 235 186 222 L186 237 C154 251 86 251 54 237Z" fill="#F9F8EE" />
          <path d="M54 237 C86 251 154 251 186 237 L186 242 C154 256 86 256 54 242Z" fill={shirtDark} opacity=".22" />
          <path d="M96 192 C106 205 134 205 144 192 L141 185 C132 197 108 197 99 185Z" fill={shirtDark} />
          <path d={starPath(120, 254, 13, 6)} fill="#F3C85B" stroke="#B8872D" strokeWidth="1.5" />
          <circle cx="120" cy="254" r="3.2" fill="#FFF7D9" />
        </>
      )}

      {isUniform && (
        <>
          <path d="M84 190 C91 199 99 204 107 205 L98 222 L82 207Z" fill="#FFFFFF" stroke="#D4D2C4" strokeWidth="1.8" />
          <path d="M156 190 C149 199 141 204 133 205 L142 222 L158 207Z" fill="#FFFFFF" stroke="#D4D2C4" strokeWidth="1.8" />
          <path d="M111 198 L129 198 L134 211 L120 217 L106 211Z" fill={shirtDark} />
          <path d="M116 215 L124 215 L128 294 L120 304 L112 294Z" fill={shirtDark} />
          <path d="M120 216 L120 300" stroke={shirtLight} strokeWidth="2.4" opacity=".4" />
          <circle cx="154" cy="232" r="8" fill="none" stroke={shirtDark} strokeWidth="2.4" />
          <path d={starPath(154, 232, 4.5, 2)} fill={shirtDark} />
          <rect x="60" y="303" width="120" height="17" rx="4" fill={shirtDark} />
          <rect x="110" y="301" width="20" height="20" rx="5" fill="#F3D160" stroke="#B7882C" strokeWidth="1.8" />
          <rect x="116" y="305" width="8" height="12" rx="2" fill={shirtDark} opacity=".55" />
        </>
      )}

      {/* arms on both sides */}
      <Arm uid={rawId} sleeve={shirt} sleeveDark={shirtDark} skin={skin} skinShade={skinShade} sleeveStyle={style} />
      <Arm uid={rawId} mirrored sleeve={shirt} sleeveDark={shirtDark} skin={skin} skinShade={skinShade} sleeveStyle={style} />

      {/* rounded shoulder caps blend sleeves into torso */}
      <circle cx="63" cy="211" r="18" fill={`url(#${rawId}-sleeve)`} />
      <circle cx="177" cy="211" r="18" fill={`url(#${rawId}-sleeve)`} />
      <ellipse cx="58" cy="205" rx="7" ry="5" fill="#FFFFFF" opacity=".2" transform="rotate(-28 58 205)" />
      <ellipse cx="172" cy="205" rx="7" ry="5" fill="#FFFFFF" opacity=".16" transform="rotate(-28 172 205)" />

      {/* tiny chest highlight for extra 3D depth */}
      <path d="M80 228 C79 249 80 272 84 288" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity=".09" filter={`url(#${rawId}-soft)`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Public component                                                    */
/* ------------------------------------------------------------------ */

export interface AvatarArtProps {
  id: AvatarId;
  config?: AvatarConfig;
  crop?: "full" | "portrait" | "face";
  className?: string;
  label?: string;
  decorative?: boolean;
}

/**
 * Avatar = a plain <img> element whose src is EXACTLY the DiceBear URL from the
 * brief: https://api.dicebear.com/9.x/adventurer-3d/svg?seed=<Name>
 *
 *  - No query parameters are added and the URL is never rewritten.
 *  - No local files (/avatars/, .png, .webp ...), no .glb, no Three.js/WebGL.
 *  - No next/image proxy: the browser loads the DiceBear URL directly.
 *  - The alt text is the character name, e.g. alt="Raka".
 *
 * If DiceBear fails to deliver that image (the "adventurer-3d" route currently
 * answers HTTP 404), a code-drawn inline SVG takes its place so the green stage
 * never looks empty and no broken-image icon is shown. The <img> keeps its
 * exact src in the DOM in every state.
 */
export default function AvatarArt({
  id: requestedId,
  config,
  crop = "full",
  className = "",
  label,
  decorative = false,
}: AvatarArtProps) {
  const preset = getAvatarPreset(requestedId);
  const cfg = config ?? preset.defaultConfig;
  const url = preset.avatarUrl;
  const full = crop === "full";
  const alt = preset.name;
  const imgRef = useRef<HTMLImageElement>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = failedUrl === url;
  const loaded = loadedUrl === url && !failed;

  // An image that already failed before hydration never fires onError again,
  // so poll for `complete` with zero intrinsic width.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const img = imgRef.current;
      if (!img || !img.complete) return;
      window.clearInterval(timer);
      if (img.naturalWidth === 0) setFailedUrl(url);
      else setLoadedUrl(url);
    }, 160);
    return () => window.clearInterval(timer);
  }, [url]);

  return (
    <div
      className={`avatar-art ${full ? "avatar-art--full" : "avatar-art--head"} ${className}`}
      data-avatar={preset.id}
      data-crop={crop}
      data-image-src={url}
      data-image-state={failed ? "fallback" : loaded ? "remote" : "loading"}
      title={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
    >
      {/* The task requires this exact remote URL as src, so next/image (which
          rewrites URLs and serves local files) must not be used here. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        className="avatar-art__img"
        src={url}
        alt={alt}
        width={512}
        height={512}
        draggable={false}
        decoding="async"
        onLoad={() => setLoadedUrl(url)}
        onError={() => setFailedUrl(url)}
        style={{ display: loaded ? "block" : "none" }}
      />
      {!loaded && (
        <span className="avatar-art__fallback" aria-hidden="true">
          {full && <AvatarBody preset={preset} cfg={cfg} />}
          <FallbackHead preset={preset} cfg={cfg} visible />
        </span>
      )}
    </div>
  );
}
