import { motion } from 'motion/react';
import { Star, Clock, Plus, ShieldCheck, Heart } from 'lucide-react';
import { useCart } from '../lib/CartContext';

export interface MenuItemProps {
  id: string;
  name: string;
  price: number;
  description: string;
  image: string;
  restaurantId: string;
  rating?: number;
}

export function MenuItemCard(item: MenuItemProps) {
  const { addToCart } = useCart();

  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className="bg-dark-700 rounded-3xl p-5 shadow-lg border border-dark-600 group flex items-center gap-6"
      id={`menu-item-${item.id}`}
    >
      <div className="w-24 h-24 rounded-2xl overflow-hidden bg-dark-600 shrink-0 border border-dark-500">
        <img 
          src={item.image} 
          alt={item.name} 
          className="w-full h-full object-cover transition-transform group-hover:scale-110 opacity-80"
          referrerPolicy="no-referrer"
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <h4 className="font-serif italic text-xl text-[#E0E0E0] truncate tracking-tight flex-1">{item.name}</h4>
          {item.rating !== undefined && (
            <div className="flex items-center gap-1 px-2 py-0.5 bg-black/40 rounded-full border border-dark-500 shrink-0">
               <Star className="w-2.5 h-2.5 text-gold-500 fill-current" />
               <span className="text-[10px] font-black text-white">{item.rating.toFixed(1)}</span>
            </div>
          )}
        </div>
        <p className="text-xs text-[#666] line-clamp-2 mt-1 leading-snug tracking-wide">{item.description}</p>
        <div className="flex items-center justify-between mt-4">
          <span className="text-xl font-serif text-gold-500 font-bold">${item.price.toFixed(2)}</span>
          <button 
            onClick={() => addToCart({ ...item, quantity: 1 })}
            className="p-3 bg-dark-600 text-gold-500 hover:bg-gold-500 hover:text-black rounded-xl transition-all shadow-sm border border-dark-500"
            id={`add-to-cart-${item.id}`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export interface RestaurantCardProps {
  id: string;
  name: string;
  image: string;
  logo?: string;
  rating: number | string;
  deliveryTime: string;
  category: string;
  onClick?: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: (e: React.MouseEvent) => void;
}

export function RestaurantCard({ name, image, logo, rating, deliveryTime, category, onClick, isFavorite, onToggleFavorite }: RestaurantCardProps) {
  return (
    <motion.div 
      whileHover={{ y: -10 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="group cursor-pointer bg-dark-800 rounded-[2.5rem] overflow-hidden border border-dark-600 hover:border-gold-500/40 transition-all duration-700 shadow-xl hover:shadow-2xl"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img 
          src={image} 
          alt={name} 
          className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 opacity-60 group-hover:opacity-80"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-900/90 via-dark-900/20 to-transparent" />
        
        <div className="absolute top-6 left-6 flex items-center gap-2">
          {logo && (
            <div className="w-10 h-10 bg-white rounded-xl p-1 shadow-2xl border border-white/20">
               <img src={logo} alt="" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </div>
          )}
          <span className="px-4 py-1.5 bg-gold-500/90 backdrop-blur-md text-black text-[9px] font-black rounded-full uppercase tracking-[0.2em] shadow-2xl">
            {category}
          </span>
          <div className="p-2 bg-black/40 backdrop-blur-md rounded-full text-gold-500 border border-gold-500/20 shadow-xl">
            <ShieldCheck size={12} />
          </div>
        </div>

        <button 
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite?.(e);
          }}
          className="absolute top-6 right-6 p-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 text-white hover:text-red-500 transition-colors z-10"
        >
          <Heart size={16} className={isFavorite ? "fill-red-500 text-red-500" : ""} />
        </button>

        <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
           <div className="flex items-center gap-2 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full border border-white/5">
              <Star className="w-3.5 h-3.5 text-gold-500 fill-current" />
              <span className="text-white text-[11px] font-black tracking-widest">{rating}</span>
           </div>
           <div className="flex items-center gap-2 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full border border-white/5">
              <Clock className="w-3.5 h-3.5 text-gold-500" />
              <span className="text-white text-[11px] font-black tracking-widest uppercase">{deliveryTime}</span>
           </div>
        </div>
      </div>
      <div className="p-8">
        <h3 className="text-2xl font-serif italic text-white tracking-tight mb-2 group-hover:text-gold-500 transition-colors duration-500 whitespace-nowrap overflow-hidden text-ellipsis">
          {name}
        </h3>
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-[#555] font-black uppercase tracking-[0.25em]">Master Selection</p>
          <div className="h-px bg-dark-600 flex-1 mx-4" />
          <span className="text-gold-500/40 text-[8px] font-black uppercase tracking-[0.3em]">Elite</span>
        </div>
      </div>
    </motion.div>
  );
}
