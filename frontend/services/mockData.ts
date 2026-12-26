import {
  KnownWord,
  PartOfSpeech,
  ReaderDocument,
  ReviewHistoryEntry,
  ScanAnalysisResult,
  UserProfile,
  VocabWord,
} from '@/types';

export const PREVIEW_USER: UserProfile = {
  id: 'preview-user-alex',
  name: 'Alex Nguyen',
  firstName: 'Alex',
  email: 'alex@bebetter.app',
  avatarUrl: '/images/avatar-alex.jpg',
};

export const SAMPLE_SCAN_TEXT =
  'Urban communities become more resilient when neighbors share practical resources and knowledge. Over time, local initiatives help newcomers assimilate into daily life while encouraging sustainable habits. Small reading groups can also enhance confidence with everyday English.';

export const SAMPLE_SCAN_RESULT: ScanAnalysisResult = {
  title: 'Building Stronger Communities Through Reading',
  text: SAMPLE_SCAN_TEXT,
  candidates: [
    {
      word: 'Resilient',
      partOfSpeech: 'adjective',
      vietnameseMeaning: 'Kiên cường, có khả năng phục hồi',
      contextSentence:
        'Urban communities become more resilient when neighbors share practical resources and knowledge.',
    },
    {
      word: 'Assimilate',
      partOfSpeech: 'verb',
      vietnameseMeaning: 'Tiếp thu, đồng hóa',
      contextSentence:
        'Over time, local initiatives help newcomers assimilate into daily life while encouraging sustainable habits.',
    },
    {
      word: 'Sustainable',
      partOfSpeech: 'adjective',
      vietnameseMeaning: 'Bền vững',
      contextSentence:
        'Over time, local initiatives help newcomers assimilate into daily life while encouraging sustainable habits.',
    },
    {
      word: 'Enhance',
      partOfSpeech: 'verb',
      vietnameseMeaning: 'Nâng cao, cải thiện',
      contextSentence:
        'Small reading groups can also enhance confidence with everyday English.',
    },
    {
      word: 'Initiative',
      partOfSpeech: 'noun',
      vietnameseMeaning: 'Sáng kiến',
      contextSentence:
        'Over time, local initiatives help newcomers assimilate into daily life while encouraging sustainable habits.',
    },
  ],
};

