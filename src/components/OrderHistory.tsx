import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Clock, ShoppingBag, ChevronRight, Loader2, Package, Star } from 'lucide-react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ReviewModal } from './ReviewModal';

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  userId: string;
  restaurantId: string;
  total: number;
  status: string;
  items: OrderItem[];
  createdAt: unknown;
}

export interface OrderHistoryProps {
  userId: string;
  userDisplayName: string;
  onBack: () => void;
}

export function OrderHistory({ userId, userDisplayName, onBack }: OrderHistoryProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as unknown as Order[];
      setOrders(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'orders');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-[60vh] pb-20"
    >
      <header className="mb-12 flex items-center justify-between">
        <button 
          onClick={onBack}
          className="flex items-center gap-3 text-[#666] hover:text-gold-500 transition-colors group"
        >
          <div className="p-3 bg-dark-800 rounded-2xl border border-dark-600 group-hover:border-gold-500/40">
            <ArrowLeft className="w-4 h-4" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.3em]">Return to Collection</span>
        </button>
        <div className="text-right">
          <h2 className="text-4xl font-serif italic text-white tracking-tight">Order Archives</h2>
          <p className="text-[10px] text-gold-500 font-black uppercase tracking-[0.2em] mt-2">Personal Culinary History</p>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 space-y-4">
          <Loader2 className="w-10 h-10 text-gold-500 animate-spin" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#444]">Retrieving Archives</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-dark-800 rounded-[3rem] border border-dark-600 p-20 text-center space-y-6">
          <div className="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center mx-auto border border-dark-600">
            <Package className="w-6 h-6 text-[#444]" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-serif italic text-white">No entries found.</h3>
            <p className="text-sm text-[#666] max-w-xs mx-auto leading-relaxed">
              Your personal archive is currently empty. Begin your journey with our chef's selection.
            </p>
          </div>
          <button 
            onClick={onBack}
            className="px-10 py-4 bg-gold-500 text-black rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-gold-600 transition-all shadow-xl shadow-gold-500/10"
          >
            Explore Menu
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <motion.div
              layout
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-dark-800/40 backdrop-blur-md rounded-[2.5rem] border border-dark-600 hover:border-gold-500/30 transition-all duration-500 p-8 md:p-10 group"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <span className="px-4 py-1.5 bg-green-500/10 rounded-full text-[9px] font-black uppercase tracking-widest text-green-400 border border-green-500/20">
                      Accomplished
                    </span>
                    <span className="text-[10px] text-[#555] font-black uppercase tracking-widest">
                      ID: #{order.id.slice(-8).toUpperCase()}
                    </span>
                  </div>
                  <h3 className="text-2xl font-serif italic text-white group-hover:text-gold-500 transition-colors">
                    {order.items[0]?.name}{order.items.length > 1 ? ` & ${order.items.length - 1} more` : ''}
                  </h3>
                  <div className="flex items-center gap-6 text-[10px] text-[#666] font-bold uppercase tracking-widest">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{(order.createdAt as { toDate?: () => Date })?.toDate ? (order.createdAt as { toDate?: () => Date }).toDate?.()?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Recently'}</span>
                    </div>
                    <div className="w-1 h-1 rounded-full bg-dark-500" />
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{order.items.reduce((acc, i) => acc + i.quantity, 0)} Items</span>
                    </div>
                  </div>
                  
                  {order.status === 'delivered' && (
                    <button 
                      onClick={() => setReviewOrder(order)}
                      className="mt-4 flex items-center gap-2 text-gold-500 text-[10px] font-black uppercase tracking-widest hover:text-white transition-colors"
                    >
                      <Star size={14} className="fill-current" />
                      Share your experience
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between md:flex-col md:items-end gap-4 border-t md:border-t-0 md:border-l border-dark-600 pt-8 md:pt-0 md:pl-10">
                  <div className="text-right">
                    <div className="text-[9px] font-black uppercase tracking-widest text-[#444] mb-1">Total Gratitude</div>
                    <div className="text-3xl font-serif text-white">${order.total.toFixed(2)}</div>
                  </div>
                  <button className="flex items-center gap-2 text-gold-500 text-[9px] font-black uppercase tracking-widest group/btn">
                    Details 
                    <div className="w-8 h-8 rounded-full border border-gold-500/20 flex items-center justify-center group-hover/btn:bg-gold-500 group-hover/btn:text-black transition-all">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <ReviewModal 
        isOpen={!!reviewOrder}
        onClose={() => setReviewOrder(null)}
        order={reviewOrder ? {
          id: reviewOrder.id,
          restaurantId: reviewOrder.restaurantId,
          items: reviewOrder.items.map(i => ({ id: i.id, name: i.name }))
        } : null}
        userId={userId}
        userDisplayName={userDisplayName}
      />
    </motion.div>
  );
}

