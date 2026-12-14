import type { AvatarConfig, AvatarId, ShirtStyle } from "@/types/game";

export interface AvatarPreset {
  id: AvatarId;
  /** DiceBear seed — identical to the character name. */
  seed: string;
  /**
   * EXACT remote image URL used as the <img src>.
   * Do not add query parameters, do not proxy, do not replace with a local file.
   */
  avatarUrl: string;
  name: string;
  gender: "boy" | "girl";
  genderLabel: "Laki-laki" | "Perempuan";
  tagline: string;
  story: string;
  hairDesc: string;
  accessory: string;
  backdrop: string;
  accent: string;
  defaultConfig: AvatarConfig;
  emoji: string;
  /** Only used by the in-code fallback drawing, never appended to the URL. */
  hairStyle: string;
}

type Character = Omit<AvatarPreset, "genderLabel">;
const character = (c: Character): AvatarPreset => ({
  ...c,
  genderLabel: c.gender === "boy" ? "Laki-laki" : "Perempuan",
});

/**
 * Six avatars. Existing IDs are kept stable so saved player progress survives.
 * Each `avatarUrl` is byte-for-byte the URL requested by the product owner:
 *   https://api.dicebear.com/9.x/adventurer-3d/svg?seed=<Name>
 */
export const AVATAR_PRESETS: AvatarPreset[] = [
  character({
    id: "boy_2", seed: "Raka", name: "Raka", gender: "boy", tagline: "Si Penjelajah", emoji: "🧭",
    avatarUrl: "https://api.dicebear.com/9.x/adventurer-3d/svg?seed=Raka",
    accessory: "short_black_hair",
    hairDesc: "Rambut hitam pendek, baju hijau, dan sepatu putih.",
    story: "Raka suka menjelajah setiap sudut Kota Pintar. Dengan baju hijaunya, ia selalu siap mencoba petualangan baru.",
    backdrop: "#fff3df", accent: "#3f8f5b",
    hairStyle: "short07",
    defaultConfig: { avatarId: "boy_2", shirtStyle: "sporty", shirtColor: "#3F8F5B", hairColor: "#282428", skinColor: "#EAB38D", pantsColor: "#314D68" },
  }),
  character({
    id: "girl_1", seed: "Alya", name: "Alya", gender: "girl", tagline: "Si Pemberani", emoji: "🌿",
    avatarUrl: "https://api.dicebear.com/9.x/adventurer-3d/svg?seed=Alya",
    accessory: "twin_tails",
    hairDesc: "Rambut kuncir dua dan hoodie merah koral.",
    story: "Alya berani mencoba hal baru dan selalu menyemangati teman-temannya. Kuncir duanya ikut melompat setiap kali ia berlari.",
    backdrop: "#ffe4dc", accent: "#d96155",
    hairStyle: "long14",
    defaultConfig: { avatarId: "girl_1", shirtStyle: "hoodie", shirtColor: "#E36B5A", hairColor: "#3E2921", skinColor: "#ECAD80", pantsColor: "#314D68" },
  }),
  character({
    id: "boy_1", seed: "Bima", name: "Bima", gender: "boy", tagline: "Si Ceria", emoji: "📚",
    avatarUrl: "https://api.dicebear.com/9.x/adventurer-3d/svg?seed=Bima",
    accessory: "short_brown_hair",
    hairDesc: "Rambut cokelat rapi dan hoodie biru langit.",
    story: "Bima senang membaca dan berbagi cerita. Ia selalu punya ide seru untuk menyelesaikan misi bersama teman.",
    backdrop: "#e4f1e4", accent: "#4c86c6",
    hairStyle: "short01",
    defaultConfig: { avatarId: "boy_1", shirtStyle: "hoodie", shirtColor: "#4C8FC4", hairColor: "#3E2921", skinColor: "#ECAD80", pantsColor: "#314D68" },
  }),
  character({
    id: "girl_2", seed: "Nadia", name: "Nadia", gender: "girl", tagline: "Si Kreatif", emoji: "✨",
    avatarUrl: "https://api.dicebear.com/9.x/adventurer-3d/svg?seed=Nadia",
    accessory: "buns",
    hairDesc: "Rambut dua sanggul, jaket ungu, dan sepatu lavender.",
    story: "Nadia punya seribu ide di kepalanya. Ia suka menggambar, bercerita, dan menghias setiap misi dengan warna cerah.",
    backdrop: "#efe5f7", accent: "#87669e",
    hairStyle: "long10",
    defaultConfig: { avatarId: "girl_2", shirtStyle: "jacket", shirtColor: "#9573B8", hairColor: "#5E3823", skinColor: "#ECAD80", pantsColor: "#344D67" },
  }),
  character({
    id: "boy_3", seed: "Dito", name: "Dito", gender: "boy", tagline: "Si Gesit", emoji: "⚡",
    avatarUrl: "https://api.dicebear.com/9.x/adventurer-3d/svg?seed=Dito",
    accessory: "curly_hair",
    hairDesc: "Rambut ikal hitam, jaket toska, dan sepatu oranye.",
    story: "Dito paling suka berlari di lapangan. Baginya, menyelesaikan misi bersama teman sama serunya dengan mencetak gol.",
    backdrop: "#dff0ef", accent: "#2f8fa3",
    hairStyle: "short17",
    defaultConfig: { avatarId: "boy_3", shirtStyle: "jacket", shirtColor: "#2F8FA3", hairColor: "#171412", skinColor: "#9E5622", pantsColor: "#243447" },
  }),
  character({
    id: "girl_3", seed: "Zahra", name: "Zahra", gender: "girl", tagline: "Si Penyayang", emoji: "🌸",
    avatarUrl: "https://api.dicebear.com/9.x/adventurer-3d/svg?seed=Zahra",
    accessory: "long_wavy",
    hairDesc: "Rambut panjang bergelombang dan hoodie madu.",
    story: "Zahra hafal nama setiap bunga di taman. Ia suka membantu warga kota dan selalu punya waktu untuk mendengarkan cerita.",
    backdrop: "#fff0cc", accent: "#c18d32",
    hairStyle: "long24",
    defaultConfig: { avatarId: "girl_3", shirtStyle: "hoodie", shirtColor: "#E4B450", hairColor: "#30201A", skinColor: "#F2D3B1", pantsColor: "#684D79" },
  }),
];

