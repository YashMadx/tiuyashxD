/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';
import { EpubBook, EpubChapter, EpubTocItem } from '../types';

/**
 * Resolves a relative path inside an EPUB based on a base file path
 */
export function resolvePath(basePath: string, relativePath: string): string {
  // Remove any anchors or query params
  const [cleanRelative] = relativePath.split('#');
  
  const parts = basePath.split('/');
  parts.pop(); // Remove the filename to get current directory
  
  const relativeParts = cleanRelative.split('/');
  for (const part of relativeParts) {
    if (part === '.' || part === '') continue;
    if (part === '..') {
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts.join('/');
}

/**
 * Parse a raw epub file (as ArrayBuffer) using JSZip and browser DOMParser
 */
export async function parseEpub(id: string, arrayBuffer: ArrayBuffer): Promise<EpubBook> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  
  // 1. Read META-INF/container.xml
  const containerFile = zip.file('META-INF/container.xml');
  if (!containerFile) {
    throw new Error('Invalid EPUB file: META-INF/container.xml not found');
  }
  const containerText = await containerFile.async('text');
  const parser = new DOMParser();
  const containerDoc = parser.parseFromString(containerText, 'text/xml');
  
  const rootfile = containerDoc.querySelector('rootfile');
  if (!rootfile) {
    throw new Error('Invalid EPUB: No rootfile in container.xml');
  }
  
  const opfPath = rootfile.getAttribute('full-path');
  if (!opfPath) {
    throw new Error('Invalid EPUB: No full-path for OPF file');
  }
  
  // 2. Read OPF File
  const opfFile = zip.file(opfPath) || zip.file(opfPath.toLowerCase());
  if (!opfFile) {
    throw new Error(`OPF file not found in ZIP: ${opfPath}`);
  }
  
  const opfText = await opfFile.async('text');
  const opfDoc = parser.parseFromString(opfText, 'text/xml');
  
  // 3. Extract Metadata
  const title = opfDoc.querySelector('title, dc\\:title')?.textContent?.trim() || 'Untitled Book';
  const author = opfDoc.querySelector('creator, dc\\:creator')?.textContent?.trim() || 'Unknown Author';
  const language = opfDoc.querySelector('language, dc\\:language')?.textContent?.trim() || 'en';
  
  // 4. Resolve Cover Art
  let coverUrl: string | null = null;
  let coverHref = '';
  
  // EPUB 3 cover check
  const epub3CoverItem = opfDoc.querySelector('manifest > item[properties~="cover-image"]');
  if (epub3CoverItem) {
    coverHref = epub3CoverItem.getAttribute('href') || '';
  }
  
  // EPUB 2 cover check
  if (!coverHref) {
    const coverMeta = opfDoc.querySelector('metadata > meta[name="cover"]');
    if (coverMeta) {
      const coverId = coverMeta.getAttribute('content');
      if (coverId) {
        const coverItem = opfDoc.querySelector(`manifest > item[id="${coverId}"]`);
        if (coverItem) {
          coverHref = coverItem.getAttribute('href') || '';
        }
      }
    }
  }
  
  // Fallback cover check (search by attributes)
  if (!coverHref) {
    const items = Array.from(opfDoc.querySelectorAll('manifest > item'));
    const coverItem = items.find(item => {
      const itemId = item.getAttribute('id') || '';
      const itemHref = item.getAttribute('href') || '';
      const mediaType = item.getAttribute('media-type') || '';
      return (
        (itemId.toLowerCase().includes('cover') || itemHref.toLowerCase().includes('cover')) &&
        mediaType.startsWith('image/')
      );
    });
    if (coverItem) {
      coverHref = coverItem.getAttribute('href') || '';
    }
  }
  
  if (coverHref) {
    try {
      const resolvedCoverPath = resolvePath(opfPath, coverHref);
      const coverFile = zip.file(resolvedCoverPath) || zip.file(resolvedCoverPath.toLowerCase());
      if (coverFile) {
        const coverBlob = await coverFile.async('blob');
        coverUrl = URL.createObjectURL(coverBlob);
      }
    } catch (e) {
      console.warn('Failed to parse book cover image:', e);
    }
  }
  
  // 5. Parse Manifest and Spine
  const manifestItems: Record<string, { href: string; mediaType: string }> = {};
  opfDoc.querySelectorAll('manifest > item').forEach(item => {
    const itemId = item.getAttribute('id');
    const href = item.getAttribute('href');
    const mediaType = item.getAttribute('media-type');
    if (itemId && href && mediaType) {
      manifestItems[itemId] = { href, mediaType };
    }
  });
  
  const spineItems: string[] = [];
  opfDoc.querySelectorAll('spine > itemref').forEach(itemref => {
    const idref = itemref.getAttribute('idref');
    if (idref && manifestItems[idref]) {
      spineItems.push(idref);
    }
  });
  
  // 6. Build Chapters list
  const chapters: EpubChapter[] = [];
  for (const idref of spineItems) {
    const manifestItem = manifestItems[idref];
    const resolvedHref = resolvePath(opfPath, manifestItem.href);
    const file = zip.file(resolvedHref) || zip.file(resolvedHref.toLowerCase());
    
    if (file) {
      try {
        const textContent = await file.async('text');
        
        // Extract a preliminary title from HTML contents if possible
        const htmlDoc = parser.parseFromString(textContent, 'text/html');
        let chapterTitle = htmlDoc.querySelector('title')?.textContent?.trim() || 
                           htmlDoc.querySelector('h1, h2, h3')?.textContent?.trim() || 
                           `Chapter ${chapters.length + 1}`;
        
        // Clean up title if it's too long or matches filename
        if (chapterTitle.length > 80) {
          chapterTitle = chapterTitle.substring(0, 80) + '...';
        }
        
        chapters.push({
          id: idref,
          title: chapterTitle,
          href: resolvedHref,
          content: textContent, // Will process dynamic content/images on render or before
        });
      } catch (err) {
        console.error(`Error reading chapter file ${resolvedHref}:`, err);
      }
    }
  }
  
  // 7. Parse Table of Contents (NCX or EPUB 3 Navigation)
  let toc: EpubTocItem[] = [];
  
  // Option A: EPUB 3 Navigation Doc
  const navItem = opfDoc.querySelector('manifest > item[properties~="nav"]');
  if (navItem) {
    try {
      const navHref = navItem.getAttribute('href') || '';
      const resolvedNavPath = resolvePath(opfPath, navHref);
      const navFile = zip.file(resolvedNavPath) || zip.file(resolvedNavPath.toLowerCase());
      if (navFile) {
        const navText = await navFile.async('text');
        const navDoc = parser.parseFromString(navText, 'text/html');
        // Find anchor links inside <nav> tags
        const links = navDoc.querySelectorAll('nav a, nav\\:nav a, [epub\\:type="toc"] a');
        
        toc = Array.from(links).map(link => {
          const label = link.textContent?.trim() || 'Untitled Section';
          const href = link.getAttribute('href') || '';
          const resolvedHref = resolvePath(resolvedNavPath, href);
          
          // Find matching chapter index
          const chapterIndex = chapters.findIndex(ch => {
            // Check if chapter file path matches resolved href (ignoring hash)
            const [cleanHref] = resolvedHref.split('#');
            return ch.href.toLowerCase() === cleanHref.toLowerCase();
          });
          
          return {
            label,
            href: resolvedHref,
            chapterIndex: chapterIndex !== -1 ? chapterIndex : 0,
          };
        }).filter(item => item.href);
      }
    } catch (e) {
      console.warn('Failed to parse EPUB3 NAV TOC:', e);
    }
  }
  
  // Option B: EPUB 2 NCX TOC
  if (toc.length === 0) {
    const ncxId = opfDoc.querySelector('spine')?.getAttribute('toc');
    let ncxHref = '';
    if (ncxId && manifestItems[ncxId]) {
      ncxHref = manifestItems[ncxId].href;
    } else {
      // Find by media-type
      const ncxItem = opfDoc.querySelector('manifest > item[media-type="application/x-dtbncx+xml"]');
      if (ncxItem) {
        ncxHref = ncxItem.getAttribute('href') || '';
      }
    }
    
    if (ncxHref) {
      try {
        const resolvedNcxPath = resolvePath(opfPath, ncxHref);
        const ncxFile = zip.file(resolvedNcxPath) || zip.file(resolvedNcxPath.toLowerCase());
        if (ncxFile) {
          const ncxText = await ncxFile.async('text');
          const ncxDoc = parser.parseFromString(ncxText, 'text/xml');
          const navPoints = ncxDoc.querySelectorAll('navPoint');
          
          toc = Array.from(navPoints).map(point => {
            const label = point.querySelector('navLabel > text')?.textContent?.trim() || 'Untitled Section';
            const src = point.querySelector('content')?.getAttribute('src') || '';
            const resolvedSrc = resolvePath(resolvedNcxPath, src);
            
            // Find matching chapter index
            const chapterIndex = chapters.findIndex(ch => {
              const [cleanSrc] = resolvedSrc.split('#');
              return ch.href.toLowerCase() === cleanSrc.toLowerCase();
            });
            
            return {
              label,
              href: resolvedSrc,
              chapterIndex: chapterIndex !== -1 ? chapterIndex : 0,
            };
          }).filter(item => item.href);
        }
      } catch (e) {
        console.warn('Failed to parse NCX TOC:', e);
      }
    }
  }
  
  // Fallback: If no TOC was successfully parsed, build one from Chapters
  if (toc.length === 0) {
    toc = chapters.map((ch, idx) => ({
      label: ch.title,
      href: ch.href,
      chapterIndex: idx,
    }));
  }
  
  return {
    id,
    title,
    author,
    language,
    coverUrl,
    chapters,
    toc,
    rawZip: zip,
  };
}

/**
 * Parses and processes a chapter's HTML, resolving images, styles, and links
 */
export async function processChapterHtml(
  htmlText: string,
  chapterPath: string,
  zip: JSZip
): Promise<string> {
  const parser = new DOMParser();
  // Strip XML prologues if they exist (can break DOMParser in HTML mode)
  const cleanHtml = htmlText.replace(/<\?xml[^>]*\?>/gi, '');
  const doc = parser.parseFromString(cleanHtml, 'text/html');

  // 1. Process Images
  const images = doc.querySelectorAll('img, image');
  for (const img of Array.from(images)) {
    const isSvgImage = img.tagName.toLowerCase() === 'image';
    const srcAttr = isSvgImage ? 'href' : 'src';
    const src = img.getAttribute(srcAttr) || img.getAttribute('xlink:href');
    
    if (src && !src.startsWith('data:') && !src.startsWith('http')) {
      try {
        const resolvedPath = resolvePath(chapterPath, src);
        // Find file in zip (case-insensitive fallback)
        const zipFile = zip.file(resolvedPath) || zip.file(resolvedPath.toLowerCase());
        if (zipFile) {
          const blob = await zipFile.async('blob');
          const objectUrl = URL.createObjectURL(blob);
          
          img.setAttribute(srcAttr, objectUrl);
          // If svg image element, also set standard href
          if (isSvgImage) {
            img.setAttribute('xlink:href', objectUrl);
          }
          // Remove potential loading blockages
          img.removeAttribute('loading');
        }
      } catch (e) {
        console.warn(`Failed to resolve image ${src}:`, e);
      }
    }
  }

  // 2. Process Links
  const links = doc.querySelectorAll('a');
  for (const link of Array.from(links)) {
    const href = link.getAttribute('href');
    if (href && !href.startsWith('http') && !href.startsWith('mailto:') && !href.startsWith('#')) {
      try {
        const resolvedHref = resolvePath(chapterPath, href);
        link.setAttribute('data-epub-href', resolvedHref);
        link.removeAttribute('href');
        link.style.cursor = 'pointer';
        link.style.textDecoration = 'underline';
        link.classList.add('epub-internal-link');
      } catch (e) {
        console.warn(`Failed to process link ${href}:`, e);
      }
    } else if (href && href.startsWith('#')) {
      // Internal page anchor link
      link.setAttribute('data-epub-anchor', href.substring(1));
      link.removeAttribute('href');
      link.style.cursor = 'pointer';
      link.style.textDecoration = 'underline';
      link.classList.add('epub-anchor-link');
    }
  }

  // 3. Extract stylesheet rules (optional, we usually let reader reset rules take over,
  // but we can preserve basic inline styles)
  // Clean up body content to avoid importing head/body tags directly
  return doc.body.innerHTML;
}
