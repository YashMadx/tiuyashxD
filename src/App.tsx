/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { BookOpen, BookCheck, Loader2 } from 'lucide-react';
import { EpubBook, ReadingProgress, Bookmark, ReaderSettings } from './types';
import { parseEpub } from './utils/epubParser';
import { generateSampleEpub } from './utils/sampleGenerator';
import { getBooksFromDB, saveBookToDB, deleteBookFromDB } from './utils/db';
import Library from './components/Library';
import Reader from './components/Reader';

const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'light',
  fontFamily: 'serif',
  fontSize: 18,
  lineHeight: 'normal',
  twoColumn: true,
  marginWidth: 'normal',
  soundEnabled: true,
  pageTurnStyle: 'peel',
};

export default function App() {
  const [books, setBooks] = useState<EpubBook[]>([]);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [isAppLoading, setIsAppLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSampleLoading, setIsSampleLoading] = useState(false);

  // Reader details stored in localStorage
  const [progressList, setProgressList] = useState<ReadingProgress[]>(() => {
    const saved = localStorage.getItem('epub-reader-progress');
    return saved ? JSON.parse(saved) : [];
  });

  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => {
    const saved = localStorage.getItem('epub-reader-bookmarks');
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<ReaderSettings>(() => {
    const saved = localStorage.getItem('epub-reader-settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  // Sync settings with body dark mode class
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Load books from IndexedDB on startup
  useEffect(() => {
    async function loadLibrary() {
      try {
        const savedRecords = await getBooksFromDB();
        const loadedBooks: EpubBook[] = [];

        for (const record of savedRecords) {
          try {
            const parsed = await parseEpub(record.id, record.arrayBuffer);
            loadedBooks.push(parsed);
          } catch (err) {
            console.error(`Failed to parse book: ${record.name}`, err);
            // Optionally delete corrupt record
          }
        }
        setBooks(loadedBooks);
      } catch (err) {
        console.error('Error opening IndexedDB database:', err);
      } finally {
        setIsAppLoading(false);
      }
    }
    loadLibrary();
  }, []);

  // Save progress, bookmarks, and settings to localStorage on change
  useEffect(() => {
    localStorage.setItem('epub-reader-progress', JSON.stringify(progressList));
  }, [progressList]);

  useEffect(() => {
    localStorage.setItem('epub-reader-bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem('epub-reader-settings', JSON.stringify(settings));
  }, [settings]);

  // Uploading and Parsing action
  const handleUploadBook = async (file: File) => {
    setIsUploading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bookId = `user-book-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Parse to verify it is a valid EPUB
      const parsedBook = await parseEpub(bookId, arrayBuffer);
      
      // Save raw array buffer to IndexedDB
      await saveBookToDB(bookId, file.name, arrayBuffer);
      
      // Add to state
      setBooks((prev) => [...prev, parsedBook]);
    } catch (err) {
      console.error('Failed to parse or save EPUB:', err);
      alert('Error parsing EPUB file. Make sure the file is a valid EPUB package.');
    } finally {
      setIsUploading(false);
    }
  };

  // Generating sample book action
  const handleLoadSample = async () => {
    setIsSampleLoading(true);
    try {
      const buffer = await generateSampleEpub();
      const bookId = 'demo-sample-discovery';
      
      const parsedBook = await parseEpub(bookId, buffer);
      
      // Save sample to DB
      await saveBookToDB(bookId, 'A Journey of Discovery.epub', buffer);
      
      setBooks((prev) => [...prev, parsedBook]);
    } catch (err) {
      console.error('Failed to generate sample book:', err);
      alert('Failed to generate the sample book.');
    } finally {
      setIsSampleLoading(false);
    }
  };

  // Deleting a book
  const handleDeleteBook = async (bookId: string) => {
    if (confirm('Are you sure you want to remove this book from your library?')) {
      try {
        await deleteBookFromDB(bookId);
        setBooks((prev) => prev.filter((b) => b.id !== bookId));
        setProgressList((prev) => prev.filter((p) => p.bookId !== bookId));
        setBookmarks((prev) => prev.filter((b) => b.bookId !== bookId));
        if (activeBookId === bookId) {
          setActiveBookId(null);
        }
      } catch (err) {
        console.error('Failed to delete book:', err);
      }
    }
  };

  // Progress Update
  const handleUpdateProgress = (chapterIndex: number, scrollPos: number) => {
    if (!activeBookId) return;
    setProgressList((prev) => {
      const filtered = prev.filter((p) => p.bookId !== activeBookId);
      return [
        ...filtered,
        {
          bookId: activeBookId,
          currentChapterIndex: chapterIndex,
          scrollPosition: scrollPos,
          updatedAt: Date.now(),
        },
      ];
    });
  };

  // Add Bookmark
  const handleAddBookmark = (chapterIndex: number, scrollPos: number, textSnippet: string) => {
    if (!activeBookId) return;
    const newBookmark: Bookmark = {
      id: `bookmark-${Date.now()}`,
      bookId: activeBookId,
      chapterIndex,
      scrollPosition: scrollPos,
      textSnippet,
      createdAt: Date.now(),
    };
    setBookmarks((prev) => [...prev, newBookmark]);
  };

  // Delete Bookmark
  const handleDeleteBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleUpdateSettings = (updated: Partial<ReaderSettings>) => {
    setSettings((prev) => ({ ...prev, ...updated }));
  };

  // Selected Book
  const activeBook = books.find((b) => b.id === activeBookId);
  const activeProgress = progressList.find((p) => p.bookId === activeBookId);

  if (isAppLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#FDFBF7] gap-3 dark:bg-[#25221F] text-[#3E3A36] dark:text-[#E6DFD5]">
        <BookOpen className="h-10 w-10 animate-bounce text-[#8C7A6B]" />
        <div className="flex items-center gap-2 text-sm text-[#8C7A6B] dark:text-[#E1D5CB] font-sans">
          <Loader2 className="h-4 w-4 animate-spin text-[#8C7A6B]" />
          <span>Setting up offline bookshelf...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] dark:bg-[#25221F] text-[#3E3A36] dark:text-[#E6DFD5] transition-colors duration-200">
      
      {/* Dynamic Render based on view state */}
      {activeBookId && activeBook ? (
        <Reader
          book={activeBook}
          progress={activeProgress}
          bookmarks={bookmarks}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onUpdateProgress={handleUpdateProgress}
          onAddBookmark={handleAddBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          onBackToLibrary={() => setActiveBookId(null)}
        />
      ) : (
        <>
          {/* Header */}
          <header className="border-b border-[#E8E2D9] bg-[#F5F2ED]/85 px-6 py-4 backdrop-blur-md dark:border-[#3B3530] dark:bg-[#1F1C18]/85 sticky top-0 z-20">
            <div className="mx-auto flex max-w-6xl items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8C7A6B] text-white shadow-sm">
                  <BookOpen className="h-5.5 w-5.5" />
                </div>
                <div>
                  <h1 className="font-serif text-2xl font-bold tracking-tight text-[#8C7A6B] hover:opacity-90 transition-opacity">
                    QUANTUM
                  </h1>
                  <p className="text-[10px] font-sans uppercase tracking-[0.2em] opacity-60">
                    E-Book Library
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full bg-white dark:bg-[#25221F] text-[#8C7A6B] border border-[#E8E2D9] dark:border-[#3B3530] shadow-2xs">
                <BookCheck className="h-3.5 w-3.5 text-[#8C7A6B]" />
                <span>Offline Reader</span>
              </div>
            </div>
          </header>

          <main className="pb-16">
            <Library
              books={books}
              progressList={progressList}
              onSelectBook={setActiveBookId}
              onUploadBook={handleUploadBook}
              onLoadSample={handleLoadSample}
              onDeleteBook={handleDeleteBook}
              isUploading={isUploading}
              isSampleLoading={isSampleLoading}
            />
          </main>
        </>
      )}
    </div>
  );
}
