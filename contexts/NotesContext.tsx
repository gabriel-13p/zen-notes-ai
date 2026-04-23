
import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Note, Category, NoteId, CategoryId } from '../types';
import { DEFAULT_CATEGORIES } from '../constants';
import { supabase } from '../lib/supabaseClient';

type ConnectionStatus = 'connected' | 'disconnected' | 'reconnecting';

interface NotesContextType {
  notes: Note[];
  categories: Category[];
  loading: boolean;
  connectionStatus: ConnectionStatus;
  createNote: (categoryId: CategoryId, initialData?: Partial<Note>) => Promise<Note>;
  updateNote: (note: Note) => Promise<void>;
  deleteNote: (id: NoteId) => Promise<void>;
  getNoteById: (id: NoteId) => Note | undefined;
  refreshNotes: () => Promise<void>;
}

export const NotesContext = createContext<NotesContextType | undefined>(undefined);

export const NotesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [categories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');

  const fetchNotes = useCallback(async () => {
    // Only set loading on initial fetch if we have no notes, to avoid flashing content on refresh
    if (notes.length === 0) setLoading(true);
    
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching notes:', error);
    } else {
      setNotes(data || []);
    }
    setLoading(false);
  }, []); // Remove dependency on 'notes.length' to avoid infinite loop if called in useEffect

  // Initial Fetch and Realtime subscription
  useEffect(() => {
    fetchNotes();

    const channel = supabase
      .channel('notes-changes')
      .on<Note>(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notes' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newNote = payload.new;
            setNotes((prevNotes) => {
              // Prevent duplicate if a race condition or optimistic update occurred
              if (prevNotes.some((n) => n.id === newNote.id)) {
                  return prevNotes;
              }
              // Add the new note to the top, maintaining sort order
              return [newNote, ...prevNotes];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedNote = payload.new;
            setNotes((prevNotes) =>
              prevNotes.map((note) =>
                note.id === updatedNote.id ? updatedNote : note
              ).sort((a,b) => {
                  const dateA = new Date(a.updated_at || 0).getTime();
                  const dateB = new Date(b.updated_at || 0).getTime();
                  return dateB - dateA;
              }) 
            );
          } else if (payload.eventType === 'DELETE') {
            const deletedNoteId = payload.old.id;
            setNotes((prevNotes) =>
              prevNotes.filter((note) => note.id !== deletedNoteId)
            );
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
            setConnectionStatus('connected');
        } else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
            setConnectionStatus('disconnected');
        } else if (status === 'CLOSED') {
            setConnectionStatus('reconnecting');
        }
      });

    // Auto-refresh when window regains focus to fix sync issues across devices
    const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
            fetchNotes();
        }
    };
    
    const handleFocus = () => {
        fetchNotes();
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchNotes]);

  const createNote = useCallback(async (categoryId: CategoryId, initialData?: Partial<Note>): Promise<Note> => {
    const newNotePartial = {
      title: initialData?.title || 'Nota sin título',
      content: initialData?.content || '',
      category_id: categoryId === 'all' ? 'personal' : categoryId,
      tags: initialData?.tags || [],
      is_pinned: false,
    };
    
    const { data, error } = await supabase
      .from('notes')
      .insert(newNotePartial)
      .select()
      .single();

    if (error || !data) {
      console.error('Error creating note:', error);
      throw error || new Error('Note creation failed');
    }
    
    const newNote = data as Note;
    // Optimistically update state to prevent race condition
    setNotes(prevNotes => [newNote, ...prevNotes]);
    
    return newNote;
  }, []);

  const updateNote = useCallback(async (updatedNote: Note) => {
    // Optimistic update: Update local state immediately so the UI reflects changes instantly
    setNotes((prevNotes) => 
        prevNotes.map(n => 
            n.id === updatedNote.id 
            ? { ...updatedNote, updated_at: new Date().toISOString() } // Update timestamp locally for sorting
            : n
        )
    );

    // Sanitize payload: remove system fields that should be handled by DB or haven't changed
    const { id, created_at, updated_at, ...noteData } = updatedNote;

    const { error } = await supabase
      .from('notes')
      .update(noteData)
      .eq('id', id);

    if (error) {
      console.error('Error updating note:', error);
      // In a more complex app, we might want to revert the optimistic update here on error
    }
  }, []);

  const deleteNote = useCallback(async (id: NoteId) => {
    // Optimistic update for a smoother UI
    setNotes(prevNotes => prevNotes.filter(note => note.id !== id));
    const { error } = await supabase.from('notes').delete().eq('id', id);

    if (error) {
      console.error('Error deleting note:', error);
      // If the delete fails, we should ideally fetch notes again to revert.
      // For now, we log the error.
    }
  }, []);

  const getNoteById = useCallback((id: NoteId) => {
    return notes.find(note => note.id === id);
  }, [notes]);

  const value = useMemo(() => ({
    notes,
    categories,
    loading,
    connectionStatus,
    createNote,
    updateNote,
    deleteNote,
    getNoteById,
    refreshNotes: fetchNotes,
  }), [notes, categories, loading, connectionStatus, createNote, updateNote, deleteNote, getNoteById, fetchNotes]);

  return (
    <NotesContext.Provider value={value}>
      {children}
    </NotesContext.Provider>
  );
};
