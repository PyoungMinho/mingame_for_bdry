import { ArrowUpRight, LayoutGrid } from 'lucide-react';
import { SITE_NAME, SITE_TAGLINE, servicesByGroup, visibleCount, type Service } from './services';

/**
 * 메인 화면(모음). 서버 컴포넌트이고 브라우저 스크립트를 쓰지 않는다.
 *
 * 카드는 <Link> 가 아니라 <a> 로 건다. 서비스마다 자기 레이아웃·전용 CSS·메타를 따로 갖고 있고
 * /cloudcheck 는 페이지가 아니라 HTML 을 통째로 내려 주는 경로라서, 주소창에 직접 친 것과 똑같이
 * 새로 불러오는 쪽이 안전하다(카드마다 묶음을 미리 받아 오지도 않는다).
 */
export function Hub() {
  const groups = servicesByGroup();
  const total = visibleCount();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#hub-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-blue-700 focus:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-600"
      >
        본문으로 건너뛰기
      </a>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5">
          <p className="flex items-center gap-2 text-[17px] font-bold tracking-tight text-slate-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </span>
            {SITE_NAME}
          </p>
          <nav aria-label="묶음 바로가기" className="-mr-3 flex items-center">
            {groups.map(({ group }) => (
              <a
                key={group.id}
                href={`#${group.id}`}
                className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors duration-150 hover:text-slate-900 focus-visible:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
              >
                {group.title}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main id="hub-main" className="mx-auto max-w-5xl px-5 pb-20">
        <section className="pb-2 pt-10 sm:pt-14">
          <h1 className="break-keep text-[28px] font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {SITE_TAGLINE}
          </h1>
          <p className="mt-3 break-keep text-[15px] leading-relaxed text-slate-600 sm:text-base">
            게임과 도구 {total}개. 설치도 가입도 없이, 누르면 바로 열려요.
          </p>
        </section>

        {groups.map(({ group, items }) => (
          <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="scroll-mt-4 pt-10">
            <div className="mb-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h2 id={`${group.id}-title`} className="text-lg font-bold tracking-tight text-slate-900">
                {group.title}
              </h2>
              <span className="text-sm font-semibold text-blue-600">{items.length}</span>
              <span className="text-sm text-slate-500">{group.note}</span>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((service) => (
                <li key={service.id} className="flex">
                  <ServiceCard service={service} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <p className="mx-auto max-w-5xl px-5 py-6 text-[13px] text-slate-500">© 2026 {SITE_NAME}</p>
      </footer>
    </div>
  );
}

function ServiceCard({ service }: { service: Service }) {
  const Icon = service.icon;
  return (
    // 서비스마다 레이아웃·CSS 가 달라 전체 새로고침으로 이동한다(파일 머리말 참고).
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a
      href={service.href}
      className="group flex w-full gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition-[border-color,box-shadow,background-color] duration-150 hover:border-blue-300 hover:shadow-[0_6px_20px_rgba(15,23,42,0.06)] active:bg-slate-50 focus-visible:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 sm:flex-col sm:gap-0 sm:p-5"
    >
      {/* 폰: 아이콘 왼쪽 + 글 오른쪽(한 화면에 여러 장). 태블릿부터: 아이콘 위 + 글 아래 */}
      <div className="flex shrink-0 items-start justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Icon className="h-[22px] w-[22px]" strokeWidth={1.9} aria-hidden="true" />
        </span>
        <ArrowUpRight
          className="hidden h-5 w-5 text-slate-300 transition-colors duration-150 group-hover:text-blue-600 group-focus-visible:text-blue-600 sm:block"
          aria-hidden="true"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col sm:mt-4">
        <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[17px] font-bold leading-snug tracking-tight text-slate-900">
          {service.name}
          {service.beta && (
            <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-slate-500">
              베타
            </span>
          )}
        </h3>
        <p className="mt-1 break-keep text-sm leading-relaxed text-slate-600 sm:mt-1.5">{service.summary}</p>

        <p className="mt-auto pt-2.5 text-[13px] font-medium text-slate-500 sm:pt-4">
          {service.facts.map((fact, i) => (
            <span key={fact}>
              {i > 0 && (
                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                  ·
                </span>
              )}
              {fact}
            </span>
          ))}
        </p>
      </div>
    </a>
  );
}
