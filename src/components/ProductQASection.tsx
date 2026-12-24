import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import { Product } from '../types/store';

export type QATopic = 'fit' | 'materials' | 'shipping' | 'general';

export interface ProductAnswer {
  id: string;
  author: string;
  badge: 'NOIRÉ Specialist' | 'Verified Buyer';
  date: string;
  body: string;
  helpful: number;
}

export interface ProductQuestion {
  id: string;
  question: string;
  author: string;
  date: string;
  topic: QATopic;
  answers: ProductAnswer[];
}

interface ProductQASectionProps {
  product: Product;
}

const QA_STORAGE_KEY = 'noire_qa_v1';

function readStoredQA(): Record<string, ProductQuestion[]> {
  try {
    const raw = window.localStorage.getItem(QA_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ProductQuestion[]>;
  } catch {
    return {};
  }
}

function getSeededQuestions(product: Product): ProductQuestion[] {
  const cat = product.category;
  const brand = product.brand ?? 'NOIRÉ';
  const shortName = product.name.split('—')[0].trim();

  if (cat === 'footwear') {
    return [
      {
        id: `${product.id}-q1`,
        question: `Do the ${shortName} run true to size or should I size up?`,
        author: 'Marcus D.',
        date: '2 weeks ago',
        topic: 'fit',
        answers: [
          {
            id: `${product.id}-q1-a1`,
            author: 'NOIRÉ Footwear Team',
            badge: 'NOIRÉ Specialist',
            date: '2 weeks ago',
            body: `They run true to EU/US standard sizing. If you have wide feet or prefer thicker socks, we recommend going up half a size. Use the Size Guide above to match your foot length in cm or inches.`,
            helpful: 24,
          },
        ],
      },
      {
        id: `${product.id}-q2`,
        question: 'Are these suitable for all-day walking and light rain?',
        author: 'Elena K.',
        date: '1 month ago',
        topic: 'materials',
        answers: [
          {
            id: `${product.id}-q2-a1`,
            author: 'David R.',
            badge: 'Verified Buyer',
            date: '3 weeks ago',
            body: `Yes — the cushioned insole holds up great after 8+ hours of walking, and the ${product.material.toLowerCase()} upper shrugs off light drizzle easily. Wipe dry after heavy rain.`,
            helpful: 16,
          },
        ],
      },
      {
        id: `${product.id}-q3`,
        question: 'What is the return policy if the size does not fit?',
        author: 'Hannah L.',
        date: '1 month ago',
        topic: 'shipping',
        answers: [
          {
            id: `${product.id}-q3-a1`,
            author: 'NOIRÉ Support',
            badge: 'NOIRÉ Specialist',
            date: '1 month ago',
            body: 'You get free 30-day returns and size exchanges with a prepaid return label as long as items are unworn in their original box.',
            helpful: 11,
          },
        ],
      },
    ];
  }

  if (cat === 'electronics') {
    return [
      {
        id: `${product.id}-q1`,
        question: `What warranty coverage is included with ${brand} ${shortName}?`,
        author: 'Kevin T.',
        date: '1 week ago',
        topic: 'shipping',
        answers: [
          {
            id: `${product.id}-q1-a1`,
            author: 'NOIRÉ Tech Desk',
            badge: 'NOIRÉ Specialist',
            date: '1 week ago',
            body: 'Every unit ships factory-sealed with a 2-year hardware warranty and free 30-day returns. Proof of purchase is stored automatically in My Orders.',
            helpful: 31,
          },
        ],
      },
      {
        id: `${product.id}-q2`,
        question: 'Is this compatible with standard USB-C chargers and international voltage?',
        author: 'Sofia P.',
        date: '3 weeks ago',
        topic: 'materials',
        answers: [
          {
            id: `${product.id}-q2-a1`,
            author: 'Jason M.',
            badge: 'Verified Buyer',
            date: '2 weeks ago',
            body: 'Yes, works seamlessly with 100–240V worldwide power adapters and standard PD chargers right out of the box.',
            helpful: 19,
          },
        ],
      },
      {
        id: `${product.id}-q3`,
        question: 'How fast does delivery arrive if I order today?',
        author: 'Omar S.',
        date: '1 month ago',
        topic: 'shipping',
        answers: [
          {
            id: `${product.id}-q3-a1`,
            author: 'NOIRÉ Support',
            badge: 'NOIRÉ Specialist',
            date: '1 month ago',
            body: `${product.deliveryText}. Same-day pickup is also available at participating locations.`,
            helpful: 9,
          },
        ],
      },
    ];
  }

  return [
    {
      id: `${product.id}-q1`,
      question: `How does ${shortName} hold up with everyday use?`,
      author: 'Claire B.',
      date: '2 weeks ago',
      topic: 'materials',
      answers: [
        {
          id: `${product.id}-q1-a1`,
          author: 'NOIRÉ Product Team',
          badge: 'NOIRÉ Specialist',
          date: '2 weeks ago',
          body: `Built from ${product.material}, it is designed for durable daily use. Use the high-resolution Inspect & Zoom tool on the photo gallery to see the texture and finish up close.`,
          helpful: 18,
        },
      ],
    },
    {
      id: `${product.id}-q2`,
      question:
        cat === 'apparel' || cat === 'outerwear'
          ? 'Is the fit relaxed or slim?'
          : 'Are the dimensions accurate to what is listed?',
      author: 'Daniel W.',
      date: '3 weeks ago',
      topic: 'fit',
      answers: [
        {
          id: `${product.id}-q2-a1`,
          author: 'Maya N.',
          badge: 'Verified Buyer',
          date: '3 weeks ago',
          body:
            cat === 'apparel' || cat === 'outerwear'
              ? 'True tailored fit — roomy enough to layer a light sweater underneath without feeling boxy. Checking the Size Guide chart makes picking your exact fit easy.'
              : 'Spot on with the specifications table. Looks even sharper in person than in the photos.',
          helpful: 14,
        },
      ],
    },
    {
      id: `${product.id}-q3`,
      question: 'Does this include free returns and warranty protection?',
      author: 'Lucas G.',
      date: '1 month ago',
      topic: 'shipping',
      answers: [
        {
          id: `${product.id}-q3-a1`,
          author: 'NOIRÉ Support',
          badge: 'NOIRÉ Specialist',
          date: '1 month ago',
          body: 'Yes — free 30-day returns with prepaid labels and 2-year quality protection are included automatically with your order.',
          helpful: 12,
        },
      ],
    },
  ];
}

const TOPIC_LABELS: Record<'all' | QATopic, string> = {
  all: 'All Questions',
  fit: 'Fit & Sizing',
  materials: 'Materials & Care',
  shipping: 'Shipping & Warranty',
  general: 'General',
};

export function ProductQASection({ product }: ProductQASectionProps) {
  const [storedMap, setStoredMap] = useState<Record<string, ProductQuestion[]>>(() => readStoredQA());
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [topicFilter, setTopicFilter] = useState<'all' | QATopic>('all');
  const [query, setQuery] = useState('');
  const [askOpen, setAskOpen] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newTopic, setNewTopic] = useState<QATopic>('general');
  const [submittedNote, setSubmittedNote] = useState(false);

  // Inline answer composer state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [replyAuthor, setReplyAuthor] = useState('');

  // Persist updates to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(storedMap));
    } catch {
      // Ignore quota errors
    }
  }, [storedMap]);

  // Seed initial question list for this product if missing
  const allQuestions = useMemo(() => {
    const existing = storedMap[product.id];
    if (existing && existing.length > 0) return existing;
    return getSeededQuestions(product);
  }, [storedMap, product]);

  // Auto-open the first question when switching products
  useEffect(() => {
    const firstId = allQuestions[0]?.id;
    setOpenIds(firstId ? [firstId] : []);
    setAskOpen(false);
    setSubmittedNote(false);
    setReplyingToId(null);
    setTopicFilter('all');
    setQuery('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const filteredQuestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (topicFilter !== 'all' && item.topic !== topicFilter) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answers.some((a) => a.body.toLowerCase().includes(q))
      );
    });
  }, [allQuestions, topicFilter, query]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allExpanded =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((q) => openIds.includes(q.id));

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIds([]);
    } else {
      setOpenIds(filteredQuestions.map((q) => q.id));
    }
  };

  const ensureProductBucket = (prev: Record<string, ProductQuestion[]>) => {
    return prev[product.id] && prev[product.id].length > 0
      ? prev[product.id]
      : getSeededQuestions(product);
  };

  const handleAskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanQ = newQuestion.trim();
    if (cleanQ.length < 6) return;
    const newItem: ProductQuestion = {
      id: `${product.id}-q-${Date.now()}`,
      question: cleanQ.endsWith('?') ? cleanQ : `${cleanQ}?`,
      author: newAuthor.trim() || 'Shopper',
      date: 'Just now',
      topic: newTopic,
      answers: [
        {
          id: `ans-${Date.now()}`,
          author: 'NOIRÉ Support',
          badge: 'NOIRÉ Specialist',
          date: 'Auto-acknowledged',
          body: `Thanks for asking about ${product.name.split('—')[0].trim()}! Our product specialists typically post a verified response within 2–4 hours. Other shoppers who own this item can also reply below.`,
          helpful: 1,
        },
      ],
    };
    setStoredMap((prev) => ({
      ...prev,
      [product.id]: [newItem, ...ensureProductBucket(prev)],
    }));
    setOpenIds((prev) => [newItem.id, ...prev]);
    setNewQuestion('');
    setNewAuthor('');
    setAskOpen(false);
    setSubmittedNote(true);
    setTopicFilter('all');
  };

  const handleAddAnswer = (questionId: string, e: FormEvent) => {
    e.preventDefault();
    const clean = replyBody.trim();
    if (!clean) return;
    const answer: ProductAnswer = {
      id: `ans-${Date.now()}`,
      author: replyAuthor.trim() || 'Verified Shopper',
      badge: 'Verified Buyer',
      date: 'Just now',
      body: clean,
      helpful: 0,
    };
    setStoredMap((prev) => ({
      ...prev,
      [product.id]: ensureProductBucket(prev).map((q) =>
        q.id === questionId ? { ...q, answers: [...q.answers, answer] } : q
      ),
    }));
    setReplyBody('');
    setReplyAuthor('');
    setReplyingToId(null);
  };

  const handleUpvoteAnswer = (questionId: string, answerId: string) => {
    setStoredMap((prev) => ({
      ...prev,
      [product.id]: ensureProductBucket(prev).map((q) =>
        q.id === questionId
          ? {
              ...q,
              answers: q.answers.map((a) =>
                a.id === answerId ? { ...a, helpful: a.helpful + 1 } : a
              ),
            }
          : q
      ),
    }));
  };

  return (
    <section
      id="customer-qa"
      aria-label="Customer Questions and Answers"
      className="mt-8 bg-white rounded-2xl border border-[#DDE2EA] p-5 md:p-6 scroll-mt-32"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F2F4F7]">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#1D2433]">
            Customer Questions &amp; Answers
          </h2>
          <p className="text-xs text-[#5A6478] mt-0.5 tabular-nums">
            {allQuestions.length} {allQuestions.length === 1 ? 'question' : 'questions'} with verified answers from specialists &amp; buyers
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {filteredQuestions.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="h-9 px-3.5 rounded-full border border-[#DDE2EA] text-xs font-bold text-[#1D2433] hover:border-[#0071CE] transition-colors"
            >
              {allExpanded ? 'Collapse all' : 'Expand all'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setAskOpen((o) => !o);
              setSubmittedNote(false);
            }}
            className="h-9 px-4 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>{askOpen ? 'Cancel' : 'Ask a question'}</span>
          </button>
        </div>
      </div>

      {submittedNote && (
        <div className="mt-4 px-4 py-3 rounded-xl bg-[#E8F5EE] border border-[#0E7B3F]/20 text-[#0E7B3F] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Your question was posted and saved to this product page.</span>
        </div>
      )}

      {/* Ask a Question Composer */}
      {askOpen && (
        <form
          onSubmit={handleAskSubmit}
          className="mt-4 p-4 rounded-xl bg-[#F8FAFD] border border-[#DDE2EA] space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="qa-author" className="block text-xs font-bold text-[#1D2433] mb-1">
                Your name (optional)
              </label>
              <input
                id="qa-author"
                type="text"
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="e.g., Jordan M."
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#DDE2EA] text-xs text-[#1D2433] focus:outline-none focus:border-[#0071CE]"
              />
            </div>
            <div>
              <label htmlFor="qa-topic" className="block text-xs font-bold text-[#1D2433] mb-1">
                Topic
              </label>
              <select
                id="qa-topic"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value as QATopic)}
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#DDE2EA] text-xs font-semibold text-[#1D2433] focus:outline-none focus:border-[#0071CE]"
              >
                <option value="fit">Fit &amp; Sizing</option>
                <option value="materials">Materials &amp; Care</option>
                <option value="shipping">Shipping &amp; Warranty</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="qa-question" className="block text-xs font-bold text-[#1D2433] mb-1">
              Your question about this item
            </label>
            <textarea
              id="qa-question"
              required
              minLength={6}
              rows={2}
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Ask about sizing, fabric durability, compatibility, or delivery..."
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#DDE2EA] text-xs text-[#1D2433] focus:outline-none focus:border-[#0071CE]"
            />
          </div>

          <button
            type="submit"
            className="h-9 px-5 rounded-full bg-[#0071CE] hover:bg-[#004C91] text-white text-xs font-extrabold transition-colors"
          >
            Post question
          </button>
        </form>
      )}

      {/* Search + Topic Filter Pills */}
      <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[#5A6478] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions & answers..."
            aria-label="Search customer questions and answers"
            className="w-full h-9 pl-8 pr-3 rounded-full border border-[#DDE2EA] bg-[#F8FAFD] text-xs text-[#1D2433] focus:outline-none focus:bg-white focus:border-[#0071CE]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(Object.keys(TOPIC_LABELS) as Array<'all' | QATopic>).map((topic) => {
            const active = topicFilter === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setTopicFilter(topic)}
                className={`h-8 px-3 rounded-full text-xs font-bold border whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1D2433] border-[#1D2433] text-white'
                    : 'bg-white border-[#DDE2EA] text-[#1D2433] hover:border-[#0071CE]'
                }`}
              >
                {TOPIC_LABELS[topic]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion List */}
      <div className="mt-4 divide-y divide-[#DDE2EA] border border-[#DDE2EA] rounded-xl overflow-hidden">
        {filteredQuestions.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5A6478]">
            No questions match your search. Be the first to ask above!
          </div>
        ) : (
          filteredQuestions.map((item) => {
            const isOpen = openIds.includes(item.id);
            return (
              <div key={item.id} className="bg-white">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-4 py-3.5 text-left flex items-start justify-between gap-3 hover:bg-[#F8FAFD] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#EBF4FC] text-[#0071CE] text-[10px] font-extrabold uppercase tracking-wide shrink-0">
                        Q
                      </span>
                      <span className="text-sm font-bold text-[#1D2433] leading-snug">
                        {item.question}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-[#5A6478] flex-wrap">
                      <span>Asked by {item.author}</span>
                      <span>·</span>
                      <span>{item.date}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#0E7B3F]">
                        {item.answers.length} verified {item.answers.length === 1 ? 'answer' : 'answers'}
                      </span>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#5A6478] shrink-0 mt-1 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#0071CE]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 bg-[#F8FAFD] border-t border-[#F2F4F7] space-y-3">
                    {item.answers.map((ans) => (
                      <div
                        key={ans.id}
                        className="pl-3 border-l-2 border-[#0071CE] py-1 space-y-1.5"
                      >
                        <div className="flex items-center gap-2 flex-wrap text-[11px]">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#0E7B3F] text-white text-[10px] font-extrabold uppercase">
                            A
                          </span>
                          <span className="font-bold text-[#1D2433]">{ans.author}</span>
                          <span className="inline-flex items-center gap-1 text-[#0E7B3F] font-semibold">
                            <ShieldCheck className="w-3 h-3" />
                            {ans.badge}
                          </span>
                          <span className="text-[#5A6478]">· {ans.date}</span>
                        </div>
                        <p className="text-xs text-[#1D2433] leading-relaxed">{ans.body}</p>
                        <button
                          type="button"
                          onClick={() => handleUpvoteAnswer(item.id, ans.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#DDE2EA] hover:border-[#0071CE] text-[11px] font-semibold text-[#5A6478] hover:text-[#0071CE] transition-colors"
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span className="tabular-nums">Helpful ({ans.helpful})</span>
                        </button>
                      </div>
                    ))}

                    {replyingToId === item.id ? (
                      <form
                        onSubmit={(e) => handleAddAnswer(item.id, e)}
                        className="pt-2 space-y-2 max-w-xl"
                      >
                        <input
                          type="text"
                          value={replyAuthor}
                          onChange={(e) => setReplyAuthor(e.target.value)}
                          placeholder="Your name (optional)"
                          className="h-8 px-3 rounded-lg bg-white border border-[#DDE2EA] text-xs w-full sm:w-52"
                        />
                        <textarea
                          required
                          rows={2}
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          placeholder="Share your experience to help other shoppers..."
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#DDE2EA] text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="h-8 px-4 rounded-full bg-[#0071CE] text-white text-xs font-bold"
                          >
                            Submit answer
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyingToId(null)}
                            className="h-8 px-3 rounded-full text-xs font-semibold text-[#5A6478] hover:text-[#1D2433]"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReplyingToId(item.id)}
                        className="text-xs font-bold text-[#0071CE] hover:underline"
                      >
                        + Answer this question
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
