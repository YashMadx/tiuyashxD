/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Book, Upload, Trash2, ArrowRight, Play, BookOpen, Clock, Loader2, FileUp } from 'lucide-react';
import { EpubBook, ReadingProgress } from '../types';

interface LibraryProps {
  books: EpubBook[];
  progressList: ReadingProgress[];
  onSelectBook: (bookId: string) => void;
  onUploadBook: (file: File) => Promise<void>;
  onLoadSample: () => Promise<void>;
  onDeleteBook: (bookId: string) => void;
  isUploading: boolean;
  isSampleLoading: boolean;
}

export default function Library({
  books,
  progressList,
  onSelectBook,
  onUploadBook,
  onLoadSample,
  onDeleteBook,
  isUploading,
  isSampleLoading,
}: LibraryProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.name.endsWith('.epub') || file.type === 'application/epub+zip') {
        await onUploadBook(file);
      } else {
        alert('Please drop a valid .epub file.');
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await onUploadBook(files[0]);
    }
  };

  const getBookProgress = (bookId: string): number => {
    const progress = progressList.find(p => p.bookId === bookId);
    if (!progress) return 0;
    
    // Find the book
    const book = books.find(b => b.id === bookId);
    if (!book || book.chapters.length === 0) return 0;
    
    // Calculate reading percentage based on chapter index
    const percent = Math.round((progress.currentChapterIndex / (book.chapters.length - 1)) * 100);
    return isNaN(percent) ? 0 : Math.min(100, Math.max(0, percent));
  };

  // Generate a premium colorful abstract background for a book cover based on its title
  const getPlaceholderCoverClass = (title: string) => {
    const colors = [
      'from-[#7D8A74] to-[#B8C2B0] text-[#FDFBF7]', // Olive Sage
      'from-[#8C7A6B] to-[#DCD4C9] text-[#FDFBF7]', // Clay Earth
      'from-[#A05C42] to-[#E5C1B3] text-[#FDFBF7]', // Terracotta
      'from-[#4A5D4E] to-[#A3B899] text-[#FDFBF7]', // Forest Wood
      'from-[#5C6B73] to-[#C1D3DB] text-[#FDFBF7]', // Slate Stone
      'from-[#847B62] to-[#C4BEAA] text-[#FDFBF7]', // Sandy Dune
    ];
    let sum = 0;
    for (let i = 0; i < title.length; i++) {
      sum += title.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header section */}
      <div className="mb-10 text-center md:text-left md:flex md:items-end md:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#3E3A36] dark:text-[#E6DFD5]">
            Personal Library
          </h1>
          <p className="mt-2 text-sm text-[#4A443F]/80 dark:text-[#E1D5CB]/80 font-sans">
            Upload and read your epub files offline, instantly, in high-contrast visual themes.
          </p>
        </div>
        
        {/* Loader when importing */}
        {(isUploading || isSampleLoading) && (
          <div className="mt-4 md:mt-0 flex items-center justify-center gap-2 text-[#8C7A6B] font-semibold text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Processing EPUB package...</span>
          </div>
        )}
      </div>

      {/* Grid: Upload & List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Upload & Demo Column */}
        <div className="lg:col-span-1 space-y-6">
          {/* Drag & Drop Card */}
          <div
            id="epub-drop-zone"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-[#8C7A6B] bg-[#E8E2D9]/40 dark:bg-[#3B3530]/20'
                : 'border-[#E8E2D9] dark:border-[#3B3530] bg-[#F5F2ED]/20 dark:bg-[#1F1C18]/20 hover:border-[#8C7A6B] hover:bg-[#F5F2ED]/50 dark:hover:bg-[#1F1C18]/50'
            }`}
          >
            <input
              id="epub-file-input"
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".epub"
              className="hidden"
            />
            <div className="rounded-full bg-[#E8E2D9] p-4 dark:bg-[#3B3530] text-[#8C7A6B] mb-4">
              <Upload className="h-7 w-7" />
            </div>
            
            <h3 className="font-semibold text-[#3E3A36] dark:text-[#E6DFD5]">
              Upload EPUB Book
            </h3>
            <p className="mt-1 text-xs text-[#4A443F]/80 dark:text-[#E1D5CB]/80 max-w-[200px] mx-auto">
              Drag and drop your <code>.epub</code> file here, or click to browse.
            </p>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#8C7A6B]">
              <FileUp className="h-3.5 w-3.5" />
              <span>Supports EPUB 2 &amp; EPUB 3</span>
            </div>
          </div>

          {/* Load Demo Card */}
          {books.length === 0 && (
            <div className="rounded-2xl border border-[#E8E2D9] p-6 bg-[#F5F2ED]/40 dark:border-[#3B3530] dark:bg-[#1F1C18]/30">
              <h3 className="font-semibold text-[#3E3A36] dark:text-[#E6DFD5] flex items-center gap-2">
                <Book className="h-4.5 w-4.5 text-[#8C7A6B]" />
                No books yet?
              </h3>
              <p className="mt-2 text-xs text-[#4A443F]/80 dark:text-[#E1D5CB]/80 leading-relaxed">
                We can generate a beautiful sample book dynamically so you can try out the reader instantly with pre-configured chapters, styled text, and images.
              </p>
              <button
                id="load-sample-btn"
                disabled={isSampleLoading}
                onClick={onLoadSample}
                className="mt-4 flex w-full items-center justify-center gap-2 cursor-pointer rounded-xl bg-[#8C7A6B] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#786657] hover:shadow-md disabled:opacity-50"
              >
                {isSampleLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating EPUB...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Load Sample Book
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Books List Column */}
        <div className="lg:col-span-2">
          {books.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E8E2D9] bg-white p-16 text-center dark:border-[#3B3530] dark:bg-[#1F1C18]">
              <div className="rounded-full bg-[#F5F2ED] p-6 dark:bg-[#25221F] text-[#8C7A6B] mb-4">
                <BookOpen className="h-10 w-10 stroke-[1.5]" />
              </div>
              <h3 className="text-lg font-serif font-bold text-[#3E3A36] dark:text-[#E6DFD5]">
                Your shelf is empty
              </h3>
              <p className="mt-1 text-sm text-[#8C7A6B]/80 dark:text-[#E1D5CB]/80 max-w-[280px]">
                Add an EPUB file to start reading, or click "Load Sample Book" above to test.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {books.map((book) => {
                const progressPercent = getBookProgress(book.id);
                const isPlaceholder = !book.coverUrl;
                
                return (
                  <div
                    id={`book-card-${book.id}`}
                    key={book.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E8E2D9] bg-white shadow-sm transition-all hover:shadow-md hover:border-[#8C7A6B] dark:border-[#3B3530] dark:bg-[#1F1C18]"
                  >
                    {/* Cover Art Container */}
                    <div className="relative aspect-3/4 w-full bg-[#F5F2ED] dark:bg-[#1F1C18] overflow-hidden border-b border-[#E8E2D9] dark:border-[#3B3530]">
                      {book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-102"
                        />
                      ) : (
                        <div className={`flex h-full w-full flex-col justify-between bg-gradient-to-br p-6 ${getPlaceholderCoverClass(book.title)}`}>
                          <div className="text-[10px] font-sans font-bold uppercase tracking-widest opacity-80">
                            E-Book Reader
                          </div>
                          <div className="space-y-2">
                            <h4 className="font-serif text-lg font-bold line-clamp-3 leading-tight">
                              {book.title}
                            </h4>
                            <p className="text-xs opacity-90 line-clamp-1 font-medium font-sans">
                              {book.author}
                            </p>
                          </div>
                          <div className="flex justify-end">
                            <Book className="h-6 w-6 opacity-40" />
                          </div>
                        </div>
                      )}

                      {/* Hover Overlay Button */}
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          id={`read-btn-hover-${book.id}`}
                          onClick={() => onSelectBook(book.id)}
                          className="flex items-center gap-2 cursor-pointer rounded-full bg-[#FDFBF7] px-5 py-2.5 text-sm font-semibold text-[#3E3A36] border border-[#E8E2D9] shadow-md hover:scale-105 transition-transform"
                        >
                          <BookOpen className="h-4 w-4 text-[#8C7A6B]" />
                          <span>{progressPercent > 0 ? 'Resume' : 'Start Reading'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Book Metadata details */}
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex-1">
                        <h3 className="font-serif text-base font-bold text-[#3E3A36] dark:text-[#E6DFD5] line-clamp-1">
                          {book.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#8C7A6B] dark:text-[#E1D5CB]/80 line-clamp-1 font-sans">
                          By {book.author}
                        </p>
                      </div>

                      {/* Progress and Actions */}
                      <div className="mt-4 border-t border-[#E8E2D9] pt-4 dark:border-[#3B3530]">
                        {/* Reading Progress indicator */}
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#4A443F]/80 dark:text-[#E1D5CB]/80 font-sans">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#8C7A6B]" />
                            {progressPercent}% read
                          </span>
                          <span>{book.chapters.length} chapters</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#F5F2ED] dark:bg-[#25221F] overflow-hidden">
                          <div
                            className="h-full bg-[#8C7A6B] transition-all duration-500"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>

                        {/* Action buttons */}
                        <div className="mt-4 flex items-center justify-between gap-2">
                          <button
                            id={`read-btn-${book.id}`}
                            onClick={() => onSelectBook(book.id)}
                            className="flex items-center gap-1 text-xs font-bold text-[#8C7A6B] hover:text-[#786657] transition-colors cursor-pointer font-sans"
                          >
                            <span>Read Book</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 text-[#8C7A6B]" />
                          </button>
                          
                          <button
                            id={`delete-btn-${book.id}`}
                            onClick={() => onDeleteBook(book.id)}
                            title="Delete book from library"
                            className="rounded-lg p-1.5 text-[#8C7A6B]/80 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
