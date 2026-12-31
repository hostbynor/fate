'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { SystemKey } from '../engines/types.ts';

export interface LiveReadingContext {
  system: SystemKey;
  labelVi: string;
  labelEn: string;
  school: string;
  deterministicSignature: string;
  chartSummary: string;
  entities: string[];
  suggestedQuestionsVi: string[];
  suggestedQuestionsEn: string[];
  updatedAt: number;
}

export type LiveReadingContextInput = Omit<LiveReadingContext, 'updatedAt'>;

interface AssistantContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleOpen: () => void;
  panelWidth: number;
  setPanelWidth: (width: number) => void;
  activeSystem: SystemKey | null;
  contextsBySystem: Partial<Record<SystemKey, LiveReadingContext>>;
  attachedSystems: SystemKey[];
  toggleAttachedSystem: (system: SystemKey) => void;
  registerContext: (ctx: LiveReadingContextInput) => void;
  askAssistant: (prompt?: string, system?: SystemKey) => void;
  pendingPrompt: string | null;
  clearPendingPrompt: () => void;
}

const OPEN_STORAGE_KEY = 'minhkinh_assistant_open_v1';
const WIDTH_STORAGE_KEY = 'minhkinh_assistant_width_v1';
const MIN_WIDTH = 340;
const MAX_WIDTH = 600;
const DEFAULT_WIDTH = 420;

const AssistantContext = createContext<AssistantContextValue | null>(null);

function clampWidth(w: number): number {
  return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(w)));
}

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpenState] = useState(false);
  const [panelWidth, setPanelWidthState] = useState(DEFAULT_WIDTH);
  const [activeSystem, setActiveSystem] = useState<SystemKey | null>(null);
  const [contextsBySystem, setContextsBySystem] = useState<
    Partial<Record<SystemKey, LiveReadingContext>>
  >({});
  const [attachedSystems, setAttachedSystems] = useState<SystemKey[]>([]);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const signaturesRef = useRef<Partial<Record<SystemKey, string>>>({});

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const savedOpen = window.localStorage.getItem(OPEN_STORAGE_KEY);
        if (savedOpen === '1') setIsOpenState(true);
        const savedWidth = Number(window.localStorage.getItem(WIDTH_STORAGE_KEY));
        if (Number.isFinite(savedWidth) && savedWidth >= MIN_WIDTH) {
          setPanelWidthState(clampWidth(savedWidth));
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const setIsOpen = useCallback((open: boolean) => {
    setIsOpenState(open);
    try {
      window.localStorage.setItem(OPEN_STORAGE_KEY, open ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleOpen = useCallback(() => {
    setIsOpenState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(OPEN_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const setPanelWidth = useCallback((width: number) => {
    const clamped = clampWidth(width);
    setPanelWidthState(clamped);
    try {
      window.localStorage.setItem(WIDTH_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Global Ctrl/Cmd + I shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        toggleOpen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleOpen]);

  const registerContext = useCallback((ctx: LiveReadingContextInput) => {
    const fingerprint = `${ctx.deterministicSignature}||${ctx.school}||${ctx.labelVi}||${ctx.chartSummary.length}||${ctx.entities.join(',')}`;
    setActiveSystem((prev) => (prev === ctx.system ? prev : ctx.system));
    setAttachedSystems((prev) => (prev.includes(ctx.system) ? prev : [...prev, ctx.system]));

    if (signaturesRef.current[ctx.system] === fingerprint) {
      return;
    }
    signaturesRef.current[ctx.system] = fingerprint;

    setContextsBySystem((prev) => ({
      ...prev,
      [ctx.system]: {
        ...ctx,
        updatedAt: Date.now(),
      },
    }));
  }, []);

  const toggleAttachedSystem = useCallback((system: SystemKey) => {
    setAttachedSystems((prev) => {
      if (prev.includes(system)) {
        return prev.filter((s) => s !== system);
      }
      return [...prev, system];
    });
  }, []);

  const askAssistant = useCallback(
    (prompt?: string, system?: SystemKey) => {
      if (system) {
        setActiveSystem(system);
        setAttachedSystems((prev) => (prev.includes(system) ? prev : [...prev, system]));
      }
      if (prompt && prompt.trim()) {
        setPendingPrompt(prompt.trim());
      }
      setIsOpen(true);
    },
    [setIsOpen],
  );

  const clearPendingPrompt = useCallback(() => {
    setPendingPrompt(null);
  }, []);

  const value = useMemo<AssistantContextValue>(
    () => ({
      isOpen,
      setIsOpen,
      toggleOpen,
      panelWidth,
      setPanelWidth,
      activeSystem,
      contextsBySystem,
      attachedSystems,
      toggleAttachedSystem,
      registerContext,
      askAssistant,
      pendingPrompt,
      clearPendingPrompt,
    }),
    [
      isOpen,
      setIsOpen,
      toggleOpen,
      panelWidth,
      setPanelWidth,
      activeSystem,
      contextsBySystem,
      attachedSystems,
      toggleAttachedSystem,
      registerContext,
      askAssistant,
      pendingPrompt,
      clearPendingPrompt,
    ],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistant(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error('useAssistant must be used within AssistantProvider');
  }
  return ctx;
}

export function useRegisterReadingContext(ctx: LiveReadingContextInput | null) {
  const { registerContext } = useAssistant();
  const key = ctx
    ? `${ctx.system}|${ctx.deterministicSignature}|${ctx.school}|${ctx.labelVi}|${ctx.chartSummary.length}|${ctx.entities.join(',')}`
    : '';

  useEffect(() => {
    if (!ctx) return;
    registerContext(ctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, registerContext]);
}
