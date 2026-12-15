/**
 * 콘텐츠 묶음 — 앱이 쓰는 단 하나의 입구.
 * 글을 고칠 때는 scenes/days/comments/chief/programs/story/banned-words/version 안의 값만 바꾼다.
 */
import type { ContentBundle } from '../types';
import { CHIEF, CHIEF_PLACEHOLDER } from './chief';
import { COMMENTS_PLACEHOLDER, SCENE_COMMENTS } from './comments';
import { DAYS } from './days';
import { PROGRAM_TITLES, PROGRAMS_PLACEHOLDER } from './programs';
import { SCENES, SCENES_PLACEHOLDER } from './scenes';
import { STORY } from './story';
import { CONTENT_VERSION } from './version';

export const CONTENT: ContentBundle = {
  version: CONTENT_VERSION,
  scenes: SCENES,
  days: DAYS,
  sceneComments: SCENE_COMMENTS,
  chief: CHIEF,
  programs: PROGRAM_TITLES,
  story: STORY,
};

/** 하나라도 임시 자료면 true. 배포 게이트에서 false 여야 한다 */
export const CONTENT_PLACEHOLDER: boolean = SCENES_PLACEHOLDER || COMMENTS_PLACEHOLDER || CHIEF_PLACEHOLDER || PROGRAMS_PLACEHOLDER;

export { CONTENT_VERSION } from './version';
export { BANNED_WORDS, BANNED_PROGRAM_NAMES } from './banned-words';
export { CONTENT_RULES } from './rules';
export { validateContent, validateScenes, bannedHits, allContentStrings } from './validate';
