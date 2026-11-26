export interface StatDefinition {
  key: string;
  label: string;
  icon: string;
  initialValue: number;
  color: string;
}

export interface Story {
  _id: string;
  title: string;
  slug: string;
  subtitle: string;
  synopsis: string;
  genre: string;
  tags: string[];
  coverImage: string;
  bannerImage: string;
  isPublished: boolean;
  isFeatured: boolean;
  playCount: number;
  chapterCount?: number;
  protagonistConfig: {
    allowCustomName: boolean;
    defaultName: string;
    defaultJerseyNumber: number;
    position: string;
    clubName: string;
  };
  statDefinitions: StatDefinition[];
}

export interface Character {
  _id: string;
  storyId: string;
  name: string;
  role: string;
  club: string;
  bio: string;
  accentColor: string;
  avatarUrl: string;
  expressions?: Record<string, string>;
}

export interface BackgroundAsset {
  _id: string;
  storyId?: string | null;
  name: string;
  category: string;
  imageUrl: string;
}

export interface Chapter {
  _id: string;
  storyId: string;
  chapterNumber: number;
  title: string;
  summary: string;
  thumbnailUrl: string;
  ticketCost: number;
  rewardDiamonds: number;
  isPublished: boolean;
  startNodeKey: string;
}

export interface ChoiceOption {
  choiceId: string;
  label: string;
  badge: string;
  isPremium: boolean;
  diamondCost: number;
  nextNodeKey: string;
  statEffects: Record<string, number>;
  setFlags: string[];
  conditionFlag?: string;
}

export interface OutfitOption {
  outfitId: string;
  name: string;
  description: string;
  imageUrl: string;
  isPremium: boolean;
  diamondCost: number;
  statEffects: Record<string, number>;
  setFlags: string[];
  nextNodeKey: string;
}

export type SceneNodeType =
  | 'narration'
  | 'dialogue'
  | 'choice'
  | 'outfit_select'
  | 'branch_check'
  | 'chapter_end';

export interface SceneNode {
  _id: string;
  storyId: string;
  chapterId: string;
  nodeKey: string;
  order: number;
  type: SceneNodeType;
  backgroundId?: string | null;
  backgroundUrl: string;
  speakerCharacterId?: string | null;
  speakerNameOverride: string;
  expression: string;
  characterPosition: 'left' | 'center' | 'right' | 'none';
  text: string;
  effect: 'none' | 'fade' | 'shake' | 'flash_goal' | 'whistle' | 'crowd_roar';
  nextNodeKey: string;
  choices: ChoiceOption[];
  outfits: OutfitOption[];
  branchRule: {
    flag: string;
    statKey: string;
    minValue: number;
    trueNextNodeKey: string;
    falseNextNodeKey: string;
  };
  chapterEndConfig: {
    headline: string;
    summaryText: string;
    bonusDiamonds: number;
  };
}

export interface MediaFile {
  name: string;
  url: string;
  isSeed: boolean;
}
