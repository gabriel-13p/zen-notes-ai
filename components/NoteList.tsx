
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useNotes } from '../hooks/useNotes';
import NoteCard from './NoteCard';
import { Note, NoteId, CategoryId } from '../types';
import { useNoteFilter } from '../contexts/NoteFilterContext';
import { PlusIcon, TagIcon, ViewBoardIcon, ViewListIcon } from './icons/Icons';
import { ViewMode } from './NoteArea';

interface NoteListProps {
  onSelectNote: (id: NoteId | null) => void;
  selectedNoteId: NoteId | null;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

const NoteList: React.FC<NoteListProps> = ({ onSelectNote, selectedNoteId, viewMode, setViewMode }) => {
  const { notes, createNote, deleteNote, updateNote, categories, loading } = useNotes();
  const { activeCategory, activeTag, searchQuery, setSearchQuery, setActiveTag } = useNoteFilter();
  
  // Custom order persistence (only used in List Mode)
  const [orderedIds, setOrderedIds] = useState<string[]>(() => {
    try {
        const saved = localStorage.getItem('zen-notes-order');
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        return [];
    }
  });

  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  // Save order whenever it changes
  useEffect(() => {
    localStorage.setItem('zen-notes-order', JSON.stringify(orderedIds));
  }, [orderedIds]);

  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Sorting logic (List Mode)
  const sortNotes = useCallback((notesToSort: Note[]) => {
      return [...notesToSort].sort((a, b) => {
          const indexA = orderedIds.indexOf(a.id);
          const indexB = orderedIds.indexOf(b.id);

          // Items not in orderedIds go to the top (treated as index -1), sorted by updated_at
          if (indexA === -1 && indexB === -1) {
              return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
          }
          if (indexA === -1) return -1;
          if (indexB === -1) return 1;

          return indexA - indexB;
      });
  }, [orderedIds]);

  // --- FILTERING ---

  // 1. Common Filter (Search & Tags) - Applied to both views
  const applyCommonFilters = useCallback((list: Note[]) => {
    let result = list;
    if (activeTag) {
      result = result.filter((note) => note.tags.includes(activeTag));
    }
    if (searchQuery) {
      const lowercasedQuery = searchQuery.toLowerCase();
      result = result.filter(
        (note) =>
          note.title.toLowerCase().includes(lowercasedQuery) ||
          note.content.toLowerCase().includes(lowercasedQuery)
      );
    }
    return result;
  }, [activeTag, searchQuery]);

  // 2. List View Specific Filter (Respects Active Category from Sidebar)
  const filteredNotesListMode = useMemo(() => {
    let filtered = notes;
    if (activeCategory !== 'all') {
      filtered = filtered.filter((note) => note.category_id === activeCategory);
    }
    filtered = applyCommonFilters(filtered);

    // Split by pinned status first
    const pinned = filtered.filter(n => n.is_pinned);
    const unpinned = filtered.filter(n => !n.is_pinned);

    return [...sortNotes(pinned), ...sortNotes(unpinned)];
  }, [notes, activeCategory, applyCommonFilters, sortNotes]);

  // 3. Board View Filter (Ignores Active Category to show all Columns, but respects common filters)
  const filteredNotesBoardMode = useMemo(() => {
      // In Board mode, we want to categorize ALL notes, unless search/tag is active.
      // We generally ignore the 'activeCategory' sidebar selection to show the full board,
      // or we could highlight the column. Let's show all for true Kanban.
      return applyCommonFilters(notes);
  }, [notes, applyCommonFilters]);


  const handleCreateNote = async () => {
    try {
      // Clear filters so the new note is immediately visible
      if (searchQuery) setSearchQuery('');
      if (activeTag) setActiveTag(null);

      // Create the note in the database
      const newNote = await createNote(activeCategory);
      
      // Immediately select it.
      onSelectNote(newNote.id);
    } catch (error) {
      console.error("Failed to create note:", error);
      alert("Error al crear la nota. Por favor verifica tu conexión a internet.");
    }
  };
  
  // --- DRAG AND DROP HANDLERS ---

  const handleDragStart = (e: React.DragEvent<HTMLLIElement | HTMLDivElement>, id: string) => {
      setDraggedId(id);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id); // For Board Drop
  };

  // List Mode Reordering
  const handleDropList = (e: React.DragEvent<HTMLLIElement>, targetId: string) => {
      e.preventDefault();
      if (!draggedId || draggedId === targetId) return;

      const draggedNote = notes.find(n => n.id === draggedId);
      const targetNote = notes.find(n => n.id === targetId);

      if (!draggedNote || !targetNote) return;
      if (draggedNote.is_pinned !== targetNote.is_pinned) return;

      setOrderedIds(prev => {
          const newOrder = [...prev];
          const fromIndex = newOrder.indexOf(draggedId);
          if (fromIndex !== -1) newOrder.splice(fromIndex, 1);
          let toIndex = newOrder.indexOf(targetId);
          if (toIndex === -1) {
              newOrder.unshift(targetId);
              toIndex = 0;
          }
          newOrder.splice(toIndex, 0, draggedId);
          return newOrder;
      });
      setDraggedId(null);
  };

  // Board Mode: Drop on Column (Change Category)
  const handleDropOnColumn = async (e: React.DragEvent<HTMLDivElement>, targetCategoryId: CategoryId) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/plain');
      if (!id) return;
      
