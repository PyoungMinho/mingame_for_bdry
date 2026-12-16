import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GROUPS, SERVICES, servicesByGroup, visibleCount } from './services';

const APP_DIR = path.resolve(__dirname, '..');

/** 아직 배포 브랜치에 없는 경로 — 로컬에 폴더가 있어도 카드로 걸면 라이브에서 404 가 난다 */
const NOT_LIVE = ['/flight', '/coffeeball', '/office', '/onair/artboard'];

/** '/zombie' → src/app/zombie 에 page.tsx 나 route.ts 가 있는지 */
function routeExists(href: string): boolean {
  const dir = path.join(APP_DIR, ...href.split('/').filter(Boolean));
  return ['page.tsx', 'route.ts', 'route.tsx'].some((file) => existsSync(path.join(dir, file)));
}

describe('메인 화면 카드 데이터', () => {
  it('카드마다 이동할 경로가 실제로 있다', () => {
    for (const s of SERVICES) {
      expect(s.href.startsWith('/'), `${s.id}: 경로는 '/'로 시작해야 해요`).toBe(true);
      expect(routeExists(s.href), `${s.id}: ${s.href} 에 화면이 없어요`).toBe(true);
    }
  });

  it('배포 안 된 경로는 카드에 없다', () => {
    for (const s of SERVICES) {
      expect(NOT_LIVE, `${s.id}: ${s.href} 는 아직 배포 전이에요`).not.toContain(s.href);
    }
  });

  it('이름·경로가 겹치지 않는다', () => {
    expect(new Set(SERVICES.map((s) => s.id)).size).toBe(SERVICES.length);
    expect(new Set(SERVICES.map((s) => s.href)).size).toBe(SERVICES.length);
    expect(new Set(SERVICES.map((s) => s.name)).size).toBe(SERVICES.length);
  });

  it('카드 문구가 비어 있지 않고 너무 길지 않다', () => {
    for (const s of SERVICES) {
      expect(s.name.trim().length, `${s.id}: 이름`).toBeGreaterThan(0);
      expect(s.summary.trim().length, `${s.id}: 설명`).toBeGreaterThan(10);
      expect(s.summary.length, `${s.id}: 설명이 너무 길어요`).toBeLessThanOrEqual(45);
      expect(s.facts.length, `${s.id}: 사실 한두 개`).toBeGreaterThan(0);
      expect(s.facts.length, `${s.id}: 사실은 두 개까지`).toBeLessThanOrEqual(2);
    }
  });

  it('모든 카드가 아는 묶음에 속하고, 숨긴 카드는 화면 목록에서 빠진다', () => {
    const ids = GROUPS.map((g) => g.id);
    for (const s of SERVICES) expect(ids).toContain(s.group);

    const shown = servicesByGroup().flatMap((g) => g.items);
    expect(shown.length).toBe(visibleCount());
    expect(shown.every((s) => !s.hidden)).toBe(true);
  });
});
