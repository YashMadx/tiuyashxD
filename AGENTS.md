# Quantum E-Book Reader Design Guidelines

These persistent instructions define the visual styling, palette, and layout principles for the **Quantum E-Book Library & Reader**. Any AI agent operating on this codebase must strictly adhere to these rules in every edit, component, or new feature.

## 🎨 Visual Identity: "Natural Tones" Theme
The design is built on a natural, tactile, high-contrast organic palette. Do NOT introduce raw blues, purples, or heavy digital colors. Use these exact color mappings:

- **Primary Background**: `#FDFBF7` (Soft alabaster off-white)
- **Primary Text**: `#3E3A36` (Deep warm charcoal)
- **Earthy Accent**: `#8C7A6B` (Tactile clay brown)
- **Sidebar Background**: `#F5F2ED` (Warm oat linen)
- **Soft Border**: `#E8E2D9` (Muted sand)
- **Deep Contrast Text**: `#2C2C2C` (Ink black for active reading)
- **Muted Text / Secondary details**: `#4A443F` (Earthy slate)

### Dark Mode Adaptations:
- **Dark Background**: `#25221F` (Dark roasted coffee)
- **Dark Text**: `#E6DFD5` (Warm cream)
- **Dark Borders**: `#3B3530` (Charcoal earth)
- **Dark Accent Text**: `#E1D5CB` (Sand linen)

---

## 🔠 Typography Strategy
- **Branding & Headings**: Standardized on high-contrast, elegant serif typography (`font-serif`, Lora).
- **Control Labels & Statuses**: Use structured Space Grotesk tracking (`font-sans`, uppercase with letter-spacing tracking e.g., `tracking-[0.2em]`).
- **Data/Metrics**: Standardized on `font-mono` (JetBrains Mono) for progress indicators, counters, and page metadata.

---

## 📐 Layout Constraints
- Keep all library actions clean, centered, and framed with generous breathing margins.
- Do NOT add redundant sidebars or secondary navigation layouts outside the reader's sliding Table of Contents.
- Ensure the reader progress bars and controls remain flush, centered, and aligned with the "Natural Tones" aesthetic.
