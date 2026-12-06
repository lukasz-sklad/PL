import React, { useState, useEffect, useCallback } from 'react';
import { CRAFT_APPS, CraftApp, INITIAL_COMMITS } from './data/craftData';
import { Navbar, ThemeMode } from './components/Navbar';
import { HeroWorkspace } from './components/HeroWorkspace';
import { AppDirectory } from './components/AppDirectory';
import { ManifestoSection } from './components/ManifestoSection';
import { UrlWizard } from './components/UrlWizard';
import { GithubPulse } from './components/GithubPulse';
import { VisualizationsHub } from './components/VisualizationsHub';
import { ReactTechSection } from './components/ReactTechSection';
import { Footer } from './components/Footer';

// Canonical short slug for each app in the URL (craft.lmk.one/:slug)
export const APP_CANONICAL_SLUGS: Record<string, string> = {
  solidcraft: 'solid',
  cadcraft: 'cad',
  figcraft: 'fig',
  wordcraft: 'word',
  vectorcraft: 'vector',
  photocraft: 'photo',
  gridcraft: 'excel',
  deckcraft: 'deck',
  pdfcraft: 'pdf',
  filmcraft: 'film',
  effectcraft: 'effect',
  soundcraft: 'sound',
  lightcraft: 'light',
  designcraft: 'design',
  craftanything: 'anything',
  tracedraw: 'tracedraw',
};

// Aliases accepted from URL pathname, query parameters, or hash
export const APP_ALIASES: Record<string, string> = {
  // FigCraft
  fig: 'figcraft',
  figma: 'figcraft',
  figcraft: 'figcraft',

  // WordCraft
  word: 'wordcraft',
  doc: 'wordcraft',
  docx: 'wordcraft',
  wordcraft: 'wordcraft',

  // SolidCraft (Modelowanie 3D / STL / STEP)
  solid: 'solidcraft',
  stl: 'solidcraft',
  '3d': 'solidcraft',
  solidcraft: 'solidcraft',

  // CADCraft (Rysunek techniczny 2D/3D CAD / DWG / DXF)
  cad: 'cadcraft',
  cadcraft: 'cadcraft',
  dwg: 'cadcraft',
  dxf: 'cadcraft',
  autocad: 'cadcraft',

  // PhotoCraft
  photo: 'photocraft',
  psd: 'photocraft',
  photoshop: 'photocraft',
  gimp: 'photocraft',
  photocraft: 'photocraft',

  // VectorCraft (Corel / Illustrator)
  vector: 'vectorcraft',
  corel: 'vectorcraft',
  cdr: 'vectorcraft',
  draw: 'vectorcraft',
  illustrator: 'vectorcraft',
  vectorcraft: 'vectorcraft',

  // GridCraft (Excel)
  grid: 'gridcraft',
  excel: 'gridcraft',
  sheet: 'gridcraft',
  xlsx: 'gridcraft',
  gridcraft: 'gridcraft',

  // DeckCraft (PowerPoint)
  deck: 'deckcraft',
  slides: 'deckcraft',
  ppt: 'deckcraft',
  pptx: 'deckcraft',
  powerpoint: 'deckcraft',
  deckcraft: 'deckcraft',

  // PDFCraft
  pdf: 'pdfcraft',
  acrobat: 'pdfcraft',
  pdfcraft: 'pdfcraft',

  // FilmCraft
  film: 'filmcraft',
  video: 'filmcraft',
  premiere: 'filmcraft',
  filmcraft: 'filmcraft',

  // EffectCraft (After Effects / VFX / Motion)
  effect: 'effectcraft',
  effects: 'effectcraft',
  ae: 'effectcraft',
  vfx: 'effectcraft',
  motion: 'effectcraft',
  aftereffects: 'effectcraft',
  effectcraft: 'effectcraft',

  // SoundCraft
  sound: 'soundcraft',
  audio: 'soundcraft',
  music: 'soundcraft',
  soundcraft: 'soundcraft',

  // LightCraft (Lightroom / RAW)
  light: 'lightcraft',
  raw: 'lightcraft',
  lightroom: 'lightcraft',
  lightcraft: 'lightcraft',

  // DesignCraft (InDesign / DTP)
  design: 'designcraft',
  indesign: 'designcraft',
  idml: 'designcraft',
  dtp: 'designcraft',
  designcraft: 'designcraft',

  // Craft Anything (Reverse engineering / Analiza binariów)
  anything: 'craftanything',
  'craft-anything': 'craftanything',
  craftanything: 'craftanything',
  elf: 'craftanything',
  disasm: 'craftanything',
  re: 'craftanything',

  // TraceDraw
  tracedraw: 'tracedraw',
  trace: 'tracedraw',
  tdraw: 'tracedraw',
};

