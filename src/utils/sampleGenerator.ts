/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';

function generateCoverPngBase64(): string {
  // Create a canvas dynamically to draw a beautiful, high-contrast cover
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Premium background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 600);
    gradient.addColorStop(0, '#0f172a'); // slate-900
    gradient.addColorStop(0.4, '#1e293b'); // slate-800
    gradient.addColorStop(1, '#020617'); // slate-950
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 400, 600);

    // Decorative geometric rings
    ctx.beginPath();
    ctx.arc(200, 210, 95, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)'; // sky-400 with alpha
    ctx.lineWidth = 16;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(200, 210, 80, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(200, 210, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();

    // Inner core star
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(200, 210, 10, 0, Math.PI * 2);
    ctx.fill();

    // Typography setup
    ctx.textAlign = 'center';

    // Title Lines
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('A JOURNEY OF', 200, 380);
    ctx.fillText('DISCOVERY', 200, 420);

    // Divider line
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 450);
    ctx.lineTo(260, 450);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'italic 15px sans-serif';
    ctx.fillText('An Exploration of the Quiet Mind', 200, 480);

    // Author
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('ELENA VANCE', 200, 530);
  }
  return canvas.toDataURL('image/png').split(',')[1];
}

export async function generateSampleEpub(): Promise<ArrayBuffer> {
  const zip = new JSZip();

  // 1. mimetype (Must be uncompressed as the first entry, but standard text-input works well)
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // 2. META-INF/container.xml
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  // 3. OPF File (OEBPS/content.opf)
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="BookId">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:title>A Journey of Discovery</dc:title>
    <dc:creator opf:role="aut">Elena Vance</dc:creator>
    <dc:language>en</dc:language>
    <meta name="cover" content="cover-image"/>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="cover-image" href="images/cover.png" media-type="image/png"/>
    <item id="cover" href="text/cover.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch1" href="text/chapter1.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch2" href="text/chapter2.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch3" href="text/chapter3.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="cover"/>
    <itemref idref="ch1"/>
    <itemref idref="ch2"/>
    <itemref idref="ch3"/>
  </spine>
</package>`
  );

  // 4. NCX TOC (OEBPS/toc.ncx)
  zip.file(
    'OEBPS/toc.ncx',
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ncx PUBLIC "-//NISO//DTD NCX 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:12345"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle>
    <text>A Journey of Discovery</text>
  </docTitle>
  <navMap>
    <navPoint id="navpoint-cover" playOrder="1">
      <navLabel><text>Cover Page</text></navLabel>
      <content src="text/cover.xhtml"/>
    </navPoint>
    <navPoint id="navpoint-1" playOrder="2">
      <navLabel><text>Chapter 1: The Magic of Books</text></navLabel>
      <content src="text/chapter1.xhtml"/>
    </navPoint>
    <navPoint id="navpoint-2" playOrder="3">
      <navLabel><text>Chapter 2: The Silent Forest</text></navLabel>
      <content src="text/chapter2.xhtml"/>
    </navPoint>
    <navPoint id="navpoint-3" playOrder="4">
      <navLabel><text>Chapter 3: The Library of Alexandria</text></navLabel>
      <content src="text/chapter3.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`
  );

  // 5. Cover Image
  const coverPngBase64 = generateCoverPngBase64();
  zip.file('OEBPS/images/cover.png', coverPngBase64, { base64: true });

  // 6. Cover XHTML
  zip.file(
    'OEBPS/text/cover.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>Cover Page</title>
</head>
<body style="text-align: center; font-family: sans-serif; padding: 2rem;">
  <div style="margin-top: 5%; margin-bottom: 5%;">
    <img src="../images/cover.png" alt="Book Cover" style="max-width: 280px; width: 100%; height: auto; border-radius: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.3);" />
    <h1 style="font-size: 2.25rem; margin-top: 1.5rem; font-weight: 700; color: #0f172a;">A Journey of Discovery</h1>
    <h2 style="font-size: 1.25rem; font-weight: 500; color: #64748b; margin-top: 0.5rem; letter-spacing: 1px;">ELENA VANCE</h2>
    <div style="width: 50px; height: 3px; background-color: #38bdf8; margin: 1.5rem auto;"></div>
    <p style="font-style: italic; color: #94a3b8; font-size: 0.875rem;">Interactive Demo Book &bull; Built in AI Studio</p>
  </div>
</body>
</html>`
  );

  // 7. Chapter 1 XHTML
  zip.file(
    'OEBPS/text/chapter1.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>Chapter 1: The Magic of Books</title>
</head>
<body>
  <div style="padding: 1rem 0;">
    <h1 style="font-size: 2rem; border-bottom: 2px solid #f1f5f9; padding-bottom: 0.5rem; margin-bottom: 1.5rem; color: #0f172a; font-weight: 700;">Chapter 1: The Magic of Books</h1>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">Books are the quietest and most constant of friends; they are the most accessible and wisest of counselors, and the most patient of teachers. To step into a story is to leave behind the mundane concerns of the daily hours and lift one&apos;s spirit into a realm of boundless possibility.</p>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">In this digital age, the tactile joy of holding a bound volume meets the infinite flexibility of modern screens. We can carry entire libraries in our pockets, access the thoughts of long-passed philosophers, and traverse the surface of distant planets, all while resting in the comfort of a favorite armchair.</p>
    <blockquote style="border-left: 4px solid #38bdf8; padding-left: 1.25rem; font-style: italic; color: #475569; margin: 2rem 0; line-height: 1.8; background-color: #f8fafc; padding-top: 0.75rem; padding-bottom: 0.75rem; border-top-right-radius: 4px; border-bottom-right-radius: 4px;">
      &ldquo;A room without books is like a body without a soul.&rdquo;
      <br/>
      <span style="font-size: 0.875rem; font-weight: 600; color: #64748b; font-style: normal; display: block; margin-top: 0.5rem;">&mdash; Marcus Tullius Cicero</span>
    </blockquote>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">As we embark on this reader application, let it be a gateway to knowledge, relaxation, and self-enrichment. Turn the page to venture deeper into the forest of quiet thoughts.</p>
  </div>
</body>
</html>`
  );

  // 8. Chapter 2 XHTML
  zip.file(
    'OEBPS/text/chapter2.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>Chapter 2: The Silent Forest</title>
</head>
<body>
  <div style="padding: 1rem 0;">
    <h1 style="font-size: 2rem; border-bottom: 2px solid #f1f5f9; padding-bottom: 0.5rem; margin-bottom: 1.5rem; color: #0f172a; font-weight: 700;">Chapter 2: The Silent Forest</h1>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">The path wound through old-growth pine trees, their branches interlacing overhead like the ribbed vaults of some ancient cathedral. No birds sang, yet the woods were far from dead. A vibrant, expectant hush lay over the forest floor, where emerald moss clung to decaying logs and damp earth exhaled a rich, herbal perfume.</p>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">Elena stopped and listened. Behind the silence was a deep, rhythmic murmur &mdash; the sighing of the canopy high above as it caught the high-altitude winds. It sounded like the breathing of a sleeping giant, slow, rhythmic, and ancient.</p>
    <h2 style="font-size: 1.5rem; color: #1e293b; margin-top: 2rem; margin-bottom: 1rem; font-weight: 600;">The Wayfarer&apos;s Guide</h2>
    <p style="margin-bottom: 1.25rem; line-height: 1.8;">When walking through the silent forest, one must adhere to three sacred rules:</p>
    <ol style="margin-left: 1.5rem; margin-bottom: 1.25rem; list-style-type: decimal; line-height: 1.8; padding-left: 1rem;">
      <li style="margin-bottom: 0.5rem; padding-left: 0.25rem;"><strong>Step softly:</strong> The creatures of the wood are shy and startle easily. Let your footfall blend with the rustling needles underfoot.</li>
      <li style="margin-bottom: 0.5rem; padding-left: 0.25rem;"><strong>Listen deeply:</strong> The forest speaks in whispers. A cracking twig, a rustling branch, the hum of a distant brook.</li>
      <li style="margin-bottom: 0.5rem; padding-left: 0.25rem;"><strong>Leave no trace:</strong> Take only memories, leave only light steps.</li>
    </ol>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">She took a deep breath, adjusted the straps of her pack, and stepped forward. She knew that beyond this ridge lay the ruins of the ancient library, and with it, the answers she had spent half her life seeking.</p>
  </div>
</body>
</html>`
  );

  // 9. Chapter 3 XHTML
  zip.file(
    'OEBPS/text/chapter3.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>Chapter 3: The Library of Alexandria</title>
</head>
<body>
  <div style="padding: 1rem 0;">
    <h1 style="font-size: 2rem; border-bottom: 2px solid #f1f5f9; padding-bottom: 0.5rem; margin-bottom: 1.5rem; color: #0f172a; font-weight: 700;">Chapter 3: The Library of Alexandria</h1>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">Imagine a place where all the world&apos;s wisdom gathered under a single roof. The Great Library of Alexandria, founded in the third century BCE under the patronage of the Ptolemaic dynasty, was not merely a collection of books; it was the intellectual powerhouse of the classical Mediterranean.</p>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">At its peak, the library housed hundreds of thousands of papyrus scrolls, cataloging mathematics, astronomy, poetry, history, and medicine. Scholars like Eratosthenes (who calculated the Earth&apos;s circumference with astonishing accuracy) and Euclid (the father of geometry) walked its colonnaded halls, debating the laws of the universe under the shadow of marble statues.</p>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">But what truly made Alexandria unique was its aggressive acquisition policy. Every ship entering the busy harbor of Alexandria was searched &mdash; not for contraband or gold, but for books. Any scrolls found were confiscated, copied by master scribes, and the copies returned to the owners, while the library kept the originals.</p>
    <p style="text-indent: 2em; margin-bottom: 1.25rem; line-height: 1.8;">Though the great library was lost to fires and political upheavals over the centuries, its legacy persists. It stands as a timeless symbol of humanity&apos;s insatiable quest for knowledge and our collective effort to preserve the light of reason against the darkness of ignorance.</p>
    
    <div style="margin-top: 3rem; padding: 1.5rem; background-color: #f0fdf4; border: 1px dashed #bbf7d0; border-radius: 8px; font-size: 0.95rem; color: #166534; line-height: 1.7; text-align: center;">
      <strong>🎉 Congratulations!</strong> You have finished reading the sample book!
      <br />
      Feel free to click <strong>&quot;Library&quot;</strong> in the top header and upload any <code>.epub</code> files from your device to build your personal bookshelf!
    </div>
  </div>
</body>
</html>`
  );

  return await zip.generateAsync({ type: 'arraybuffer' });
}
