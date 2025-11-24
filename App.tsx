import React, { useState } from 'react';
import BotInterface from './components/BotInterface';
import AdminDashboard from './components/AdminDashboard';
import RatingModal from './components/RatingModal';
import { AppMode } from './types';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.CLIENT);
  const [showRating, setShowRating] = useState<string | null>(null);

  const handleSessionEnd = (logId: string) => {
    setShowRating(logId);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans" dir="rtl">
      {/* Navbar */}
      <nav className="bg-white border-b shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-4 space-x-reverse">
              <div className="flex-shrink-0 flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700 text-white w-10 h-10 rounded-lg shadow-lg">
                 <span className="font-bold text-lg">م</span>
              </div>
              <h1 className="text-xl font-bold text-gray-800">مساعد e-stock <span className="text-blue-600 text-sm font-normal bg-blue-50 px-2 py-1 rounded-full border border-blue-100">دعم فني</span></h1>
            </div>
            
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button 
                onClick={() => setMode(AppMode.CLIENT)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === AppMode.CLIENT ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                المحادثة
              </button>
              <button 
                onClick={() => setMode(AppMode.ADMIN)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === AppMode.ADMIN ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                الإدارة
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow p-4 sm:p-8">
        {mode === AppMode.CLIENT ? (
          <div className="max-w-4xl mx-auto mt-4">
               <BotInterface onSessionEnd={handleSessionEnd} />
               <div className="mt-4 text-center text-xs text-gray-400">
                  مدعوم بواسطة Gemini 2.5 Flash
               </div>
          </div>
        ) : (
          <AdminDashboard />
        )}
      </main>

      {/* Modals */}
      {showRating && (
        <RatingModal 
          chatId={showRating} 
          onClose={() => setShowRating(null)} 
        />
      )}
    </div>
  );
};

export default App;