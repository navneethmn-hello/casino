import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Coins,
  Dices,
  Home,
  LogOut,
  MessageSquareQuote,
  Plus,
  Search,
  Sparkles,
  Spade,
  TableProperties,
  Trophy,
  Users,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { BouncerGate } from './components/BouncerGate';
import { CreateTableModal } from './components/CreateTableModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeedbackLedger } from './components/FeedbackLedger';
import { GameCoverArt } from './components/GameCoverArt';
import { GameTableView } from './components/GameTableView';
import { InterviewShowdown } from './components/InterviewShowdown';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { LightBeamButton } from './components/LightBeamButton';
import { PipMascot } from './components/PipMascot';
import { RunawayJoinButton } from './components/RunawayJoinButton';
import { TakeoverStage } from './components/TakeoverStage';
import { TimeMachineSwitch } from './components/TimeMachineSwitch';
import { EraProvider, useEra } from './context/EraContext';
import { PipProvider, usePip } from './context/PipContext';
import { TakeoverProvider, useTakeover } from './context/TakeoverContext';
import { readBouncerStorage } from './data/bouncer';
import { GAME_DEFINITIONS, GAME_ORDER } from './data/games';
import {
  fetchLobby,
  fetchSession,
  joinTableSeat,
  leaveTableSeat,
  sendSeatHeartbeat,
  signOutAccount,
} from './lib/api';
import { testFirestoreConnection } from './lib/firebase';
import { loadInterviewRecord, type InterviewRecord } from './lib/interviewStorage';
import {
  parseSectionFromLocation,
  sectionToPath,
  type ActiveSection,
} from './lib/sectionRouting';
import type {
  ActiveRoundView,
  GameType,
  PlayerProfile,
  PublicTable,
  StandingEntry,
} from './shared/types';
import { TABLE_ROASTS } from './shared/validation';

interface AfterhoursAppShellProps {
  bouncerPassed: boolean;
  onBouncerEntered: () => void;
}

