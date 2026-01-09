
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { StoryDisplay } from './components/StoryDisplay';
import { generateSummary, getOfflineStories, deleteOfflineStory } from './services/geminiService';
import { BookSummary, AppStatus } from './types';

const CATEGORIES = [
  { 
    id: 'novels', 
    name: 'روايات', 
    icon: '📚', 
    suggestions: [
      { title: 'الفيل الأزرق', image: 'https://m.media-amazon.com/images/I/41Dq-VqM7hL._SY445_SX342_.jpg' },
      { title: 'ثلاثية غرناطة', image: 'https://m.media-amazon.com/images/I/513D9Wshb1L._SY445_SX342_.jpg' },
      { title: 'تراب الماس', image: 'https://m.media-amazon.com/images/I/41YhA26T-9L._SY445_SX342_.jpg' },
      { title: 'يوتوبيا', image: 'https://m.media-amazon.com/images/I/412pL9iR-aL._SY445_SX342_.jpg' },
    ] 
  },
  { 
    id: 'literary', 
    name: 'كتب أدبية', 
    icon: '✍️', 
    suggestions: [
      { title: 'حديث الصباح والمساء', image: 'https://m.media-amazon.com/images/I/81A+Hj72MGL.jpg' },
      { title: 'الأجنحة المتكسرة', image: 'https://m.media-amazon.com/images/I/51R8+x-wWkL._SY445_SX342_.jpg' },
      { title: 'في قلبي أنثى عبرية', image: 'https://m.media-amazon.com/images/I/41p9kS9qBXL._SY445_SX342_.jpg' },
      { title: 'ذاكرة الجسد', image: 'https://m.media-amazon.com/images/I/41Vf+5z2NKL._SY445_SX342_.jpg' },
    ] 
  },
  { 
    id: 'history', 
    name: 'كتب تاريخ', 
    icon: '🏛️', 
    suggestions: [
      { title: 'مقدمة ابن خلدون', image: 'https://m.media-amazon.com/images/I/51I3eIInDNL._SY445_SX342_.jpg' },
      { title: 'وصف مصر', image: 'https://m.media-amazon.com/images/I/51r5D4BqSBL._SY445_SX342_.jpg' },
      { title: 'عبقرية عمر', image: 'https://m.media-amazon.com/images/I/41hYt62S0UL._SY445_SX342_.jpg' },
      { title: 'شخصية مصر', image: 'https://m.media-amazon.com/images/I/51SAsXvM8WL._SY445_SX342_.jpg' },
    ] 
  },
  { 
    id: 'mystery', 
    name: 'غموض ورعب', 
    icon: '💀', 
    suggestions: [
      { title: 'لوكاندة بير الوطاويط', image: 'https://m.media-amazon.com/images/I/51r-78X8LSL._SY445_SX342_.jpg' },
      { title: 'ما وراء الطبيعة', image: 'https://m.media-amazon.com/images/I/51+n4669+RL._SY445_SX342_.jpg' },
      { title: 'صانع الظلام', image: 'https://m.media-amazon.com/images/I/41D8Bv-O5NL._SY445_SX342_.jpg' },
      { title: 'انتيخريستوس', image: 'https://m.media-amazon.com/images/I/41U8u+sS7YL._SY445_SX342_.jpg' },
    ] 
  },
  { 
    id: 'science', 
    name: 'كتب علمية', 
    icon: '🔬', 
    suggestions: [
      { title: 'تاريخ موجز للزمان', image: 'https://m.media-amazon.com/images/I/91r6bX-fKPL.jpg' },
      { title: 'الكون كارل ساجان', image: 'https://m.media-amazon.com/images/I/91K1-4X35DL.jpg' },
      { title: 'الجين تاريخ حميم', image: 'https://m.media-amazon.com/images/I/81xUe7vL71L.jpg' },
      { title: 'سيفين بريف ليسونز', image: 'https://m.media-amazon.com/images/I/41G8fX6e-WL._SY445_SX342_.jpg' },
    ] 
  },
  { 
    id: 'self-help', 
    name: 'تنمية ذاتية', 
    icon: '💡', 
    suggestions: [
      { title: 'العادات الذرية', image: 'https://m.media-amazon.com/images/I/81bgE7F74ML.jpg' },
      { title: 'فن اللامبالاة', image: 'https://m.media-amazon.com/images/I/71u96V2W6HL.jpg' },
      { title: 'الأب الغني والأب الفقير', image: 'https://m.media-amazon.com/images/I/81bsw6fnUiL.jpg' },
    ] 
  },
];

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [summary, setSummary] = useState<BookSummary | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [offlineStories, setOfflineStories] = useState<any[]>([]);

  useEffect(() => {
    loadOfflineStories();
  }, [status]);

  const loadOfflineStories = async () => {
    const stories = await getOfflineStories();
    setOfflineStories(stories);
  };

  const handleSearch = async (bookName: string) => {
    if (!bookName.trim()) return;
    setInput(bookName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      setStatus(AppStatus.LOADING);
      const result = await generateSummary(bookName);
      setSummary(result);
      setStatus(AppStatus.SUCCESS);
    } catch (error) {
      console.error("Error:", error);
      setStatus(AppStatus.ERROR);
    }
  };

  const handleBack = () => {
    setStatus(AppStatus.IDLE);
    setSummary(null);
    setInput('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadOffline = (story: any) => {
    setSummary(story);
    setStatus(AppStatus.SUCCESS);
  };

  const handleDelete = async (e: React.MouseEvent, title: string) => {
    e.stopPropagation();
    await deleteOfflineStory(title);
    loadOfflineStories();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(input);
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto mt-10 md:mt-20">
        {status !== AppStatus.SUCCESS && (
          <>
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-6xl font-black text-orange-950 mb-6 title-font leading-tight">
                أي كتاب نفسك تقرأه، <br/><span className="text-orange-600">هحكيهولك بالمصري!</span>
              </h2>
              <p className="text-xl text-orange-900/70 font-medium">
                اكتب اسم الرواية أو الكتاب اللي شاغل بالك، وإحنا هنلخصهولك في حكاية ممتعة وسهلة.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="relative group mb-12 max-w-2xl mx-auto">
              <div className="absolute -inset-1 bg-gradient-to-r from-orange-400 to-amber-400 rounded-3xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative flex flex-col md:flex-row gap-4 bg-white p-3 rounded-3xl shadow-xl border border-orange-100">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="اسم الكتاب أو الرواية.."
                  className="flex-grow bg-transparent px-6 py-4 text-xl outline-none text-right font-medium text-orange-950 placeholder:text-orange-200"
                  required
                />
                <button
                  type="submit"
                  disabled={status === AppStatus.LOADING}
                  className="bg-orange-600 text-white px-10 py-4 rounded-2xl text-xl font-bold hover:bg-orange-700 transition-colors shadow-lg active:scale-95 disabled:opacity-50"
                >
                  {status === AppStatus.LOADING ? (
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>بجمع..</span>
                    </div>
                  ) : 'احكيلي'}
                </button>
              </div>
            </form>

            {offlineStories.length > 0 && status === AppStatus.IDLE && (
              <div className="mb-12 animate-in fade-in slide-in-from-right-10 duration-700">
                <h3 className="text-2xl font-black text-orange-950 mb-6 flex items-center gap-2">
                  <span className="p-2 bg-green-100 rounded-lg text-green-600">💾</span>
                  حكاياتي المحفوظة (بدون نت)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {offlineStories.map((story) => (
                    <div 
                      key={story.title} 
                      onClick={() => loadOffline(story)}
                      className="bg-white p-5 rounded-3xl border-2 border-green-100 hover:border-green-300 shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 bg-green-500 text-white px-3 py-1 text-[10px] font-bold rounded-br-xl">OFFLINE</div>
                      <h4 className="font-black text-lg text-orange-950 group-hover:text-green-600 mb-1">{story.title}</h4>
                      <p className="text-orange-900/60 text-sm font-bold">بقلم: {story.author}</p>
                      <button 
                        onClick={(e) => handleDelete(e, story.title)}
                        className="absolute bottom-4 left-4 text-red-300 hover:text-red-500 transition-colors"
                        title="مسح من المحفوظات"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {status === AppStatus.IDLE && (
              <div className="animate-in fade-in duration-500">
                <h3 className="text-2xl font-black text-orange-950 mb-6 text-center">استكشف حسب التصنيف</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                      className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 ${
                        selectedCategory === cat.id
                        ? 'bg-orange-600 border-orange-600 text-white shadow-lg scale-105'
                        : 'bg-white border-orange-100 text-orange-950 hover:border-orange-300'
                      }`}
                    >
                      <span className="text-4xl">{cat.icon}</span>
                      <span className="font-bold text-sm leading-tight">{cat.name}</span>
                    </button>
                  ))}
                </div>

                {selectedCategory && (
                  <div className="animate-in zoom-in-95 duration-300 mb-20">
                    <div className="flex items-center justify-between mb-8">
                       <h4 className="text-2xl font-black text-orange-950">
                        اقتراحات في <span className="text-orange-600">{CATEGORIES.find(c => c.id === selectedCategory)?.name}</span>:
                      </h4>
                      <button onClick={() => setSelectedCategory(null)} className="text-orange-900/40 hover:text-orange-900 font-bold text-sm uppercase">إغلاق</button>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-8">
                      {CATEGORIES.find(c => c.id === selectedCategory)?.suggestions.map((book) => (
                        <button
                          key={book.title}
                          onClick={() => handleSearch(book.title)}
                          className="group flex flex-col text-right gap-3 focus:outline-none"
                        >
                          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl shadow-lg group-hover:shadow-2xl transition-all duration-300 group-hover:-translate-y-2 bg-slate-100 border border-orange-50">
                            <img 
                              src={book.image} 
                              alt={book.title} 
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1543004218-ee1411043384?q=80&w=400&auto=format&fit=crop';
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                               <span className="text-white text-xs font-black bg-orange-600 px-3 py-1.5 rounded-lg shadow-lg">احكيلي ده يا برنس</span>
                            </div>
                          </div>
                          <span className="font-black text-orange-950 group-hover:text-orange-600 transition-colors px-1 leading-tight text-base">
                            {book.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {status === AppStatus.ERROR && (
          <div className="mt-8 flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-500">
            <div className="p-8 bg-red-50 text-red-700 rounded-[35px] border border-red-100 text-center font-bold shadow-xl max-w-md">
              <span className="text-5xl block mb-4">😅</span>
              معلش، الحكاية طارت مني! جرب تكتب اسم الكتاب صح أو جرب كمان شوية.
            </div>
            <button 
              onClick={handleBack}
              className="bg-orange-600 text-white px-8 py-3 rounded-2xl font-black shadow-lg hover:bg-orange-700 transition-all active:scale-95"
            >
              رجوع للرئيسية
            </button>
          </div>
        )}

        {status === AppStatus.SUCCESS && summary && (
          <StoryDisplay summary={summary} onSearch={handleSearch} onBack={handleBack} />
        )}
      </div>
    </Layout>
  );
};

export default App;
