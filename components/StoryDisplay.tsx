
import React, { useState, useRef, useEffect } from 'react';
import { BookSummary, StorySegment } from '../types';
import { generateSpeech, decodeAudioData, saveStoryOffline } from '../services/geminiService';

interface StoryDisplayProps {
  summary: BookSummary & { offlineAudio?: Record<number, Uint8Array> };
  onSearch: (bookName: string) => void;
  onBack: () => void;
}

export const StoryDisplay: React.FC<StoryDisplayProps> = ({ summary, onSearch, onBack }) => {
  const [activeSegmentIndex, setActiveSegmentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isDramaticMode, setIsDramaticMode] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success'>('idle');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const ambientRef = useRef<OscillatorNode | null>(null);
  const ambientGainRef = useRef<GainNode | null>(null);
  const progressIntervalRef = useRef<number | null>(null);
  const audioStartTimeRef = useRef<number>(0);
  const audioDurationRef = useRef<number>(0);
  const textContainerRef = useRef<HTMLDivElement>(null);

  const activeSegment = summary.segments[activeSegmentIndex];
  const readingProgressPercent = ((activeSegmentIndex + 1) / summary.segments.length) * 100;

  useEffect(() => {
    if (textContainerRef.current) {
      textContainerRef.current.scrollTop = 0;
    }
    stopAllAudio();
  }, [activeSegmentIndex, isDramaticMode, summary.title]);

  const stopAllAudio = () => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch(e) {}
      sourceRef.current = null;
    }
    if (ambientRef.current) {
      try { ambientRef.current.stop(); } catch(e) {}
      ambientRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setIsPlaying(false);
    setAudioProgress(0);
  };

  const handleSaveOffline = async () => {
    if (summary.offlineAudio) return;
    try {
      setIsSaving(true);
      const currentAudio = await generateSpeech(activeSegment.content, isDramaticMode);
      await saveStoryOffline(summary, { [activeSegmentIndex]: currentAudio });
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      console.error("Save error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const startAmbientSuspense = (ctx: AudioContext) => {
    if (!isDramaticMode) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 3); 
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(55, ctx.currentTime); 
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(150, ctx.currentTime);
    osc.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    ambientRef.current = osc;
    ambientGainRef.current = gain;
  };

  const handlePlayAudio = async () => {
    if (isPlaying) {
      stopAllAudio();
      return;
    }

    try {
      setIsLoadingAudio(true);
      let audioBytes: Uint8Array;
      
      if (summary.offlineAudio && summary.offlineAudio[activeSegmentIndex]) {
        audioBytes = summary.offlineAudio[activeSegmentIndex];
      } else {
        audioBytes = await generateSpeech(activeSegment.content, isDramaticMode);
      }
      
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') await ctx.resume();

      const buffer = await decodeAudioData(audioBytes, ctx);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      audioDurationRef.current = buffer.duration;
      audioStartTimeRef.current = ctx.currentTime;

      source.onended = () => {
        setIsPlaying(false);
        setAudioProgress(100);
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        if (ambientGainRef.current) {
          ambientGainRef.current.gain.linearRampToValueAtTime(0, ctx.currentTime + 2);
          setTimeout(() => stopAllAudio(), 2000);
        }
      };
      
      startAmbientSuspense(ctx);
      source.start();
      sourceRef.current = source;
      setIsPlaying(true);

      progressIntervalRef.current = window.setInterval(() => {
        const elapsed = ctx.currentTime - audioStartTimeRef.current;
        const percent = Math.min(100, (elapsed / audioDurationRef.current) * 100);
        setAudioProgress(percent);
      }, 50);

    } catch (error) {
      console.error("Audio error:", error);
    } finally {
      setIsLoadingAudio(false);
    }
  };

  return (
    <div className={`mt-6 md:mt-10 transition-all duration-1000 animate-in fade-in slide-in-from-bottom-10 ${isDramaticMode && isPlaying ? 'scale-[1.01]' : ''}`}>
      
      {/* Back Button */}
      <button 
        onClick={onBack}
        className={`mb-6 flex items-center gap-2 font-black transition-all group px-4 py-2 rounded-xl border border-transparent hover:border-orange-200/50 ${
          isDramaticMode && isPlaying ? 'text-slate-400 hover:text-white' : 'text-orange-900/60 hover:text-orange-600'
        }`}
      >
        <div className="w-8 h-8 rounded-full border-2 border-current flex items-center justify-center group-hover:bg-current group-hover:text-white transition-all">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </div>
        <span>رجوع للرئيسية</span>
      </button>

      {/* Dynamic Progress Bar */}
      <div className="w-full bg-orange-100 h-2 rounded-full mb-4 overflow-hidden shadow-inner relative">
        <div 
          className="h-full bg-orange-600 transition-all duration-500 ease-out shadow-[0_0_15px_rgba(234,88,12,0.6)]" 
          style={{ width: `${readingProgressPercent}%` }}
        />
      </div>

      <div className={`backdrop-blur-xl rounded-[40px] p-8 md:p-14 shadow-2xl border transition-all duration-1000 ${
        isDramaticMode && isPlaying 
        ? 'bg-slate-950/95 border-red-950 shadow-[0_0_80px_-20px_rgba(220,38,38,0.5)] text-white' 
        : 'bg-white/90 border-orange-100 text-slate-900'
      } mb-8`}>
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="flex-grow text-right">
            <div className="flex items-center gap-2 mb-4 justify-end">
              <span className={`px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest transition-colors ${
                isDramaticMode && isPlaying ? 'bg-red-900 text-red-100' : 'bg-orange-100 text-orange-700'
              }`}>
                {summary.genre}
              </span>
              <span className="bg-emerald-100 text-emerald-800 px-4 py-1.5 rounded-full text-[11px] font-black uppercase flex items-center gap-1.5 shadow-sm">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                تغطية كاملة للمحتوى (HD)
              </span>
              <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full text-[11px] font-black flex items-center gap-1">
                📖 {summary.totalPages} صفحة
              </span>
            </div>
            <h2 className={`text-4xl md:text-6xl font-black mb-2 transition-colors leading-tight tracking-tight ${
              isDramaticMode && isPlaying ? 'text-white' : 'text-orange-950'
            }`}>{summary.title}</h2>
            <p className={`text-2xl font-bold italic transition-colors opacity-80 ${
              isDramaticMode && isPlaying ? 'text-orange-400' : 'text-orange-800'
            }`}>بقلم: {summary.author}</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4 justify-end">
            <button 
              onClick={handleSaveOffline}
              disabled={isSaving || summary.offlineAudio !== undefined || saveStatus === 'success'}
              className={`flex items-center gap-2 px-6 py-3.5 rounded-2xl border-2 transition-all font-black text-sm active:scale-95 ${
                saveStatus === 'success' ? 'bg-green-600 border-green-600 text-white shadow-lg' : 'bg-white border-orange-100 text-orange-900 hover:border-orange-300'
              }`}
            >
              <span>{saveStatus === 'success' ? '✅ في المحفوظات' : isSaving ? 'بجهز الحكاية..' : '💾 حفظ الحكاية'}</span>
            </button>
            <button 
              onClick={() => setIsDramaticMode(!isDramaticMode)}
              className={`flex items-center gap-2 px-6 py-3.5 rounded-2xl border-2 transition-all font-black text-sm active:scale-95 ${
                isDramaticMode ? 'bg-red-600 border-red-600 text-white shadow-[0_0_20px_rgba(220,38,38,0.4)] animate-pulse' : 'bg-white border-orange-100 text-orange-900 hover:border-orange-300'
              }`}
            >
              <span className="text-xl">{isDramaticMode ? '🔥' : '🎭'}</span>
              وضع الهكاوي الدرامي
            </button>
          </div>
        </div>

        {/* Improved Navigation for potentially many segments */}
        <div className="flex overflow-x-auto pb-6 mb-10 gap-3 no-scrollbar scroll-smooth flex-row-reverse border-b border-orange-100/30">
          {summary.segments.map((segment, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSegmentIndex(idx)}
              className={`flex-shrink-0 px-6 py-4 rounded-[22px] border-2 transition-all font-black text-sm shadow-sm active:scale-95 ${
                activeSegmentIndex === idx
                ? (isDramaticMode && isPlaying ? 'bg-red-700 border-red-700 text-white scale-110' : 'bg-orange-600 border-orange-600 text-white scale-110')
                : (isDramaticMode && isPlaying ? 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300' : 'bg-white border-orange-100 text-orange-900 hover:border-orange-200')
              }`}
            >
              <span className="opacity-50 text-[9px] block mb-0.5">الجزء</span>
              {segment.pageRange}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
          <div className="lg:col-span-3 space-y-8">
            <div className={`p-8 md:p-16 rounded-[45px] border relative transition-all duration-700 flex flex-col min-h-[600px] shadow-inner ${
              isDramaticMode && isPlaying ? 'bg-black/50 border-red-900/40' : 'bg-white/80 border-orange-50'
            }`}>
              <div className="flex items-center justify-between mb-10 flex-row-reverse">
                <div className="text-right">
                  <h3 className={`text-4xl font-black transition-colors mb-2 ${
                    isDramaticMode && isPlaying ? 'text-red-500' : 'text-orange-950'
                  }`}>{activeSegment.title}</h3>
                  <div className={`text-xs font-bold px-3 py-1 rounded-lg inline-block ${
                    isDramaticMode && isPlaying ? 'bg-red-900/30 text-red-400' : 'bg-orange-100 text-orange-800'
                  }`}>
                    أحداث الصفحات {activeSegment.pageRange}
                  </div>
                </div>
                
                <button 
                  onClick={handlePlayAudio}
                  disabled={isLoadingAudio}
                  className={`p-6 rounded-full transition-all shadow-xl active:scale-90 relative group ${
                    isPlaying ? 'bg-red-600 text-white shadow-[0_0_30px_rgba(220,38,38,0.6)]' : 'bg-orange-600 text-white hover:bg-orange-700'
                  } disabled:opacity-50`}
                >
                  {isLoadingAudio ? (
                    <div className="h-8 w-8 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : isPlaying ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="4" height="12" rx="1.5" /><rect x="14" y="6" width="4" height="12" rx="1.5" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Progress Slider */}
              <div className="mb-12 h-2 w-full bg-slate-200/30 rounded-full overflow-hidden shadow-inner">
                <div 
                  className={`h-full transition-all duration-100 ease-linear rounded-full ${isPlaying ? (isDramaticMode ? 'bg-red-500 shadow-[0_0_10px_#ef4444]' : 'bg-orange-500 shadow-[0_0_10px_#f97316]') : 'bg-transparent'}`}
                  style={{ width: `${audioProgress}%` }}
                />
              </div>

              {/* Ultra Detailed Text Area */}
              <div 
                ref={textContainerRef}
                className={`story-text text-2xl md:text-3xl leading-[1.8] text-right overflow-y-auto max-h-[750px] pr-6 pl-2 custom-scrollbar transition-all duration-700 ${
                  isDramaticMode && isPlaying ? 'text-slate-100 font-medium' : 'text-slate-900'
                }`}
              >
                {activeSegment.content.split('\n').map((para, i) => (
                  para.trim() && <p key={i} className="mb-8 first-letter:text-4xl first-letter:font-black tracking-tight drop-shadow-sm">{para}</p>
                ))}
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="flex justify-between items-center px-6 pt-6 flex-row-reverse">
              <button 
                disabled={activeSegmentIndex === summary.segments.length - 1}
                onClick={() => setActiveSegmentIndex(prev => prev + 1)}
                className={`font-black text-xl disabled:opacity-30 flex items-center gap-3 group transition-all ${
                  isDramaticMode && isPlaying ? 'text-slate-400 hover:text-white' : 'text-orange-950 hover:text-orange-600'
                }`}
              >
                 الجزء اللي جاي
                <div className="w-12 h-12 rounded-full border-2 border-current flex items-center justify-center group-hover:bg-current group-hover:text-white transition-all">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 rotate-180" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>
              
              <div className="flex flex-col items-center">
                 <div className={`text-sm font-black mb-1 ${isDramaticMode && isPlaying ? 'text-slate-600' : 'text-orange-900/30'}`}>تم سرد</div>
                 <div className={`text-2xl font-black transition-colors ${
                  isDramaticMode && isPlaying ? 'text-slate-400' : 'text-orange-950'
                }`}>{activeSegmentIndex + 1} / {summary.segments.length} أجزاء</div>
              </div>

              <button 
                disabled={activeSegmentIndex === 0}
                onClick={() => setActiveSegmentIndex(prev => prev - 1)}
                className={`font-black text-xl disabled:opacity-30 flex items-center gap-3 group transition-all ${
                  isDramaticMode && isPlaying ? 'text-slate-400 hover:text-white' : 'text-orange-950 hover:text-orange-600'
                }`}
              >
                <div className="w-12 h-12 rounded-full border-2 border-current flex items-center justify-center group-hover:bg-current group-hover:text-white transition-all">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                الجزء اللي فات
              </button>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-10">
            {/* Vibe Meter */}
            <div className={`p-8 rounded-[35px] border shadow-lg text-right overflow-hidden relative ${
              isDramaticMode && isPlaying ? 'bg-red-950/20 border-red-900/40 text-red-100' : 'bg-gradient-to-br from-orange-50 to-amber-100 border-amber-200 text-amber-950'
            }`}>
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-12 translate-x-12 blur-2xl"></div>
              <h3 className={`font-black text-xl mb-6 flex items-center gap-2 justify-end transition-colors ${
                isDramaticMode && isPlaying ? 'text-red-400' : 'text-amber-950'
              }`}>
                مود الحكاية
                <span className="text-2xl">✨</span>
              </h3>
              <p className="text-lg font-bold leading-relaxed opacity-90">{summary.vibe}</p>
            </div>

            <div className={`p-8 rounded-[35px] border shadow-lg transition-all duration-700 text-right ${
              isDramaticMode && isPlaying ? 'bg-slate-900/50 border-slate-800 text-slate-100' : 'bg-white border-orange-100 text-orange-950'
            }`}>
              <h3 className={`font-black text-xl mb-6 flex items-center gap-3 justify-end transition-colors ${
                isDramaticMode && isPlaying ? 'text-red-400' : 'text-orange-950'
              }`}>
                عصرة الزيتونة
                <span className="p-1.5 bg-orange-100 rounded-lg text-lg">💡</span>
              </h3>
              <ul className="space-y-5">
                {summary.lessons.map((lesson, idx) => (
                  <li key={idx} className={`flex gap-4 text-base font-bold leading-relaxed p-4 rounded-2xl transition-all flex-row-reverse border border-transparent hover:border-orange-200/50 ${
                    isDramaticMode && isPlaying ? 'bg-black/30' : 'bg-orange-50/50'
                  }`}>
                    <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-black text-sm shadow-md ${
                      isDramaticMode && isPlaying ? 'bg-red-900' : 'bg-orange-600'
                    }`}>{idx + 1}</span>
                    <span className="flex-grow">{lesson}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommendations Section */}
            {summary.authorRecommendations && summary.authorRecommendations.length > 0 && (
               <div className={`p-8 rounded-[35px] border shadow-lg text-right transition-all duration-700 ${
                 isDramaticMode && isPlaying ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-orange-100'
               }`}>
                  <h3 className={`text-xl font-black mb-6 flex items-center gap-3 justify-end transition-colors ${
                    isDramaticMode && isPlaying ? 'text-orange-400' : 'text-orange-950'
                  }`}>
                    من روائع {summary.author}
                    <span className="p-1.5 bg-blue-50 rounded-lg text-lg">🖋️</span>
                  </h3>
                  <div className="space-y-4">
                    {summary.authorRecommendations.map((rec, i) => (
                      <button
                        key={i}
                        onClick={() => onSearch(rec.title)}
                        className={`w-full text-right p-5 rounded-[22px] border transition-all group active:scale-95 shadow-sm ${
                          isDramaticMode && isPlaying 
                          ? 'bg-black/20 border-slate-800 hover:border-orange-500/50' 
                          : 'bg-orange-50/30 border-orange-50 hover:border-orange-300 hover:shadow-md'
                        }`}
                      >
                        <p className={`font-black text-lg transition-colors mb-2 ${
                          isDramaticMode && isPlaying ? 'text-slate-100 group-hover:text-orange-400' : 'text-orange-950 group-hover:text-orange-600'
                        }`}>
                          {rec.title}
                        </p>
                        <p className={`text-sm font-bold leading-relaxed ${
                          isDramaticMode && isPlaying ? 'text-slate-500' : 'text-orange-900/40'
                        }`}>
                          {rec.reason}
                        </p>
                      </button>
                    ))}
                  </div>
               </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
