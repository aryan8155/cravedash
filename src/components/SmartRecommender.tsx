import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Brain, ArrowRight, Loader2 } from 'lucide-react';
import { useCart } from '../lib/CartContext';
import { getPersonalizedRecommendation, Recommendation } from '../services/geminiService';

const AI_SUGGESTIONS = [
  { name: 'Spicy Dragon Roll', price: 16.99, reason: 'It\'s a rainy day, perfect for something with a kick!', restaurantId: '1' },
  { name: 'Warm Miso Ramen', price: 14.50, reason: 'Great for warming up on a cool evening.', restaurantId: '1' },
  { name: 'Truffle Burger', price: 19.99, reason: 'Treat yourself to something premium today.', restaurantId: '2' },
];

interface SmartRecommenderProps {
  userProfile: { displayName?: string | null; loyaltyPoints?: number } | null;
  restaurants: { id: string; name: string; category: string; description?: string; rating?: string | number }[];
  pastOrders: { items: { name: string }[]; total: number }[];
}

export function SmartRecommender({ userProfile, restaurants, pastOrders }: SmartRecommenderProps) {
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<Recommendation | null>(null);
  const { addToCart } = useCart();

  const handleAskAI = async () => {
    setLoading(true);
    try {
      const result = await getPersonalizedRecommendation(userProfile, restaurants, pastOrders);
      setSuggestion(result);
    } catch (error) {
      console.error('AI Suggestion failed', error);
      const fallback = AI_SUGGESTIONS[Math.floor(Math.random() * AI_SUGGESTIONS.length)];
      setSuggestion({ ...fallback, itemId: `fallback-${Date.now()}` } as Recommendation);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-dark-800 rounded-[3rem] p-10 md:p-16 text-white relative overflow-hidden group border border-dark-500">
      {/* Decorative Orbs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-gold-500/5 blur-[120px] rounded-full -mr-48 -mt-48 transition-transform group-hover:scale-110" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 blur-[100px] rounded-full -ml-32 -mb-32" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 px-5 py-2 bg-dark-700/80 backdrop-blur-md rounded-full text-gold-500 text-[10px] font-black uppercase tracking-[0.2em] border border-dark-500">
            <Sparkles className="w-3 h-3" />
            AI Curation
          </div>
          <div className="space-y-2">
            <h2 className="text-4xl md:text-6xl font-serif italic tracking-tighter leading-[0.9] text-white">
              Indecisiveness <br />is a <span className="text-gold-500">sin.</span>
            </h2>
          </div>
          <p className="text-[#888] text-lg max-w-sm font-medium leading-relaxed">
            Allow Nocturne AI to analyze your evening palette and suggest the perfect curation.
          </p>
          <button 
            onClick={handleAskAI}
            disabled={loading}
            className="px-10 py-5 bg-gold-500 text-black rounded-full font-bold uppercase tracking-widest text-[11px] hover:bg-gold-600 transition-all flex items-center gap-3 shadow-xl shadow-gold-500/10 transform active:scale-95 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            {loading ? 'Consulting Chef...' : 'Surprise My Palette'}
          </button>
        </div>

        <div className="relative h-72">
          <AnimatePresence mode="wait">
            {suggestion ? (
              <motion.div
                key={suggestion.name}
                initial={{ opacity: 0, scale: 0.9, x: 20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9, x: -20 }}
                className="bg-dark-700/50 backdrop-blur-2xl rounded-[3rem] p-10 border border-dark-500 h-full flex flex-col justify-center shadow-2xl"
              >
                <div className="space-y-6">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-white/10 rounded-full text-[8px] font-black uppercase tracking-widest text-gold-500 border border-gold-500/20">
                      Chef's Choice
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-3xl font-serif italic text-white tracking-tight">{suggestion.name}</h3>
                    <p className="text-gold-500/80 leading-relaxed italic text-sm font-medium">
                      "{suggestion.reason}"
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-8 border-t border-dark-600">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-widest text-[#666] font-bold mb-1">Elite Value</span>
                      <span className="text-3xl font-serif text-white">${suggestion.price}</span>
                    </div>
                    <button 
                      onClick={() => addToCart({ 
                        id: suggestion.itemId || `ai-sug-${suggestion.name}`, 
                        name: suggestion.name, 
                        price: suggestion.price, 
                        quantity: 1, 
                        restaurantId: suggestion.restaurantId || 'ai-curation' 
                      })}
                      className="px-8 py-4 bg-gold-500 hover:bg-gold-600 text-black rounded-full font-black uppercase tracking-widest text-[11px] transition-all flex items-center gap-3 shadow-xl shadow-gold-500/20 active:scale-95"
                    >
                      Commit to Taste <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="h-full border-2 border-dashed border-dark-500 rounded-[3rem] flex flex-col items-center justify-center text-[#444]">
                <Brain className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-bold text-[10px] uppercase tracking-[0.3em]">Awaiting Initiation</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