export const INITIAL_SAVED_WORDS: VocabWord[] = [
  {
    id: 'w-resilient',
    word: 'Resilient',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Kiên cường, có khả năng phục hồi',
    contextSentence:
      'Urban communities become more resilient when neighbors share practical resources and knowledge.',
    status: 'learning',
    dueToday: true,
    createdAt: '2026-12-20',
  },
  {
    id: 'w-assimilate',
    word: 'Assimilate',
    partOfSpeech: 'verb',
    vietnameseMeaning: 'Tiếp thu, đồng hóa',
    contextSentence:
      'It takes steady practice to assimilate new idioms into everyday conversation.',
    status: 'new',
    dueToday: true,
    createdAt: '2026-12-22',
  },
  {
    id: 'w-sustainable',
    word: 'Sustainable',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Bền vững',
    contextSentence:
      'Building a sustainable daily reading habit is easier with ten-minute sessions.',
    status: 'mastered',
    dueToday: false,
    createdAt: '2026-12-10',
  },
  {
    id: 'w-enhance',
    word: 'Enhance',
    partOfSpeech: 'verb',
    vietnameseMeaning: 'Nâng cao, cải thiện',
    contextSentence:
      'Listening to short podcasts can enhance your comprehension of spoken English.',
    status: 'learning',
    dueToday: true,
    createdAt: '2026-12-18',
  },
  {
    id: 'w-perspective',
    word: 'Perspective',
    partOfSpeech: 'noun',
    vietnameseMeaning: 'Góc nhìn, quan điểm',
    contextSentence:
      'Reading essays from diverse authors gives you a fresh perspective on daily life.',
    status: 'new',
    dueToday: true,
    createdAt: '2026-12-23',
  },
  {
    id: 'w-consistent',
    word: 'Consistent',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Nhất quán, kiên định',
    contextSentence:
      'Consistent effort every morning matters more than cramming once a week.',
    status: 'mastered',
    dueToday: false,
    createdAt: '2026-12-08',
  },
  {
    id: 'w-initiative',
    word: 'Initiative',
    partOfSpeech: 'noun',
    vietnameseMeaning: 'Sáng kiến',
    contextSentence:
      'Over time, local initiatives help newcomers feel welcome in their neighborhood.',
    status: 'learning',
    dueToday: true,
    createdAt: '2026-12-19',
  },
  {
    id: 'w-articulate',
    word: 'Articulate',
    partOfSpeech: 'verb',
    vietnameseMeaning: 'Diễn đạt rõ ràng, mạch lạc',
    contextSentence:
      'Writing short summaries helps you articulate complex thoughts more naturally.',
    status: 'learning',
    dueToday: true,
    createdAt: '2026-12-17',
  },
  {
    id: 'w-pragmatic',
    word: 'Pragmatic',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Thực dụng, thực tế',
    contextSentence:
      'She took a pragmatic approach to balancing full-time work with evening classes.',
    status: 'new',
    dueToday: true,
    createdAt: '2026-12-24',
  },
  {
    id: 'w-comprehend',
    word: 'Comprehend',
    partOfSpeech: 'verb',
    vietnameseMeaning: 'Hiểu thấu, lĩnh hội',
    contextSentence:
      'Context clues make it easier to comprehend unfamiliar expressions while reading.',
    status: 'mastered',
    dueToday: false,
    createdAt: '2026-12-06',
  },
  {
    id: 'w-gradually',
    word: 'Gradually',
    partOfSpeech: 'adverb',
    vietnameseMeaning: 'Dần dần, từng bước một',
    contextSentence:
      'Your listening speed will gradually improve as you expose yourself to natural speech.',
    status: 'mastered',
    dueToday: false,
    createdAt: '2026-12-05',
  },
  {
    id: 'w-nuance',
    word: 'Nuance',
    partOfSpeech: 'noun',
    vietnameseMeaning: 'Sắc thái tinh tế',
    contextSentence:
      'Paying attention to tone reveals the nuance behind everyday English phrases.',
    status: 'learning',
    dueToday: true,
    createdAt: '2026-12-21',
  },
  {
    id: 'w-deliberate',
    word: 'Deliberate',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Có chủ đích, thận trọng',
    contextSentence:
      'Deliberate practice turns passive recognition into confident active recall.',
    status: 'new',
    dueToday: true,
    createdAt: '2026-12-24',
  },
  {
    id: 'w-retain',
    word: 'Retain',
    partOfSpeech: 'verb',
    vietnameseMeaning: 'Ghi nhớ, giữ lại',
    contextSentence:
      'Spaced review sessions help learners retain useful vocabulary over months.',
    status: 'learning',
    dueToday: true,
    createdAt: '2026-12-16',
  },
  {
    id: 'w-adaptable',
    word: 'Adaptable',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Có khả năng thích nghi',
    contextSentence:
      'Adaptable students adjust their study routine whenever their schedule changes.',
    status: 'mastered',
    dueToday: false,
    createdAt: '2026-12-04',
  },
  {
    id: 'w-foster',
    word: 'Foster',
    partOfSpeech: 'verb',
    vietnameseMeaning: 'Nuôi dưỡng, thúc đẩy',
    contextSentence:
      'Small discussion groups foster trust and encourage everyone to speak.',
    status: 'new',
    dueToday: true,
    createdAt: '2026-12-23',
  },
  {
    id: 'w-concise',
    word: 'Concise',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Ngắn gọn, súc tích',
    contextSentence:
      'A concise explanation is often far more memorable than a long lecture.',
    status: 'learning',
    dueToday: true,
    createdAt: '2026-12-15',
  },
  {
    id: 'w-frequently',
    word: 'Frequently',
    partOfSpeech: 'adverb',
    vietnameseMeaning: 'Thường xuyên',
    contextSentence:
      'Words you encounter frequently in real articles stick in memory fastest.',
    status: 'mastered',
    dueToday: false,
    createdAt: '2026-12-01',
  },
];

