import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star, MessageSquare, Send, Loader2 } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: {
    id: string;
    restaurantId: string;
    items: { name: string; id: string }[];
  } | null;
  userId: string;
  userDisplayName: string;
}

export function ReviewModal({ isOpen, onClose, order, userId, userDisplayName }: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [dishRatings, setDishRatings] = useState<Record<string, number>>({});
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!order) return null;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const reviewData = {
        userId,
        userDisplayName,
        restaurantId: order.restaurantId,
        orderId: order.id,
        rating,
        dishRatings,
        comment,
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, `restaurants/${order.restaurantId}/reviews`), reviewData);
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `restaurants/${order.restaurantId}/reviews`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-xl bg-dark-800 rounded-[3rem] border border-dark-600 overflow-hidden shadow-2xl"
          >
            <div className="p-10 max-h-[85vh] overflow-y-auto no-scrollbar space-y-10">
              <header className="flex items-center justify-between">
                <div>
                  <h3 className="text-3xl font-serif italic text-white tracking-tight">Curation Review</h3>
                  <p className="text-[10px] text-gold-500 font-black uppercase tracking-[0.3em] mt-2">Personal Dining Critique</p>
                </div>
                <button 
                  onClick={onClose}
                  className="p-3 bg-dark-700/50 rounded-2xl text-[#666] hover:text-white transition-colors border border-dark-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </header>

              <div className="space-y-12">
                {/* Restaurant Rating */}
                <div className="space-y-6">
                  <h4 className="text-xs font-black uppercase tracking-[0.4em] text-[#444] text-center italic">Overall Experience</h4>
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex items-center gap-4">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <motion.button
                          key={star}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onMouseEnter={() => setHoveredRating(star)}
                          onMouseLeave={() => setHoveredRating(0)}
                          onClick={() => setRating(star)}
                          className="relative"
                        >
                          <Star 
                            className={`w-10 h-10 transition-colors duration-300 ${
                              star <= (hoveredRating || rating) ? 'text-gold-500 fill-current' : 'text-[#333]'
                            }`}
                          />
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Dish Ratings */}
                <div className="space-y-6">
                  <h4 className="text-xs font-black uppercase tracking-[0.4em] text-[#444] text-center italic">Individual Palette</h4>
                  <div className="grid gap-4">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-dark-700/30 rounded-2xl border border-dark-600">
                        <span className="text-sm font-medium text-white italic">{item.name}</span>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button 
                              key={s} 
                              onClick={() => setDishRatings(prev => ({ ...prev, [item.id]: s }))}
                              className="focus:outline-none"
                            >
                              <Star 
                                size={14} 
                                className={`transition-colors ${
                                  (dishRatings[item.id] || 0) >= s ? 'text-gold-500 fill-current' : 'text-[#333]'
                                }`} 
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Comment Area */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-[#666]">
                    <MessageSquare size={14} />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Written Review</span>
                  </div>
                  <textarea 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Describe the aromatic profiles, textures, and service..."
                    className="w-full h-32 bg-dark-700/50 border border-dark-600 rounded-3xl p-6 text-sm text-white focus:outline-none focus:border-gold-500 transition-all resize-none placeholder-[#444]"
                  />
                </div>
              </div>

              <button 
                disabled={submitting}
                onClick={handleSubmit}
                className="w-full py-5 bg-gold-500 text-black rounded-full font-black uppercase tracking-[0.2em] text-[11px] flex items-center justify-center gap-3 hover:bg-gold-600 transition-all shadow-xl shadow-gold-500/20 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Finalize Critique <Send className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </div>

            {/* Bottom Accent */}
            <div className="h-2 bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

