
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Note } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { DocumentTextIcon, CalendarIcon, TagIcon, ArrowLeftIcon } from './icons/Icons';
import ThemeToggle from './ThemeToggle';

interface SharedNoteViewProps {
  noteId: string;
  onClose: () => void;
}

const SharedNoteView: React.FC<SharedNoteViewProps> = ({ noteId, onClose }) => {
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNote = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('notes')
          .select('*')
          .eq('id', noteId)
          .single();

        if (error) throw error;
        setNote(data);
      } catch (err) {
        console.error("Error fetching shared note:", err);
        setError("No se pudo cargar la nota. Es posible que haya sido eliminada o el enlace sea incorrecto.");
      } finally {
        setLoading(false);
      }
    };

    if (noteId) {
      fetchNote();
    }
  }, [noteId]);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          <p>Cargando nota compartida...</p>
        </div>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 p-4">
        <div className="text-center max-w-md">
            <DocumentTextIcon className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-700" />
            <h2 className="text-xl font-bold mb-2 text-gray-800 dark:text-gray-200">Nota no encontrada</h2>
            <p className="mb-6">{error || "La nota que buscas no existe."}</p>
            <button 
                onClick={onClose}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
            >
                Ir a la aplicación
            </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-lg text-primary-600 dark:text-primary-400">
            <DocumentTextIcon className="w-6 h-6" />
            <span>Zen Notes</span>
        </div>
        <div className="flex items-center gap-4">
            <ThemeToggle />
            <button 
                onClick={onClose}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-full transition-colors"
            >
                <ArrowLeftIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Ir a mis notas</span>
            </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 w-full max-w-3xl mx-auto p-4 sm:p-8 lg:p-12">
        <article className="bg-white dark:bg-gray-950 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 sm:p-10">
            <header className="mb-8 pb-6 border-b border-gray-100 dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-3 mb-4 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <span className="bg-gray-100 dark:bg-gray-900 px-2 py-1 rounded text-gray-600 dark:text-gray-300">Modo Lectura</span>
                    <span className="flex items-center gap-1">
                        <CalendarIcon />
                        {new Date(note.updated_at).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                </div>
                
                <h1 className="text-3xl sm:text-4xl font-extrabold mb-6 leading-tight text-gray-900 dark:text-gray-100">
                    {note.title || "Nota sin título"}
                </h1>

                {note.tags && note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {note.tags.map(tag => (
                            <span key={tag} className="flex items-center gap-1 text-sm bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 px-2.5 py-0.5 rounded-full font-medium">
                                <TagIcon className="w-3 h-3" />
                                {tag}
                            </span>
                        ))}
                    </div>
                )}
            </header>

            {note.image && (
                <div className="mb-8 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
                    <img src={note.image} alt="Adjunto" className="w-full h-auto max-h-[500px] object-contain mx-auto" />
                </div>
            )}

            <div className="prose prose-lg dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {note.content || "*Esta nota no tiene contenido.*"}
                </ReactMarkdown>
            </div>
        </article>

        <footer className="mt-12 text-center text-gray-400 text-sm">
            <p>Compartido vía Zen Notes</p>
        </footer>
      </main>
    </div>
  );
};

export default SharedNoteView;
