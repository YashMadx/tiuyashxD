/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Settings, Bookmark, BookmarkCheck, List, ChevronLeft, ChevronRight, 
  BookOpen, Search, X, Calendar, Share2, Info, Moon, Sun, HelpCircle, Volume2, VolumeX
} from 'lucide-react';
import { EpubBook, Bookmark as BookmarkType, ReaderSettings, EpubTocItem, ReadingProgress } from '../types';
import { processChapterHtml } from '../utils/epubParser';
import StylePanel from './StylePanel';

interface ReaderProps {
  book: EpubBook;
  progress: ReadingProgress | undefined;
  bookmarks: BookmarkType[];
  settings: ReaderSettings;
  onUpdateSettings: (settings: Partial<ReaderSettings>) => void;
  onUpdateProgress: (chapterIndex: number, scrollPos: number) => void;
  onAddBookmark: (chapterIndex: number, scrollPos: number, textSnippet: string) => void;
  onDeleteBookmark: (id: string) => void;
  onBackToLibrary: () => void;
}

export default function Reader({
  book,
  progress,
  bookmarks,
  settings,
  onUpdateSettings,
  onUpdateProgress,
  onAddBookmark,
  onDeleteBookmark,
  onBackToLibrary,
}: ReaderProps) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [direction, setDirection] = useState<number>(1);
  const [renderedHtml, setRenderedHtml] = useState('');
  const [isStyleOpen, setIsStyleOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'toc' | 'bookmarks'>('toc');

  // Web Audio procedural page-turn rustle sound
  const playPageTurnSound = () => {
    if (settings.soundEnabled === false) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const bufferSize = ctx.sampleRate * 0.45; // 0.45s length
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = buffer;
      
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 4.0;
      
      const gainNode = ctx.createGain();
      
      noiseSource.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      const now = ctx.currentTime;
      
      // Volume envelope: quick sweep up, then fade
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.06, now + 0.08); // quiet, subtle sound
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      
      // Clean frequency sweep mimicking paper movement
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(350, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.4);
      
      noiseSource.start(now);
      noiseSource.stop(now + 0.45);
    } catch (err) {
      console.warn('Web Audio page turn sound error:', err);
    }
  };

  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [pendingStartOnLastPage, setPendingStartOnLastPage] = useState(false);

  const changeChapter = (newIndex: number, startOnLastPage: boolean = false) => {
    if (newIndex === chapterIndex) return;
    const dir = newIndex > chapterIndex ? 1 : -1;
    setDirection(dir);
    setChapterIndex(newIndex);
    setPendingStartOnLastPage(startOnLastPage);
    playPageTurnSound();
  };
  
  const containerRef = useRef<HTMLDivElement>(null);
  const lastInitializedBookIdRef = useRef<string | null>(null);
  const lastSaveTimeRef = useRef<number>(0);
  const lastSavedProgressRef = useRef<{ chapterIndex: number; scrollPercent: number }>({ chapterIndex: -1, scrollPercent: -1 });

  // Initialize chapter from progress (safely once per book load)
  useEffect(() => {
    if (lastInitializedBookIdRef.current !== book.id) {
      lastInitializedBookIdRef.current = book.id;
      if (progress && progress.bookId === book.id) {
        setChapterIndex(progress.currentChapterIndex);
        lastSavedProgressRef.current = { 
          chapterIndex: progress.currentChapterIndex, 
          scrollPercent: progress.scrollPosition 
        };
      } else {
        setChapterIndex(0);
        lastSavedProgressRef.current = { chapterIndex: 0, scrollPercent: 0 };
      }
    }
  }, [book.id, progress]);

  // Process the chapter's XHTML
  useEffect(() => {
    let active = true;
    const loadChapter = async () => {
      if (book.chapters.length === 0) return;
      setIsLoading(true);
      try {
        const chapter = book.chapters[chapterIndex];
        const processed = await processChapterHtml(chapter.content, chapter.href, book.rawZip);
        if (active) {
          setRenderedHtml(processed);
          setIsLoading(false);
        }
      } catch (e) {
        console.error('Error processing chapter:', e);
        if (active) setIsLoading(false);
      }
    };
    loadChapter();
    return () => {
      active = false;
    };
  }, [book, chapterIndex]);

  // Measure total pages when chapter content or settings change
  useEffect(() => {
    if (isLoading || !renderedHtml) return;
    
    const timer = setTimeout(() => {
      if (containerRef.current) {
        const el = containerRef.current;
        if (settings.twoColumn) {
          const width = el.clientWidth || 1;
          const scrollWidth = el.scrollWidth || width;
          const total = Math.max(1, Math.ceil(scrollWidth / width));
          setTotalPages(total);
          
          if (progress && progress.bookId === book.id && progress.currentChapterIndex === chapterIndex && lastSavedProgressRef.current.chapterIndex === -1) {
            const restoredPage = Math.min(total - 1, Math.max(0, Math.floor(progress.scrollPosition * total)));
            setCurrentPage(restoredPage);
            lastSavedProgressRef.current = { chapterIndex, scrollPercent: progress.scrollPosition };
          } else if (pendingStartOnLastPage) {
            setCurrentPage(total - 1);
            setPendingStartOnLastPage(false);
          } else {
            setCurrentPage(0);
          }
        } else {
          // Single-column scroll mode: restored progress setting
          if (progress && progress.bookId === book.id && progress.currentChapterIndex === chapterIndex && lastSavedProgressRef.current.chapterIndex === -1) {
            const totalHeight = el.scrollHeight - el.clientHeight;
            el.scrollTop = progress.scrollPosition * totalHeight;
            lastSavedProgressRef.current = { chapterIndex, scrollPercent: progress.scrollPosition };
          } else if (pendingStartOnLastPage) {
            el.scrollTop = el.scrollHeight;
            setPendingStartOnLastPage(false);
          } else {
            el.scrollTop = 0;
          }
        }
      }
    }, 150); // reliable paint delay
    
    return () => clearTimeout(timer);
  }, [renderedHtml, settings.fontSize, settings.fontFamily, settings.twoColumn, settings.marginWidth, isLoading]);

  // Window resize effect to keep horizontal math correct
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && settings.twoColumn) {
        const el = containerRef.current;
        const width = el.clientWidth || 1;
        const scrollWidth = el.scrollWidth || width;
        const total = Math.max(1, Math.ceil(scrollWidth / width));
        setTotalPages(total);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [settings.twoColumn]);

  // Intercept clicks on internal links in the rendered chapter HTML
  const handleHtmlClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const internalLink = target.closest('.epub-internal-link');
    const anchorLink = target.closest('.epub-anchor-link');

    if (internalLink) {
      e.preventDefault();
      const resolvedHref = internalLink.getAttribute('data-epub-href');
      if (resolvedHref) {
        const index = book.chapters.findIndex(ch => {
          const [cleanHref] = resolvedHref.split('#');
          return ch.href.toLowerCase() === cleanHref.toLowerCase();
        });
        if (index !== -1) {
          changeChapter(index);
        }
      }
    } else if (anchorLink) {
      e.preventDefault();
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage === currentPage) return;
    setCurrentPage(newPage);
    playPageTurnSound();
    
    const scrollPercent = newPage / (totalPages || 1);
    onUpdateProgress(chapterIndex, scrollPercent);
    lastSavedProgressRef.current = { chapterIndex, scrollPercent };
    lastSaveTimeRef.current = Date.now();
  };

  // Tracking scroll position for progress saving with throttling to prevent render loops
  const handleScroll = () => {
    if (isLoading || !containerRef.current || settings.twoColumn) return;
    const target = containerRef.current;
    const totalHeight = target.scrollHeight - target.clientHeight;
    const scrollPercent = totalHeight > 0 ? target.scrollTop / totalHeight : 0;
    
    const now = Date.now();
    const lastSaved = lastSavedProgressRef.current;
    const timeDiff = now - lastSaveTimeRef.current;
    
    const hasSignificantChange = 
      chapterIndex !== lastSaved.chapterIndex || 
      Math.abs(scrollPercent - lastSaved.scrollPercent) > 0.01;
      
    if (hasSignificantChange && (timeDiff > 500 || chapterIndex !== lastSaved.chapterIndex)) {
      onUpdateProgress(chapterIndex, scrollPercent);
      lastSaveTimeRef.current = now;
      lastSavedProgressRef.current = { chapterIndex, scrollPercent };
    }
  };

  // Navigating chapters and pages horizontally
  const handlePrevPage = () => {
    if (settings.twoColumn && currentPage > 0) {
      setDirection(-1);
      handlePageChange(currentPage - 1);
    } else if (chapterIndex > 0) {
      setDirection(-1);
      changeChapter(chapterIndex - 1, settings.twoColumn);
    }
  };

  const handleNextPage = () => {
    if (settings.twoColumn && currentPage < totalPages - 1) {
      setDirection(1);
      handlePageChange(currentPage + 1);
    } else if (chapterIndex < book.chapters.length - 1) {
      setDirection(1);
      changeChapter(chapterIndex + 1, false);
    }
  };

  const handlePrevChapter = () => {
    if (chapterIndex > 0) {
      changeChapter(chapterIndex - 1, false);
    }
  };

  const handleNextChapter = () => {
    if (chapterIndex < book.chapters.length - 1) {
      changeChapter(chapterIndex + 1, false);
    }
  };

  // Bookmark active state detection
  const isBookmarked = () => {
    return bookmarks.some(b => b.bookId === book.id && b.chapterIndex === chapterIndex);
  };

  const toggleBookmark = () => {
    if (isBookmarked()) {
      const existing = bookmarks.find(b => b.bookId === book.id && b.chapterIndex === chapterIndex);
      if (existing) {
        onDeleteBookmark(existing.id);
      }
    } else {
      // Find a clean text snippet from containerRef
      let snippet = book.chapters[chapterIndex].title;
      if (containerRef.current) {
        const text = containerRef.current.textContent || '';
        const words = text.split(/\s+/).slice(0, 18).join(' ');
        if (words.trim()) {
          snippet = words + '...';
        }
      }
      const target = containerRef.current;
      const totalHeight = target ? target.scrollHeight - target.clientHeight : 0;
      const scrollPercent = target && totalHeight > 0 ? target.scrollTop / totalHeight : 0;
      onAddBookmark(chapterIndex, scrollPercent, snippet);
    }
  };

  // Theme settings mapping
  const themeClasses = {
    light: 'bg-[#FDFBF7] text-[#3E3A36] border-[#E8E2D9]',
    sepia: 'bg-[#F5EFEB] text-[#4F3A2C] border-[#E1D5CB]',
    mint: 'bg-[#EFF2EC] text-[#3C4336] border-[#D9E1D2]',
    dark: 'bg-[#25221F] text-[#E6DFD5] border-[#3B3530]',
  };

  const menuBgClasses = {
    light: 'bg-[#F5F2ED] text-[#3E3A36] border-[#E8E2D9]',
    sepia: 'bg-[#E1D5CB] text-[#4F3A2C] border-[#D9E1D2]',
    mint: 'bg-[#D9E1D2] text-[#3C4336] border-[#CBD2C7]',
    dark: 'bg-[#1F1C18] text-[#E6DFD5] border-[#3B3530]',
  };

  const workAreaBg = {
    light: 'bg-[#F5F2ED]',
    sepia: 'bg-[#E1D5CB]',
    mint: 'bg-[#D9E1D2]',
    dark: 'bg-[#1E1B18]',
  };

  const pageBgOnly = {
    light: 'bg-[#FDFBF7]',
    sepia: 'bg-[#F5EFEB]',
    mint: 'bg-[#EFF2EC]',
    dark: 'bg-[#25221F]',
  };

  const borderOnly = {
    light: 'border-[#E8E2D9]',
    sepia: 'border-[#E1D5CB]',
    mint: 'border-[#D9E1D2]',
    dark: 'border-[#3B3530]',
  };

  const controlBg = {
    light: 'bg-[#FDFBF7]/90 border-[#E8E2D9] text-[#3E3A36]',
    sepia: 'bg-[#F5EFEB]/90 border-[#E1D5CB] text-[#4F3A2C]',
    mint: 'bg-[#EFF2EC]/90 border-[#D9E1D2] text-[#3C4336]',
    dark: 'bg-[#25221F]/90 border-[#3B3530] text-[#E6DFD5]',
  };

  const buttonActiveBg = {
    light: 'bg-white hover:bg-[#F5F2ED] text-[#8C7A6B] border-[#E8E2D9]',
    sepia: 'bg-[#F5EFEB] hover:bg-[#E1D5CB] text-[#8C7A6B] border-[#E1D5CB]',
    mint: 'bg-[#EFF2EC] hover:bg-[#D9E1D2] text-[#8C7A6B] border-[#D9E1D2]',
    dark: 'bg-[#25221F] hover:bg-[#1E1B18] text-[#E1D5CB] border-[#3B3530]',
  };

  const fontClasses = {
    serif: 'font-serif',
    sans: 'font-sans',
    dyslexic: 'rounded-font',
    mono: 'font-mono',
  };

  const marginClasses = {
    narrow: 'max-w-5xl px-4 md:px-8',
    normal: 'max-w-3xl px-6 md:px-12',
    wide: 'max-w-2xl px-8 md:px-20',
  };

  const activeTheme = settings.theme;

  // Custom styling for font sizing and column separation
  const contentStyle: React.CSSProperties = settings.twoColumn ? {
    fontSize: `${settings.fontSize}px`,
    lineHeight: settings.lineHeight === 'snug' ? 1.5 : settings.lineHeight === 'relaxed' ? 2.1 : 1.8,
    columnCount: 2,
    columnGap: '4.5rem',
    columnFill: 'auto',
    height: '100%',
    width: '100%',
  } : {
    fontSize: `${settings.fontSize}px`,
    lineHeight: settings.lineHeight === 'snug' ? 1.5 : settings.lineHeight === 'relaxed' ? 2.1 : 1.8,
  };

  // Configure page animation variants based on the selected pageTurnStyle
  const pageVariants = {
    enter: (dir: number) => {
      const style = settings.pageTurnStyle || 'peel';
      if (style === 'peel') {
        return {
          x: dir > 0 ? '100%' : '-100%',
          rotateY: dir > 0 ? 80 : -80,
          rotateZ: dir > 0 ? -12 : 12,
          skewY: dir > 0 ? -10 : 10,
          opacity: 0,
          scale: 0.96,
          transformOrigin: dir > 0 ? 'right bottom' : 'left bottom',
        };
      }
      if (style === 'slide') {
        return {
          x: dir > 0 ? '100%' : '-100%',
          opacity: 0,
        };
      }
      if (style === 'fade') {
        return {
          opacity: 0,
        };
      }
      // Default: flip3d
      return {
        x: dir > 0 ? '30%' : '-30%',
        rotateY: dir > 0 ? 45 : -45,
        opacity: 0,
        scale: 0.98,
        transformOrigin: dir > 0 ? 'right center' : 'left center',
      };
    },
    center: {
      x: 0,
      rotateY: 0,
      rotateZ: 0,
      skewY: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: 'spring', stiffness: 180, damping: 22 },
        rotateY: { type: 'spring', stiffness: 140, damping: 18 },
        rotateZ: { type: 'spring', stiffness: 140, damping: 18 },
        skewY: { type: 'spring', stiffness: 140, damping: 18 },
        scale: { duration: 0.3 },
        opacity: { duration: 0.2 },
      },
    },
    exit: (dir: number) => {
      const style = settings.pageTurnStyle || 'peel';
      if (style === 'peel') {
        return {
          x: dir > 0 ? '-100%' : '100%',
          rotateY: dir > 0 ? -85 : 85,
          rotateZ: dir > 0 ? 12 : -12,
          skewY: dir > 0 ? 10 : -10,
          opacity: 0,
          scale: 0.96,
          transformOrigin: dir > 0 ? 'left bottom' : 'right bottom',
          transition: {
            x: { type: 'spring', stiffness: 180, damping: 22 },
            rotateY: { type: 'spring', stiffness: 140, damping: 18 },
            rotateZ: { type: 'spring', stiffness: 140, damping: 18 },
            skewY: { type: 'spring', stiffness: 140, damping: 18 },
            scale: { duration: 0.3 },
            opacity: { duration: 0.2 },
          },
        };
      }
      if (style === 'slide') {
        return {
          x: dir > 0 ? '-100%' : '100%',
          opacity: 0,
          transition: {
            x: { type: 'spring', stiffness: 220, damping: 28 },
            opacity: { duration: 0.2 },
          },
        };
      }
      if (style === 'fade') {
        return {
          opacity: 0,
          transition: { duration: 0.2 },
        };
      }
      // Default: flip3d
      return {
        x: dir > 0 ? '-30%' : '30%',
        rotateY: dir > 0 ? -45 : 45,
        opacity: 0,
        scale: 0.98,
        transformOrigin: dir > 0 ? 'left center' : 'right center',
        transition: {
          x: { type: 'spring', stiffness: 220, damping: 28 },
          rotateY: { type: 'spring', stiffness: 180, damping: 24 },
          scale: { duration: 0.3 },
          opacity: { duration: 0.2 },
        },
      };
    },
  };

  return (
    <div className={`flex h-screen flex-col overflow-hidden transition-colors duration-200 ${themeClasses[activeTheme]}`}>
      
      {/* 1. Header Toolbar */}
      <header className="flex h-14 items-center justify-between border-b px-4 backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <button
            id="back-to-library-btn"
            onClick={onBackToLibrary}
            className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            title="Back to library"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          
          <div className="hidden sm:block">
            <h1 className="max-w-[200px] md:max-w-md truncate font-sans text-sm font-bold">
              {book.title}
            </h1>
            <p className="text-[10px] opacity-75 truncate">
              {book.author} &bull; Chapter {chapterIndex + 1} of {book.chapters.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick sound toggler */}
          <button
            id="toggle-sound-quick"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer ${settings.soundEnabled ? 'text-[#8C7A6B]' : 'opacity-50'}`}
            title={settings.soundEnabled ? "Mute page-turn sound" : "Unmute page-turn sound"}
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {/* Quick theme toggler */}
          <button
            id="toggle-dark-mode-quick"
            onClick={() => onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            title="Toggle theme mode"
          >
            {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            id="toggle-sidebar-btn"
            onClick={() => { setIsSidebarOpen(!isSidebarOpen); setActiveTab('toc'); }}
            className={`rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer ${isSidebarOpen ? 'bg-black/5 dark:bg-white/5 text-[#8C7A6B]' : ''}`}
            title="Table of Contents & Bookmarks"
          >
            <List className="h-4 w-4" />
          </button>

          <button
            id="toggle-bookmark-btn"
            onClick={toggleBookmark}
            className={`rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer ${isBookmarked() ? 'text-[#8C7A6B]' : ''}`}
            title="Bookmark active section"
          >
            {isBookmarked() ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />}
          </button>

          <button
            id="open-style-panel-btn"
            onClick={() => setIsStyleOpen(true)}
            className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            title="Formatting & styles"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* 2. Main Reader Work Area */}
      <div className="relative flex flex-1 overflow-hidden">
        
        {/* Table of Contents & Bookmarks Sidebar */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.aside
              id="reader-toc-sidebar"
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'tween', duration: 0.2 }}
              className={`absolute top-0 bottom-0 left-0 z-30 flex w-[260px] flex-col border-r shadow-lg ${menuBgClasses[activeTheme]}`}
            >
              <div className="flex h-12 items-center justify-between border-b px-4">
                <div className="flex rounded-md bg-black/5 dark:bg-white/5 p-0.5">
                  <button
                    id="sidebar-toc-tab"
                    onClick={() => setActiveTab('toc')}
                    className={`rounded-sm px-3 py-1 text-xs font-semibold cursor-pointer ${activeTab === 'toc' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'opacity-70'}`}
                  >
                    Contents
                  </button>
                  <button
                    id="sidebar-bookmarks-tab"
                    onClick={() => setActiveTab('bookmarks')}
                    className={`rounded-sm px-3 py-1 text-xs font-semibold cursor-pointer ${activeTab === 'bookmarks' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'opacity-70'}`}
                  >
                    Bookmarks
                  </button>
                </div>
                <button
                  id="close-sidebar-btn"
                  onClick={() => setIsSidebarOpen(false)}
                  className="rounded-full p-1 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Sidebar Content Scrollpane */}
              <div className="flex-1 overflow-y-auto p-3">
                {activeTab === 'toc' ? (
                  <ul className="space-y-0.5">
                    {book.toc.map((item, index) => (
                      <li key={index}>
                        <button
                          id={`toc-item-${index}`}
                          onClick={() => {
                            changeChapter(item.chapterIndex);
                            setIsSidebarOpen(false);
                          }}
                          className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors ${
                            chapterIndex === item.chapterIndex
                              ? 'bg-[#8C7A6B]/15 text-[#8C7A6B] font-bold'
                              : 'hover:bg-black/5 dark:hover:bg-white/5'
                          }`}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="space-y-3">
                    {bookmarks.filter(b => b.bookId === book.id).length === 0 ? (
                      <div className="py-8 text-center text-xs opacity-50">
                        No bookmarks in this book.
                      </div>
                    ) : (
                      bookmarks
                        .filter(b => b.bookId === book.id)
                        .map((b) => (
                          <div
                            id={`bookmark-item-${b.id}`}
                            key={b.id}
                            className="rounded-xl border border-black/10 dark:border-white/10 p-3 hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                id={`bookmark-jump-btn-${b.id}`}
                                onClick={() => {
                                changeChapter(b.chapterIndex);
                                // Restore scroll pos
                                setTimeout(() => {
                                    if (containerRef.current) {
                                      const totalHeight = containerRef.current.scrollHeight - containerRef.current.clientHeight;
                                      containerRef.current.scrollTop = b.scrollPosition * totalHeight;
                                    }
                                  }, 100);
                                  setIsSidebarOpen(false);
                                }}
                                className="text-left cursor-pointer"
                              >
                                <span className="block text-[11px] font-bold text-[#8C7A6B] hover:underline">
                                  {book.chapters[b.chapterIndex].title}
                                </span>
                                <span className="mt-1 block text-[10px] italic opacity-85 leading-relaxed line-clamp-2">
                                  "{b.textSnippet}"
                                </span>
                              </button>
                              <button
                                id={`delete-bookmark-btn-${b.id}`}
                                onClick={() => onDeleteBookmark(b.id)}
                                className="text-rose-500 hover:text-rose-600 p-0.5 cursor-pointer"
                                title="Remove bookmark"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Text Area viewport */}
        <div className="flex flex-1 flex-col overflow-hidden relative">
          {isLoading ? (
            <div className={`flex flex-1 flex-col items-center justify-center gap-3 ${themeClasses[activeTheme]}`}>
              <BookOpen className="h-8 w-8 animate-pulse text-[#8C7A6B]" />
              <span className="text-sm opacity-60">Preparing reader view...</span>
            </div>
          ) : (
            <div 
              className={`flex-1 flex flex-col overflow-hidden relative transition-colors duration-200 ${
                settings.twoColumn 
                  ? `${workAreaBg[activeTheme]} p-3 md:p-6 lg:p-8` 
                  : themeClasses[activeTheme]
              }`} 
              style={{ perspective: '1500px' }}
            >
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={`${chapterIndex}-${currentPage}`}
                  custom={direction}
                  variants={pageVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.3}
                  onDragEnd={(e, info) => {
                    if (info.offset.x < -60) {
                      handleNextPage();
                    } else if (info.offset.x > 60) {
                      handlePrevPage();
                    }
                  }}
                  style={{ backfaceVisibility: 'hidden', transformStyle: 'preserve-3d' }}
                  className={`flex-1 flex flex-col overflow-hidden relative select-none ${
                    settings.twoColumn 
                      ? `${themeClasses[activeTheme]} rounded-2xl border shadow-xl shadow-[#8C7A6B]/8 dark:shadow-black/45` 
                      : ''
                  }`}
                >
                  {/* Real Book Headers and Footers */}
                  {settings.twoColumn && (
                    <>
                      {/* Top Headers */}
                      <div className="absolute top-4 left-10 right-10 flex justify-between pointer-events-none select-none text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C7A6B]/70 dark:text-[#E1D5CB]/50">
                        <span className="truncate max-w-[40%] font-sans">{book.title}</span>
                        <span className="truncate max-w-[40%] font-sans text-right">{book.chapters[chapterIndex]?.title}</span>
                      </div>

                      {/* Bottom Page Numbers */}
                      <div className="absolute bottom-4 left-10 right-10 flex justify-between pointer-events-none select-none text-[11px] font-bold text-[#8C7A6B]/80 dark:text-[#E1D5CB]/60">
                        <span className="font-mono">{currentPage * 2 + 1}</span>
                        <span className="font-mono">{currentPage * 2 + 2}</span>
                      </div>
                    </>
                  )}

                  {/* Physical Book Crease Spine (visible on larger screens to make it feel like a real open book) */}
                  {settings.twoColumn && (
                    <>
                      {/* Subtle central spine shadow lines */}
                      <div className="absolute inset-y-0 left-1/2 w-[32px] -translate-x-1/2 pointer-events-none z-10 bg-gradient-to-r from-transparent via-[#3E3A36]/6 to-transparent dark:via-black/25" />
                      <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 pointer-events-none z-10 bg-[#3E3A36]/10 dark:bg-black/30" />
                      
                      {/* Left page fold shadow gradient */}
                      <div className="absolute inset-y-0 right-1/2 w-12 bg-gradient-to-l from-[#3E3A36]/4 to-transparent dark:from-black/15 pointer-events-none z-10" />
                      {/* Right page fold shadow gradient */}
                      <div className="absolute inset-y-0 left-1/2 w-12 bg-gradient-to-r from-[#3E3A36]/4 to-transparent dark:from-black/15 pointer-events-none z-10" />
                    </>
                  )}

                  {/* Left/Right Paper Edge Pile Shadows (gives a "book stack" visual depth on sides) */}
                  <div className="absolute top-0 bottom-0 left-2 w-1 border-l border-r border-[#E8E2D9] dark:border-[#3B3530] opacity-40 pointer-events-none hidden lg:block" />
                  <div className="absolute top-0 bottom-0 right-2 w-1 border-l border-r border-[#E8E2D9] dark:border-[#3B3530] opacity-40 pointer-events-none hidden lg:block" />

                  <div
                    id="epub-reader-container"
                    ref={containerRef}
                    onScroll={settings.twoColumn ? undefined : handleScroll}
                    onClick={handleHtmlClick}
                    className={`flex-1 ${settings.twoColumn ? 'overflow-hidden pt-12 pb-12 px-2' : 'overflow-y-auto py-8 md:py-12'} ${fontClasses[settings.fontFamily]} relative cursor-pointer`}
                  >
                    <div 
                      className={`mx-auto ${settings.twoColumn ? 'h-full max-w-[92%] px-4 md:px-12' : marginClasses[settings.marginWidth]} selection:bg-[#E8E2D9] dark:selection:bg-[#3B3530]`}
                      style={settings.twoColumn ? {
                        transform: `translateX(-${currentPage * 100}%)`,
                        transition: 'transform 0.18s cubic-bezier(0.25, 1, 0.5, 1)',
                        willChange: 'transform',
                        height: '100%',
                      } : undefined}
                    >
                      {/* Dynamically inserted XHTML Content */}
                      <div 
                        id="epub-chapter-content"
                        className={`epub-rendered-content theme-${activeTheme}`}
                        style={contentStyle}
                        dangerouslySetInnerHTML={{ __html: renderedHtml }}
                      />
                    </div>
                  </div>

                  {/* Visual Corner Curl Indicators for intuitive mouse turn */}
                  {settings.twoColumn && (currentPage > 0 || chapterIndex > 0) && (
                    <button
                      id="corner-curl-prev-btn"
                      onClick={handlePrevPage}
                      className="absolute bottom-4 left-4 w-12 h-12 group pointer-events-auto z-20 cursor-pointer hidden sm:block"
                      title="Turn to previous page"
                    >
                      {/* Under shadow of curl */}
                      <div className="absolute bottom-0 left-0 w-6 h-6 bg-black/10 dark:bg-black/40 blur-xs rounded-tr-2xl group-hover:w-10 group-hover:h-10 transition-all duration-300 pointer-events-none" />
                      {/* Curled paper flap */}
                      <div className={`absolute bottom-0 left-0 w-6 h-6 ${pageBgOnly[activeTheme]} border-r border-t ${borderOnly[activeTheme]} rounded-tr-xl rounded-bl-sm group-hover:w-9 group-hover:h-9 transition-all duration-300 shadow-xs pointer-events-none flex items-center justify-center`}>
                        <div className="w-full h-full bg-gradient-to-bl from-white/30 to-transparent dark:from-white/5" />
                      </div>
                    </button>
                  )}
                  {settings.twoColumn && (currentPage < totalPages - 1 || chapterIndex < book.chapters.length - 1) && (
                    <button
                      id="corner-curl-next-btn"
                      onClick={handleNextPage}
                      className="absolute bottom-4 right-4 w-12 h-12 group pointer-events-auto z-20 cursor-pointer hidden sm:block"
                      title="Turn to next page"
                    >
                      {/* Under shadow of curl */}
                      <div className="absolute bottom-0 right-0 w-6 h-6 bg-black/10 dark:bg-black/40 blur-xs rounded-tl-2xl group-hover:w-10 group-hover:h-10 transition-all duration-300 pointer-events-none" />
                      {/* Curled paper flap */}
                      <div className={`absolute bottom-0 right-0 w-6 h-6 ${pageBgOnly[activeTheme]} border-l border-t ${borderOnly[activeTheme]} rounded-tl-xl rounded-br-sm group-hover:w-9 group-hover:h-9 transition-all duration-300 shadow-xs pointer-events-none flex items-center justify-center`}>
                        <div className="w-full h-full bg-gradient-to-br from-white/30 to-transparent dark:from-white/5" />
                      </div>
                    </button>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* Page Footer Progress Info */}
          <footer className={`h-16 px-6 md:px-10 flex items-center border-t select-none transition-colors ${menuBgClasses[activeTheme]}`}>
            <div className="flex-1 flex items-center space-x-6">
              <div className="flex-1 h-[2px] bg-[#E8E2D9] dark:bg-[#3B3530] relative rounded-full">
                <div 
                  className="absolute left-0 top-0 h-full bg-[#8C7A6B] rounded-full" 
                  style={{ width: `${Math.round(((chapterIndex + (settings.twoColumn ? (currentPage / (totalPages || 1)) : 0)) / book.chapters.length) * 100)}%` }}
                />
                <div 
                  className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#8C7A6B] shadow-sm transition-all" 
                  style={{ 
                    left: `${Math.round(((chapterIndex + (settings.twoColumn ? (currentPage / (totalPages || 1)) : 0)) / book.chapters.length) * 100)}%`, 
                    transform: 'translate(-50%, -50%)' 
                  }}
                />
              </div>
              <div className="font-sans text-[11px] font-bold opacity-75 uppercase tracking-widest whitespace-nowrap text-[#8C7A6B] dark:text-[#E1D5CB]/80">
                {settings.twoColumn ? (
                  <>Page {currentPage + 1} of {totalPages} &bull; {Math.round(((chapterIndex + (currentPage / (totalPages || 1))) / book.chapters.length) * 100)}% Read</>
                ) : (
                  <>Chapter {chapterIndex + 1} of {book.chapters.length} &bull; {Math.round((chapterIndex / (book.chapters.length || 1)) * 100)}% Read</>
                )}
              </div>
            </div>
            <div className="ml-6 md:ml-10 flex space-x-1.5">
              <button 
                id="footer-prev-chapter-btn"
                disabled={settings.twoColumn ? (chapterIndex === 0 && currentPage === 0) : chapterIndex === 0}
                onClick={handlePrevPage}
                className={`w-9 h-9 flex items-center justify-center rounded-full border disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer ${buttonActiveBg[activeTheme]}`}
                title={settings.twoColumn ? "Previous page" : "Previous chapter"}
              >
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
              <button 
                id="footer-next-chapter-btn"
                disabled={settings.twoColumn ? (chapterIndex === book.chapters.length - 1 && currentPage === totalPages - 1) : chapterIndex === book.chapters.length - 1}
                onClick={handleNextPage}
                className={`w-9 h-9 flex items-center justify-center rounded-full border disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer ${buttonActiveBg[activeTheme]}`}
                title={settings.twoColumn ? "Next page" : "Next chapter"}
              >
                <ChevronRight className="w-4.5 h-4.5" />
              </button>
            </div>
          </footer>
        </div>

        {/* Floating Side Pagination Anchors for Desktop clickers */}
        <div className="absolute top-1/2 left-4 z-10 -translate-y-1/2 hidden lg:block">
          <button
            id="sidebar-prev-chapter-btn"
            disabled={settings.twoColumn ? (chapterIndex === 0 && currentPage === 0) : chapterIndex === 0}
            onClick={handlePrevPage}
            className={`rounded-full border shadow-md backdrop-blur-xs transition-transform hover:scale-105 disabled:opacity-40 disabled:pointer-events-none cursor-pointer p-3 ${controlBg[activeTheme]}`}
            title={settings.twoColumn ? "Previous page" : "Previous chapter"}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
        <div className="absolute top-1/2 right-4 z-10 -translate-y-1/2 hidden lg:block">
          <button
            id="sidebar-next-chapter-btn"
            disabled={settings.twoColumn ? (chapterIndex === book.chapters.length - 1 && currentPage === totalPages - 1) : chapterIndex === book.chapters.length - 1}
            onClick={handleNextPage}
            className={`rounded-full border shadow-md backdrop-blur-xs transition-transform hover:scale-105 disabled:opacity-40 disabled:pointer-events-none cursor-pointer p-3 ${controlBg[activeTheme]}`}
            title={settings.twoColumn ? "Next page" : "Next chapter"}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Small Bottom Page-turner pills on mobile (so paging is easy anywhere!) */}
        <div className={`absolute bottom-12 left-1/2 z-10 -translate-x-1/2 flex items-center gap-2 border rounded-full px-4 py-1.5 shadow-md lg:hidden ${controlBg[activeTheme]}`}>
          <button
            id="mobile-prev-chapter-btn"
            disabled={settings.twoColumn ? (chapterIndex === 0 && currentPage === 0) : chapterIndex === 0}
            onClick={handlePrevPage}
            className="p-1 cursor-pointer disabled:opacity-35"
            title={settings.twoColumn ? "Previous page" : "Previous chapter"}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-[10px] font-bold px-2 whitespace-nowrap">
            {settings.twoColumn ? `Page ${currentPage + 1} / ${totalPages}` : `Chapter ${chapterIndex + 1} / ${book.chapters.length}`}
          </span>
          <button
            id="mobile-next-chapter-btn"
            disabled={settings.twoColumn ? (chapterIndex === book.chapters.length - 1 && currentPage === totalPages - 1) : chapterIndex === book.chapters.length - 1}
            onClick={handleNextPage}
            className="p-1 cursor-pointer disabled:opacity-35"
            title={settings.twoColumn ? "Next page" : "Next chapter"}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

      </div>

      {/* 3. Dropdown Settings Popup */}
      <AnimatePresence>
        {isStyleOpen && (
          <StylePanel
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            isOpen={isStyleOpen}
            onClose={() => setIsStyleOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