function AfterhoursAppShell({
  bouncerPassed,
  onBouncerEntered,
}: AfterhoursAppShellProps) {
  const { era } = useEra();
  const { trigger } = usePip();
  const {
    isTakeoverActive,
    wordmarkBroken,
    navBroken,
    mainBroken,
    pipBroken,
  } = useTakeover();

  const shellRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const wasBouncerPassedRef = useRef(bouncerPassed);
  const gateBlocking = !bouncerPassed;

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [section, setSection] = useState<ActiveSection>(() =>
    parseSectionFromLocation()
  );
  const [gameFilter, setGameFilter] = useState<GameType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [tables, setTables] = useState<PublicTable[]>([]);
  const [standings, setStandings] = useState<StandingEntry[]>([]);
  const [activeRound, setActiveRound] = useState<ActiveRoundView | null>(null);
  const [activeTableId, setActiveTableId] = useState<string | null>(null);

  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(
    null
  );
  const [showCreateTable, setShowCreateTable] = useState(false);
  const [tableCreatedNotice, setTableCreatedNotice] = useState<string | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [interviewRecord, setInterviewRecord] = useState<InterviewRecord>(() =>
    loadInterviewRecord(null)
  );

  const tablesSectionRef = useRef<HTMLDivElement | null>(null);
  const rulesSectionRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const wasAtBottomRef = useRef(false);

  const refreshLobby = useCallback(async (currentTableId?: string | null) => {
    try {
      const data = await fetchLobby(currentTableId ?? undefined);
      setTables(data.tables);
      setStandings(data.standings);
      if (data.player) {
        setPlayer(data.player);
      }
      if (data.activeRound) {
        setActiveRound(data.activeRound);
      }
    } catch {
      // Transient polling errors recover on next 3s tick
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void testFirestoreConnection();

    (async () => {
      try {
        const [sessionRes, lobbyRes] = await Promise.all([
          fetchSession(),
          fetchLobby(),
        ]);
        if (!mounted) return;
        setTables(lobbyRes.tables);
        setStandings(lobbyRes.standings);
        setPlayer(sessionRes.player ?? lobbyRes.player);
        const restoredRound = sessionRes.activeRound ?? lobbyRes.activeRound;
        setActiveRound(restoredRound);

        if (restoredRound && restoredRound.status === 'active') {
          setActiveTableId(restoredRound.tableId);
        } else if (sessionRes.player) {
          const seated = lobbyRes.tables.find((t) =>
            t.seats.some((s) => s.playerId === sessionRes.player?.id)
          );
          if (seated) setActiveTableId(seated.id);
        }
      } catch (err) {
        if (mounted) {
          setLobbyError(
            err instanceof Error ? err.message : 'Unable to reach server.'
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshLobby(activeTableId);
      if (player && activeTableId) {
        void sendSeatHeartbeat(activeTableId).catch(() => {});
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [activeTableId, player, refreshLobby]);

  useEffect(() => {
    setInterviewRecord(loadInterviewRecord(player?.username));
  }, [player?.username]);

  useEffect(() => {
    const handlePopState = () => {
      setActiveTableId(null);
      setSection(parseSectionFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    el.inert = gateBlocking || isTakeoverActive;
  }, [gateBlocking, isTakeoverActive]);

  useEffect(() => {
    if (!wasBouncerPassedRef.current && bouncerPassed) {
      window.requestAnimationFrame(() => {
        mainRef.current?.focus({ preventScroll: true });
      });
    }
    wasBouncerPassedRef.current = bouncerPassed;
  }, [bouncerPassed]);

  useEffect(() => {
    const handleScroll = () => {
      if (activeTableId || section === 'interview' || section === 'feedback') return;
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      const isAtBottom =
        docHeight > window.innerHeight + 60 && docHeight - scrollBottom <= 48;

      if (isAtBottom && !wasAtBottomRef.current) {
        wasAtBottomRef.current = true;
        trigger('scroll_bottom');
      } else if (!isAtBottom) {
        wasAtBottomRef.current = false;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeTableId, section, trigger]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }
    if (value.trim().length > 0) {
      typingTimerRef.current = window.setTimeout(() => {
        trigger('typing');
      }, 450);
    }
  };

  const handleNavAction = (target: ActiveSection, filter?: GameType | 'all') => {
    trigger('nav_click');
    setTableCreatedNotice(null);
    setActiveTableId(null);
    setSection(target);
    const nextPath = sectionToPath(target);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.replaceState(null, '', nextPath);
    }
    if (filter !== undefined) {
      setGameFilter(filter);
    }
    if (target === 'tables') {
      window.setTimeout(() => {
        tablesSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else if (target === 'rules') {
      window.setTimeout(() => {
        rulesSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    }
  };

  const handleJoinFestCta = () => {
    if (!player) {
      setAuthModalMode('register');
      return;
    }
    setActiveTableId(null);
    setSection('tables');
    if (typeof window !== 'undefined' && window.location.pathname !== '/tables') {
      window.history.replaceState(null, '', '/tables');
    }
    tablesSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleJoinTable = async (tableId: string) => {
    setLobbyError(null);
    if (!player) {
      setAuthModalMode('register');
      return;
    }
    try {
      await joinTableSeat(tableId);
      setActiveTableId(tableId);
      await refreshLobby(tableId);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Could not join table.');
    }
  };

  const handleLeaveTable = async (tableId: string) => {
    setLobbyError(null);
    try {
      await leaveTableSeat(tableId);
      setTableCreatedNotice(null);
      setActiveTableId(null);
      await refreshLobby(null);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Could not leave table.');
    }
  };

  const handleSignOut = async () => {
    trigger('nav_click');
    await signOutAccount().catch(() => {});
    setTableCreatedNotice(null);
    setPlayer(null);
    setActiveRound(null);
    setActiveTableId(null);
    await refreshLobby(null);
  };

  const seatedCountByGame = useMemo(() => {
    const counts: Record<GameType, number> = {
      blackjack: 0,
      roulette: 0,
      dice_duel: 0,
      hi_lo: 0,
    };
    for (const t of tables) {
      counts[t.gameType] += t.occupiedCount;
    }
    return counts;
  }, [tables]);

  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tables.filter((t) => {
      if (gameFilter !== 'all' && t.gameType !== gameFilter) return false;
      if (!q) return true;
      const gameTitle = GAME_DEFINITIONS[t.gameType].title.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        gameTitle.includes(q) ||
        t.createdByUsername.toLowerCase().includes(q)
      );
    });
  }, [gameFilter, searchQuery, tables]);

  const activeTable = useMemo(
    () => tables.find((t) => t.id === activeTableId) ?? null,
    [activeTableId, tables]
  );

  const eraSubtitle =
    era === '1999'
      ? 'Home Page'
      : era === '2010'
        ? 'Social Club'
        : era === '2077'
          ? 'Terminal // Node 77'
          : 'Fest Casino Night';

  const navItemClass = (isActive: boolean) =>
    `w-full h-11 flex items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors cursor-pointer ah-nav-link ${
      isActive
        ? era === '2010'
          ? 'bg-blue-50 text-blue-800 border border-blue-200 font-semibold'
          : 'ah-card border ah-text-strong'
        : 'ah-text-muted hover:opacity-100'
    }`;

  return (
    <>
      <div
        ref={shellRef}
        aria-hidden={gateBlocking || isTakeoverActive}
        className="min-h-screen ah-app-bg flex flex-col lg:flex-row"
      >
        {/* Desktop Collapsible Left Navigation Rail */}
        <div
          data-testid="takeover-wrap-desktop-nav"
          className={`hidden lg:flex lg:self-start lg:sticky lg:top-0 lg:h-screen shrink-0 ah-takeover-nav ${
            navBroken ? 'is-broken' : ''
          }`}
        >
          <aside
            aria-label="Primary navigation"
            className={`flex flex-col h-full overflow-y-auto shrink-0 ah-rail border-r transition-all duration-200 ${
              railCollapsed ? 'w-[76px]' : 'w-[224px]'
            }`}
          >
            <div
              className="flex items-center justify-between px-4 h-16 border-b"
              style={{ borderColor: 'var(--ah-border)' }}
            >
              {!railCollapsed && (
                <div
                  data-testid="takeover-wrap-rail-wordmark"
                  className={`min-w-0 ah-takeover-wordmark ${
                    wordmarkBroken ? 'is-broken' : ''
                  }`}
                >
                  <span className="font-display text-lg font-extrabold tracking-tight ah-text-strong truncate">
                    Afterhours
                  </span>
                  {era === '2010' && (
                    <span className="rounded-md bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold text-white shrink-0">
                      Web 2.0
                    </span>
                  )}
                </div>
              )}
          <button
            type="button"
            onClick={() => {
              trigger('nav_click');
              setRailCollapsed((prev) => !prev);
            }}
            aria-label={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg ah-btn-secondary cursor-pointer"
          >
            {railCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 px-2.5 py-4 space-y-1">
          {era === '1999' && !railCollapsed && (
            <div className="px-3 pb-1 text-[11px] font-mono-num uppercase text-amber-300">
              [ Directory ]
            </div>
          )}

          <button
            type="button"
            onClick={() => handleNavAction('lobby', 'all')}
            className={navItemClass(section === 'lobby' && !activeTable)}
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!railCollapsed && <span className="whitespace-nowrap">Casino Lobby</span>}
          </button>

          <button
            type="button"
            onClick={() => handleNavAction('tables')}
            className={navItemClass(section === 'tables' && !activeTable)}
          >
            <TableProperties className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!railCollapsed && <span className="whitespace-nowrap">Open Tables</span>}
          </button>

          <button
            type="button"
            onClick={() => handleNavAction('standings')}
            className={navItemClass(section === 'standings')}
          >
            <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!railCollapsed && <span className="whitespace-nowrap">Standings</span>}
          </button>

          <button
            type="button"
            onClick={() => handleNavAction('rules')}
            className={navItemClass(section === 'rules')}
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!railCollapsed && <span className="whitespace-nowrap">Fest Rules</span>}
          </button>

          <button
            type="button"
            onClick={() => handleNavAction('feedback')}
            data-testid="nav-feedback-ledger"
            className={navItemClass(section === 'feedback' && !activeTable)}
          >
            <MessageSquareQuote className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!railCollapsed && (
              <span className="whitespace-nowrap">Feedback Ledger</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNavAction('interview')}
            className={`w-full h-11 flex items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors cursor-pointer ah-nav-link ${
              section === 'interview' && !activeTable
                ? 'bg-[#58111A] text-[#F6E2A6] border border-[#E6C77A]/45'
                : era === '2010'
                  ? 'text-[#7A1C28] hover:bg-rose-50 font-semibold'
                  : 'text-amber-200/90 hover:bg-[#58111A]/60 hover:text-[#F6E2A6]'
            }`}
          >
            <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!railCollapsed && (
              <span className="whitespace-nowrap">Interview Showdown</span>
            )}
          </button>

          <div
            className="pt-4 mt-4 border-t space-y-1"
            style={{ borderColor: 'var(--ah-border)' }}
          >
            {!railCollapsed && (
              <div className="px-3 pb-1 text-[11px] font-semibold ah-text-muted">
                {era === '2077' ? 'MODULES' : 'Games'}
              </div>
            )}
            {GAME_ORDER.map((gid) => {
              const Icon =
                gid === 'dice_duel'
                  ? Dices
                  : gid === 'roulette'
                    ? Sparkles
                    : Spade;
              const isSelected = gameFilter === gid;
              return (
                <button
                  key={gid}
                  type="button"
                  onClick={() => handleNavAction('tables', gid)}
                  className={`w-full h-10 flex items-center gap-3 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ah-nav-link ${
                    isSelected
                      ? era === '2010'
                        ? 'bg-blue-100 text-blue-900 font-semibold'
                        : 'bg-[#245CE8]/20 text-blue-200'
                      : 'ah-text-muted hover:opacity-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!railCollapsed && (
                    <span className="whitespace-nowrap">
                      {GAME_DEFINITIONS[gid].title}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t space-y-2" style={{ borderColor: 'var(--ah-border)' }}>
          {player ? (
            <div className="rounded-lg ah-card border p-2.5 text-xs">
              {!railCollapsed ? (
                <>
                  <div className="font-semibold ah-text-strong truncate">
                    {player.username}
                  </div>
                  <div className="mt-0.5 font-mono-num ah-text-positive">
                    {player.chips.toLocaleString()} chips
                  </div>
                </>
              ) : (
                <div className="text-center font-mono-num font-bold ah-text-positive">
                  {player.chips}
                </div>
              )}
            </div>
          ) : (
            !railCollapsed && (
              <p className="text-[11px] ah-text-muted leading-snug">
                Free festival chips only. No cash prizes or purchases.
              </p>
            )
          )}
          {era === '1999' && !railCollapsed && (
            <div
              data-testid="visitor-counter-1999"
              className="rounded border ah-inset px-2 py-1 text-[10px] font-mono-num text-center text-amber-200"
            >
              You are visitor #000042
            </div>
          )}
        </div>
        </aside>
        </div>

      {/* Center Main Stage */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Shared Sticky Header (Always visible across lobby, tables, mobile, and Interview Showdown) */}
        <header className="sticky top-0 z-30 ah-header backdrop-blur-sm border-b px-3 sm:px-6 py-2.5">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                data-testid="takeover-wrap-wordmark"
                className={`ah-takeover-wordmark ${
                  wordmarkBroken ? 'is-broken' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleNavAction('lobby', 'all')}
                  className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight whitespace-nowrap cursor-pointer ${
                    era === '2010' ? 'text-white' : 'ah-text-strong'
                  }`}
                >
                  Afterhours
                </button>
                {era === '2010' && (
                  <span
                    data-testid="web20-badge"
                    className="rounded-md border border-white/40 bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-xs whitespace-nowrap"
                  >
                    Web 2.0
                  </span>
                )}
              </div>
              <span
                className={`hidden md:inline text-xs whitespace-nowrap ${
                  era === '2010' ? 'text-blue-100' : 'ah-text-muted'
                }`}
              >
                {eraSubtitle}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <TimeMachineSwitch />

              {player ? (
                <>
                  <div className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg ah-inset border px-2.5 sm:px-3 text-xs sm:text-sm font-mono-num font-semibold ah-text-positive whitespace-nowrap">
                    <Coins className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{player.chips.toLocaleString()}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      trigger('nav_click');
                      setShowCreateTable(true);
                    }}
                    className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg ah-btn-primary px-3 sm:px-3.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Create Table</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    aria-label="Sign out"
                    className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg ah-btn-secondary px-2.5 sm:px-3 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    trigger('nav_click');
                    setAuthModalMode('login');
                  }}
                  className="h-9 sm:h-10 rounded-lg ah-btn-secondary px-3.5 sm:px-4 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </header>

        {/* 1999 Scrolling Welcome Banner */}
        {era === '1999' && (
          <div
            aria-label="1999 Welcome Marquee"
            className="overflow-hidden border-b border-slate-500 bg-[#080d1a] px-3 py-1.5 text-xs font-mono-num text-amber-300"
          >
            <div className="ah-marquee-track">
              ★ Welcome to Afterhours Casino Night ★ Free Fest Chips Only ★ No
              Purchases or Cash Prizes ★ You are visitor #000042 ★
            </div>
          </div>
        )}

        {/* Mobile Pip Strip (in-flow so it never obscures modals or answers) */}
        <div className="lg:hidden px-4 pt-3">
          <div
            data-testid="takeover-wrap-mobile-pip"
            className={`ah-takeover-pip ${pipBroken ? 'is-broken' : ''}`}
          >
            <PipMascot
              variant="compact"
              hasEmployeeBadge={interviewRecord.hasEmployeeBadge}
            />
          </div>
        </div>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          data-testid="takeover-wrap-mobile-nav"
          className={`fixed bottom-0 inset-x-0 z-30 lg:hidden ah-header border-t backdrop-blur-sm px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ah-takeover-nav flex items-center gap-1.5 overflow-x-auto ${
            navBroken ? 'is-broken' : ''
          }`}
        >
          {(
            [
              ['lobby', 'Lobby'],
              ['tables', 'Tables'],
              ['feedback', 'Feedback Ledger'],
              ['interview', 'Interview Showdown'],
              ['standings', 'Standings'],
              ['rules', 'Rules'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleNavAction(key)}
              className={`h-10 shrink-0 rounded-lg px-3.5 text-xs font-semibold cursor-pointer whitespace-nowrap ah-nav-link ${
                section === key && !activeTable
                  ? key === 'interview'
                    ? 'bg-[#58111A] text-[#F6E2A6] border border-[#E6C77A]/40'
                    : 'ah-btn-primary'
                  : 'ah-btn-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="ah-takeover-main-stage flex-1 min-w-0">
          <div
            data-testid="takeover-wrap-main"
            className={`ah-takeover-main ${mainBroken ? 'is-broken' : ''}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 800 600"
              preserveAspectRatio="none"
              data-testid="takeover-gold-crack"
              className={`pointer-events-none absolute inset-0 z-20 h-full w-full ah-gold-crack-seam ${
                mainBroken ? 'is-cracked' : ''
              }`}
            >
              <polyline
                points="415,0 388,95 432,175 372,275 422,360 364,475 398,600"
                fill="none"
                stroke="#FACC15"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="415,0 388,95 432,175 372,275 422,360 364,475 398,600"
                fill="none"
                stroke="#FEF08A"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <main
              ref={mainRef}
              tabIndex={-1}
              className="px-4 sm:px-6 pt-5 pb-24 lg:py-6 max-w-5xl w-full mx-auto space-y-6 outline-none"
            >
          {lobbyError && (
            <div
              role="alert"
              className="rounded-xl ah-alert-error border px-4 py-3 text-sm flex items-center justify-between gap-3"
            >
              <span>{lobbyError}</span>
              <button
                type="button"
                onClick={() => setLobbyError(null)}
                className="text-xs font-semibold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTable && player ? (
            <GameTableView
              table={activeTable}
              player={player}
              activeRound={activeRound}
              tableCreatedNotice={tableCreatedNotice}
              onDismissNotice={() => setTableCreatedNotice(null)}
              onBackToLobby={() => {
                trigger('nav_click');
                setTableCreatedNotice(null);
                setActiveTableId(null);
              }}
              onLeaveTable={handleLeaveTable}
              onRoundUpdate={(nextRound, updatedPlayer) => {
                setActiveRound(nextRound);
                setPlayer(updatedPlayer);
                void refreshLobby(activeTable.id);
              }}
            />
          ) : section === 'interview' ? (
            <InterviewShowdown
              username={player?.username}
              gateBlocked={gateBlocking}
              onBackToLobby={() => handleNavAction('lobby')}
              onRecordChange={(nextRecord) => setInterviewRecord(nextRecord)}
            />
          ) : section === 'feedback' ? (
            <FeedbackLedger onBackToLobby={() => handleNavAction('lobby')} />
          ) : (
            <>
              {/* Hero Chase Banner with Runaway "Join the Fest" CTA */}
              <section className="rounded-2xl ah-card border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="max-w-lg space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span
                      className={
                        era === '2010'
                          ? 'text-blue-700 font-semibold'
                          : era === '2077'
                            ? 'text-cyan-300 font-mono-num'
                            : 'text-blue-300'
                      }
                    >
                      {era === '1999'
                        ? 'Afterhours Home Page · Est. 1999'
                        : era === '2010'
                          ? 'Afterhours Social Club · Web 2.0'
                          : era === '2077'
                            ? '// FLOOR ACCESS · FREE FEST CREDITS'
                            : 'Afterhours · Fest Casino Night'}
                    </span>
                    {era === '1999' && (
                      <span className="font-mono-num text-[11px] text-amber-300">
                        · You are visitor #000042
                      </span>
                    )}
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight ah-text-strong ah-era-title text-balance">
                    Pull up a chair at the campus casino floor.
                  </h1>
                  <p className="text-sm ah-text-muted leading-relaxed">
                    Every new badge starts with 1,000 free chips. Spin up a custom
                    table or join an open room across devices.
                  </p>
                </div>

                <div className="flex flex-col items-start md:items-end gap-1.5">
                  <RunawayJoinButton
                    label="Join the Fest"
                    onActivate={handleJoinFestCta}
                  />
                  {!player && (
                    <span className="text-[11px] ah-text-muted">
                      Or use Sign In above if you already have a badge.
                    </span>
                  )}
                </div>
              </section>

              {/* Four Distinct Game Covers Near the Top */}
              <section aria-labelledby="originals-heading" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="originals-heading"
                    className="font-display text-lg font-bold ah-text-strong ah-era-title"
                  >
                    {era === '2077'
                      ? '// AFTERHOURS ORIGINALS'
                      : 'Afterhours Originals'}
                  </h2>
                  <span className="text-xs ah-text-muted">
                    Click a game to filter open tables
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
                  {GAME_ORDER.map((gid) => {
                    const def = GAME_DEFINITIONS[gid];
                    return (
                      <GameCoverArt
                        key={gid}
                        gameType={gid}
                        title={def.shortTitle}
                        seatedCount={seatedCountByGame[gid]}
                        onEngage={() =>
                          trigger('hover_cover', { subject: def.title })
                        }
                        onSelect={() => {
                          trigger('nav_click');
                          setGameFilter(gid);
                          tablesSectionRef.current?.scrollIntoView({
                            behavior: 'smooth',
                          });
                        }}
                      />
                    );
                  })}
                </div>
              </section>

              {/* Velvet Rope Rival Showdown Entry */}
              <section
                className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  era === '2010'
                    ? 'border-[#D4AF37] bg-gradient-to-r from-[#FFFDF7] to-[#FDF2E9] shadow-sm'
                    : 'border-[#E6C77A]/35 bg-gradient-to-r from-[#3D0D14] to-[#23060A]'
                }`}
              >
                <div className="space-y-1">
                  <div
                    className={`text-xs font-semibold ${
                      era === '2010' ? 'text-[#7A1C28]' : 'text-[#E6C77A]'
                    }`}
                  >
                    Velvet Rope · Across the Street
                  </div>
                  <h2
                    className={`font-display text-base sm:text-lg font-bold ${
                      era === '2010' ? 'text-[#2A080D]' : 'text-[#FFFBEB]'
                    }`}
                  >
                    Pip applied for a gig at Velvet Rope. Coach him past Rue.
                  </h2>
                  <p
                    className={`text-xs ${
                      era === '2010' ? 'text-[#58111A]' : 'text-[#F6E2A6]/80'
                    }`}
                  >
                    Outwit Rue in 10-second rounds to unlock the cosmetic Employee of
                    the Month pin ({interviewRecord.wins}W–{interviewRecord.losses}L).
                  </p>
                </div>
                <LightBeamButton
                  data-testid="enter-interview-cta"
                  onClick={() => handleNavAction('interview')}
                >
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                  <span>Enter Interview Showdown</span>
                </LightBeamButton>
              </section>

              {/* Mobile / Tablet Standings Section when chosen */}
              {section === 'standings' && (
                <section className="lg:hidden">
                  <LeaderboardPanel
                    standings={standings}
                    currentUsername={player?.username}
                  />
                </section>
              )}

              {/* Search & Game Category Filter Bar */}
              <section className="space-y-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ah-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search tables or games"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Search tables, games, or host handles..."
                    className="h-11 w-full rounded-xl ah-input border pl-10 pr-4 text-sm placeholder:opacity-60 focus:border-[#245CE8] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      trigger('nav_click');
                      setGameFilter('all');
                    }}
                    className={`h-10 shrink-0 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      gameFilter === 'all' ? 'ah-btn-primary' : 'ah-btn-secondary'
                    }`}
                  >
                    All Games
                  </button>
                  {GAME_ORDER.map((gid) => (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => {
                        trigger('nav_click');
                        setGameFilter(gid);
                      }}
                      className={`h-10 shrink-0 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        gameFilter === gid ? 'ah-btn-primary' : 'ah-btn-secondary'
                      }`}
                    >
                      {GAME_DEFINITIONS[gid].title}
                    </button>
                  ))}
                </div>
              </section>

              {/* Open Tables Directory */}
              <section
                ref={tablesSectionRef}
                aria-labelledby="open-tables-heading"
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2
                      id="open-tables-heading"
                      className="font-display text-lg font-bold ah-text-strong ah-era-title"
                    >
                      {era === '2077' ? '// OPEN TABLES' : 'Open Tables'}
                    </h2>
                    <p className="text-xs ah-text-muted">
                      Live seat availability · Disconnected seats release after 90s
                    </p>
                  </div>

                  {player ? (
                    <button
                      type="button"
                      onClick={() => {
                        trigger('nav_click');
                        setShowCreateTable(true);
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg ah-btn-secondary px-3.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>New Custom Table</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        trigger('nav_click');
                        setAuthModalMode('register');
                      }}
                      className="h-10 rounded-lg ah-btn-secondary px-3.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Register to Open a Table
                    </button>
                  )}
                </div>

                {loading ? (
                  <div className="rounded-xl ah-card border p-6 text-sm ah-text-muted">
                    Loading tables...
                  </div>
                ) : filteredTables.length === 0 ? (
                  <div className="rounded-xl ah-card border p-6 text-sm ah-text-muted">
                    No open tables match that filter. Clear search or open a new
                    custom table.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredTables.map((table) => {
                      const def = GAME_DEFINITIONS[table.gameType];
                      const isFull = table.occupiedCount >= table.capacity;
                      const isSeatedHere =
                        player !== null &&
                        table.seats.some((s) => s.playerId === player.id);

                      return (
                        <article
                          key={table.id}
                          className="rounded-xl ah-card border p-4 flex flex-col justify-between gap-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="font-display text-base font-bold ah-text-strong truncate">
                                {table.name}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs ah-text-muted">
                                <span className="ah-text-strong font-medium">
                                  {def.title}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num">
                                  Min {table.minStake} chips
                                </span>
                                {!table.isSeeded && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Host {table.createdByUsername}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="font-mono-num text-sm font-bold ah-text-strong">
                                {table.occupiedCount}/{table.capacity}
                              </div>
                              <div className="text-[11px] ah-text-muted">seats</div>
                            </div>
                          </div>

                          <div
                            className="flex items-center justify-between gap-3 pt-2 border-t"
                            style={{ borderColor: 'var(--ah-border)' }}
                          >
                            <div className="flex items-center gap-1.5 text-xs ah-text-muted min-w-0 truncate">
                              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {table.seats.length > 0
                                  ? table.seats.map((s) => s.username).join(', ')
                                  : 'Open seats'}
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={!isSeatedHere && isFull}
                              onClick={() => void handleJoinTable(table.id)}
                              className={`h-10 shrink-0 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                isSeatedHere
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                  : isFull
                                    ? 'ah-btn-secondary opacity-50 cursor-not-allowed'
                                    : 'ah-btn-primary'
                              }`}
                            >
                              {isSeatedHere ? 'Resume' : isFull ? 'Full' : 'Join'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Mobile Live Standings preview */}
              <section className="lg:hidden">
                <LeaderboardPanel
                  standings={standings}
                  currentUsername={player?.username}
                />
              </section>

              {/* Fest Rules & House Notes (Bottom of lobby) */}
              <section
                ref={rulesSectionRef}
                aria-labelledby="rules-heading"
                className="rounded-xl ah-card border p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="rules-heading"
                    className="font-display text-base font-bold ah-text-strong"
                  >
                    Fest Floor Rules
                  </h2>
                  {era === '1999' && (
                    <span className="text-[11px] font-mono-num text-amber-300">
                      Visitor #000042
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                  <div className="rounded-lg ah-inset border p-3.5">
                    <div className="font-semibold ah-text-strong">
                      1,000 Free Fest Chips
                    </div>
                    <p className="mt-1 ah-text-muted">
                      Every new account starts with 1,000 points. No purchases,
                      deposits, withdrawals, or real-money prizes exist anywhere
                      in Afterhours.
                    </p>
                  </div>
                  <div className="rounded-lg ah-inset border p-3.5">
                    <div className="font-semibold ah-text-strong">
                      Fair Server-Side Draws
                    </div>
                    <p className="mt-1 ah-text-muted">
                      Decks, dice rolls, wheel spins, and balances live on the
                      server. Unfinished Blackjack and Hi-Lo rounds resume if you
                      refresh.
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}
            </main>
          </div>
        </div>
      </div>

      {/* Desktop Right-Side Docked Panel: Pip + Live Standings */}
      <aside
        aria-label="Pip and live standings"
        className="hidden lg:flex lg:self-start lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:w-[320px] xl:w-[344px] shrink-0 flex-col gap-4 ah-rail border-l p-4"
      >
        <div className="space-y-4">
          <div
            data-testid="takeover-wrap-desktop-pip"
            className={`ah-takeover-pip ${pipBroken ? 'is-broken' : ''}`}
          >
            <PipMascot
              variant="panel"
              hasEmployeeBadge={interviewRecord.hasEmployeeBadge}
            />
          </div>
          <LeaderboardPanel
            standings={standings}
            currentUsername={player?.username}
          />
        </div>
      </aside>

      {/* Modals */}
      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSwitchMode={(next) => setAuthModalMode(next)}
          onAuthenticated={(authedPlayer, restoredRound) => {
            setPlayer(authedPlayer);
            setActiveRound(restoredRound);
            setAuthModalMode(null);
            if (restoredRound && restoredRound.status === 'active') {
              setActiveTableId(restoredRound.tableId);
            }
            void refreshLobby(restoredRound?.tableId ?? null);
          }}
        />
      )}

      {showCreateTable && (
        <CreateTableModal
          onClose={() => setShowCreateTable(false)}
          onCreated={async (created) => {
            setShowCreateTable(false);
            setTableCreatedNotice(TABLE_ROASTS.successCompliment);
            await handleJoinTable(created.id);
          }}
        />
      )}
      </div>

      {gateBlocking && <BouncerGate onEntered={onBouncerEntered} />}
      <TakeoverStage />
    </>
  );
}

export default function App() {
  const [bouncerPassed, setBouncerPassed] = useState<boolean>(
    () => readBouncerStorage().passed
  );

  return (
    <ErrorBoundary>
      <EraProvider>
        <PipProvider>
          <TakeoverProvider siteEntered={bouncerPassed}>
            <AfterhoursAppShell
              bouncerPassed={bouncerPassed}
              onBouncerEntered={() => setBouncerPassed(true)}
            />
          </TakeoverProvider>
        </PipProvider>
      </EraProvider>
    </ErrorBoundary>
  );
}
