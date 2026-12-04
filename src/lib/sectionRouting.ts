export type ActiveSection =
  | 'lobby'
  | 'tables'
  | 'standings'
  | 'rules'
  | 'interview'
  | 'feedback';

function mapTokenToSection(token: string | null | undefined): ActiveSection | null {
  if (!token) return null;
  const clean = token.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;
  if (clean === 'lobby' || clean === 'home') return 'lobby';
  if (clean === 'interview' || clean === 'interview-showdown') return 'interview';
  if (clean === 'feedback' || clean === 'feedback-ledger') return 'feedback';
  if (clean === 'tables' || clean === 'open-tables') return 'tables';
  if (clean === 'standings' || clean === 'leaderboard') return 'standings';
  if (clean === 'rules' || clean === 'fest-rules') return 'rules';
  return null;
}

export function parseSectionFromLocation(loc?: {
  pathname?: string;
  search?: string;
  hash?: string;
}): ActiveSection {
  const pathname =
    loc?.pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');
  const search =
    loc?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const hash =
    loc?.hash ?? (typeof window !== 'undefined' ? window.location.hash : '');

  if (search) {
    const params = new URLSearchParams(search);
    const paramMatch =
      mapTokenToSection(params.get('section')) ??
      mapTokenToSection(params.get('view')) ??
      mapTokenToSection(params.get('screen'));
    if (paramMatch) return paramMatch;
  }

  const firstSegment = pathname.split('/').filter(Boolean)[0];
  const pathMatch = mapTokenToSection(firstSegment);
  if (pathMatch) return pathMatch;

  if (hash) {
    const hashToken = hash.replace(/^#\/?/, '');
    const hashMatch = mapTokenToSection(hashToken);
    if (hashMatch) return hashMatch;
  }

  return 'lobby';
}

export function sectionToPath(section: ActiveSection): string {
  switch (section) {
    case 'interview':
      return '/interview';
    case 'feedback':
      return '/feedback';
    case 'tables':
      return '/tables';
    case 'standings':
      return '/standings';
    case 'rules':
      return '/rules';
    case 'lobby':
    default:
      return '/';
  }
}
