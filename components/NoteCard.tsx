
import React from 'react';
import { Note } from '../types';
import { PinIcon, TrashIcon } from './icons/Icons';

interface NoteCardProps {
  note: Note;
  isSelected: boolean;
  onClick: () => void;
  onDelete: (id: string) => void;
}

const NoteCard: React.FC<NoteCardProps> = ({ note, isSelected, onClick, onDelete }) => {
  const plainTextContent = note.content.replace(/#|`|\*|_|-|\[|\]|\(|\)/g, '').substring(0, 100);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(note.id);
  };

  return (
    <button
      onClick={onClick}
      className={`group w-full text-left p-4 rounded-lg transition-colors duration-200 cursor-pointer border-2 relative ${
        isSelected
          ? 'bg-primary-100 dark:bg-primary-900/50 border-primary-400 dark:border-primary-600'
          : 'bg-white dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 border-transparent'
      }`}
    >
      <div className="flex justify-between items-start mb-1">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 truncate pr-2 flex-1">{note.title || 'Sin título'}</h3>
        <div className="flex items-center gap-2 pl-2">
            {note.is_pinned && <PinIcon className="h-4 w-4 text-primary-500 flex-shrink-0" />}
            <div
                role="button"
                onClick={handleDelete}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-1 text-gray-400 hover:text-red-500 rounded-full hover:bg-red-50 dark:hover:bg-red-900/30"
                title="Eliminar nota"
            >
                <TrashIcon className="h-4 w-4" />
            </div>
        </div>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 break-words line-clamp-2 min-h-[1.25rem]">{plainTextContent || 'Sin contenido'}</p>
      <div className="flex items-center justify-between mt-3 text-xs text-gray-400 dark:text-gray-500">
        <span>{new Date(note.updated_at).toLocaleDateString('es-ES')}</span>
        {note.tags.length > 0 && <span className="truncate max-w-[50%] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded-md">#{note.tags[0]} {note.tags.length > 1 ? `+${note.tags.length -1}`: ''}</span>}
      </div>
    </button>
  );
};

export default NoteCard;
