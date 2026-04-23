import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  PaperAirplaneIcon, 
  SparklesIcon, 
  XIcon, 
  TrashIcon, 
  MicrophoneIcon,
  DocumentTextIcon,
  PlusIcon
} from './icons/Icons';
import { useNotes } from '../hooks/useNotes';

interface AIChatProps {
  noteTitle: string;
  noteContent: string;
  onClose: () => void;
}

interface Message {
  role: 'user' | 'model';
  text: string;
  id: string;
  isNoteCreated?: boolean;
}

const AIChat: React.FC<AIChatProps> = ({ noteTitle, noteContent, onClose }) => {
  const { createNote, notes } = useNotes();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: '¡Hola! Soy Zen AI. ✨\n\nPuedo ayudarte a organizar tus ideas. Prueba diciendo:\n- "Resume esta nota"\n- "Crea una lista de tareas basada en esto"\n- "Escribe una nueva nota sobre marketing"'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const aiRef = useRef<GoogleGenAI | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        setInitError("Falta la configuración de API.");
        return;
      }
      aiRef.current = new GoogleGenAI({ apiKey });
    } catch (err) {
      console.error("Failed to initialize Gemini AI:", err);
      setInitError("Error de conexión con la IA.");
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Reconocimiento de voz no soportado.");
    
    const recognition = new SpeechRecognition();
    recognition.lang = 'es-ES';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + (prev ? ' ' : '') + transcript);
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleCreateNoteFromText = async (text: string, msgId: string) => {
    try {
      // Intentar extraer un título del texto o usar uno genérico
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      const title = lines[0]?.replace(/[#*]/g, '').substring(0, 40) || 'Nueva nota de IA';
      
      await createNote('ideas', {
        title: title,
        content: text,
        tags: ['ia-generated']
      });

      setMessages(prev => prev.map(m => 
        m.id === msgId ? { ...m, isNoteCreated: true } : m
      ));
    } catch (error) {
      console.error("Error manual note creation:", error);
      alert("No se pudo crear la nota.");
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading || !aiRef.current) return;
    
    const userMessage: Message = { role: 'user', text: input, id: Date.now().toString() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const systemInstruction = `
        Eres Zen AI, un asistente minimalista para una app de notas.
        CONTEXTO DE LA NOTA ACTUAL:
        Título: "${noteTitle}"
        Contenido: "${noteContent}"

        OBJETIVOS:
        1. Resumir o mejorar la nota actual.
        2. Si el usuario te pide crear una nota, una lista, un plan o un artículo, DEBES usar la herramienta 'create_note'. No solo respondas en texto.
        3. Mantén un tono inspirador y breve.

        REGLA DE ORO: Si creas una nota, usa Markdown de alta calidad.
      `;

      const createNoteTool = {
        name: "create_note",
        description: "Crea y guarda físicamente una nueva nota en la base de datos del usuario.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Título descriptivo de la nota." },
            content: { type: Type.STRING, description: "Contenido completo en Markdown." },
            category_id: { type: Type.STRING, enum: ['personal', 'work', 'ideas'], description: "Categoría." }
          },
          required: ["title", "content"]
        }
      };

      const response = await aiRef.current.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: messages.concat(userMessage).map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: [createNoteTool] }],
        },
      });

      let aiText = response.text || '';
      let wasNoteCreated = false;

      if (response.functionCalls) {
        for (const fc of response.functionCalls) {
          if (fc.name === 'create_note') {
            const args = fc.args as any;
            await createNote(args.category_id || 'ideas', {
              title: args.title,
              content: args.content,
              tags: ['ia-auto']
            });
            wasNoteCreated = true;
            aiText += `\n\n✨ **Nota creada automáticamente:** "${args.title}"`;
          }
        }
      }

      setMessages(prev => [...prev, { 
        role: 'model', 
        text: aiText || "Hecho. ¿Algo más?", 
        id: Date.now().toString(),
        isNoteCreated: wasNoteCreated
      }]);

    } catch (error) {
      console.error("AI Chat Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: 'Error al conectar con Zen AI. Revisa tu conexión.', id: Date.now().toString() }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-950 border-l border-gray-200 dark:border-gray-800 w-full md:w-80 lg:w-96 shadow-2xl z-20 absolute md:static top-0 right-0 bottom-0 animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary-100 dark:bg-primary-900/50 rounded-lg">
            <SparklesIcon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
          </div>
          <span className="font-bold text-gray-800 dark:text-gray-100">Zen Assistant</span>
        </div>
        <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full transition-colors">
          <XIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`group relative max-w-[90%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
              msg.role === 'user' 
                ? 'bg-primary-600 text-white rounded-tr-none' 
                : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-tl-none border border-gray-200/50 dark:border-gray-700/50'
            }`}>
              {msg.role === 'model' ? (
                <>
                  <div className="prose prose-xs dark:prose-invert max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                  </div>
                  {/* Action Buttons for AI Responses */}
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Zen AI</span>
                    {!msg.isNoteCreated && msg.id !== 'welcome' && (
                      <button 
                        onClick={() => handleCreateNoteFromText(msg.text, msg.id)}
                        className="flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-gray-700 text-primary-600 dark:text-primary-400 rounded-md shadow-sm border border-gray-200 dark:border-gray-600 hover:scale-105 transition-transform text-xs font-semibold"
                        title="Guardar como nota física"
                      >
                        <PlusIcon className="w-3 h-3" />
                        Guardar como nota
                      </button>
                    )}
                    {msg.isNoteCreated && (
                      <span className="text-[10px] text-green-500 font-bold flex items-center gap-1">
                        ✓ Guardada
                      </span>
                    )}
                  </div>
                </>
              ) : (msg.text)}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-primary-400 animate-pulse ml-2">
            <SparklesIcon className="w-4 h-4 animate-spin-slow" />
            <span className="text-xs font-medium">Zen está pensando...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Footer / Input */}
      <div className="p-4 bg-gray-50/50 dark:bg-gray-900/50 backdrop-blur-sm border-t border-gray-100 dark:border-gray-800">
        <div className="relative flex items-end gap-2 bg-white dark:bg-gray-800 p-2 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
            placeholder="Escribe o pregunta..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 px-2 resize-none max-h-32 min-h-[40px] dark:text-gray-100"
            rows={1}
          />
          <div className="flex items-center gap-1">
            <button 
              onClick={toggleListening} 
              className={`p-2 rounded-xl transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
              <MicrophoneIcon className="w-5 h-5" />
            </button>
            <button 
              onClick={handleSendMessage} 
              disabled={!input.trim() || isLoading}
              className="p-2 bg-primary-600 text-white rounded-xl shadow-lg shadow-primary-500/20 hover:bg-primary-700 disabled:opacity-50 disabled:hover:scale-100 transition-all active:scale-95"
            >
              <PaperAirplaneIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
        <p className="text-[10px] text-center text-gray-400 mt-3">
          La IA puede cometer errores. Verifica la información importante.
        </p>
      </div>
    </div>
  );
};

export default AIChat;
