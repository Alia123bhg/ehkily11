
import React from 'react';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      {/* Background Blobs */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-orange-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute top-0 -right-4 w-72 h-72 bg-amber-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-yellow-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

      <header className="relative z-10 p-6 md:p-10 flex items-center justify-between max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
            <div className="bg-orange-600 p-2 rounded-xl shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
            </div>
          <h1 className="text-3xl font-black text-orange-950 title-font tracking-tighter">احكيلي</h1>
        </div>
        <div className="hidden md:block">
            <p className="text-orange-900/60 font-semibold text-sm">حكايات الكتب بالمصري</p>
        </div>
      </header>

      <main className="relative z-10 flex-grow w-full max-w-7xl mx-auto px-6 md:px-10 pb-20">
        {children}
      </main>

      <footer className="relative z-10 py-8 text-center text-orange-900/40 text-sm">
        <p>© {new Date().getFullYear()} احكيلي - معمول بحب عشان القراءة تبقى متعة</p>
      </footer>
    </div>
  );
};
