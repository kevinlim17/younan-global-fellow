export type Lang = 'en' | 'ko';

const en = {
  /** Name of the site: browser tab and footer. */
  title: 'Asia’s NextGen Democracy Movements & Initiatives',
  /** Large heading above the filter; a line break in it shows as one. */
  heading: 'Asia’s NextGen Democracy Movements & Initiatives',
  description: 'Youth-led organizations working for democracy and political participation across Asia.',
  globeHint: 'Turn the globe, hover a country to light up its borders, and click it to meet its organizations.',

  nav: { main: 'Main', language: 'Language', mapping: 'Mapping', program: 'Program', getInvolved: 'Get involved' },
  about: { button: 'About YOUNAN', official: 'Official Page', fellowship: 'Fellowship Program' },

  organizations: (count: number) => `${count} ${count === 1 ? 'organization' : 'organizations'}`,
  places: (count: number) => `${count} countries & regions`,
  filterByScope: 'Filter by scope',
  scopes: { all: 'All', national: 'National', regional: 'Regional', diaspora: 'Diaspora' } as Record<string, string>,

  globe: {
    section: 'Organizations on the globe',
    label: 'Globe: drag to turn, arrow keys to turn, ⌘ + and ⌘ − to zoom',
    base: (country: string) => `Base · ${country}`,
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    howTo: 'How to use the globe',
    help: [
      'Drag to turn the globe. After clicking it, the arrow keys turn it too.',
      'Zoom: click the globe, then press ⌘ + / ⌘ − (Ctrl on Windows), pinch, or use the + and − buttons. ⌘ 0 resets.',
      'Dashed pins are regional and diaspora organizations, shown where they work. Hover or click a diaspora pin to see a dashed line from its home base.',
    ],
    mapData: 'Map data: Natural Earth.',
  },

  org: {
    close: 'Close',
    basedIn: (place: string, base: string) => `${place} · based in ${base}`,
    scope: 'Scope',
    type: 'Type',
    aliases: 'Also known as',
    representatives: 'Representatives',
    /** Shown when the data has no note about the representatives. */
    representativeStatus: { unknown: 'Not confirmed', none: 'No public representative' } as Record<string, string>,
    themes: 'Themes',
    activities: 'Activities',
    contact: 'Contact',
    links: 'Links',
    contactKinds: { email: 'Email', phone: 'Phone', form: 'Form', dm: 'DM' } as Record<string, string>,
    sendEmail: 'Send an email',
    contactForm: 'Contact form',
    directMessage: 'Direct message',
    openLink: 'Open',
    website: 'Website',
  },

  credits: { founder: 'Founder / Product Manager', founderName: 'Sohee Yang', developer: 'Developer', developerName: 'Seung-hyeon Lim' },
  openSource: {
    button: 'Open source & data',
    title: 'Open source & data used on this page',
    thanks: 'Thanks to the people who make these freely available.',
    project: 'Project',
    usedFor: 'Used for',
    license: 'License',
    publicDomain: 'Public domain',
    viewData: 'View and edit the organization data (password required)',
    uses: {
      naturalEarth: 'Country borders and land on the globe (1:50m)',
      worldAtlas: 'TopoJSON copy of Natural Earth that the globe data was built from',
      nanumSquare: 'Typeface (Naver)',
      flagIcons: 'Country flags on the globe and in the panel',
      fontAwesome: 'Mail icons in the footer',
      react: 'Runs the globe and the Design System components (header button, chips, tags)',
      astro: 'Builds the site',
    },
  },
};