      const noteToMove = notes.find(n => n.id === id);
      if (noteToMove && noteToMove.category_id !== targetCategoryId) {
          // Update category
          const updatedNote = { ...noteToMove, category_id: targetCategoryId };
          await updateNote(updatedNote);
      }
      setDraggedId(null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLElement>) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
  };

  const handleDeleteRequest = (id: string) => {
      setNoteToDelete(id);
  };

  const confirmDelete = async () => {
      if (noteToDelete) {
          await deleteNote(noteToDelete);
          if (selectedNoteId === noteToDelete) {
              onSelectNote(null);
          }
          setNoteToDelete(null);
      }
  };
  
  const currentCategoryName = categories.find(c => c.id === activeCategory)?.name || 'Todas las notas';
  const isDragEnabled = !searchQuery; 

  // --- RENDER HELPERS ---

  const renderListMode = () => (
    <div className="overflow-y-auto flex-1 p-2">
      {filteredNotesListMode.length > 0 ? (
        <ul className="space-y-2">
          {filteredNotesListMode.map((note) => (
            <li 
              key={note.id}
              draggable={isDragEnabled}
              onDragStart={(e) => handleDragStart(e, note.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDropList(e, note.id)}
              className={`rounded-lg transition-transform ${isDragEnabled ? "cursor-move active:cursor-grabbing hover:scale-[1.01]" : ""}`}
            >
              <NoteCard
                note={note}
                isSelected={note.id === selectedNoteId}
                onClick={() => onSelectNote(note.id)}
                onDelete={handleDeleteRequest}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-center py-10 text-gray-500">
          <p>No se encontraron notas.</p>
        </div>
      )}
    </div>
  );

  const renderBoardMode = () => (
    <div className="flex-1 overflow-x-auto overflow-y-hidden p-4">
        <div className="flex h-full gap-4 min-w-max">
            {categories.filter(c => c.id !== 'all').map(category => {
                const categoryNotes = filteredNotesBoardMode.filter(n => n.category_id === category.id);
                // Sort by date inside columns
                categoryNotes.sort((a,b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

                return (
                    <div 
                        key={category.id} 
                        className="flex flex-col w-72 h-full bg-gray-100 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700/50"
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDropOnColumn(e, category.id)}
                    >
                        {/* Column Header */}
                        <div className="p-3 border-b border-gray-200 dark:border-gray-700/50 flex justify-between items-center sticky top-0 bg-inherit rounded-t-xl z-10">
                            <h3 className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                {category.name}
                                <span className="bg-gray-200 dark:bg-gray-700 text-xs px-2 py-0.5 rounded-full text-gray-500 dark:text-gray-400">
                                    {categoryNotes.length}
                                </span>
                            </h3>
                        </div>
                        
                        {/* Column Content */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-2">
                            {categoryNotes.map(note => (
                                <div
                                    key={note.id}
                                    draggable={isDragEnabled}
                                    onDragStart={(e) => handleDragStart(e, note.id)}
                                    className={`cursor-move active:cursor-grabbing`}
                                >
                                    <NoteCard
                                        note={note}
                                        isSelected={note.id === selectedNoteId}
                                        onClick={() => onSelectNote(note.id)}
                                        onDelete={handleDeleteRequest}
                                    />
                                </div>
                            ))}
                            {categoryNotes.length === 0 && (
                                <div className="text-center py-4 text-xs text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                                    Vacío
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900 relative transition-all">
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex-shrink-0">
        <div className="flex justify-between items-center mb-4 pt-12 lg:pt-0">
          <h2 className="text-xl font-bold truncate pr-4">
            {activeTag ? <span className="flex items-center gap-2"><TagIcon /> #{activeTag}</span> : (viewMode === 'board' ? 'Tablero' : currentCategoryName)}
          </h2>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-gray-200 dark:bg-gray-800 rounded-lg p-1">
                <button
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary-500' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                    title="Vista de Lista"
                >
                    <ViewListIcon />
                </button>
                <button
                    onClick={() => setViewMode('board')}
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'board' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary-500' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                    title="Vista de Tablero"
                >
                    <ViewBoardIcon />
                </button>
            </div>

            <button
                onClick={handleCreateNote}
                className="p-2 rounded-full bg-primary-500 text-white hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 transition-all shadow-md active:scale-95"
                aria-label="Crear nueva nota"
                title="Crear nueva nota"
            >
                <PlusIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar notas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        {activeTag && (
             <div className="mt-2">
                 <button onClick={() => setActiveTag(null)} className="text-sm text-primary-500 hover:underline">Borrar filtro</button>
             </div>
        )}
      </div>
      
      {loading ? (
           <div className="text-center py-10 text-gray-500">
             <p>Cargando notas...</p>
           </div>
      ) : (
          viewMode === 'board' ? renderBoardMode() : renderListMode()
      )}

       {/* Delete Confirmation Modal */}
       {noteToDelete && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-6 w-full max-w-sm border border-gray-200 dark:border-gray-700 transform scale-100 transition-all">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">¿Eliminar nota?</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
                Esta acción no se puede deshacer.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setNoteToDelete(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600 rounded-md transition-colors shadow-sm"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default NoteList;