export const INITIAL_KNOWN_WORDS: KnownWord[] = [
  {
    id: 'k-collaborate',
    word: 'Collaborate',
    partOfSpeech: 'verb',
    vietnameseMeaning: 'Hợp tác, cộng tác',
    contextSentence: 'Teams collaborate better when goals are clearly written down.',
    markedAt: '2026-12-14',
  },
  {
    id: 'k-practical',
    word: 'Practical',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Thực tế, thiết thực',
    contextSentence:
      'Urban communities become more resilient when neighbors share practical resources and knowledge.',
    markedAt: '2026-12-12',
  },
  {
    id: 'k-community',
    word: 'Community',
    partOfSpeech: 'noun',
    vietnameseMeaning: 'Cộng đồng',
    contextSentence: 'A supportive community motivates everyone to keep learning.',
    markedAt: '2026-12-10',
  },
  {
    id: 'k-reliable',
    word: 'Reliable',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Đáng tin cậy',
    contextSentence: 'She became a reliable partner on every group presentation.',
    markedAt: '2026-12-09',
  },
  {
    id: 'k-confidence',
    word: 'Confidence',
    partOfSpeech: 'noun',
    vietnameseMeaning: 'Sự tự tin',
    contextSentence: 'Small reading groups can also enhance confidence with everyday English.',
    markedAt: '2026-12-08',
  },
  {
    id: 'k-knowledge',
    word: 'Knowledge',
    partOfSpeech: 'noun',
    vietnameseMeaning: 'Kiến thức',
    contextSentence: 'Sharing practical knowledge strengthens the whole group.',
    markedAt: '2026-12-07',
  },
  {
    id: 'k-habit',
    word: 'Habit',
    partOfSpeech: 'noun',
    vietnameseMeaning: 'Thói quen',
    contextSentence: 'Reading every evening quickly turns into an effortless habit.',
    markedAt: '2026-12-05',
  },
  {
    id: 'k-everyday',
    word: 'Everyday',
    partOfSpeech: 'adjective',
    vietnameseMeaning: 'Hằng ngày, thông thường',
    contextSentence: 'Everyday conversations provide the most useful vocabulary.',
    markedAt: '2026-12-04',
  },
];

export const INITIAL_REVIEW_HISTORY: ReviewHistoryEntry[] = [
  { id: 'rh-1', dateLabel: 'Dec 24, 2026', wordsReviewed: 18 },
  { id: 'rh-2', dateLabel: 'Dec 22, 2026', wordsReviewed: 15 },
  { id: 'rh-3', dateLabel: 'Dec 20, 2026', wordsReviewed: 22 },
  { id: 'rh-4', dateLabel: 'Dec 18, 2026', wordsReviewed: 12 },
];

export const INITIAL_READER_DOCUMENT: ReaderDocument = {
  title: 'Building Stronger Communities Through Reading',
  paragraphs: [
    'Urban communities become more resilient when neighbors share practical resources and knowledge.',
    'Over time, local initiatives help newcomers assimilate into daily life while encouraging sustainable habits.',
    'Small reading groups can also enhance confidence with everyday English.',
  ],
  words: [
    {
      word: 'resilient',
      partOfSpeech: 'adjective',
      vietnameseMeaning: 'Kiên cường, có khả năng phục hồi',
      contextSentence:
        'Urban communities become more resilient when neighbors share practical resources and knowledge.',
      initialKind: 'suggested',
    },
    {
      word: 'practical',
      partOfSpeech: 'adjective',
      vietnameseMeaning: 'Thực tế, thiết thực',
      contextSentence:
        'Urban communities become more resilient when neighbors share practical resources and knowledge.',
      initialKind: 'known',
    },
    {
      word: 'assimilate',
      partOfSpeech: 'verb',
      vietnameseMeaning: 'Tiếp thu, đồng hóa',
      contextSentence:
        'Over time, local initiatives help newcomers assimilate into daily life while encouraging sustainable habits.',
      initialKind: 'suggested',
    },
    {
      word: 'sustainable',
      partOfSpeech: 'adjective',
      vietnameseMeaning: 'Bền vững',
      contextSentence:
        'Over time, local initiatives help newcomers assimilate into daily life while encouraging sustainable habits.',
      initialKind: 'saved',
    },
    {
      word: 'enhance',
      partOfSpeech: 'verb',
      vietnameseMeaning: 'Nâng cao, cải thiện',
      contextSentence:
        'Small reading groups can also enhance confidence with everyday English.',
      initialKind: 'suggested',
    },
  ],
};

export function capitalizeWord(word: string): string {
  const trimmed = word.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function normalizePos(raw: string): PartOfSpeech {
  const lower = raw.trim().toLowerCase();
  if (lower.startsWith('verb')) return 'verb';
  if (lower.startsWith('adj')) return 'adjective';
  if (lower.startsWith('adv')) return 'adverb';
  return 'noun';
}

export function formatPosLabel(pos: PartOfSpeech): string {
  return pos.charAt(0).toUpperCase() + pos.slice(1);
}
