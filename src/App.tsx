import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, MapPin, ChevronRight, UtensilsCrossed, 
  Pizza, Coffee, Beef, Soup, LogIn, ShieldCheck, 
  Menu, X, TrendingUp, Heart, Clock, Gift, Award
} from 'lucide-react';
import { CartProvider, useCart } from './lib/CartContext';
import { CartDrawer } from './components/CartDrawer';
import { RestaurantCard } from './components/FoodCards';
import { RestaurantDetail } from './components/RestaurantDetail';
import { Footer } from './components/Footer';
import { ConciergeSupport } from './components/ConciergeSupport';
import { SmartRecommender } from './components/SmartRecommender';
import { OrderTracking } from './components/Tracking';
import { OrderHistory } from './components/OrderHistory';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { doc, setDoc, collection, addDoc, serverTimestamp, onSnapshot, updateDoc, query, where, orderBy, limit } from 'firebase/firestore';

const CATEGORIES = [
  { name: 'All', icon: UtensilsCrossed, color: 'orange' },
  { name: 'Pizza', icon: Pizza, color: 'red' },
  { name: 'Burgers', icon: Beef, color: 'blue' },
  { name: 'Soup', icon: Soup, color: 'green' },
  { name: 'Coffee', icon: Coffee, color: 'amber' },
];

const RESTAURANTS = [
  {
    id: '1',
    name: 'Neo Tokyo Sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?q=80&w=2070&auto=format&fit=crop',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=NTS',
    rating: 4.9,
    deliveryTime: '20-30 min',
    category: 'Japanese',
    description: 'Minimalist Japanese excellence with a modern twist.'
  },
  {
    id: '2',
    name: 'The Burger Lab',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1899&auto=format&fit=crop',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=TBL',
    rating: 4.7,
    deliveryTime: '15-25 min',
    category: 'Burgers',
    description: 'Experimental flavors meeting classic comfort.'
  },
  {
    id: '3',
    name: 'Roma Trattoria',
    image: 'https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?q=80&w=2070&auto=format&fit=crop',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=RT',
    rating: 4.8,
    deliveryTime: '25-40 min',
    category: 'Italian',
    description: 'Authentic Roman recipes passed down through generations.'
  },
  {
    id: '4',
    name: 'Green Leaf Bowls',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=2070&auto=format&fit=crop',
    logo: 'https://api.dicebear.com/7.x/initials/svg?seed=GLB',
    rating: 4.6,
    deliveryTime: '10-20 min',
    category: 'Healthy',
    description: 'Organic, locally-sourced ingredients for a mindful palate.'
  }
];

import { AdminDashboard } from './components/AdminDashboard';

const ADMIN_EMAILS = ['aryan25@navgurukul.org'];

interface UserProfile {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  loyaltyPoints: number;
  favorites: string[];
  createdAt: unknown;
}

interface DBRestaurant {
  id: string;
  name: string;
  description?: string;
  image: string;
  logo?: string;
  rating: string | number;
  deliveryTime: string;
  category: string;
  featured?: boolean;
}

