/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Settings, X, AlignLeft, Type, Maximize2, LayoutGrid, Layout } from 'lucide-react';
import { ReaderSettings, ReaderTheme, ReaderFontFamily, ReaderLineHeight, ReaderMarginWidth } from '../types';

interface StylePanelProps {
  settings: ReaderSettings;
  onUpdateSettings: (settings: Partial<ReaderSettings>) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function StylePanel({ settings, onUpdateSettings, isOpen, onClose }: StylePanelProps) {
  if (!isOpen) return null;

  const themes: { id: ReaderTheme; label: string; bg: string; text: string; border: string }[] = [
    { id: 'light', label: 'Day', bg: 'bg-[#FDFBF7]', text: 'text-[#3E3A36]', border: 'border-[#E8E2D9]' },
    { id: 'sepia', label: 'Warm Sepia', bg: 'bg-[#F5EFEB]', text: 'text-[#4F3A2C]', border: 'border-[#E1D5CB]' },
    { id: 'mint', label: 'Sage Mint', bg: 'bg-[#EFF2EC]', text: 'text-[#3C4336]', border: 'border-[#D9E1D2]' },
    { id: 'dark', label: 'Deep Night', bg: 'bg-[#25221F]', text: 'text-[#E6DFD5]', border: 'border-[#3B3530]' },
  ];

  const fonts: { id: ReaderFontFamily; label: string; preview: string; css: string }[] = [
    { id: 'serif', label: 'Classic Serif', preview: 'Aa', css: 'font-serif' },
    { id: 'sans', label: 'Modern Sans', preview: 'Aa', css: 'font-sans' },
    { id: 'dyslexic', label: 'Friendly Rounded', preview: 'Aa', css: 'font-sans rounded-font' },
    { id: 'mono', label: 'Tech Monospace', preview: 'Aa', css: 'font-mono' },
  ];

  const lineHeights: { id: ReaderLineHeight; label: string; value: string }[] = [
    { id: 'snug', label: 'Compact', value: 'leading-snug' },
    { id: 'normal', label: 'Normal', value: 'leading-normal' },
    { id: 'relaxed', label: 'Spacious', value: 'leading-relaxed' },
  ];

  const margins: { id: ReaderMarginWidth; label: string; desc: string }[] = [
    { id: 'narrow', label: 'Narrow', desc: 'Full' },
    { id: 'normal', label: 'Medium', desc: 'Comfort' },
    { id: 'wide', label: 'Wide', desc: 'Focus' },
  ];

  return (
    <>
      {/* Overlay Backdrop */}
      <div 
        id="style-panel-backdrop"
        className="fixed inset-0 z-40 bg-black/10 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Floating Panel */}
      <motion.div
        id="style-panel"
        initial={{ opacity: 0, y: 15, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 15, scale: 0.95 }}
        className="fixed right-4 bottom-20 md:right-12 md:bottom-24 z-50 w-full max-w-sm rounded-2xl border border-[#E8E2D9] bg-[#FDFBF7] p-6 shadow-xl dark:border-[#3B3530] dark:bg-[#1F1C18]"
      >
        <div className="flex items-center justify-between border-b border-[#E8E2D9] pb-3 dark:border-[#3B3530]">
          <div className="flex items-center gap-2">
            <Settings className="h-4.5 w-4.5 text-[#8C7A6B]" />
            <h3 className="font-semibold text-[#3E3A36] dark:text-[#E6DFD5] font-serif">Display Settings</h3>
          </div>
          <button
            id="close-style-panel-btn"
            onClick={onClose}
            className="rounded-full p-1 text-[#8C7A6B]/80 hover:bg-[#E8E2D9]/40 hover:text-[#3E3A36] dark:hover:bg-[#3B3530]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Theme Selector */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Theme</span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {themes.map((t) => (
                <button
                  id={`theme-btn-${t.id}`}
                  key={t.id}
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`flex flex-col items-center justify-center rounded-xl border p-2.5 transition-all cursor-pointer ${t.bg} ${t.text} ${
                    settings.theme === t.id
                      ? 'border-[#8C7A6B] ring-2 ring-[#8C7A6B]/20 dark:ring-[#8C7A6B]/45'
                      : 'border-[#E8E2D9] dark:border-[#3B3530] hover:border-[#8C7A6B]/80'
                  }`}
                >
                  <span className="text-[10px] font-medium font-sans">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Font Selector */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Font Style</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {fonts.map((f) => (
                <button
                  id={`font-btn-${f.id}`}
                  key={f.id}
                  onClick={() => onUpdateSettings({ fontFamily: f.id })}
                  className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${f.css} ${
                    settings.fontFamily === f.id
                      ? 'border-[#8C7A6B] bg-[#8C7A6B]/10'
                      : 'border-[#E8E2D9] dark:border-[#3B3530] hover:border-[#8C7A6B]/80'
                  }`}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5F2ED] text-sm font-semibold text-[#3E3A36] dark:bg-[#25221F] dark:text-[#E6DFD5]">
                    {f.preview}
                  </div>
                  <span className="text-xs font-medium text-[#3E3A36] dark:text-[#E6DFD5] font-sans">{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Font Size Adjuster */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Text Size</span>
              <span className="text-xs font-bold text-[#8C7A6B]">{settings.fontSize}px</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <button
                id="font-size-dec-btn"
                disabled={settings.fontSize <= 12}
                onClick={() => onUpdateSettings({ fontSize: settings.fontSize - 1 })}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E8E2D9] text-[#3E3A36] disabled:opacity-40 hover:bg-[#F5F2ED] dark:border-[#3B3530] dark:text-[#E6DFD5] dark:hover:bg-[#25221F]"
              >
                A-
              </button>
              <input
                id="font-size-slider"
                type="range"
                min="12"
                max="32"
                value={settings.fontSize}
                onChange={(e) => onUpdateSettings({ fontSize: parseInt(e.target.value) })}
                className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-[#E8E2D9] dark:bg-[#3B3530] accent-[#8C7A6B]"
              />
              <button
                id="font-size-inc-btn"
                disabled={settings.fontSize >= 32}
                onClick={() => onUpdateSettings({ fontSize: settings.fontSize + 1 })}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E8E2D9] text-[#3E3A36] disabled:opacity-40 hover:bg-[#F5F2ED] dark:border-[#3B3530] dark:text-[#E6DFD5] dark:hover:bg-[#25221F]"
              >
                A+
              </button>
            </div>
          </div>

          {/* Line Spacing and Column Layout */}
          <div className="grid grid-cols-2 gap-4 border-t border-[#E8E2D9] pt-4 dark:border-[#3B3530]">
            {/* Line Height */}
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Spacing</span>
              <div className="mt-2 flex rounded-lg border border-[#E8E2D9] p-0.5 dark:border-[#3B3530]">
                {lineHeights.map((l) => (
                  <button
                    id={`lineheight-btn-${l.id}`}
                    key={l.id}
                    onClick={() => onUpdateSettings({ lineHeight: l.id })}
                    title={l.label}
                    className={`flex-1 rounded-md py-1 text-center text-xs font-medium cursor-pointer transition-all ${
                      settings.lineHeight === l.id
                        ? 'bg-[#8C7A6B] text-white shadow-xs'
                        : 'text-[#3E3A36] dark:text-[#E6DFD5] hover:bg-[#F5F2ED] dark:hover:bg-[#25221F]'
                    }`}
                  >
                    <AlignLeft className={`mx-auto h-3.5 w-3.5 ${l.id === 'snug' ? 'scale-y-75' : l.id === 'relaxed' ? 'scale-y-125' : ''}`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Column Mode */}
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Page Style</span>
              <div className="mt-2 flex rounded-lg border border-[#E8E2D9] p-0.5 dark:border-[#3B3530]">
                <button
                  id="layout-single-column-btn"
                  onClick={() => onUpdateSettings({ twoColumn: false })}
                  title="Single Column"
                  className={`flex-1 rounded-md py-1 text-center transition-all cursor-pointer ${
                    !settings.twoColumn
                      ? 'bg-[#8C7A6B] text-white shadow-xs'
                      : 'text-[#3E3A36] dark:text-[#E6DFD5] hover:bg-[#F5F2ED] dark:hover:bg-[#25221F]'
                  }`}
                >
                  <Layout className="mx-auto h-3.5 w-3.5" />
                </button>
                <button
                  id="layout-two-column-btn"
                  onClick={() => onUpdateSettings({ twoColumn: true })}
                  title="Double Column"
                  className={`flex-1 rounded-md py-1 text-center transition-all cursor-pointer ${
                    settings.twoColumn
                      ? 'bg-[#8C7A6B] text-white shadow-xs'
                      : 'text-[#3E3A36] dark:text-[#E6DFD5] hover:bg-[#F5F2ED] dark:hover:bg-[#25221F]'
                  }`}
                >
                  <LayoutGrid className="mx-auto h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Margins */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Reading Margins</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {margins.map((m) => (
                <button
                  id={`margin-btn-${m.id}`}
                  key={m.id}
                  onClick={() => onUpdateSettings({ marginWidth: m.id })}
                  className={`rounded-lg border py-1.5 text-center transition-all cursor-pointer ${
                    settings.marginWidth === m.id
                      ? 'border-[#8C7A6B] bg-[#8C7A6B]/10 text-[#8C7A6B] dark:text-[#E1D5CB] font-semibold'
                      : 'border-[#E8E2D9] dark:border-[#3B3530] hover:border-[#8C7A6B]/80 text-[#3E3A36] dark:text-[#E6DFD5]'
                  }`}
                >
                  <span className="block text-xs font-sans">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Page Turn Animation Style */}
          <div className="border-t border-[#E8E2D9] pt-4 dark:border-[#3B3530]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Page turn animation</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { id: 'peel', label: 'Tactile Peel' },
                { id: 'flip3d', label: '3D Book Flip' },
                { id: 'slide', label: 'Slide Paper' },
                { id: 'fade', label: 'Fade Out' }
              ].map((style) => (
                <button
                  id={`page-turn-btn-${style.id}`}
                  key={style.id}
                  onClick={() => onUpdateSettings({ pageTurnStyle: style.id as any })}
                  className={`rounded-lg border py-1.5 text-center transition-all cursor-pointer text-[11px] ${
                    (settings.pageTurnStyle || 'peel') === style.id
                      ? 'border-[#8C7A6B] bg-[#8C7A6B]/10 text-[#8C7A6B] dark:text-[#E1D5CB] font-semibold'
                      : 'border-[#E8E2D9] dark:border-[#3B3530] hover:border-[#8C7A6B]/80 text-[#3E3A36] dark:text-[#E6DFD5]'
                  }`}
                >
                  <span className="block font-sans">{style.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Satisfying Paper Sound Toggle */}
          <div className="flex items-center justify-between border-t border-[#E8E2D9] pt-4 dark:border-[#3B3530]">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#8C7A6B] dark:text-[#E1D5CB]/85">Satisfying Sound</span>
              <span className="text-[10px] text-[#3E3A36]/60 dark:text-[#E6DFD5]/60 leading-relaxed block mt-0.5">Satisfying paper-turning sound effect</span>
            </div>
            <button
              id="sound-toggle-panel"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                settings.soundEnabled !== false ? 'bg-[#8C7A6B]' : 'bg-[#E8E2D9] dark:bg-[#3B3530]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  settings.soundEnabled !== false ? 'translate-x-4.5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
