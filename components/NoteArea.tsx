
import React, { useState } from 'react';
import NoteList from './NoteList';
import NoteEditor from './NoteEditor';
import { NoteId } from '../types';

interface NoteAreaProps {
    selectedNoteId: NoteId | null;
    setSelectedNoteId: (id: NoteId | null) => void;
}

export type ViewMode = 'list' | 'board';

const NoteArea: React.FC<NoteAreaProps> = ({ selectedNoteId, setSelectedNoteId }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Logic to determine container widths based on view mode and selection
  // In Board mode, we want the list area to be wider (or full width)
  const listWidthClass = viewMode === 'board'
    ? (selectedNoteId ? 'hidden lg:block lg:w-1/2' : 'w-full') // Board: Full width if no note, split if note open
    : (selectedNoteId ? 'hidden md:block w-full md:w-2/5 xl:w-1/3' : 'block w-full md:w-2/5 xl:w-1/3'); // List: Standard behavior

  const editorWidthClass = viewMode === 'board'
     ? (selectedNoteId ? 'block w-full lg:w-1/2' : 'hidden')
     : (selectedNoteId ? 'block w-full md:w-3/5 xl:w-2/3' : 'hidden md:block w-full md:w-3/5 xl:w-2/3');

  return (
    <div className="flex h-full w-full bg-gray-50 dark:bg-gray-900 transition-all duration-300">
      <div className={`h-full border-r border-gray-200 dark:border-gray-800 transition-all duration-300 ${listWidthClass}`}>
        <NoteList 
          onSelectNote={setSelectedNoteId} 
          selectedNoteId={selectedNoteId} 
          viewMode={viewMode}
          setViewMode={setViewMode}
        />
      </div>
      <div className={`h-full transition-all duration-300 ${editorWidthClass}`}>
        <NoteEditor 
            noteId={selectedNoteId} 
            setNoteId={setSelectedNoteId} 
        />
      </div>
    </div>
  );
};

export default NoteArea;