function CraveDashApp() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedRestaurant, setSelectedRestaurant] = useState<DBRestaurant | null>(null);
  const [view, setView] = useState<'home' | 'tracking' | 'admin' | 'history' | 'trending' | 'favorites'>('home');
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);

  const toggleFavorite = async (restaurantId: string) => {
    if (!user) return;
    const favorites = userProfile?.favorites || [];
    const newFavorites = favorites.includes(restaurantId)
      ? favorites.filter((id: string) => id !== restaurantId)
      : [...favorites, restaurantId];
    
    try {
      await updateDoc(doc(db, 'users', user.uid), { favorites: newFavorites });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'users');
    }
  };
  const [location, setLocation] = useState('Studio 1, Web Avenue');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [dbRestaurants, setDbRestaurants] = useState<DBRestaurant[]>([]);
  const [pastOrders, setPastOrders] = useState<{ id: string; items: { name: string }[]; total: number }[]>([]);
  const { cart, totalItems, totalPrice, clearCart } = useCart();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Sync user profile
        const userRef = doc(db, 'users', u.uid);
        const unsubscribeProfile = onSnapshot(userRef, (snap) => {
          if (snap.exists()) {
            setUserProfile(snap.data() as UserProfile);
          } else {
            const initialProfile: UserProfile = {
              displayName: u.displayName,
              email: u.email,
              photoURL: u.photoURL,
              loyaltyPoints: 0,
              favorites: [],
              createdAt: serverTimestamp()
            };
            setDoc(userRef, initialProfile);
            setUserProfile(initialProfile);
          }
        });

        // Admin check from DB
        const adminRef = doc(db, 'admins', u.uid);
        const unsubscribeAdminCheck = onSnapshot(adminRef, (snap) => {
          const isHardcodedAdmin = ADMIN_EMAILS.includes(u.email || '');
          setIsAdmin(snap.exists() || isHardcodedAdmin);
        });

        // User orders for context
        const orderQuery = query(
          collection(db, 'orders'),
          where('userId', '==', u.uid),
          orderBy('createdAt', 'desc'),
          limit(5)
        );
        const unsubscribeOrders = onSnapshot(orderQuery, (snap) => {
          setPastOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })) as { id: string; items: { name: string }[]; total: number }[]);
        });

        return () => {
          unsubscribeProfile();
          unsubscribeAdminCheck();
          unsubscribeOrders();
        };
      } else {
        setUserProfile(null);
        setIsAdmin(false);
        setPastOrders([]);
      }
    });

    const restRef = collection(db, 'restaurants');
    const unsubscribeRest = onSnapshot(restRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DBRestaurant[];
      if (data.length > 0) setDbRestaurants(data);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeRest();
    };
  }, []);

  const displayRestaurants = (dbRestaurants.length > 0 ? dbRestaurants : RESTAURANTS).filter(r => {
    const matchesView = 
      view === 'home' || 
      (view === 'favorites' && userProfile?.favorites?.includes(r.id)) ||
      (view === 'trending' && Number(r.rating) >= 4.8);
    
    if (!matchesView) return false;

    const matchesCategory = activeCategory === 'All' || r.category === activeCategory;
    const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         r.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      console.error('Login failed', error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleGetCurrentLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        setLocation(`📍 ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
      }, (error) => {
        console.error("Error getting location", error);
        alert("Unable to retrieve location. Please check permissions.");
      });
    }
  };

  const handleCheckout = async (deliveryData?: { type: string, fee: number, scheduledTime?: string }) => {
    if (!user) {
      handleLogin();
      return;
    }

    try {
      setIsCartOpen(false);
      const orderData = {
        userId: user.uid,
        restaurantId: cart[0]?.restaurantId || 'unknown',
        items: cart.map(item => ({ id: item.id, name: item.name, quantity: item.quantity, price: item.price })),
        total: totalPrice + (deliveryData?.fee || 0) + 5.00,
        status: 'pending',
        deliveryType: deliveryData?.type || 'standard',
        deliveryFee: deliveryData?.fee || 0,
        scheduledTime: deliveryData?.scheduledTime || null,
        createdAt: serverTimestamp()
      };
      
      const path = 'orders';
      try {
        const docRef = await addDoc(collection(db, path), orderData);
        
        // Award loyalty points (10 points per successful curation)
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
          loyaltyPoints: (userProfile?.loyaltyPoints || 0) + 10
        });

        clearCart();
        setCurrentOrderId(docRef.id);
        setView('tracking');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } catch (error) {
      console.error('Checkout failed', error);
      alert('Order could not be placed. Please try again.');
    }
  };

  const handleGoHome = () => {
    setView('home');
    setSelectedRestaurant(null);
  };

  if (view === 'admin' && isAdmin) {
    return <AdminDashboard onBack={handleGoHome} />;
  }

  if (view === 'tracking') {
    return (
      <OrderTracking 
        orderId={currentOrderId} 
        onHome={handleGoHome} 
        userId={user?.uid || ''}
        userDisplayName={user?.displayName || 'Sophisticated Diner'}
      />
    );
  }

  if (view === 'history' && user) {
    return (
      <div className="min-h-screen bg-dark-900 px-6 sm:px-12 py-20">
         <div className="max-w-7xl mx-auto">
            <OrderHistory 
              userId={user.uid} 
              userDisplayName={user.displayName || 'Sophisticated Diner'} 
              onBack={handleGoHome} 
            />
         </div>
         <ConciergeSupport />
      </div>
    );
  }

  if (selectedRestaurant) {
    return (
      <>
        <RestaurantDetail 
          restaurant={selectedRestaurant} 
          userProfile={userProfile}
          pastOrders={pastOrders}
          onBack={() => setSelectedRestaurant(null)} 
        />
        <CartDrawer 
          isOpen={isCartOpen} 
          onClose={() => setIsCartOpen(false)} 
          onCheckout={handleCheckout}
        />
        {totalItems > 0 && (
          <motion.button 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            onClick={() => setIsCartOpen(true)}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gold-500 text-black px-10 py-5 rounded-full shadow-2xl shadow-gold-500/20 z-50 flex items-center gap-4 font-bold uppercase tracking-widest text-[11px]"
          >
            <UtensilsCrossed className="w-4 h-4" />
            View Selection ({totalItems})
          </motion.button>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 text-[#E0E0E0] font-sans selection:bg-gold-500/20 selection:text-gold-500">
      {/* Navigation */}
      <nav className={`fixed top-0 left-0 right-0 h-20 z-50 px-6 sm:px-12 transition-all duration-500 ${
        scrolled ? 'bg-dark-900/90 backdrop-blur-2xl border-b border-dark-500 shadow-2xl' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between">
          <div className="flex items-center gap-8">
            <button 
              onClick={() => setIsMenuOpen(true)}
              className="p-3 bg-dark-800/60 rounded-2xl border border-dark-600 text-white hover:text-gold-500 transition-all active:scale-95 shadow-xl"
            >
              <Menu className="w-5 h-5" />
            </button>
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-2xl font-serif italic tracking-tighter text-gold-500 flex items-center gap-1 cursor-pointer"
              onClick={handleGoHome}
            >
              CraveDash
            </motion.div>
            
            <button 
              onClick={handleGetCurrentLocation}
              className="hidden md:flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-[#666] bg-dark-700 rounded-full px-4 py-2 border border-dark-500 hover:border-gold-500/50 hover:text-gold-500 transition-all"
            >
              <MapPin className="w-3 h-3 text-gold-500" />
              <span>Deliver to:</span>
              <span className="text-[#E0E0E0]">{location}</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center bg-dark-700 rounded-2xl px-4 py-2 border border-dark-500 focus-within:border-gold-500/50 transition-all">
              <Search className="w-4 h-4 text-[#444] mr-2" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for delicacies..." 
                className="bg-transparent border-none outline-none text-sm w-48 md:w-64 placeholder-[#444]"
              />
            </div>
            
            <button 
              onClick={() => setIsCartOpen(true)}
              className="relative p-3 bg-dark-700 hover:bg-dark-600 border border-dark-500 rounded-2xl transition-all shadow-sm group"
              id="open-cart-btn"
            >
              <UtensilsCrossed className="w-5 h-5 text-[#888] group-hover:text-gold-500" />
              {totalItems > 0 && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-gold-500 text-black text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-dark-900"
                >
                  {totalItems}
                </motion.span>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-4">
                {isAdmin && (
                  <button 
                    onClick={() => setView('admin')}
                    className="hidden lg:flex items-center gap-2 px-4 py-2 bg-dark-700 border border-dark-500 text-gold-500 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-gold-500 hover:text-black transition-all"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Management
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <div className="hidden sm:block text-right">
                    <p className="text-[10px] font-bold text-[#E0E0E0] truncate max-w-[100px] uppercase tracking-wider">{user.displayName}</p>
                    <button onClick={handleLogout} className="text-[10px] text-[#666] font-bold hover:text-gold-500 transition-colors uppercase tracking-[0.2em]">Logout</button>
                  </div>
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-2xl border-2 border-dark-500 p-0.5 object-cover" />
                  ) : (
                    <div className="w-10 h-10 bg-dark-700 text-gold-500 rounded-2xl flex items-center justify-center font-bold border border-dark-500">
                      {user.displayName?.[0] || 'U'}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button 
                onClick={handleLogin}
                className="flex items-center gap-2 p-3 bg-gold-500 text-black rounded-2xl shadow-lg shadow-gold-500/10 hover:bg-gold-600 transition-all font-bold text-[11px] uppercase tracking-widest px-6"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-28 pb-20 px-6 sm:px-12 max-w-7xl mx-auto space-y-20">
        {/* Conditional View Header */}
        {view !== 'home' && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-4"
          >
            <div className="flex items-center gap-4">
              <button 
                onClick={handleGoHome}
                className="p-3 bg-dark-800 rounded-2xl border border-dark-600 text-gold-500 hover:bg-gold-500 hover:text-black transition-all shadow-xl"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
              </button>
              <div>
                <h1 className="text-4xl font-serif italic text-white">
                  {view === 'trending' ? 'Trending Masterpieces' : 'Your Private Collection'}
                </h1>
                <p className="text-[10px] text-gold-500 font-black uppercase tracking-[0.3em] mt-2">
                  {view === 'trending' ? 'Highly rated by the elite community' : 'Your curated favorites for exquisite dining'}
                </p>
              </div>
            </div>
            <div className="h-px bg-dark-500 w-full mt-4" />
          </motion.div>
        )}

        {/* Hero Section */}
        {view === 'home' && (
          <section className="relative h-[600px] -mx-6 sm:-mx-12 mb-32 overflow-hidden group">
            <div className="absolute inset-0 z-0">
              <img 
                src="https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=2069&auto=format&fit=crop" 
                alt="Luxury Dining" 
                className="w-full h-full object-cover scale-110 group-hover:scale-100 transition-transform duration-[3000ms] ease-out"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-transparent to-transparent" />
            </div>
            
            <div className="relative z-10 h-full max-w-7xl mx-auto px-6 sm:px-12 flex flex-col justify-center">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-2xl"
              >
                <motion.div 
                  initial={{ width: 0 }} 
                  animate={{ width: 60 }} 
                  className="h-px bg-gold-500 mb-8" 
                />
                <div className="overflow-hidden mb-6">
                  <motion.h1 
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="text-7xl md:text-9xl font-serif italic text-white leading-none tracking-tighter"
                  >
                    Culinary <br />
                    <span className="text-gold-500">Excellence</span>
                  </motion.h1>
                </div>
                <p className="text-xl md:text-2xl text-[#888] font-light leading-relaxed mb-12 max-w-lg italic">
                  “Dining is not just sustenance. It is an invitation into the artist’s private gallery.”
                </p>
                <div className="flex gap-6">
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="bg-gold-500 text-black px-12 py-5 rounded-full font-black uppercase tracking-[0.2em] text-[10px] hover:bg-gold-600 transition-all shadow-2xl shadow-gold-500/20"
                  >
                    Reserve Tonight
                  </motion.button>
                  <button className="flex items-center gap-3 text-white font-bold uppercase tracking-widest text-[10px] group">
                    <span className="w-12 h-12 rounded-full border border-dark-500 flex items-center justify-center group-hover:bg-white group-hover:text-black transition-all">
                      <ChevronRight className="w-4 h-4" />
                    </span>
                    View Collection
                  </button>
                </div>
              </motion.div>
            </div>
          </section>
        )}

        {/* Platinum Collection */}
        {view === 'home' && (
          <section className="space-y-12">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-px bg-gold-500/30" />
                <h2 className="text-xs font-black uppercase tracking-[0.4em] text-gold-500">The Platinum Collection</h2>
              </div>
              <div className="text-[10px] text-[#444] font-black uppercase tracking-[0.2em]">Curated Weekly</div>
            </div>
            
            <div className="flex gap-8 overflow-x-auto pb-12 no-scrollbar snap-x snap-mandatory">
              {(dbRestaurants.length > 0 ? dbRestaurants : RESTAURANTS).slice(0, 3).map((restaurant) => (
                <motion.div 
                  key={`plat-${restaurant.id}`}
                  whileHover={{ scale: 1.02 }}
                  className="flex-shrink-0 w-[400px] md:w-[600px] h-[350px] relative rounded-[3rem] overflow-hidden group border border-dark-500 snap-center cursor-pointer"
                  onClick={() => setSelectedRestaurant(restaurant)}
                >
                  <img 
                    src={restaurant.image} 
                    alt={restaurant.name} 
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-70"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-transparent to-transparent" />
                  <div className="absolute bottom-10 left-10 space-y-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gold-500">{restaurant.category}</span>
                    <h3 className="text-4xl font-serif italic text-white">{restaurant.name}</h3>
                    <div className="flex items-center gap-4 text-[10px] text-[#666] font-bold uppercase tracking-widest">
                      <span>{restaurant.rating} Rating</span>
                      <span className="w-1 h-1 rounded-full bg-dark-500" />
                      <span>Exclusive Menu</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* AI Recommender */}
        {view === 'home' && (
          <SmartRecommender 
            userProfile={userProfile} 
            restaurants={dbRestaurants.length > 0 ? dbRestaurants : RESTAURANTS}
            pastOrders={pastOrders}
          />
        )}

        {/* Categories */}
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-serif italic text-white tracking-tight">Evening Curations</h2>
              <p className="text-sm text-[#666] mt-2 font-medium uppercase tracking-widest tracking-[0.15em]">Refine your selection by mood</p>
            </div>
            <div className="hidden md:flex gap-2 bg-dark-800 p-1 rounded-full border border-dark-600">
              <button className="px-6 py-2 bg-gold-500 text-black rounded-full font-black text-[9px] uppercase tracking-widest shadow-xl shadow-gold-500/10">All Palettes</button>
              <button className="px-6 py-2 text-[#666] hover:text-white rounded-full font-black text-[9px] uppercase tracking-widest transition-all">New Arrivals</button>
            </div>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-6 no-scrollbar scroll-smooth">
            {CATEGORIES.map((cat) => (
              <motion.button
                key={cat.name}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveCategory(cat.name)}
                className={`flex-shrink-0 flex items-center gap-4 px-10 py-5 rounded-2xl border transition-all duration-500 ${
                  activeCategory === cat.name 
                  ? 'bg-gold-500 border-gold-500 text-black shadow-2xl shadow-gold-500/20' 
                  : 'bg-dark-800 border-dark-600 text-[#888] hover:border-gold-500/40 hover:text-[#E0E0E0]'
                }`}
              >
                <div className={`p-2 rounded-xl ${activeCategory === cat.name ? 'bg-black/10' : 'bg-dark-700'}`}>
                  <cat.icon className={`w-5 h-5 ${activeCategory === cat.name ? 'text-black' : 'text-gold-500'}`} />
                </div>
                <span className="font-black text-[11px] uppercase tracking-[0.2em]">{cat.name}</span>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Restaurant Listings */}
        <section className="space-y-10">
          <div className="flex items-center justify-between border-b border-dark-500 pb-6">
            <h2 className="text-3xl font-serif italic text-white">Popular Near You</h2>
            <div className="flex items-center gap-4">
              <span className="text-[10px] uppercase tracking-widest text-[#666]">Sorted by:</span>
              <select className="bg-transparent font-bold text-xs outline-none cursor-pointer text-gold-500 uppercase tracking-widest">
                <option>Rating</option>
                <option>Fastest</option>
                <option>Price</option>
              </select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {displayRestaurants.map((restaurant, idx) => (
              <motion.div
                key={restaurant.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <RestaurantCard 
                  {...restaurant} 
                  logo={restaurant.logo}
                  isFavorite={userProfile?.favorites?.includes(restaurant.id)}
                  onToggleFavorite={() => toggleFavorite(restaurant.id)}
                  onClick={() => setSelectedRestaurant(restaurant)}
                />
              </motion.div>
            ))}
          </div>
        </section>
        
        <Footer />
      </main>

      {/* Elite Sidebar Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 bottom-0 w-80 bg-dark-900 border-r border-dark-500 z-[70] p-12 flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between mb-20">
                <div className="text-xl font-serif italic text-gold-500">CraveDash</div>
                <button onClick={() => setIsMenuOpen(false)} className="text-[#444] hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 space-y-12">
                <div className="space-y-6">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#444]">Navigation</h3>
                  <ul className="space-y-6">
                    <li 
                      onClick={() => {
                        handleGoHome();
                        setIsMenuOpen(false);
                      }}
                      className={`flex items-center gap-4 transition-colors cursor-pointer group ${view === 'home' ? 'text-gold-500' : 'text-white hover:text-gold-500'}`}
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      <span className="text-sm font-bold uppercase tracking-widest">Home Collection</span>
                    </li>
                    <li 
                      onClick={() => {
                        setView('trending');
                        setIsMenuOpen(false);
                      }}
                      className={`flex items-center gap-4 transition-colors cursor-pointer group ${view === 'trending' ? 'text-gold-500' : 'text-white hover:text-gold-500'}`}
                    >
                      <TrendingUp className="w-4 h-4" />
                      <span className="text-sm font-bold uppercase tracking-widest">Trending Now</span>
                    </li>
                    <li 
                      onClick={() => {
                        setView('favorites');
                        setIsMenuOpen(false);
                      }}
                      className={`flex items-center gap-4 transition-colors cursor-pointer group ${view === 'favorites' ? 'text-gold-500' : 'text-white hover:text-gold-500'}`}
                    >
                      <Heart className="w-4 h-4" />
                      <span className="text-sm font-bold uppercase tracking-widest">Your Favorites</span>
                    </li>
                    <li 
                      onClick={() => {
                        if (user) {
                          setView('history');
                          setIsMenuOpen(false);
                        } else {
                          handleLogin();
                        }
                      }}
                      className={`flex items-center gap-4 transition-colors cursor-pointer group ${view === 'history' ? 'text-gold-500' : 'text-white hover:text-gold-500'}`}
                    >
                      <Clock className="w-4 h-4" />
                      <span className="text-sm font-bold uppercase tracking-widest">Past Orders</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-6">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#444]">Elite Perks</h3>
                  <ul className="space-y-6">
                    <li className="flex items-center gap-4 text-white hover:text-gold-500 transition-colors cursor-pointer group">
                      <Award className="w-4 h-4 text-gold-500" />
                      <div className="flex flex-col">
                        <span className="text-sm font-bold uppercase tracking-widest">Crave Loyalty</span>
                        {userProfile && (
                          <span className="text-[9px] text-gold-500/60 font-black tracking-[0.2em]">{userProfile.loyaltyPoints || 0} Points available</span>
                        )}
                      </div>
                    </li>
                    <li className="flex items-center gap-4 text-white hover:text-gold-500 transition-colors cursor-pointer group">
                      <Gift className="w-4 h-4 text-gold-500" />
                      <span className="text-sm font-bold uppercase tracking-widest">Private Offers</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-12 border-t border-dark-600">
                <div className="flex items-center gap-4 p-4 bg-dark-800 rounded-2xl border border-dark-600">
                  <div className="w-10 h-10 rounded-full bg-gold-500 flex items-center justify-center text-black font-black">N</div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#666]">Support 24/7</div>
                    <div className="text-xs font-bold text-white">Elite Concierge</div>
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        onCheckout={handleCheckout}
      />

      <ConciergeSupport />
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <CraveDashApp />
    </CartProvider>
  );
}
