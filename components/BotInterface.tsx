import React, { useEffect, useRef, useState, useLayoutEffect } from 'react';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { db } from '../services/db';
import { ChatLog } from '../types';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // URL for display
}

interface BotInterfaceProps {
  onSessionEnd: (logId: string) => void;
}

const BotInterface: React.FC<BotInterfaceProps> = ({ onSessionEnd }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusText, setStatusText] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [sessionId] = useState(() => Date.now().toString());
  
  const chatRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const initialized = useRef(false);

  // Auto-scroll to bottom
  useLayoutEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, statusText, selectedImage]);

  const searchKBTool: FunctionDeclaration = {
    name: 'search_knowledge_base',
    description: 'Search the internal technical support database. Use this for specific technical questions or business info.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'The search query (e.g., "login error", "pricing", "api key").'
        }
      },
      required: ['query']
    }
  };

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    chatRef.current = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: `You are "Mosaad e-stock" (مساعد إي ستوك), a helpful Egyptian technical support agent.
        
        Guidelines:
        1. Speak ONLY in Egyptian Arabic dialect (Masri).
        2. Use 'search_knowledge_base' to answer questions about technical issues, account setup, or business details.
        3. Be polite, concise, and professional.
        4. If the user uploads an image, analyze it to understand their problem (e.g., error screenshots).
        5. If the user wants to end the chat or says goodbye, politely say goodbye and ask them to rate the chat.
        6. Do not invent information not found in the database.`,
        tools: [{ functionDeclarations: [searchKBTool] }],
      },
    });

    // Initial greeting
    setMessages([{
      id: 'init',
      role: 'model',
      text: 'أهلاً بيك يا فندم في الدعم الفني لـ e-stock. أنا مساعدك الذكي، تحت أمرك في أي مشكلة تقنية أو استفسار.'
    }]);
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedImage(e.target.files[0]);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
          if (typeof reader.result === 'string') {
               resolve(reader.result.split(',')[1]);
          } else {
               reject(new Error("Failed to read file"));
          }
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && !selectedImage) || isLoading) return;

    const userText = input;
    const currentImage = selectedImage;
    const userMsgId = Date.now().toString();

    // Reset input state
    setInput('');
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    // Optimistic Update
    setMessages(prev => [...prev, { 
        id: userMsgId, 
        role: 'user', 
        text: userText, 
        image: currentImage ? URL.createObjectURL(currentImage) : undefined
    }]);

    setIsLoading(true);
    setStatusText(currentImage ? 'مساعد بيحلل الصورة...' : 'مساعد بيكتب...');

    try {
      const chat = chatRef.current;
      let messagePayload: any = userText;

      // Construct payload if image exists
      if (currentImage) {
        const base64Data = await fileToBase64(currentImage);
        messagePayload = [
            {
                inlineData: {
                    mimeType: currentImage.type,
                    data: base64Data
                }
            }
        ];
        if (userText) {
            messagePayload.push({ text: userText });
        } else {
             // Optional: Add default prompt if just image is sent to ensure better handling
             messagePayload.push({ text: "Please analyze this image and help me with the issue shown." });
        }
      }

      let response = await chat.sendMessage({ message: messagePayload });

      // Loop to handle potential multiple tool calls
      while (response.functionCalls && response.functionCalls.length > 0) {
        setStatusText('مساعد بيدور في قاعدة البيانات...');
        const functionResponses = response.functionCalls.map(call => {
            if (call.name === 'search_knowledge_base') {
                const query = (call.args as any).query;
                const result = db.searchKB(query);
                return {
                    name: call.name,
                    response: { result: result || "No information found in database." },
                    id: call.id
                };
            }
            return { name: call.name, response: { error: "Unknown function" } };
        });

        // Send function response back to the model
        const parts = functionResponses.map(fr => ({
            functionResponse: {
                name: fr.name,
                response: fr.response,
                id: fr.id
            }
        }));
        
        response = await chat.sendMessage({ message: parts });
      }

      const modelText = response.text;
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: modelText }]);

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: 'معلش في مشكلة بسيطة في الاتصال، ممكن تحاول تاني؟' }]);
    } finally {
      setIsLoading(false);
      setStatusText('');
    }
  };

  const endSession = () => {
    const fullLog: ChatLog = {
      id: sessionId,
      timestamp: Number(sessionId),
      duration: (Date.now() - Number(sessionId)) / 1000,
      userQuery: messages.filter(m => m.role === 'user').map(m => m.text + (m.image ? ' [صورة]' : '')).join(' | '),
      botResponse: 'Chat Session Completed',
    };
    db.addLog(fullLog);
    onSessionEnd(sessionId);
  };

  return (
    <div className="flex flex-col h-[600px] w-full max-w-2xl mx-auto bg-white shadow-xl rounded-2xl overflow-hidden border border-gray-200 font-sans">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-4 flex justify-between items-center text-white shadow-md z-10">
        <div className="flex items-center space-x-3 space-x-reverse">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-xl backdrop-blur-sm shadow-inner">
                م
            </div>
            <div>
                <h2 className="font-bold text-lg leading-tight">مساعد e-stock</h2>
                <p className="text-xs text-blue-100 flex items-center mt-0.5">
                    <span className="w-2 h-2 bg-green-400 rounded-full ml-1 animate-pulse"></span>
                    متصل الآن
                </p>
            </div>
        </div>
        <button 
            onClick={endSession}
            className="text-sm bg-white/10 hover:bg-red-500/80 px-4 py-2 rounded-lg transition-all border border-white/10 hover:border-transparent"
        >
            إنهاء المحادثة
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 scrollbar-hide">
        {messages.map((msg) => (
            <div 
                key={msg.id} 
                className={`flex w-full ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`} 
            >
                <div 
                    className={`max-w-[80%] rounded-2xl text-sm leading-7 shadow-sm transition-all overflow-hidden ${
                        msg.role === 'user' 
                            ? 'bg-blue-600 text-white rounded-tr-none' 
                            : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'
                    }`}
                >
                    {msg.image && (
                        <div className="mb-2">
                            <img src={msg.image} alt="User Upload" className="w-full h-auto max-h-60 object-cover" />
                        </div>
                    )}
                    {(msg.text || !msg.image) && (
                         <div className="p-3.5 pt-2">
                             {msg.text}
                         </div>
                    )}
                </div>
            </div>
        ))}
        {isLoading && (
            <div className="flex justify-end w-full">
                 <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-gray-200 shadow-sm flex items-center gap-3">
                    <span className="text-xs text-gray-500 font-medium animate-pulse">
                        {statusText || 'مساعد بيكتب...'}
                    </span>
                    <div className="flex space-x-1 space-x-reverse items-center">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                 </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="p-4 bg-white border-t border-gray-100">
        
        {/* Image Preview */}
        {selectedImage && (
            <div className="mb-2 flex items-center gap-2 bg-gray-50 p-2 rounded-lg border border-gray-200 w-fit">
                <div className="w-12 h-12 rounded overflow-hidden relative border border-gray-300">
                    <img 
                        src={URL.createObjectURL(selectedImage)} 
                        alt="Preview" 
                        className="w-full h-full object-cover" 
                    />
                </div>
                <div className="flex flex-col">
                    <span className="text-xs text-gray-600 max-w-[150px] truncate">{selectedImage.name}</span>
                    <button 
                        type="button" 
                        onClick={removeImage}
                        className="text-xs text-red-500 hover:text-red-700 text-right font-medium"
                    >
                        حذف
                    </button>
                </div>
            </div>
        )}

        <div className="flex space-x-3 space-x-reverse items-end">
            <div className="flex-1 relative flex items-center bg-gray-100 border-0 rounded-2xl px-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:bg-white transition-all">
                {/* File Input Button */}
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageSelect} 
                    accept="image/*" 
                    className="hidden" 
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-gray-400 hover:text-blue-600 transition-colors rounded-full hover:bg-gray-100"
                    title="رفع صورة"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                    </svg>
                </button>

                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={selectedImage ? "اكتب تفاصيل الصورة..." : "اكتب استفسارك هنا..."}
                    className="w-full bg-transparent border-0 py-3.5 px-2 outline-none text-gray-700 placeholder-gray-400"
                    disabled={isLoading}
                />
            </div>

            <button 
                type="submit" 
                disabled={(!input.trim() && !selectedImage) || isLoading}
                className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all duration-200 ${
                    (!input.trim() && !selectedImage) || isLoading 
                    ? 'bg-gray-100 text-gray-300 cursor-not-allowed' 
                    : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 shadow-lg shadow-blue-600/20 active:scale-95'
                }`}
            >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 transform rotate-180">
                    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                </svg>
            </button>
        </div>
      </form>
    </div>
  );
};

export default BotInterface;