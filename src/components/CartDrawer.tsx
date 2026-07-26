import { motion, AnimatePresence } from 'motion/react';
import { ShoppingCart, X, Trash2, Zap, Clock, Calendar } from 'lucide-react';
import { useCart } from '../lib/CartContext';
import { useState } from 'react';

export interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: (deliveryData?: { type: string, fee: number, scheduledTime?: string }) => void;
}

export function CartDrawer({ isOpen, onClose, onCheckout }: CartDrawerProps) {
  const { cart, removeFromCart, totalPrice, clearCart } = useCart();
  const [deliveryType, setDeliveryType] = useState<'standard' | 'express' | 'scheduled'>('standard');
  const [scheduledTime, setScheduledTime] = useState('');

  const deliveryFees = {
    standard: 0,
    express: 8.50,
    scheduled: 5.00
  };

  const currentFee = deliveryFees[deliveryType];
  const finalTotal = totalPrice + currentFee + 5.00; // 5.00 is service fee

  const handleCheckout = () => {
    onCheckout({
      type: deliveryType,
      fee: currentFee,
      scheduledTime: deliveryType === 'scheduled' ? scheduledTime : undefined
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 pointer-events-auto"
          />
          
          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-dark-800 shadow-2xl z-50 flex flex-col pointer-events-auto border-l border-dark-500"
          >
            <div className="p-8 flex items-center justify-between bg-dark-800 sticky top-0 z-10 border-b border-dark-500">
              <div className="flex flex-col">
                <h2 className="text-xs uppercase tracking-[0.3em] text-[#888] font-bold">Your Selection</h2>
                <p className="text-[10px] text-[#444] uppercase tracking-widest mt-1">Evening Curation</p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-dark-700 text-[#888] rounded-full transition-colors"
                id="close-cart-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8 no-scrollbar">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                  <div className="w-24 h-24 bg-dark-700 rounded-full flex items-center justify-center border border-dark-500">
                    <ShoppingCart className="w-10 h-10 text-dark-500" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-serif italic text-white">Your cellar is empty</h3>
                    <p className="text-[#666] text-sm">Explore our curated selection for tonight</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-6">
                    {cart.map((item) => (
                      <motion.div 
                        layout
                        key={item.id} 
                        className="flex items-center gap-6 group"
                        id={`cart-item-${item.id}`}
                      >
                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-dark-700 shrink-0 border border-dark-600">
                          <img 
                            src={item.image || `https://picsum.photos/seed/${item.id}/200`} 
                            alt={item.name} 
                            className="w-full h-full object-cover opacity-80"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex-1 space-y-1">
                          <h4 className="font-serif italic text-lg text-white">{item.name}</h4>
                          <p className="text-[10px] uppercase tracking-widest text-gold-500/70 font-bold">Quantity: {item.quantity}</p>
                          <p className="text-sm text-gold-500 font-serif">${item.price.toFixed(2)}</p>
                        </div>
                        <button 
                          onClick={() => removeFromCart(item.id)}
                          className="p-2 text-[#444] hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </motion.div>
                    ))}
                  </div>

                  {/* Delivery Selection */}
                  <div className="pt-8 border-t border-dark-700 space-y-6">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-[#444]">Transport Protocol</h3>
                    <div className="grid grid-cols-1 gap-3">
                      <button 
                        onClick={() => setDeliveryType('standard')}
                        className={`flex items-center gap-4 p-5 rounded-2xl border transition-all ${deliveryType === 'standard' ? 'bg-gold-500/10 border-gold-500/50' : 'bg-dark-900 border-dark-700'}`}
                      >
                        <Clock className={`w-5 h-5 ${deliveryType === 'standard' ? 'text-gold-500' : 'text-[#444]'}`} />
                        <div className="text-left flex-1 min-w-0">
                          <div className="text-xs font-bold text-white uppercase tracking-widest">Standard</div>
                          <div className="text-[9px] text-[#666] uppercase mt-0.5">30-45 Minute Arrival</div>
                        </div>
                        <div className="text-[10px] font-bold text-gold-500">Free</div>
                      </button>

                      <button 
                        onClick={() => setDeliveryType('express')}
                        className={`flex items-center gap-4 p-5 rounded-2xl border transition-all ${deliveryType === 'express' ? 'bg-gold-500/10 border-gold-500/50' : 'bg-dark-900 border-dark-700'}`}
                      >
                        <Zap className={`w-5 h-5 ${deliveryType === 'express' ? 'text-gold-500' : 'text-[#444]'}`} />
                        <div className="text-left flex-1 min-w-0">
                          <div className="text-xs font-bold text-white uppercase tracking-widest">Express</div>
                          <div className="text-[9px] text-[#666] uppercase mt-0.5">Priority Handling (15-20m)</div>
                        </div>
                        <div className="text-[10px] font-bold text-gold-500">+$8.50</div>
                      </button>

                      <button 
                        onClick={() => setDeliveryType('scheduled')}
                        className={`flex items-center gap-4 p-5 rounded-2xl border transition-all ${deliveryType === 'scheduled' ? 'bg-gold-500/10 border-gold-500/50' : 'bg-dark-900 border-dark-700'}`}
                      >
                        <Calendar className={`w-5 h-5 ${deliveryType === 'scheduled' ? 'text-gold-500' : 'text-[#444]'}`} />
                        <div className="text-left flex-1 min-w-0">
                          <div className="text-xs font-bold text-white uppercase tracking-widest">Scheduled</div>
                          <div className="text-[9px] text-[#666] uppercase mt-0.5">Set a curated time</div>
                        </div>
                        <div className="text-[10px] font-bold text-gold-500">+$5.00</div>
                      </button>
                    </div>

                    {deliveryType === 'scheduled' && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-5 bg-dark-900 rounded-2xl border border-dark-700 space-y-3"
                      >
                        <label className="text-[9px] font-black uppercase tracking-widest text-[#444]">Select Time Slot</label>
                        <input 
                          type="datetime-local" 
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-gold-500 transition-all custom-datetime-input"
                        />
                      </motion.div>
                    )}
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-8 bg-dark-700 border-t border-dark-500 space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-[#888] uppercase tracking-widest">
                    <span>Service Fee</span>
                    <span>$5.00</span>
                  </div>
                  <div className="flex justify-between text-xs text-[#888] uppercase tracking-widest">
                    <span>Delivery</span>
                    <span className={currentFee === 0 ? "text-gold-500" : "text-white"}>
                      {currentFee === 0 ? 'Complimentary' : `$${currentFee.toFixed(2)}`}
                    </span>
                  </div>
                </div>
                <div className="flex items-end justify-between pt-4 border-t border-dark-600">
                  <span className="text-xs text-[#666] uppercase tracking-widest">Total Payable</span>
                  <span className="text-3xl font-serif text-white">${finalTotal.toFixed(2)}</span>
                </div>
                <div className="space-y-3 pt-2">
                  <button 
                    onClick={handleCheckout}
                    className="w-full py-5 bg-gold-500 hover:bg-gold-600 text-black font-bold uppercase tracking-[0.2em] text-[11px] transition-all transform active:scale-95 shadow-xl shadow-gold-500/10"
                    id="checkout-btn"
                  >
                    Confirm Selection
                  </button>
                  <button 
                    onClick={clearCart}
                    className="w-full text-[10px] text-[#444] hover:text-[#666] font-bold uppercase tracking-[0.2em] transition-colors"
                  >
                    Clear all items
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
