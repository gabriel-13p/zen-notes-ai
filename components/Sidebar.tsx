
import React, { useState } from 'react';
import { useNotes } from '../hooks/useNotes';
import { useTheme } from '../hooks/useTheme';
import ThemeToggle from './ThemeToggle';
import { useNoteFilter } from '../contexts/NoteFilterContext';
import { CategoryIcon, TagIcon, DocumentTextIcon, CollectionIcon, MoonIcon, SunIcon, RefreshIcon } from './icons/Icons';

interface SidebarProps {
  closeSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ closeSidebar }) => {
  const { notes, categories, connectionStatus, refreshNotes } = useNotes();
  const { activeCategory, setActiveCategory, activeTag, setActiveTag } = useNoteFilter();
  const { theme } = useTheme();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const allTags = [...new Set(notes.flatMap(note => note.tags))].sort();

  const handleCategoryClick = (categoryId: string) => {
    setActiveCategory(categoryId);
    setActiveTag(null);
    closeSidebar();
  };
  
  const handleTagClick = (tag: string) => {
    setActiveCategory('all');
    setActiveTag(tag);
    closeSidebar();
  };
  
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshNotes();
    setTimeout(() => setIsRefreshing(false), 500); // Visual feedback delay
  };

  const statusIndicator = {
    connected: { color: 'bg-green-500', text: 'Sincronización activa' },
    disconnected: { color: 'bg-red-500', text: 'Desconectado' },
    reconnecting: { color: 'bg-yellow-500', text: 'Reconectando...' },
  };

  return (
    <div className="flex flex-col h-full p-4 bg-white dark:bg-gray-950">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400 flex items-center gap-2">
            <DocumentTextIcon />
            Zen Notes
        </h1>
      </div>

      <nav className="flex-1 overflow-y-auto pr-2">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2"><CollectionIcon /> Categorías</h2>
        <ul>
          {categories.map((category) => (
            <li key={category.id}>
              <button
                onClick={() => handleCategoryClick(category.id)}
                className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-md transition-colors duration-200 ${
                  activeCategory === category.id && !activeTag
                    ? 'bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-300 font-semibold'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800/50'
                }`}
              >
                <CategoryIcon />
                <span>{category.name}</span>
                <span className="ml-auto text-xs text-gray-500">{category.id === 'all' ? notes.length : notes.filter(n => n.category_id === category.id).length}</span>
              </button>
            </li>
          ))}
        </ul>
        {allTags.length > 0 && (
          <>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-6 mb-2 flex items-center gap-2"><TagIcon /> Etiquetas</h2>
            <ul className="flex flex-wrap gap-2">
              {/* FIX: Explicitly convert tag to string to resolve type inference issue. */}
              {allTags.map((_tag) => {
                const tag = String(_tag);
                return (
                  <li key={tag}>
                    <button
                      onClick={() => handleTagClick(tag)}
                      className={`px-2.5 py-1 text-sm rounded-full transition-colors duration-200 ${
                        activeTag === tag
                          ? 'bg-primary-500 text-white font-semibold'
                          : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      #{tag}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </nav>

      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm" title={statusIndicator[connectionStatus].text}>
                <span className={`w-2.5 h-2.5 rounded-full ${statusIndicator[connectionStatus].color} transition-colors`}></span>
                <span>{statusIndicator[connectionStatus].text}</span>
            </div>
            <button 
                onClick={handleRefresh} 
                className={`p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors ${isRefreshing ? 'animate-spin' : ''}`}
                title="Sincronizar ahora"
            >
                <RefreshIcon />
            </button>
        </div>
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
                <span className="text-sm">{theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'}</span>
            </div>
            <ThemeToggle />
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
