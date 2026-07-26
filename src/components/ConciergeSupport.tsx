import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Headset, X, Send, Loader2 } from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';

export function ConciergeSupport() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState<{role: 'user' | 'concierge', text: string}[]>([
    { role: 'concierge', text: 'Good evening. I am your Nocturne Concierge. How may I assist with your dining experience today?' }
  ]);

  const handleSend = async () => {
    if (!message.trim() || loading) return;
    
    const userMessage = message.trim();
    setChat(prev => [...prev, { role: 'user', text: userMessage }]);
    setMessage('');
    setLoading(true);
    
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        systemInstruction: "You are the 'Nocturne Concierge' for a luxury food delivery app called CraveDash. Your tone is extremely sophisticated, polite, and slightly mysterious. You always use culinary terms and refer to orders as 'curations'. Keep responses concise but helpful. If asked about status, explain you are monitoring the logistical flows."
      });
      
      const history = chat.map(m => ({
        role: m.role === 'concierge' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));

      const chatSession = model.startChat({ history });
      const result = await chatSession.sendMessage(userMessage);
      const botResponse = result.response.text();
      
      setChat(prev => [...prev, { role: 'concierge', text: botResponse }]);
    } catch (error) {
      console.error('Concierge Error:', error);
      setChat(prev => [...prev, { 
        role: 'concierge', 
        text: 'Forgive me, it seems a temporary shadow has crossed our communication lines. How else may I serve you?' 
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <motion.button
        id="concierge-trigger"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 z-40 bg-gold-500 p-4 rounded-full shadow-2xl shadow-gold-500/20 group hover:bg-gold-600 transition-colors"
      >
        <Headset className="w-6 h-6 text-black" />
        <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-black text-gold-500 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity border border-gold-500/20 pointer-events-none shadow-2xl">
          Nocturne Concierge
        </span>
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="concierge-chat"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-28 right-8 z-50 w-80 md:w-96 bg-[#0A0A0A] border border-dark-500 rounded-[2rem] overflow-hidden shadow-2xl shadow-black/80 flex flex-col"
          >
            {/* Header */}
            <div className="bg-dark-800 p-6 border-b border-dark-500 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gold-500 rounded-full flex items-center justify-center">
                  <Headset className="w-5 h-5 text-black" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Nocturne Concierge</h4>
                  <p className="text-[10px] text-gold-500 font-bold uppercase tracking-widest">Always Available</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-dark-700 rounded-full text-[#666] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[400px] no-scrollbar">
              {chat.map((msg, idx) => (
                <div 
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`
                    max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
                    ${msg.role === 'user' 
                      ? 'bg-gold-500 text-black font-medium' 
                      : 'bg-dark-700 text-[#E0E0E0] border border-dark-600'}
                  `}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-dark-700 border border-dark-600 rounded-2xl px-4 py-3">
                    <Loader2 className="w-4 h-4 animate-spin text-gold-500" />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-6 bg-dark-800 border-t border-dark-500">
              <div className="relative">
                <input 
                  type="text" 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  disabled={loading}
                  placeholder={loading ? "The Concierge is composing..." : "Tell us what you need..."}
                  className="w-full bg-[#050505] border border-dark-600 rounded-2xl px-5 py-4 text-sm text-white focus:outline-none focus:border-gold-500 transition-all pr-12 disabled:opacity-50"
                />
                <button 
                  onClick={handleSend}
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gold-500 hover:text-gold-400 transition-colors disabled:opacity-50"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
