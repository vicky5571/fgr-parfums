import type { AppLanguage, HeroActId, HighlightSlotId, JournalCategory } from '../../types/index.ts';

export type HighlightStoryTranslationMap = Record<
  string,
  { chapterBadge: string; tagline: string; storyProse: string }
>;

export interface HomeMessages {
  hero: {
    pyramidNotes: ReadonlyArray<{ level: string; notes: string }>;
    act1Title: string;
    act1Body: string;
    exploreCollectionCta: string;
    act2Eyebrow: string;
    act2Title: string;
    act2Spec: string;
    act2Body: string;
    act3Title: string;
    followJourneyCta: string;
    scrollToContinue: string;
    pauseVideo: string;
    playVideo: string;
    editHeroActAria: (actNumber: HeroActId) => string;
  };
  highlights: {
    sectionAria: string;
    viewProduct: string;
    readStory: string;
    chapterPrefix: string;
    chooseChapterAria: (chapterNum: string, name: string) => string;
    pauseAutoAria: string;
    playAutoAria: string;
    playTitle: string;
    pauseTitle: string;
    prevAria: string;
    prevTitle: string;
    nextAria: string;
    nextTitle: string;
    editHighlightAria: (slotNumber: HighlightSlotId) => string;
    stories: HighlightStoryTranslationMap;
  };
  manifesto: {
    sectionAria: string;
    card1Header: string;
    card1Origin: string;
    card1Label: string;
    card1Value: string;
    card2Header: string;
    card2Batch: string;
    card2Title: string;
    card2Mood: string;
    card2Label: string;
    card2Value: string;
    metaLeftLabel: string;
    metaLeftValue: string;
    metaRightLabel: string;
    metaRightValue: string;
    eyebrow: string;
    quoteLine1: string;
    quoteLine2: string;
    quoteLine3: string;
    paragraph: string;
  };
  guide: {
    eyebrow: string;
    heading: string;
    body: string;
    cta: string;
    editSectionAria: string;
    categories: Record<JournalCategory, string>;
  };
  teasers: {
    journalEyebrow: string;
    journalFallbackTitle: string;
    journalFallbackExcerpt: string;
    journalCta: string;
    bespokeEyebrow: string;
    bespokeTitle: string;
    bespokeBody: string;
    bespokeCta: string;
    editSectionAria: string;
  };
}

export const HIGHLIGHT_STORY_TRANSLATIONS: Record<AppLanguage, HighlightStoryTranslationMap> = {
  en: {
    'hl-1': {
      chapterBadge: 'CHAPTER ONE · MEMORY 01',
      tagline: 'Sacred stillness before the world awakens.',
      storyProse:
        'A cool morning slowly warming along the pulse. Resinous calm and sacred sandalwood meet wild cardamom — a serene companion crafted to carry through the day.',
    },
    'hl-2': {
      chapterBadge: 'CHAPTER TWO · MEMORY 02',
      tagline: 'Midnight enigma wrapped in dark oud and aged patchouli.',
      storyProse:
        'When dim passageways unfold into the evening stillness. Sharp black pepper melts into smoky leather and Kalimantan oud resting close against bare skin.',
    },
    'hl-3': {
      chapterBadge: 'CHAPTER THREE · MEMORY 03',
      tagline: 'Dewy damask rose held in velvety ambergris.',
      storyProse:
        'A glistening rose petal caught in twilight calm. Graceful floral presence softened by saffron and warm ambergris leaves an unforgettable silken trail.',
    },
    'hl-4': {
      chapterBadge: 'CHAPTER FOUR · MEMORY 04',
      tagline: 'Sweet nostalgia of wild honey and heirloom Javanese tobacco.',
      storyProse:
        'A study steeped in seasoned Javanese teakwood. Cured Virginia leaf meets wild forest honey and Javanese vanilla for composed, understated authority.',
    },
  },
  id: {
    'hl-1': {
      chapterBadge: 'BABAK SATU · CHAPTER ONE',
      tagline: 'Keheningan sakral sebelum dunia terjaga.',
      storyProse:
        'Sejuknya pagi yang pelan-pelan merayap hangat. Kehangatan damar dan kayu cendana sakral berpadu dengan kapulaga liar, sebuah awal yang tenang untuk dibawa sepanjang hari.',
    },
    'hl-2': {
      chapterBadge: 'BABAK DUA · CHAPTER TWO',
      tagline: 'Misteri malam pekat dalam hembusan oud dan nilam tua.',
      storyProse:
        'Ketika pintu masuk membuka lorong malam temaram. Aroma lada hitam tajam melarut ke dalam kemewahan kulit berasap dan oud Kalimantan yang tinggal dekat di kulit.',
    },
    'hl-3': {
      chapterBadge: 'BABAK TIGA · CHAPTER THREE',
      tagline: 'Sentuhan mawar damask dalam pelukan ambergris beludru.',
      storyProse:
        'Satu gigitan kelopak mawar basah di tengah hening senja. Kelembutan bunga yang anggun, melunak oleh safron dan ambergris hangat, menciptakan jejak yang tak terlupakan.',
    },
    'hl-4': {
      chapterBadge: 'BABAK EMPAT · CHAPTER FOUR',
      tagline: 'Nostalgia manis madu dan tembakau bangsawan Jawa.',
      storyProse:
        'Aroma ruang kerja berkayu jati tua. Asap tembakau Virginia berpadu madu hutan liar dan vanila Jawa, menghadirkan wibawa yang tenang dan bersahaja.',
    },
  },
};