export function resolveAppFromLocation(): CraftApp | undefined {
  if (typeof window === 'undefined') return undefined;

  // 1. Pathname extraction (e.g. /fig, /word, /craft/fig, /pl/solid)
  const segments = window.location.pathname
    .toLowerCase()
    .split('/')
    .filter(Boolean);

  let candidatePath = segments[0] || '';
  if ((candidatePath === 'craft' || candidatePath === 'pl') && segments[1]) {
    candidatePath = segments[1];
  }

  // 2. Query param: ?app=xxx or standalone flag ?fig / ?word
  const searchParams = new URLSearchParams(window.location.search);
  const appParam = searchParams.get('app')?.toLowerCase();
  let queryFlag: string | undefined;
  for (const key of searchParams.keys()) {
    const val = searchParams.get(key);
    if (!val || val === '') {
      if (APP_ALIASES[key.toLowerCase()]) {
        queryFlag = key.toLowerCase();
        break;
      }
    }
  }

  // 3. Hash: #fig, #word, etc.
  const hash = window.location.hash.replace(/^#/, '').toLowerCase().trim();

  const candidates = [candidatePath, appParam, queryFlag, hash].filter(Boolean) as string[];

  for (const c of candidates) {
    const targetId = APP_ALIASES[c];
    if (targetId) {
      const match = CRAFT_APPS.find((a) => a.id === targetId);
      if (match) return match;
    }
  }

  return undefined;
}

export function getDefaultAppByLatestCommit(): CraftApp {
  // Sort initial commits by date descending to ensure the most recent non-experimental Polish build is first
  const sorted = [...INITIAL_COMMITS].sort((a, b) => (b.date > a.date ? 1 : -1));
  for (const commit of sorted) {
    if (!commit.isPolishBuild) continue;
    const match = CRAFT_APPS.find(
      (a) =>
        a.name.toLowerCase() === commit.appName.toLowerCase() ||
        a.id.toLowerCase() === commit.appName.toLowerCase()
    );
    if (match && !match.experimental) return match;
  }
  return CRAFT_APPS.find((a) => a.id === 'vectorcraft') || CRAFT_APPS[0];
}

export function App() {
  const [userSelectedApp, setUserSelectedApp] = useState<boolean>(() => Boolean(resolveAppFromLocation()));
  const [activeApp, setActiveApp] = useState<CraftApp>(() => {
    const fromUrl = resolveAppFromLocation();
    if (fromUrl) return fromUrl;
    return getDefaultAppByLatestCommit();
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const q = (new URLSearchParams(window.location.search).get('theme') || '').toLowerCase();
      if (q === 'light' || q === 'jasny') return 'light';
      if (q === 'sepia') return 'sepia';
      if (q === 'dark' || q === 'ciemny') return 'dark';
      const saved = localStorage.getItem('pl_craft_theme_v3');
      if (saved === 'light' || saved === 'sepia' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
    return 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const bg = theme === 'light' ? '#f4f6f9' : theme === 'sepia' ? '#f3ead8' : '#151617';
    document.documentElement.style.backgroundColor = bg;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bg);
  }, [theme]);

  const handleSelectTheme = useCallback((nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    try {
      localStorage.setItem('pl_craft_theme_v3', nextTheme);
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('theme')) {
        url.searchParams.set('theme', nextTheme);
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // Ignore history API errors in restricted contexts
    }
  }, []);

  // Synchronize browser history (popstate / back & forward buttons)
  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveAppFromLocation();
      if (resolved) {
        setActiveApp(resolved);
      } else {
        setActiveApp(getDefaultAppByLatestCommit());
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSelectApp = useCallback((app: CraftApp) => {
    setUserSelectedApp(true);
    setActiveApp(app);
    const slug = APP_CANONICAL_SLUGS[app.id] || app.id;
    const currentSegments = window.location.pathname.toLowerCase().split('/').filter(Boolean);
    const currentPathSlug =
      currentSegments[0] === 'craft' || currentSegments[0] === 'pl'
        ? currentSegments[1]
        : currentSegments[0];

    if (currentPathSlug !== slug) {
      const prefix =
        currentSegments[0] === 'craft' || currentSegments[0] === 'pl'
          ? `/${currentSegments[0]}`
          : '';
      const newUrl = `${prefix}/${slug}${window.location.search}${window.location.hash}`;
      window.history.pushState({ appId: app.id }, '', newUrl);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#151617] text-[#F5F5F7]">
      <Navbar
        activeApp={activeApp}
        onSelectApp={handleSelectApp}
        theme={theme}
        onSelectTheme={handleSelectTheme}
      />
      <main>
        <HeroWorkspace
          activeApp={activeApp}
          onSelectApp={handleSelectApp}
          theme={theme}
        />
        <AppDirectory onSelectApp={handleSelectApp} />
        <ManifestoSection />
        <UrlWizard />
        <GithubPulse
          activeAppName={activeApp.name}
          onLatestAppDetected={(appName) => {
            if (!userSelectedApp && !resolveAppFromLocation()) {
              const match = CRAFT_APPS.find(
                (a) =>
                  a.name.toLowerCase() === appName.toLowerCase() ||
                  a.id.toLowerCase() === appName.toLowerCase()
              );
              if (match && !match.experimental && match.id !== activeApp.id) {
                setActiveApp(match);
              }
            }
          }}
        />
        <VisualizationsHub />
        <ReactTechSection />
      </main>
      <Footer />
    </div>
  );
}

export default App;