const ko: typeof en = {
  title: '아시아 차세대 민주주의 무브먼트',
  heading: '아시아의 차세대 민주주의를 이끄는\n청년 단체들을 소개합니다.',
  description: '아시아 곳곳에서 차세대 민주주의와 청년들의 정치 참여를 촉진하기 위해 활동하는 단체들을 소개합니다.',
  globeHint: '지구본을 돌리며 마우스를 올리고, 특정 지역을 클릭하면서 그곳에서 활동하는 단체들의 정보를 확인해 보세요.',

  nav: { main: '주 메뉴', language: '언어', mapping: '단체 지도', program: '프로그램', getInvolved: '참여하기' },
  about: { button: '유난무브먼트 소개', official: '공식 홈페이지', fellowship: '펠로우십 프로그램' },

  organizations: (count) => `단체 ${count}곳`,
  places: (count) => `국가·지역 ${count}곳`,
  filterByScope: '활동 범위로 거르기',
  scopes: { all: '전체', national: '국가 단위', regional: '권역 단위', diaspora: '해외 거점' },

  globe: {
    section: '지구본 위의 단체',
    label: '지구본: 드래그하거나 방향키로 돌리고, ⌘ + 와 ⌘ − 로 확대·축소합니다',
    base: (country) => `거점 · ${country}`,
    zoomIn: '확대',
    zoomOut: '축소',
    howTo: '지구본 사용법',
    help: [
      '드래그하면 지구본이 돌아갑니다. 한 번 클릭한 뒤에는 방향키로도 돌릴 수 있습니다.',
      '확대·축소: 지구본을 클릭한 뒤 ⌘ + / ⌘ − (Windows는 Ctrl)를 누르거나, 두 손가락으로 벌리거나, + 와 − 버튼을 쓰세요. ⌘ 0 은 처음 크기로 되돌립니다.',
      '점선 핀은 권역 단위 단체 또는 해외 거점 단체로, 활동 대상 지역에 표시됩니다. 해외 거점 단체의 핀에 마우스를 올리거나 클릭하면 거점에서 이어지는 점선이 보입니다.',
    ],
    mapData: '지도 데이터: Natural Earth',
  },

  org: {
    close: '닫기',
    basedIn: (place, base) => `${place} · ${base} 거점`,
    scope: '활동 범위',
    type: '유형',
    aliases: '다른 이름',
    representatives: '대표자',
    representativeStatus: { unknown: '미확인', none: '공개된 대표자 없음' },
    themes: '핵심 테마',
    activities: '주요 활동',
    contact: '연락처',
    links: '링크',
    contactKinds: { email: '이메일', phone: '전화', form: '문의 폼', dm: 'DM' },
    sendEmail: '이메일 보내기',
    contactForm: '문의 폼',
    directMessage: 'DM 보내기',
    openLink: '열기',
    website: '홈페이지',
  },

  credits: { founder: '프로덕트 매니저', founderName: '양소희', developer: '개발자', developerName: '임승현' },
  openSource: {
    button: '오픈소스 및 데이터',
    title: '이 웹사이트에 사용된 오픈소스 및 데이터 목록',
    thanks: '오픈소스 생태계에 기여하는 모든 분들께 감사드립니다.',
    project: '프로젝트',
    usedFor: '용도',
    license: '라이선스',
    publicDomain: '퍼블릭 도메인',
    viewData: '단체 데이터 보기 및 편집 (비밀번호 필요)',
    uses: {
      naturalEarth: '지구본의 국경 및 육지 표현 (1:50m)',
      worldAtlas: '지구본 데이터를 만드는 데 사용한 Natural Earth의 TopoJSON 사본',
      nanumSquare: '글꼴 (네이버)',
      flagIcons: '지구본 및 패널의 국기',
      fontAwesome: '하단의 메일 아이콘',
      react: '지구본과 디자인 시스템 컴포넌트(헤더 버튼, 칩, 태그) 구동',
      astro: '사이트 빌드',
    },
  },
};

export const messages: Record<Lang, typeof en> = { en, ko };

/** Address of a page in a language: English at the base, Korean under ko/. `path` is e.g. 'data/'. */
export const pagePath = (lang: Lang, path = '') =>
  `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${lang === 'en' ? '' : `${lang}/`}${path}`;
