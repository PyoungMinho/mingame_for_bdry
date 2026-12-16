/**
 * 콘텐츠 묶음 — 앱이 쓰는 단 하나의 입구.
 * 글을 고칠 때는 scenes/days/comments/chief/story/banned-words/version 안의 값만 바꾼다.
 */
import type { ContentBundle } from '../types';
import { CHIEF, CHIEF_PLACEHOLDER } from './chief';
import { COMMENTS_PLACEHOLDER, SCENE_COMMENTS } from './comments';
import { DAYS, DAY_ORDER } from './days';
import { SCENES, SCENES_PLACEHOLDER } from './scenes';
import { STORY } from './story';
import { BAITS, BAIT_REACTIONS, SCANDAL_REACTION } from './tools';
import { CONTENT_VERSION } from './version';

export const CONTENT: ContentBundle = {
  version: CONTENT_VERSION,
  scenes: SCENES,
  days: DAYS,
  dayOrder: DAY_ORDER,
  sceneComments: SCENE_COMMENTS,
  chief: CHIEF,
  story: STORY,
  baits: BAITS,
  baitReactions: BAIT_REACTIONS,
  scandalReaction: SCANDAL_REACTION,
};

/** 하나라도 임시 자료면 true. 배포 게이트에서 false 여야 한다 */
export const CONTENT_PLACEHOLDER: boolean = SCENES_PLACEHOLDER || COMMENTS_PLACEHOLDER || CHIEF_PLACEHOLDER;

export { CONTENT_VERSION } from './version';
export { baitOf } from './tools';
export { BANNED_WORDS, BANNED_PROGRAM_NAMES } from './banned-words';
export { CONTENT_RULES } from './rules';
export { validateContent, validateScenes, bannedHits, allContentStrings } from './validate';
