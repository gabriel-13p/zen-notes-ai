import React, { createContext, useContext, useState, useMemo } from 'react';

interface NoteFilterContextType {
  activeCategory: string;
  setActiveCategory: React.Dispatch<React.SetStateAction<string>>;
  activeTag: string | null;
  setActiveTag: React.Dispatch<React.SetStateAction<string | null>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

const NoteFilterContext = createContext<NoteFilterContextType | undefined>(undefined);

export const useNoteFilter = () => {
    const context = useContext(NoteFilterContext);
    if (!context) {
        throw new Error('useNoteFilter must be used within a NoteFilterProvider');
    }
    return context;
};

export const NoteFilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [activeCategory, setActiveCategory] = useState('all');
    const [activeTag, setActiveTag] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const value = useMemo(() => ({
        activeCategory,
        setActiveCategory,
        activeTag,
        setActiveTag,
        searchQuery,
        setSearchQuery,
    }), [activeCategory, activeTag, searchQuery]);

    return (
        <NoteFilterContext.Provider value={value}>
            {children}
        </NoteFilterContext.Provider>
    );
};
