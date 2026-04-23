
import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { NotesProvider } from './contexts/NotesContext';
import { NoteFilterProvider } from './contexts/NoteFilterContext';
import Sidebar from './components/Sidebar';
import NoteArea from './components/NoteArea';
import { MenuIcon, XIcon } from './components/icons/Icons';
import SharedNoteView from './components/SharedNoteView';
import { NoteId } from './types';

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [shareId, setShareId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<NoteId | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get('share_id');
    if (shared) {
      setShareId(shared);
    }
  }, []);

  const handleCloseShare = () => {
    // Clear URL param without refreshing
    const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
    window.history.pushState({path:newUrl},'',newUrl);
    setShareId(null);
  };

  if (shareId) {
    return (
      <ThemeProvider>
        <SharedNoteView noteId={shareId} onClose={handleCloseShare} />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <NotesProvider>
        <NoteFilterProvider>
          <div className="flex h-[100dvh] w-screen bg-gray-50 text-gray-800 dark:bg-gray-900 dark:text-gray-200 font-sans overflow-hidden">
            {/* Mobile Sidebar Toggle - Hidden when a note is open to prevent overlapping back button */}
            {!selectedNoteId && (
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="fixed top-4 left-4 z-30 lg:hidden p-2 rounded-md bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm text-gray-600 dark:text-gray-300 shadow-sm border border-gray-200 dark:border-gray-700"
                aria-label="Toggle sidebar"
              >
                {isSidebarOpen ? <XIcon /> : <MenuIcon />}
              </button>
            )}

            {/* Sidebar */}
            <div
              className={`
              fixed lg:static lg:translate-x-0
              w-64 lg:w-72 xl:w-80 h-full z-20 bg-white dark:bg-gray-950 border-r border-gray-200 dark:border-gray-800
              transition-transform duration-300 ease-in-out shadow-xl lg:shadow-none
              ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            `}
            >
              <Sidebar closeSidebar={() => setIsSidebarOpen(false)} />
            </div>

            {/* Main Content */}
            <main className="flex-1 overflow-hidden relative w-full h-full">
              <NoteArea selectedNoteId={selectedNoteId} setSelectedNoteId={setSelectedNoteId} />
            </main>
          </div>
        </NoteFilterProvider>
      </NotesProvider>
    </ThemeProvider>
  );
};

export default App;