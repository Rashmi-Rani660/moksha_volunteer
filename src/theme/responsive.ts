import { useWindowDimensions } from 'react-native';

/** Width (px) of the mock-ups the splash and language screens were designed against. */
export const DESIGN_WIDTH = 741;

/** Keeps type and spacing sane on tablets, where width / DESIGN_WIDTH gets large. */
const MAX_SCALE = 0.75;

/** Phone width (dp) at which text is scaled exactly like everything else. */
const TEXT_REFERENCE_WIDTH = 392;

/** Extra size of `fsl` text over `fs`, for screens that need to be read at a glance. */
const LARGE_TEXT = 1.2;

/** About 1pt larger than `fs` on a phone, for Schedule, Notifications and Profile. */
const MEDIUM_TEXT = 1.09;

/** Even larger text for the progress / summary screens, which are read in the field. */
const PROGRESS_TEXT = 1.55;

/** Documents screens (Shared / My Uploads): a bit larger than `fsl`. */
const DOCS_TEXT = 1.35;

/** Narrow phones get up to this much extra text size so they stay readable. */
const MAX_TEXT_BOOST = 1.15;

/**
 * Scales a pixel value measured on the design mock-up to the current screen.
 * `s(36)` is a 36px font on the mock-up, whatever the device width is.
 * `fs(18)` does the same for text, with a little extra size on narrow phones.
 */
export const useDesignScale = () => {
  const { width, height } = useWindowDimensions();
  const k = Math.min(width / DESIGN_WIDTH, MAX_SCALE);
  const textBoost = Math.min(Math.max(TEXT_REFERENCE_WIDTH / width, 1), MAX_TEXT_BOOST);

  return {
    width,
    height,
    k,
    s: (px: number) => px * k,
    fs: (px: number) => px * k * textBoost,
    /** Text for the five tab screens, the tab bar and the header: sized exactly like the design, no boost. */
    fst: (px: number) => px * k,
    /** Larger text for the content-heavy task screens (details, progress, summary). */
    fsm: (px: number) => px * k * textBoost * MEDIUM_TEXT,
    fsl: (px: number) => px * k * textBoost * LARGE_TEXT,
    fsd: (px: number) => px * k * textBoost * DOCS_TEXT,
    fsp: (px: number) => px * k * textBoost * PROGRESS_TEXT,
  };
};
