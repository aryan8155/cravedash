import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Star, Clock, Info, Share2, Heart, Loader2, Sparkles, Brain, ArrowRight } from 'lucide-react';
import { MenuItemCard } from './FoodCards';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getRestaurantMenuSuggestion, Recommendation } from '../services/geminiService';
import { useCart } from '../lib/CartContext';

export interface RestaurantDetailProps {
  restaurant: {
    id: string;
    name: string;
    image: string;
    rating: string | number;
    deliveryTime: string;
    category: string;
    description?: string;
  };
  userProfile: { displayName?: string | null; loyaltyPoints?: number } | null;
  pastOrders: { items: { name: string }[]; total: number }[];
  onBack: () => void;
}

interface Review {
  id: string;
  userId: string;
  userDisplayName: string;
  rating: number;
  dishRatings?: Record<string, number>;
  comment: string;
  createdAt: unknown;
}

const MOCK_MENU = [
  { id: 'm1', name: 'Signature Sushi Roll', price: 18.5, description: 'Fresh salmon, avocado, and cucumber with spicy mayo and eel sauce.', image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?q=80&w=200' },
  { id: 'm2', name: 'Godzilla Tempura', price: 14.0, description: 'Crispy deep-fried jumbo shrimp with sweet chili dipping sauce.', image: 'https://images.unsplash.com/photo-1562158074-672900247-0877df9cc836?q=80&w=200' },
  { id: 'm3', name: 'Miso Ramen', price: 16.0, description: 'Rich pork broth with silken tofu, scallions, and perfectly soft-boiled egg.', image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?q=80&w=200' },
  { id: 'm4', name: 'Matcha Cheesecake', price: 8.5, description: 'Creamy green tea cheesecake with a graham cracker crust.', image: 'https://images.unsplash.com/photo-1536304993916-444450c58cd?q=80&w=200' },
];

export function RestaurantDetail({ restaurant, userProfile, pastOrders, onBack }: RestaurantDetailProps) {
  const [activeTab, setActiveTab] = useState<'menu' | 'reviews'>('menu');
  const [menuItems, setMenuItems] = useState<typeof MOCK_MENU>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<Recommendation | null>(null);
  const { addToCart } = useCart();

  const handleAiSuggest = async () => {
    setAiLoading(true);
    setAiSuggestion(null);
    try {
      const suggestion = await getRestaurantMenuSuggestion(
        userProfile,
        { 
          name: restaurant.name, 
          category: restaurant.category,
          description: restaurant.description 
        },
        menuItems.map(i => ({
          id: i.id,
          name: i.name,
          description: i.description,
          price: i.price,
          category: 'Main' // Or use actual if available
        })),
        pastOrders
      );
      setAiSuggestion(suggestion);
    } catch (err) {
      console.error("AI Menu suggestion failed", err);
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    const menuPath = `restaurants/${restaurant.id}/menu`;
    const menuQ = query(collection(db, menuPath));
    
    const unsubscribeMenu = onSnapshot(menuQ, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as typeof MOCK_MENU;
      if (data.length > 0) {
        setMenuItems(data);
      } else {
        setMenuItems(MOCK_MENU);
      }
      setLoading(false);
    }, (err) => {
      console.error("Menu fetch error", err);
      setMenuItems(MOCK_MENU);
      setLoading(false);
    });

    const reviewsPath = `restaurants/${restaurant.id}/reviews`;
    const reviewsQ = query(collection(db, reviewsPath), orderBy('createdAt', 'desc'));
    const unsubscribeReviews = onSnapshot(reviewsQ, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as unknown as Review[];
      setReviews(data);
      setReviewsLoading(false);
    }, (err) => {
      console.error("Reviews fetch error", err);
      setReviewsLoading(false);
    });

    return () => {
      unsubscribeMenu();
      unsubscribeReviews();
    };
  }, [restaurant.id]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-dark-900"
    >
      {/* Cover Image */}
      <div className="relative h-[350px] md:h-[450px]">
        <img 
          src={restaurant.image} 
          alt={restaurant.name} 
          className="w-full h-full object-cover opacity-60"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-dark-900/40 to-transparent" />
        
        <div className="absolute top-8 left-8 right-8 flex items-center justify-between">
          <button 
            onClick={onBack}
            className="p-4 bg-dark-900/60 backdrop-blur-md rounded-2xl border border-dark-500 text-white hover:bg-gold-500 hover:text-black transition-all transform active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex gap-3">
            <button className="p-4 bg-dark-900/60 backdrop-blur-md rounded-2xl border border-dark-500 text-gold-500 hover:bg-gold-500 hover:text-black transition-all">
              <Share2 className="w-5 h-5" />
            </button>
            <button className="p-4 bg-dark-900/60 backdrop-blur-md rounded-2xl border border-dark-500 text-red-400 hover:bg-red-500 hover:text-white transition-all">
              <Heart className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-8 -mt-40 relative z-10 pb-20">
        <div className="bg-dark-800 rounded-[3rem] shadow-2xl shadow-black/50 p-10 md:p-16 border border-dark-500">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-10">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-gold-500 text-black text-[9px] font-black rounded-full uppercase tracking-[0.2em] shadow-lg">
                  {restaurant.category}
                </span>
                <span className="text-dark-500">•</span>
                <div className="flex items-center gap-1.5 text-gold-500 font-bold text-xs uppercase tracking-widest">
                  <Star className="w-4 h-4 fill-current" />
                  <span>{restaurant.rating} ({reviews.length > 0 ? `${reviews.length}+ ratings` : 'Curated'})</span>
                </div>
              </div>
              <h1 className="text-6xl md:text-8xl font-serif italic text-white tracking-tighter leading-none">
                {restaurant.name}
              </h1>
              <p className="text-[#888] max-w-sm font-medium text-lg leading-relaxed">
                Experience authentic curations prepared with seasonal ingredients by our master chefs.
              </p>
            </div>
            
            <div className="flex gap-10 border-t md:border-t-0 md:border-l border-dark-600 pt-8 md:pt-0 md:pl-10">
              <div className="text-center">
                <div className="flex items-center gap-2 text-white font-bold justify-center">
                  <Clock className="w-4 h-4 text-gold-500" />
                  <span className="text-sm uppercase tracking-widest">{restaurant.deliveryTime}</span>
                </div>
                <p className="text-[10px] text-[#555] font-black uppercase tracking-[0.3em] mt-2">Delivery Time</p>
              </div>
              <div className="text-center">
                <div className="flex items-center gap-2 text-gold-500 font-serif italic justify-center text-xl">
                  <span>Free</span>
                </div>
                <p className="text-[10px] text-[#555] font-black uppercase tracking-[0.3em] mt-2">Delivery Fee</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-16 flex items-center gap-8 border-b border-dark-600">
            <button 
              onClick={() => setActiveTab('menu')}
              className={`pb-6 text-xs font-black uppercase tracking-[0.3em] transition-all relative ${
                activeTab === 'menu' ? 'text-gold-500' : 'text-[#444] hover:text-[#888]'
              }`}
            >
              The Menu
              {activeTab === 'menu' && (
                <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold-500" />
              )}
            </button>
            <button 
              onClick={() => setActiveTab('reviews')}
              className={`pb-6 text-xs font-black uppercase tracking-[0.3em] transition-all relative ${
                activeTab === 'reviews' ? 'text-gold-500' : 'text-[#444] hover:text-[#888]'
              }`}
            >
              Guest Reviews
              {activeTab === 'reviews' && (
                <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold-500" />
              )}
            </button>
          </div>

          <div className="mt-12 space-y-20">
            {activeTab === 'menu' ? (
              <div className="space-y-12">
                {/* AI Concierge Suggestion */}
                <div className="bg-dark-900 shadow-inner rounded-[2.5rem] border border-dark-600 p-8 overflow-hidden relative group">
                  <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Brain className="w-48 h-48 text-gold-500" />
                  </div>
                  
                  <div className="relative z-10 sm:flex items-center justify-between gap-10">
                    <div className="space-y-4 max-w-xl">
                      <div className="flex items-center gap-3">
                        <Sparkles className="w-5 h-5 text-gold-500" />
                        <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-gold-500/60">Nocturne Concierge</h4>
                      </div>
                      <h3 className="text-2xl font-serif italic text-white leading-tight">
                        Not sure what to choose?
                      </h3>
                      <p className="text-xs text-[#666] font-medium leading-relaxed uppercase tracking-widest">
                        Our AI concierge analyzes your past favorites to suggest the perfect match from today's menu.
                      </p>
                      
                      {!aiSuggestion && !aiLoading && (
                        <button 
                          onClick={handleAiSuggest}
                          className="px-8 py-4 bg-dark-800 hover:bg-dark-700 border border-dark-600 text-gold-500 rounded-full font-bold text-[10px] uppercase tracking-widest transition-all flex items-center gap-3 active:scale-95"
                        >
                          Suggest for me
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <AnimatePresence>
                    {aiLoading && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="mt-8 flex items-center gap-4 text-gold-500 bg-black/40 p-6 rounded-2xl border border-gold-500/10"
                      >
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Mastering the Menu for you...</span>
                      </motion.div>
                    )}

                    {aiSuggestion && !aiLoading && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-8 p-8 bg-dark-800 rounded-3xl border border-gold-500/20 shadow-2xl relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 p-6">
                           <div className="px-3 py-1 bg-gold-500 text-black text-[9px] font-black rounded-full uppercase tracking-widest shadow-lg">AI Choice</div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-8 items-center">
                          <div className="flex-1 space-y-3">
                            <h5 className="text-2xl font-serif italic text-white">{aiSuggestion.name}</h5>
                            <p className="text-sm text-[#888] font-medium leading-relaxed italic pr-12">
                              "{aiSuggestion.reason}"
                            </p>
                            <div className="flex items-center gap-6 pt-2">
                               <span className="text-gold-500 font-bold text-lg">${aiSuggestion.price}</span>
                               <button 
                                 onClick={() => addToCart({
                                   id: aiSuggestion.itemId || `ai-menu-${aiSuggestion.name}`,
                                   name: aiSuggestion.name,
                                   price: aiSuggestion.price,
                                   quantity: 1,
                                   restaurantId: restaurant.id
                                 })}
                                 className="px-6 py-3 bg-gold-500 hover:bg-gold-600 text-black rounded-full font-black uppercase tracking-widest text-[9px] transition-all shadow-lg active:scale-95"
                               >
                                 Add Selection
                               </button>
                               <button 
                                 onClick={() => setAiSuggestion(null)}
                                 className="text-[9px] font-black uppercase tracking-widest text-[#444] hover:text-[#666] transition-colors"
                               >
                                 Try again
                               </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {loading ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-20 text-[#444]">
                      <Loader2 className="w-10 h-10 animate-spin mb-4" />
                      <p className="text-[10px] font-black uppercase tracking-[0.3em]">Preparing the Menu</p>
                    </div>
                  ) : menuItems.map((item) => {
                    // Calculate average rating for this dish
                    const dishRatings = reviews
                      .map(r => r.dishRatings?.[item.id])
                      .filter((r): r is number => r !== undefined);
                    const avgRating = dishRatings.length > 0
                      ? dishRatings.reduce((a, b) => a + b, 0) / dishRatings.length
                      : undefined;

                    return (
                      <MenuItemCard 
                        key={item.id}
                        restaurantId={restaurant.id}
                        rating={avgRating}
                        {...item}
                      />
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                {reviewsLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 text-[#444]">
                    <Loader2 className="w-10 h-10 animate-spin mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-[0.3em]">Browsing Guestbooks</p>
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="text-center py-20 space-y-4">
                    <p className="text-xl font-serif italic text-[#666]">A Quiet Gallery</p>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#444]">Be the first to share your experience after ordering.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {reviews.map((review) => (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={review.id}
                        className="bg-dark-700/30 rounded-[2.5rem] p-8 border border-dark-600"
                      >
                        <div className="flex items-start justify-between mb-6">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-dark-600 flex items-center justify-center text-gold-500 font-serif italic text-xl border border-dark-500">
                              {review.userDisplayName?.[0] || 'G'}
                            </div>
                            <div>
                              <div className="text-[11px] font-black uppercase tracking-widest text-white">{review.userDisplayName || 'Anonymous Guest'}</div>
                              <div className="text-[9px] font-bold text-[#555] uppercase tracking-[0.2em] mt-1">
                                {(review.createdAt as { toDate?: () => Date })?.toDate?.().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) || 'Recently'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 px-3 py-1 bg-black/40 rounded-full border border-dark-500">
                            <Star className="w-3 h-3 text-gold-500 fill-current" />
                            <span className="text-white text-[11px] font-black">{review.rating}</span>
                          </div>
                        </div>
                        <p className="text-sm md:text-lg text-[#AAA] font-medium leading-[1.6] italic">
                          "{review.comment}"
                        </p>

                        {review.dishRatings && Object.keys(review.dishRatings).length > 0 && (
                          <div className="mt-6 pt-6 border-t border-dark-600 flex flex-wrap gap-3">
                            {Object.entries(review.dishRatings).map(([dishId, dishRating]) => {
                              const dishName = menuItems.find(m => m.id === dishId)?.name;
                              if (!dishName) return null;
                              return (
                                <div key={dishId} className="px-3 py-1 bg-dark-800 rounded-full border border-dark-600 flex items-center gap-2">
                                  <span className="text-[9px] font-black uppercase tracking-widest text-gold-500/60">{dishName}</span>
                                  <div className="flex items-center gap-1">
                                    <Star className="w-2.5 h-2.5 text-gold-500 fill-current" />
                                    <span className="text-[10px] font-black text-white">{dishRating}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="p-10 bg-dark-700/50 rounded-[3rem] border border-dark-500 flex items-center gap-8 shadow-inner">
              <div className="w-16 h-16 bg-dark-600 rounded-2xl flex items-center justify-center border border-dark-500">
                <Info className="w-7 h-7 text-gold-500" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif italic text-xl text-white">Food Allergies?</h3>
                <p className="text-sm text-[#888] font-medium leading-relaxed">Contact our concierge directly for specific ingredient information.</p>
              </div>
              <button className="ml-auto px-8 py-4 bg-dark-600 text-gold-500 border border-dark-500 rounded-full font-bold text-[10px] uppercase tracking-widest hover:bg-gold-500 hover:text-black transition-all">
                Concierge
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