export const SHIRT_STYLES: { id: ShirtStyle; label: string; desc: string; emoji: string }[] = [
  { id: "hoodie", label: "Hoodie", desc: "Hangat dan nyaman", emoji: "🌟" },
  { id: "jacket", label: "Jaket", desc: "Siap menjelajah", emoji: "🧥" },
  { id: "sporty", label: "Kaos Sporty", desc: "Bebas bergerak", emoji: "🏃" },
  { id: "uniform", label: "Seragam SD", desc: "Rapi dan ceria", emoji: "👔" },
];

export const SHIRT_COLORS = [
  { name: "Hijau daun", hex: "#3F8F5B" }, { name: "Merah koral", hex: "#E36B5A" }, { name: "Biru langit", hex: "#4C8FC4" },
  { name: "Ungu lavender", hex: "#9573B8" }, { name: "Toska", hex: "#2F8FA3" }, { name: "Madu", hex: "#E4B450" },
  { name: "Jeruk", hex: "#E78A4B" }, { name: "Mawar", hex: "#CC7490" },
];

export const HAIR_COLORS = [
  { name: "Hitam", hex: "#282428" }, { name: "Cokelat tua", hex: "#3E2921" }, { name: "Karamel", hex: "#6B4630" },
  { name: "Madu", hex: "#B98A50" }, { name: "Marun", hex: "#803A4C" }, { name: "Biru", hex: "#486F9A" },
  { name: "Ungu", hex: "#82628E" }, { name: "Abu", hex: "#70757B" },
];

export const SKIN_COLORS = [
  { name: "Cerah", hex: "#F2D3B1" }, { name: "Langsat", hex: "#ECAD80" }, { name: "Hangat", hex: "#EAB38D" },
  { name: "Sawo matang", hex: "#B97D55" }, { name: "Cokelat", hex: "#9E5622" },
];
export const PANTS_COLORS = [
  { name: "Denim", hex: "#314D68" }, { name: "Dongker", hex: "#243447" }, { name: "Merah SD", hex: "#9B3839" },
  { name: "Hijau", hex: "#355F59" }, { name: "Ungu tua", hex: "#684D79" }, { name: "Cokelat", hex: "#76523C" },
];

export function getAvatarPreset(id: string) {
  return AVATAR_PRESETS.find((p) => p.id === id) ?? AVATAR_PRESETS[0];
}

/** Exact <img src> for an avatar. Never adds parameters or substitutes files. */
export function getAvatarImageUrl(id: string): string {
  return getAvatarPreset(id).avatarUrl;
}

/** All six remote URLs, for tests or documentation. */
export const AVATAR_IMAGE_URLS: Record<string, string> = Object.fromEntries(
  AVATAR_PRESETS.map((p) => [p.name, p.avatarUrl])
);
