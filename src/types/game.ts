export type AvatarId =
  | "boy_1"
  | "boy_2"
  | "boy_3"
  | "girl_1"
  | "girl_2"
  | "girl_3";

export type ShirtStyle = "uniform" | "jacket" | "sporty" | "hoodie";

export type MissionCategory = "numerasi" | "literasi";

export interface AvatarConfig {
  avatarId: AvatarId;
  shirtStyle: ShirtStyle;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  pantsColor: string;
}

export interface MissionProgressItem {
  level: number;
  missionIndex: number;
  completed: boolean;
  starsEarned: number;
  coinsEarned: number;
  attempts: number;
  bestCorrectFirstTry: boolean;
}

export interface PlayerProfile extends AvatarConfig {
  id: number;
  name: string;
  grade: number;
  avatarConfigured: boolean;
  currentLevel: number;
  highestUnlockedLevel: number;
  coins: number;
  stars: number;
  collectedBonusCoins: string[];
  lastX: number;
  lastY: number;
  lastZ: number;
  soundMuted: boolean;
  musicMuted: boolean;
  updatedAt: string;
  missions: MissionProgressItem[];
  completedCount: number;
}

export interface PlayerSummary {
  id: number;
  name: string;
  grade: number;
  avatarId: AvatarId;
  shirtColor: string;
  hairColor: string;
  shirtStyle: ShirtStyle;
  skinColor: string;
  pantsColor: string;
  avatarConfigured: boolean;
  currentLevel: number;
  highestUnlockedLevel: number;
  coins: number;
  stars: number;
  completedCount: number;
  updatedAt: string;
}

export interface LevelInfo {
  level: number;
  gradeLabel: string;
  worldName: string;
  topicSummary: string;
  numerasiTopic: string;
  literasiTopic: string;
  badgeColor: string;
  accentHex: string;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  grassHex: string;
  grassAltHex: string;
  plazaHex: string;
  sunHex: string;
  sunIntensity: number;
  bannerText: string;
  decorType: "balloons" | "flags" | "lanterns" | "pinwheels" | "lighthouse" | "stars";
  emoji: string;
}

export interface MissionDefinition {
  level: number;
  missionIndex: number; // 1..10
  category: MissionCategory;
  title: string;
  landmark: string;
  npcName: string;
  npcRole: string;
  npcShirtColor: string;
  npcHairColor: string;
  npcSkinColor: string;
  npcGender: "boy" | "girl";
  npcGreeting: string;
  visualEmoji: string;
  passage?: string; // Short reading text/story/paragraph for literasi
  question: string;
  options: [string, string, string, string];
  correctIndex: number; // 0..3
  explanation: string;
  rewardCoins: number;
  position: { x: number; z: number; rotY: number };
}

export interface WorldHudSnapshot {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  cameraYaw: number;
  isSprinting: boolean;
  isGrounded: boolean;
  nearbyMission: MissionDefinition | null;
  nearbyMissionDistance: number;
  nearbyPortal: boolean;
  nearestUncompleted: {
    missionIndex: number;
    title: string;
    landmark: string;
    category: MissionCategory;
    distance: number;
    angleDiff: number;
  } | null;
}

export type AppScreen = "login" | "avatar" | "play";
