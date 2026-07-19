/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';

export interface EpubChapter {
  id: string;
  title: string;
  href: string; // File path in the ZIP
  content: string; // Processed HTML content
}

export interface EpubTocItem {
  label: string;
  href: string; // Reference href (may contain anchor #)
  chapterIndex: number; // Index in the book's chapters array
}

export interface EpubBook {
  id: string;
  title: string;
  author: string;
  language: string;
  coverUrl: string | null;
  chapters: EpubChapter[];
  toc: EpubTocItem[];
  rawZip: JSZip;
}

export interface Bookmark {
  id: string;
  bookId: string;
  chapterIndex: number;
  scrollPosition: number;
  textSnippet: string;
  createdAt: number;
}

export interface ReadingProgress {
  bookId: string;
  currentChapterIndex: number;
  scrollPosition: number;
  updatedAt: number;
}

export type ReaderTheme = 'light' | 'dark' | 'sepia' | 'mint';
export type ReaderFontFamily = 'serif' | 'sans' | 'dyslexic' | 'mono';
export type ReaderLineHeight = 'snug' | 'normal' | 'relaxed';
export type ReaderMarginWidth = 'narrow' | 'normal' | 'wide';

export interface ReaderSettings {
  theme: ReaderTheme;
  fontFamily: ReaderFontFamily;
  fontSize: number; // in pixels, e.g. 18
  lineHeight: ReaderLineHeight;
  twoColumn: boolean;
  marginWidth: ReaderMarginWidth;
  soundEnabled?: boolean;
  pageTurnStyle?: 'flip3d' | 'slide' | 'fade' | 'peel';
}
