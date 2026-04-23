import React, { useState, useEffect, useRef } from 'react';
import { NoteId, Note } from '../types';
import { useNotes } from '../hooks/useNotes';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import AIChat from './AIChat';
import { 
  ArrowLeftIcon, 
  ChevronDownIcon, 
  PhotographIcon, 
  PinIcon, 
  TagIcon, 
  TrashIcon, 
  XCircleIcon, 
  SaveIcon, 
  EyeIcon, 
  PencilIcon, 
  ShareIcon, 
  LinkIcon, 
  CategoryIcon, 
  MailIcon, 
  ChatIcon, 
  ClipboardIcon, 
  ChecklistIcon,
  SparklesIcon
} from './icons/Icons';

interface NoteEditorProps {
  noteId: NoteId | null;
  setNoteId: (id: NoteId | null) => void;
}

const NoteEditor: React.FC<NoteEditorProps> = ({ noteId, setNoteId }) => {
  const { getNoteById, updateNote, deleteNote, categories } = useNotes();
  const [currentNote, setCurrentNote] = useState<Note | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>('Guardado');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [viewMode, setViewMode] = useState<'write' | 'preview'>('write');
  const [shareTooltip, setShareTooltip] = useState<string | null>(null);
  const [showAIChat, setShowAIChat] = useState(false);
  
  const titleRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastSavedVersionRef = useRef<string>('');
  const noteIdRef = useRef<NoteId | null>(null);

  // Load note data only when noteId changes or if it's truly a remote update
  useEffect(() => {
    if (noteId) {
      const note = getNoteById(noteId);
      if (note) {
        // Only update local state if switching notes OR if remote content is actually different
        const isDifferentNote = noteIdRef.current !== noteId;
        const isDifferentContent = note.content !== currentNote?.content || note.title !== currentNote?.title;

        if (isDifferentNote || (isDifferentContent && saveStatus === 'Guardado')) {
          setCurrentNote(note);
          lastSavedVersionRef.current = note.title + note.content;
          noteIdRef.current = noteId;
          
          if (isDifferentNote) {
              setSaveStatus('Guardado');
              setShowDeleteConfirm(false);
              setViewMode('write');
              setShareTooltip(null);
              setShowShareMenu(false);
              setShowAIChat(false);
          }
        }
      }
    } else {
      setCurrentNote(null);
      noteIdRef.current = null;
    }
  }, [noteId, getNoteById]); // saveStatus used to avoid overwriting while typing

  // Debounced update
  useEffect(() => {
    if (!currentNote) return;

    const currentVersion = currentNote.title + currentNote.content + currentNote.category_id + JSON.stringify(currentNote.tags) + (currentNote.is_pinned ? '1' : '0');
    
    // Skip if nothing changed from last saved version
    if (currentVersion === lastSavedVersionRef.current) {
        return;
    }

    setSaveStatus('Guardando...');

    const handler = setTimeout(async () => {
      await updateNote(currentNote);
      lastSavedVersionRef.current = currentVersion;
      setSaveStatus('Guardado');
    }, 1000);

    return () => {
      clearTimeout(handler);
    };
  }, [currentNote, updateNote]);
  
  if (!noteId || !currentNote) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-950">
        <div className="text-center">
            <h2 className="text-2xl font-semibold">Selecciona una nota</h2>
            <p>O crea una nueva para comenzar.</p>
        </div>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCurrentNote(prev => prev ? { ...prev, [name]: value } : null);
  };

  const updateContent = (newContent: string) => {
    setCurrentNote(prev => prev ? { ...prev, content: newContent } : null);
  };

  const addTag = () => {
    const newTag = tagInput.trim();
    if (newTag && !currentNote.tags.includes(newTag)) {
      setCurrentNote(prev => prev ? { ...prev, tags: [...prev.tags, newTag] } : null);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const removeTag = (tagToRemove: string) => {
    setCurrentNote(prev => prev ? { ...prev, tags: prev.tags.filter(tag => tag !== tagToRemove) } : null);
  };

  const togglePin = () => {
    setCurrentNote(prev => prev ? { ...prev, is_pinned: !prev.is_pinned } : null);
  };
  
  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
      if (currentNote) {
        await deleteNote(currentNote.id);
        setNoteId(null);
        setShowDeleteConfirm(false);
      }
  };

  const handleManualSave = async () => {
    if (!currentNote) return;
    setIsSaving(true);
    setSaveStatus('Guardando...');
    await updateNote(currentNote);
    lastSavedVersionRef.current = currentNote.title + currentNote.content + currentNote.category_id + JSON.stringify(currentNote.tags) + (currentNote.is_pinned ? '1' : '0');
    setSaveStatus('Guardado');
    setTimeout(() => setIsSaving(false), 1000);
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCurrentNote(prev => prev ? { ...prev, image: reader.result as string } : null);
      };
      reader.readAsDataURL(file);
    }
  };

  const getShareUrl = () => {
      if (!currentNote) return '';
      return `${window.location.protocol}//${window.location.host}${window.location.pathname}?share_id=${currentNote.id}`;
  };

  const handleCopyLink = () => {
    const url = getShareUrl();
    navigator.clipboard.writeText(url).then(() => {
        setShareTooltip("¡Copiado!");
        setTimeout(() => {
            setShareTooltip(null);
            setShowShareMenu(false);
        }, 1500);
    }).catch(() => {
        setShareTooltip("Error");
    });
  };

  const handleWhatsAppShare = () => {
      const url = getShareUrl();
      const text = `Mira esta nota: ${currentNote?.title || 'Sin título'} - ${url}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
      setShowShareMenu(false);
  };

  const handleEmailShare = () => {
      const url = getShareUrl();
      const subject = `Nota compartida: ${currentNote?.title || 'Sin título'}`;
      const body = `Aquí tienes una nota que quiero compartir contigo:\n\n${url}`;
      window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
      setShowShareMenu(false);
  };
  
  const handleTwitterShare = () => {
      const url = getShareUrl();
      const text = `He creado esta nota en Zen Notes: ${currentNote?.title || 'Sin título'}`;
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
      setShowShareMenu(false);
  };

  const handleCategoryChange = (categoryId: string) => {
    setCurrentNote(prev => prev ? { ...prev, category_id: categoryId } : null);
    setShowCategoryDropdown(false);
  }
  
  const handleInsertLink = () => {
    const textarea = textareaRef.current;
    if (!textarea || !currentNote) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const content = currentNote.content;
    
    const selectedText = content.substring(start, end);
    const linkText = selectedText || "texto";
    const markdown = `[${linkText}](url)`;
    
    const newContent = content.substring(0, start) + markdown + content.substring(end);
    updateContent(newContent);
    
    setTimeout(() => {
        textarea.focus();
        const urlStart = start + linkText.length + 3;
        const urlEnd = urlStart + 3;
        textarea.setSelectionRange(urlStart, urlEnd);
    }, 0);
  };
  
  const handleToggleChecklist = () => {
    const textarea = textareaRef.current;
    if (!textarea || !currentNote) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;

    let lineStart = value.lastIndexOf('\n', start - 1) + 1;
    let lineEnd = value.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = value.length;

    const currentLine = value.substring(lineStart, lineEnd);
    const checklistRegex = /^(\s*)([-*+]\s+\[)([ xX])(\]\s+)(.*)/;
    const match = currentLine.match(checklistRegex);

    let newLine;
    if (match) {
        const isChecked = match[3] === 'x' || match[3] === 'X';
        newLine = `${match[1]}${match[2]}${isChecked ? ' ' : 'x'}${match[4]}${match[5]}`;
    } else {
        const listRegex = /^(\s*)([-*+]\s+)(.*)/;
        const listMatch = currentLine.match(listRegex);
        if (listMatch) {
             newLine = `${listMatch[1]}${listMatch[2]}[ ] ${listMatch[3]}`;
        } else {
             newLine = `- [ ] ${currentLine}`;
        }
    }

    const newValue = value.substring(0, lineStart) + newLine + value.substring(lineEnd);
    updateContent(newValue);
    
    setTimeout(() => {
        textarea.focus();
        const diff = newLine.length - currentLine.length;
        const newCursorPos = Math.min(Math.max(start + diff, lineStart), lineStart + newLine.length);
        textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = e.clipboardData.getData('text');
    const urlRegex = /^(http|https):\/\/[^ "]+$/;

    if (urlRegex.test(pastedText) && currentNote) {
        const textarea = e.currentTarget;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const content = currentNote.content;

        if (start !== end) {
            e.preventDefault();
            const selectedText = content.substring(start, end);
            const newContent = content.substring(0, start) + `[${selectedText}](${pastedText})` + content.substring(end);
            updateContent(newContent);
        } else {
            e.preventDefault();
            const newContent = content.substring(0, start) + `[${pastedText}](${pastedText})` + content.substring(end);
            updateContent(newContent);
        }
    }
  };

  const currentCategoryName = categories.find(c => c.id === currentNote.category_id)?.name || 'Sin categoría';

  return (
    <div className="flex h-full overflow-hidden relative">
      <div className="flex flex-col h-full bg-white dark:bg-gray-950 relative flex-1 min-w-0">
          <header className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <button onClick={() => setNoteId(null)} className="md:hidden p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                  <ArrowLeftIcon />
              </button>
              <div className="relative">
                  <button onClick={() => setShowCategoryDropdown(!showCategoryDropdown)} className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
                      <CategoryIcon className="w-4 h-4" />
                      {currentCategoryName} <ChevronDownIcon />
                  </button>
                  {showCategoryDropdown && (
                      <div className="absolute top-full mt-2 w-48 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-md shadow-lg z-10">
                          {categories.filter(c => c.id !== 'all').map(cat => (
                              <button key={cat.id} onClick={() => handleCategoryChange(cat.id)} className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700">{cat.name}</button>
                          ))}
                      </div>
                  )}
              </div>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pl-2">
              <span className={`text-xs font-medium mr-2 min-w-[5rem] text-right transition-all duration-300 hidden sm:block ${saveStatus === 'Guardando...' ? 'text-primary-500 animate-pulse' : 'text-gray-400 dark:text-gray-500'}`}>
                  {saveStatus}
              </span>

              <button
                  onClick={() => setShowAIChat(!showAIChat)}
                  className={`p-2 rounded-full transition-colors duration-200 ${showAIChat ? 'bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400' : 'hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                  title="Zen AI Assistant"
              >
                  <SparklesIcon />
              </button>
              
              <div className="relative">
                  <button
                      onClick={() => setShowShareMenu(!showShareMenu)}
                      className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors duration-200 text-gray-600 dark:text-gray-300"
                      title="Compartir nota"
                  >
                      <ShareIcon />
                  </button>
                  {shareTooltip && (
                      <div className="absolute top-full right-0 mt-2 bg-gray-800 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap z-50">
                          {shareTooltip}
                      </div>
                  )}
                  {showShareMenu && (
                      <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-20 py-1">
                          <button onClick={handleCopyLink} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
                              <ClipboardIcon className="w-4 h-4" /> Copiar enlace
                          </button>
                          <button onClick={handleWhatsAppShare} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
                              <ChatIcon className="w-4 h-4" /> WhatsApp
                          </button>
                          <button onClick={handleEmailShare} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
                              <MailIcon className="w-4 h-4" /> Email
                          </button>
                          <button onClick={handleTwitterShare} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2">
                              <span className="w-4 h-4 font-bold text-center leading-4 text-xs">X</span> Twitter / X
                          </button>
                      </div>
                  )}
              </div>

              <button
                  onClick={() => setViewMode(prev => prev === 'write' ? 'preview' : 'write')}
                  className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors duration-200 ${viewMode === 'preview' ? 'text-primary-500' : 'text-gray-600 dark:text-gray-300'}`}
                  title={viewMode === 'write' ? "Vista previa" : "Editar"}
              >
                  {viewMode === 'write' ? <EyeIcon /> : <PencilIcon />}
              </button>
              
              <button
                  onClick={handleInsertLink}
                  className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors duration-200 text-gray-600 dark:text-gray-300"
                  title="Insertar enlace"
              >
                  <LinkIcon />
              </button>
              
              <button
                  onClick={handleToggleChecklist}
                  className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors duration-200 text-gray-600 dark:text-gray-300"
                  title="Lista de tareas (checkbox)"
              >
                  <ChecklistIcon />
              </button>

              <label htmlFor="image-upload" className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer text-gray-600 dark:text-gray-300" title="Añadir imagen">
                <PhotographIcon />
              </label>
              <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              
              <button 
                  onClick={handleManualSave} 
                  className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors duration-200 ${isSaving ? 'text-green-500' : 'text-gray-600 dark:text-gray-300'}`}
                  title="Guardar nota"
              >
                  <SaveIcon />
              </button>

              <button onClick={togglePin} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 ${currentNote.is_pinned ? 'text-primary-500' : 'text-gray-600 dark:text-gray-300'}`} title="Fijar nota">
                <PinIcon />
              </button>
              <button onClick={handleDeleteClick} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300" title="Eliminar nota">
                <TrashIcon />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-6 md:px-8 lg:px-12 pt-6">
              <input
                  ref={titleRef}
                  type="text"
                  name="title"
                  value={currentNote.title}
                  onChange={handleInputChange}
                  placeholder="Título de la nota"
                  className="w-full text-3xl font-bold bg-transparent focus:outline-none mb-4"
              />
              {currentNote.image && <img src={currentNote.image} alt="Note attachment" className="my-4 rounded-lg max-h-80 object-contain" />}

              <div className="flex items-center gap-2 flex-wrap mb-4">
                  <TagIcon className="h-5 w-5 text-gray-400" />
                  {currentNote.tags.map(tag => (
                      <div key={tag} className="flex items-center bg-gray-200 dark:bg-gray-700 rounded-full px-2 py-0.5 text-sm">
                          <span>{tag}</span>
                          <button onClick={() => removeTag(tag)} className="ml-1 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">
                              <XCircleIcon className="w-4 h-4" />
                          </button>
                      </div>
                  ))}
                  <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={handleTagKeyDown}
                      onBlur={addTag}
                      placeholder="Añadir etiqueta..."
                      className="bg-transparent focus:outline-none text-sm"
                  />
              </div>
              
              {viewMode === 'write' ? (
                  <textarea
                      ref={textareaRef}
                      name="content"
                      value={currentNote.content}
                      onChange={handleInputChange}
                      onPaste={handlePaste}
                      placeholder="Empieza a escribir..."
                      className="w-full h-auto min-h-[40vh] bg-transparent focus:outline-none resize-none leading-relaxed text-base"
                  />
              ) : (
                  <div className="prose prose-sm dark:prose-invert max-w-none pb-10">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{currentNote.content || "*Sin contenido*"}</ReactMarkdown>
                  </div>
              )}
          </div>

          {/* Delete Confirmation Modal */}
          {showDeleteConfirm && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-6 w-full max-w-sm border border-gray-200 dark:border-gray-700 transform scale-100 transition-all">
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">¿Eliminar nota?</h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
                  Esta acción no se puede deshacer. La nota se eliminará permanentemente.
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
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

      {/* AI CHAT PANEL */}
      {showAIChat && (
          <AIChat 
              noteTitle={currentNote.title} 
              noteContent={currentNote.content} 
              onClose={() => setShowAIChat(false)} 
          />
      )}
    </div>
  );
};

export default NoteEditor;
