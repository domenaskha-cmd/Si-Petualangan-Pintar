import type { AvatarConfig, AvatarId, ShirtStyle } from "@/types/game";

export interface AvatarPreset {
  id: AvatarId;
  name: string;
  gender: "boy" | "girl";
  genderLabel: "Laki-laki" | "Perempuan";
  tagline: string;
  story: string;
  hairDesc: string;
  accessory: string;
  portrait: string;
  artwork: string;
  backdrop: string;
  accent: string;
  defaultConfig: AvatarConfig;
  emoji: string;
}

type Character = Omit<AvatarPreset, "portrait" | "artwork" | "genderLabel">;
const character = (c: Character): AvatarPreset => ({
  ...c, genderLabel: c.gender === "boy" ? "Laki-laki" : "Perempuan",
  portrait: `/art/${c.name.toLowerCase()}-portrait.webp`,
  artwork: `/art/${c.name.toLowerCase()}-full.webp`,
});

// Existing IDs are stable: new portraits never invalidate a player's save.
export const AVATAR_PRESETS: AvatarPreset[] = [
  character({ id: "boy_1", name: "Raka", gender: "boy", tagline: "Si Penjelajah", emoji: "🧭", accessory: "swept_hair",
    hairDesc: "Rambut belah samping, hoodie biru, dan ransel kulit.",
    story: "Bagi Raka, setiap jalan punya cerita. Dengan ransel kesayangannya, ia selalu siap menemukan tempat baru di Kota Pintar.",
    backdrop: "#f2d8bf", accent: "#ba622e",
    defaultConfig: { avatarId: "boy_1", shirtStyle: "hoodie", shirtColor: "#617284", hairColor: "#4A2C2A", skinColor: "#EAB38D", pantsColor: "#314D68" } }),
  character({ id: "girl_1", name: "Alya", gender: "girl", tagline: "Si Pemberani", emoji: "🌿", accessory: "twin_tails",
    hairDesc: "Kuncir dua berpita dan hoodie merah koral.",
    story: "Alya suka menyapa teman baru. Ia tak pernah ragu mencoba misi sulit, karena salah sekali berarti belajar satu hal baru!",
    backdrop: "#c2dacc", accent: "#477f63",
    defaultConfig: { avatarId: "girl_1", shirtStyle: "hoodie", shirtColor: "#CA624C", hairColor: "#492D24", skinColor: "#DEA57D", pantsColor: "#293E55" } }),
  character({ id: "boy_2", name: "Bima", gender: "boy", tagline: "Si Pemikir", emoji: "📚", accessory: "glasses",
    hairDesc: "Kacamata bulat, jaket kuning, dan buku favorit.",
    story: "Bima membawa buku ke mana pun ia pergi. Teka-teki angka dan cerita misteri di perpustakaan adalah kesukaannya.",
    backdrop: "#c8d9e9", accent: "#50799b",
    defaultConfig: { avatarId: "boy_2", shirtStyle: "jacket", shirtColor: "#D9A23C", hairColor: "#38281F", skinColor: "#DCA67F", pantsColor: "#31475B" } }),
  character({ id: "girl_2", name: "Nadia", gender: "girl", tagline: "Si Kreatif", emoji: "✨", accessory: "star_band",
    hairDesc: "Rambut bob, jepit bintang, dan jaket ungu.",
    story: "Nadia punya seribu ide di kepalanya. Ia senang mengamati bintang dari menara kota dan mengubah cerita menjadi gambar.",
    backdrop: "#ded5e6", accent: "#87669e",
    defaultConfig: { avatarId: "girl_2", shirtStyle: "jacket", shirtColor: "#9573B8", hairColor: "#352823", skinColor: "#E3B08B", pantsColor: "#344D67" } }),
  character({ id: "boy_3", name: "Dito", gender: "boy", tagline: "Si Gesit", emoji: "⚡", accessory: "bandana",
    hairDesc: "Rambut keriting, bandana kuning, dan kaos sporty.",
    story: "Dito paling suka berlari ke lapangan. Baginya, menyelesaikan misi bersama teman sama serunya dengan mencetak gol.",
    backdrop: "#efdfbd", accent: "#998047",
    defaultConfig: { avatarId: "boy_3", shirtStyle: "sporty", shirtColor: "#3F7359", hairColor: "#34241D", skinColor: "#BE855F", pantsColor: "#233245" } }),
  character({ id: "girl_3", name: "Zahra", gender: "girl", tagline: "Si Penyayang", emoji: "🌸", accessory: "hijab",
    hairDesc: "Hijab hijau sage, bros bunga, dan sepatu krem.",
    story: "Zahra hafal nama setiap bunga di taman. Ia suka membantu warga kota dan selalu punya waktu untuk mendengarkan cerita.",
    backdrop: "#ead0cb", accent: "#a16c63",
    defaultConfig: { avatarId: "girl_3", shirtStyle: "uniform", shirtColor: "#61857D", hairColor: "#91A994", skinColor: "#E6B18A", pantsColor: "#355F59" } }),
];

export const SHIRT_STYLES: { id: ShirtStyle; label: string; desc: string; emoji: string }[] = [
  { id: "hoodie", label: "Hoodie", desc: "Hangat dan nyaman", emoji: "🌟" },
  { id: "jacket", label: "Jaket Kota", desc: "Siap menjelajah", emoji: "🧥" },
  { id: "sporty", label: "Kaos Sporty", desc: "Bebas bergerak", emoji: "🏃" },
  { id: "uniform", label: "Seragam SD", desc: "Rapi dan ceria", emoji: "👔" },
];
export const SHIRT_COLORS = [
  { name: "Biru denim", hex: "#617284" }, { name: "Koral", hex: "#CA624C" }, { name: "Hijau daun", hex: "#3F7359" }, { name: "Madu", hex: "#D9A23C" },
  { name: "Jeruk", hex: "#EF874B" }, { name: "Lavender", hex: "#9573B8" }, { name: "Mawar", hex: "#CD7D98" }, { name: "Toska", hex: "#61857D" },
];
export const HAIR_COLORS = [
  { name: "Hitam", hex: "#282428" }, { name: "Cokelat", hex: "#4A2C2A" }, { name: "Karamel", hex: "#805038" }, { name: "Madu", hex: "#B98A50" },
  { name: "Marun", hex: "#803A4C" }, { name: "Biru", hex: "#486F9A" }, { name: "Ungu", hex: "#82628E" }, { name: "Sage", hex: "#91A994" },
];
export const SKIN_COLORS = [
  { name: "Cerah", hex: "#F9D9C2" }, { name: "Langsat", hex: "#EAB38D" }, { name: "Hangat", hex: "#DEA57D" }, { name: "Sawo matang", hex: "#BE855F" }, { name: "Cokelat", hex: "#986444" },
];
export const PANTS_COLORS = [
  { name: "Denim", hex: "#314D68" }, { name: "Dongker", hex: "#293E55" }, { name: "Merah SD", hex: "#9B3839" },
  { name: "Hijau", hex: "#355F59" }, { name: "Ungu tua", hex: "#684D79" }, { name: "Cokelat", hex: "#76523C" },
];
export function getAvatarPreset(id: string) { return AVATAR_PRESETS.find(p => p.id === id) ?? AVATAR_PRESETS[0]; }
