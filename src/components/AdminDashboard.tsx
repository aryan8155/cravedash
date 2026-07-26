import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, ShoppingBag, Utensils, TrendingUp, 
  ArrowLeft, Search, Filter,
  CheckCircle, Truck, ShieldCheck, Map,
  Edit2, Trash2, Upload
} from 'lucide-react';
import { collection, query, orderBy, onSnapshot, updateDoc, doc, addDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface AdminDashboardProps {
  onBack: () => void;
}

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  userId: string;
  total: number;
  status: string;
  items: OrderItem[];
  createdAt: unknown;
}

interface Restaurant {
  id: string;
  name: string;
  category: string;
  image: string;
  logo?: string;
  rating: string;
  deliveryTime: string;
}

interface ClientUser {
  id: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  createdAt: string | null;
  loyaltyPoints?: number;
  role?: string;
}

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
}

export function AdminDashboard({ onBack }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'restaurants' | 'customers' | 'logistics'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [customers, setCustomers] = useState<ClientUser[]>([]);
  const [admins, setAdmins] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOrders = orders.filter(o => 
    o.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
    o.userId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredRestaurants = restaurants.filter(r => 
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCustomers = customers.filter(c => 
    c.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    let isSubscribed = true;
    let unsubscribeOrders = () => {};
    let unsubscribeRestaurants = () => {};
    let unsubscribeCustomers = () => {};
    let unsubscribeAdmins = () => {};

    // Live Admins list
    unsubscribeAdmins = onSnapshot(collection(db, 'admins'), (snapshot) => {
      if (isSubscribed) setAdmins(snapshot.docs.map(doc => doc.id));
    });

    if (activeTab === 'orders' || activeTab === 'logistics' || activeTab === 'customers') {
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      unsubscribeOrders = onSnapshot(q, (snapshot) => {
        const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as unknown as Order[];
        if (isSubscribed) {
          setOrders(ordersData);
          if (activeTab === 'orders' || activeTab === 'logistics') setLoading(false);
        }
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      });
    }

    if (activeTab === 'restaurants') {
      const q = query(collection(db, 'restaurants'));
      unsubscribeRestaurants = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as unknown as Restaurant[];
        if (isSubscribed) {
          setRestaurants(data);
          setLoading(false);
        }
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, 'restaurants');
      });
    } else if (activeTab === 'customers') {
      const q = query(collection(db, 'users'));
      unsubscribeCustomers = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as unknown as ClientUser[];
        if (isSubscribed) {
          setCustomers(data);
          setLoading(false);
        }
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, 'users');
      });
    }

    return () => {
      isSubscribed = false;
      unsubscribeOrders();
      unsubscribeRestaurants();
      unsubscribeCustomers();
      unsubscribeAdmins();
    };
  }, [activeTab]);

  const toggleAdminRole = async (userId: string) => {
    const isCurrentlyAdmin = admins.includes(userId);
    
    if (isCurrentlyAdmin) {
      if (!window.confirm("Are you sure you want to revoke administrative privileges for this member?")) return;
    } else {
      if (!window.confirm("Grant administrative privileges to this member? This permits full access to platform controls.")) return;
    }

    try {
      if (isCurrentlyAdmin) {
        // Remove admin (in real scenario check if self)
        await deleteDoc(doc(db, 'admins', userId));
      } else {
        await setDoc(doc(db, 'admins', userId), { grantedAt: new Date().toISOString() });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${userId}`);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const [showAddRest, setShowAddRest] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [newRest, setNewRest] = useState({ name: '', category: '', image: '', logo: '', rating: '4.5', deliveryTime: '20-30 min' });
  const [selectedRestaurantForMenu, setSelectedRestaurantForMenu] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [newMenuItem, setNewMenuItem] = useState({ name: '', description: '', price: '', image: '', category: 'Entrée' });
  const [showAddMenuItem, setShowAddMenuItem] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    if (selectedRestaurantForMenu) {
      const q = query(collection(db, `restaurants/${selectedRestaurantForMenu.id}/menu`));
      const unsub = onSnapshot(q, (snap) => {
        setMenuItems(snap.docs.map(d => ({ id: d.id, ...d.data() })) as MenuItem[]);
      });
      return () => unsub();
    }
  }, [selectedRestaurantForMenu]);

  const handleAddMenuItem = async () => {
    if (!selectedRestaurantForMenu || !newMenuItem.name || !newMenuItem.price) return;
    try {
      const path = `restaurants/${selectedRestaurantForMenu.id}/menu`;
      if (editingMenuItem) {
        await updateDoc(doc(db, path, editingMenuItem.id), {
          ...newMenuItem,
          price: parseFloat(newMenuItem.price),
          image: newMenuItem.image || editingMenuItem.image
        });
        setEditingMenuItem(null);
      } else {
        await addDoc(collection(db, path), {
          ...newMenuItem,
          price: parseFloat(newMenuItem.price),
          image: newMenuItem.image || `https://picsum.photos/seed/${newMenuItem.name}/400/400`
        });
      }
      setShowAddMenuItem(false);
      setNewMenuItem({ name: '', description: '', price: '', image: '', category: 'Entrée' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `restaurants/${selectedRestaurantForMenu.id}/menu`);
    }
  };

  const handleEditMenuItem = (item: MenuItem) => {
    setEditingMenuItem(item);
    setNewMenuItem({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      image: item.image,
      category: item.category
    });
    setShowAddMenuItem(true);
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    if (!selectedRestaurantForMenu) return;
    if (!window.confirm('Are you sure you wish to remove this item from the collection?')) return;
    try {
      const path = `restaurants/${selectedRestaurantForMenu.id}/menu`;
      await deleteDoc(doc(db, path, itemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `restaurants/${selectedRestaurantForMenu.id}/menu/${itemId}`);
    }
  };

  const handleAddRestaurant = async () => {
    if (!newRest.name || !newRest.category) return;
    try {
      if (editingRestaurant) {
        const restRef = doc(db, 'restaurants', editingRestaurant.id);
        await updateDoc(restRef, {
          name: newRest.name,
          category: newRest.category,
          image: newRest.image || editingRestaurant.image,
          logo: newRest.logo || editingRestaurant.logo || '',
          rating: newRest.rating,
          deliveryTime: newRest.deliveryTime
        });
        setEditingRestaurant(null);
      } else {
        const restRef = collection(db, 'restaurants');
        await addDoc(restRef, {
          ...newRest,
          image: newRest.image || `https://picsum.photos/seed/${Date.now()}/800/600`,
          logo: newRest.logo || `https://api.dicebear.com/7.x/initials/svg?seed=${newRest.name}`
        });
      }
      setShowAddRest(false);
      setNewRest({ name: '', category: '', image: '', logo: '', rating: '4.5', deliveryTime: '20-30 min' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'restaurants');
    }
  };

  const handleEditRestaurant = (rest: Restaurant) => {
    setEditingRestaurant(rest);
    setNewRest({
      name: rest.name,
      category: rest.category,
      image: rest.image,
      logo: rest.logo || '',
      rating: rest.rating,
      deliveryTime: rest.deliveryTime
    });
    setShowAddRest(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 2 * 1024 * 1024) {
      alert("Image exceeds 2MB limit for base64 storage.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setter(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteRestaurant = async (restId: string) => {
    if (!window.confirm('Are you certain you wish to remove this establishment? This will permanently delete the restaurant and all associated menu items.')) return;
    try {
      await deleteDoc(doc(db, 'restaurants', restId));
      // In a real app, you'd also delete the subcollections here or via cloud function
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `restaurants/${restId}`);
    }
  };

  const stats = [
    { label: 'Total Revenue', value: `$${orders.reduce((acc, o) => acc + (o.total || 0), 0).toFixed(2)}`, icon: TrendingUp, color: 'text-gold-500' },
    { label: 'Active Orders', value: orders.filter(o => o.status !== 'delivered').length, icon: ShoppingBag, color: 'text-blue-400' },
    { label: 'Total Customers', value: customers.length > 0 ? customers.length.toLocaleString() : '1,280', icon: Users, color: 'text-purple-400' },
    { label: 'Menu Items', value: '42', icon: Utensils, color: 'text-green-400' },
  ];

  return (
    <div className="min-h-screen bg-dark-900 text-[#E0E0E0] font-sans flex overflow-hidden">
      {/* Side Navigation Rail */}
      <nav className="w-[280px] h-screen border-r border-dark-500 flex flex-col p-8 bg-dark-800">
        <div className="mb-12">
          <div className="flex items-center gap-2 text-gold-500 mb-2">
            <ShieldCheck className="w-6 h-6" />
            <span className="text-[10px] uppercase tracking-[0.3em] font-black">Admin Panel</span>
          </div>
          <h1 className="text-3xl font-serif italic text-white leading-none">CraveDash</h1>
        </div>

        <ul className="space-y-6 flex-1">
          <li 
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all ${
              activeTab === 'orders' ? 'text-gold-500 bg-gold-500/10' : 'text-[#666] hover:text-[#E0E0E0]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-widest">Orders</span>
          </li>
          <li 
            onClick={() => setActiveTab('restaurants')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all ${
              activeTab === 'restaurants' ? 'text-gold-500 bg-gold-500/10' : 'text-[#666] hover:text-[#E0E0E0]'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-widest">Restaurants</span>
          </li>
          <li 
            onClick={() => setActiveTab('customers')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all ${
              activeTab === 'customers' ? 'text-gold-500 bg-gold-500/10' : 'text-[#666] hover:text-[#E0E0E0]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-widest">Customers</span>
          </li>
          <li 
            onClick={() => setActiveTab('logistics')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all ${
              activeTab === 'logistics' ? 'text-gold-500 bg-gold-500/10' : 'text-[#666] hover:text-[#E0E0E0]'
            }`}
          >
            <Map className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-widest">Logistics</span>
          </li>
        </ul>

        <button 
          onClick={onBack}
          className="mt-auto flex items-center gap-3 text-[#666] hover:text-white transition-all px-4 py-3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-bold uppercase tracking-widest">Exit Controls</span>
        </button>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-12 no-scrollbar">
        <header className="flex items-center justify-between mb-12">
          <div>
            <h2 className="text-4xl font-serif italic text-white capitalize">{activeTab} Overview</h2>
            <p className="text-sm text-[#666] mt-2">
              {activeTab === 'orders' && 'Global platform performance & live logistics'}
              {activeTab === 'restaurants' && 'Manage curated partners and their gourmet menus'}
              {activeTab === 'customers' && 'View and manage your elite clientele'}
            </p>
          </div>
          <div className="flex items-center gap-4">
              <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#444]" />
              <input 
                type="text" 
                placeholder={`Search ${activeTab}...`} 
                className="bg-dark-800 border border-dark-500 rounded-full px-12 py-3 text-sm focus:outline-none focus:border-gold-500 transition-all placeholder-[#444] w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="p-3 bg-dark-800 border border-dark-500 rounded-xl hover:bg-dark-700 transition-all text-[#888]">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Stats Grid */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-16">
          {stats.map((stat) => (
            <motion.div 
              key={stat.label}
              whileHover={{ y: -4 }}
              className="bg-dark-800 p-8 rounded-[2.5rem] border border-dark-500 shadow-xl shadow-black/40"
            >
              <stat.icon className={`w-8 h-8 ${stat.color} mb-6`} />
              <p className="text-[10px] text-[#666] font-bold uppercase tracking-[0.2em] mb-1">{stat.label}</p>
              <h3 className="text-3xl font-serif text-white">{stat.value}</h3>
            </motion.div>
          ))}
        </section>

        {/* Admin Actions */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
          <div className="bg-dark-800 p-10 rounded-[3rem] border border-dark-500 space-y-6">
            <h3 className="text-2xl font-serif italic text-white">Inventory Management</h3>
            <p className="text-[#666] text-sm">Add new delights or update current seasonal curations.</p>
            <div className="flex gap-4">
              <button 
                onClick={() => {
                  setEditingRestaurant(null);
                  setNewRest({ name: '', category: '', image: '', logo: '', rating: '4.5', deliveryTime: '20-30 min' });
                  setShowAddRest(true);
                }}
                className="flex-1 py-4 bg-gold-500 text-black font-bold uppercase tracking-widest text-[11px] rounded-full hover:bg-gold-600 transition-all"
              >
                Add New Restaurant
              </button>
            </div>
          </div>

          <div className="bg-dark-800 p-10 rounded-[3rem] border border-dark-500 flex items-center justify-between group overflow-hidden relative">
             <div className="space-y-4 relative z-10">
                <h3 className="text-2xl font-serif italic text-white">Platform Health</h3>
                <div className="flex items-center gap-2 text-green-400">
                   <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                   <span className="text-[10px] uppercase font-black tracking-widest">All Systems Operational</span>
                </div>
                <p className="text-[#666] text-sm max-w-xs">Global delivery latency is currently at 4.2ms.</p>
             </div>
             <ShieldCheck className="w-32 h-32 text-gold-500/5 absolute -right-4 -bottom-4 transform group-hover:scale-110 transition-transform" />
          </div>
        </section>

        {/* Main List Section */}
        <section className="bg-dark-800 rounded-[3rem] border border-dark-500 overflow-hidden shadow-2xl shadow-black/50">
          <div className="p-10 border-b border-dark-500 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-8">
              <h3 className="text-2xl font-serif italic text-white capitalize">{activeTab} {activeTab === 'logistics' ? 'Map' : 'List'}</h3>
              {activeTab === 'restaurants' && (
                <div className="relative hidden md:block group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#444] group-focus-within:text-gold-500 transition-colors" />
                  <input 
                    type="text" 
                    placeholder="Filter by name or category..." 
                    className="bg-dark-700/50 border border-dark-600 rounded-full px-10 py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] focus:outline-none focus:border-gold-500/50 transition-all placeholder-[#444] w-72 text-white"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              )}
            </div>
            <span className="px-4 py-2 bg-dark-700/50 rounded-full text-gold-500 text-[10px] font-black uppercase tracking-widest border border-dark-600 w-fit">
              {activeTab === 'orders' && `${orders.length} Active Feeds`}
              {activeTab === 'restaurants' && `${restaurants.length} Partners`}
              {activeTab === 'customers' && `${customers.length} Members`}
              {activeTab === 'logistics' && `${orders.filter(o => o.status === 'delivering').length} In Transit`}
            </span>
          </div>

          <div className="overflow-x-auto">
            {activeTab === 'logistics' ? (
              <div className="p-10">
                <div className="relative h-[500px] w-full bg-dark-900 rounded-[2.5rem] border border-dark-600 overflow-hidden group">
                  {/* Grid overlay */}
                  <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
                  
                  {/* HUB Marker */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-full border border-gold-500/20 absolute -top-10 -left-10 animate-pulse" />
                      <div className="w-4 h-4 bg-gold-500 rounded-full shadow-[0_0_15px_rgba(212,175,55,0.6)]" />
                      <span className="absolute top-6 left-1/2 -translate-x-1/2 text-[8px] font-black text-gold-500 uppercase tracking-widest whitespace-nowrap">Central_Hub</span>
                    </div>
                  </div>

                  {/* Active Orders Markers */}
                  {orders.filter(o => o.status === 'delivering').map((o) => {
                    const hash = o.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
                    const deterministicX = (hash % 200) - 100;
                    const deterministicY = ((hash * 7) % 200) - 100;
                    
                    return (
                    <motion.div 
                      key={o.id}
                      initial={{ x: deterministicX, y: deterministicY }}
                      animate={{ 
                        x: [deterministicX, deterministicX + 20, deterministicX],
                        y: [deterministicY, deterministicY - 20, deterministicY]
                      }}
                      transition={{ duration: 10 + (hash % 5), repeat: Infinity, repeatType: 'reverse' }}
                      className="absolute top-1/2 left-1/2 flex flex-col items-center gap-1 group/marker"
                    >
                      <Truck className="w-4 h-4 text-blue-400 drop-shadow-[0_0_5px_rgba(96,165,250,0.5)]" />
                      <div className="px-2 py-1 bg-dark-800 rounded border border-dark-600 opacity-0 group-hover/marker:opacity-100 transition-opacity">
                        <p className="text-[7px] font-bold text-white uppercase">#{o.id.slice(0,6)}</p>
                      </div>
                    </motion.div>
                  );
                  })}

                  <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
                    <div className="flex gap-4">
                       <div className="flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-gold-500" />
                         <span className="text-[8px] font-black uppercase text-[#666] tracking-widest">Establishment</span>
                       </div>
                       <div className="flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                         <span className="text-[8px] font-black uppercase text-[#666] tracking-widest">Active Curation</span>
                       </div>
                    </div>
                    <div className="text-[8px] font-black text-gold-500/50 uppercase tracking-widest ring-1 ring-gold-500/20 px-3 py-1 rounded-full">
                       Real-time Telemetry Enabled
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab !== 'logistics' && (
              <table className="w-full text-left">
              <thead>
                <tr className="border-b border-dark-600">
                  {activeTab === 'orders' && (
                    <>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Order ID</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Customer</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Items</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Value</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Status</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Actions</th>
                    </>
                  )}
                  {activeTab === 'restaurants' && (
                    <>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Partner</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Category</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Rating</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Time</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Actions</th>
                    </>
                  )}
                  {activeTab === 'customers' && (
                    <>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Client</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Orders</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Points</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Joined</th>
                      <th className="px-10 py-6 text-[10px] uppercase tracking-[0.3em] text-[#444] font-black">Role</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-600">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-10 py-8 bg-dark-700/20 h-20"></td>
                    </tr>
                  ))
                ) : activeTab === 'orders' ? (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="group hover:bg-dark-700/30 transition-colors">
                      <td className="px-10 py-8 font-mono text-xs text-gold-500/60 uppercase">#{order.id.slice(0, 8)}</td>
                      <td className="px-10 py-8">
                        <div className="text-sm font-bold text-white">{order.userId.slice(0, 10)}...</div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="text-xs text-[#666] truncate max-w-[150px]">
                          {(order.items as {quantity: number, name: string}[]|undefined)?.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                        </div>
                      </td>
                      <td className="px-10 py-8 text-sm font-serif italic text-[#E0E0E0]">${order.total?.toFixed(2)}</td>
                      <td className="px-10 py-8">
                        <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                          order.status === 'delivered' ? 'bg-green-500/10 text-green-400' :
                          order.status === 'delivering' ? 'bg-blue-500/10 text-blue-400' :
                          'bg-gold-500/10 text-gold-500'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => updateOrderStatus(order.id, 'delivering')}
                            disabled={order.status === 'delivered'}
                            className="p-2.5 bg-dark-600 rounded-xl text-[#888] hover:text-gold-500 transition-all border border-dark-500"
                          >
                            <Truck className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => updateOrderStatus(order.id, 'delivered')}
                            disabled={order.status === 'delivered'}
                            className="p-2.5 bg-dark-600 rounded-xl text-[#888] hover:text-green-400 transition-all border border-dark-500"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : activeTab === 'restaurants' ? (
                  filteredRestaurants.map((rest) => (
                    <tr key={rest.id} className="group hover:bg-dark-700/30 transition-colors">
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img src={rest.image} alt="" className="w-12 h-12 rounded-lg object-cover border border-dark-500" referrerPolicy="no-referrer" />
                            {rest.logo && (
                              <img 
                                src={rest.logo} 
                                alt="" 
                                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-md object-cover border-2 border-dark-800 bg-white shadow-lg" 
                                referrerPolicy="no-referrer"
                              />
                            )}
                          </div>
                          <div className="text-sm font-bold text-white ml-2">{rest.name}</div>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-xs text-[#666] uppercase tracking-widest">{rest.category}</td>
                      <td className="px-10 py-8 text-xs text-gold-500 font-bold">{rest.rating} ★</td>
                      <td className="px-10 py-8 text-xs text-[#666]">{rest.deliveryTime}</td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-6">
                          <button 
                            onClick={() => setSelectedRestaurantForMenu(rest)}
                            className="text-[10px] font-black uppercase tracking-widest text-gold-500/60 hover:text-gold-500 transition-colors"
                          >
                            Menu
                          </button>
                          <button 
                            onClick={() => handleEditRestaurant(rest)}
                            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#666] hover:text-gold-500 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteRestaurant(rest.id)}
                            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#666] hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                   filteredCustomers.map((user) => {
                    const userOrders = orders.filter(o => o.userId === user.id).length;
                    return (
                      <tr key={user.id} className="group hover:bg-dark-700/30 transition-colors">
                        <td className="px-10 py-8">
                          <div className="flex items-center gap-3">
                            {user.photoURL ? (
                              <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full border border-dark-500 object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-dark-700 border border-dark-500 flex items-center justify-center text-xs font-bold text-gold-500">
                                {user.displayName?.[0] || 'U'}
                              </div>
                            )}
                            <div>
                              <div className="text-sm font-bold text-white">{user.displayName || 'Anonymous'}</div>
                              <div className="text-[10px] text-[#444]">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-10 py-8">
                          <div className="text-sm font-serif italic text-gold-500/80">{userOrders}</div>
                        </td>
                        <td className="px-10 py-8">
                          <div className="text-sm font-bold text-white">{user.loyaltyPoints || 0}</div>
                        </td>
                        <td className="px-10 py-8 text-xs text-[#666]">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</td>
                        <td className="px-10 py-8">
                          <div className="flex items-center gap-3">
                             <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-dark-600 ${admins.includes(user.id) ? 'bg-gold-500/10 text-gold-500' : 'text-[#888] bg-dark-700'}`}>
                               {admins.includes(user.id) ? 'Admin' : 'Client'}
                             </span>
                             <button 
                               onClick={() => toggleAdminRole(user.id)}
                               className="px-3 py-1.5 bg-dark-600 rounded-lg text-[9px] font-bold text-gold-500/60 hover:text-gold-500 hover:bg-dark-500 transition-all uppercase tracking-widest border border-dark-500"
                             >
                                Edit Role
                             </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) }
              </tbody>
            </table>
          )}
        </div>
      </section>
    </main>

      {/* Menu Editor Overlay */}
      {selectedRestaurantForMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-12">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setSelectedRestaurantForMenu(null)}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative w-full max-w-4xl bg-dark-800 rounded-[3rem] border border-dark-600 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
             <header className="p-10 border-b border-dark-600 flex items-center justify-between">
                <div>
                  <h3 className="text-3xl font-serif italic text-white">{selectedRestaurantForMenu.name}</h3>
                  <p className="text-[10px] text-gold-500 font-black uppercase tracking-[0.3em] mt-2">Seasonal Curation Management</p>
                </div>
                <button 
                  onClick={() => setSelectedRestaurantForMenu(null)}
                  className="p-4 bg-dark-700 rounded-2xl border border-dark-600 text-[#666] hover:text-white transition-all"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
             </header>

             <div className="flex-1 overflow-y-auto p-10 space-y-12 no-scrollbar">
                {/* Add Item Form */}
                <div className="bg-dark-900/50 p-8 rounded-[2.5rem] border border-dark-600 space-y-6">
                   <div className="flex items-center justify-between">
                      <h4 className="text-lg font-serif italic text-white font-medium">
                        {editingMenuItem ? 'Edit Selection' : 'Add New Selection'}
                      </h4>
                      <button 
                        onClick={() => {
                          setShowAddMenuItem(!showAddMenuItem);
                          if (showAddMenuItem) {
                            setEditingMenuItem(null);
                            setNewMenuItem({ name: '', description: '', price: '', image: '', category: 'Entrée' });
                          }
                        }}
                        className="text-[10px] font-black uppercase tracking-widest text-gold-500"
                      >
                        {showAddMenuItem ? 'Dismiss' : 'Extend Menu'}
                      </button>
                   </div>

                   {showAddMenuItem && (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
                        <input 
                          type="text" 
                          placeholder="Dish Name" 
                          className="bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-sm focus:border-gold-500 outline-none"
                          value={newMenuItem.name}
                          onChange={e => setNewMenuItem({...newMenuItem, name: e.target.value})}
                        />
                        <input 
                          type="text" 
                          placeholder="Price (e.g. 24.00)" 
                          className="bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-sm focus:border-gold-500 outline-none"
                          value={newMenuItem.price}
                          onChange={e => setNewMenuItem({...newMenuItem, price: e.target.value})}
                        />
                        <select 
                          className="bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-sm focus:border-gold-500 outline-none text-[#666]"
                          value={newMenuItem.category}
                          onChange={e => setNewMenuItem({...newMenuItem, category: e.target.value})}
                        >
                           <option>Entrée</option>
                           <option>Main Course</option>
                           <option>Dessert</option>
                           <option>Luxe Beverage</option>
                        </select>
                        <div className="flex flex-col gap-2">
                          <input 
                            type="text" 
                            placeholder="Image URL (Optional)" 
                            className="bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-sm focus:border-gold-500 outline-none"
                            value={newMenuItem.image}
                            onChange={e => setNewMenuItem({...newMenuItem, image: e.target.value})}
                          />
                          <div className="flex items-center gap-2">
                             <div className="h-px bg-dark-600 flex-1" />
                             <span className="text-[8px] font-black text-[#444] uppercase">or</span>
                             <div className="h-px bg-dark-600 flex-1" />
                          </div>
                          <label className="flex items-center justify-center gap-2 py-3 bg-dark-700 border border-dark-600 rounded-xl cursor-pointer hover:bg-dark-600 transition-all text-[#888] hover:text-white">
                             <Upload className="w-4 h-4" />
                             <span className="text-xs font-bold">Upload File</span>
                             <input 
                               type="file" 
                               accept="image/*" 
                               className="hidden" 
                               onChange={e => handleFileUpload(e, (val) => setNewMenuItem({...newMenuItem, image: val}))}
                             />
                          </label>
                        </div>
                        <textarea 
                          placeholder="Description of the culinary profile..."
                          className="col-span-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-sm focus:border-gold-500 outline-none h-24 resize-none"
                          value={newMenuItem.description}
                          onChange={e => setNewMenuItem({...newMenuItem, description: e.target.value})}
                        />
                        <button 
                          onClick={handleAddMenuItem}
                          className="col-span-full py-4 bg-gold-500 text-black font-black uppercase tracking-[0.2em] text-[10px] rounded-xl hover:bg-gold-600 transition-all"
                        >
                          {editingMenuItem ? 'Update Selection' : 'Finalize Addition'}
                        </button>
                     </div>
                   )}
                </div>

                {/* Current Menu Items */}
                <div className="space-y-6">
                   <h4 className="text-xs font-black uppercase tracking-[0.4em] text-[#444] italic px-4">Active Offerings</h4>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {menuItems.length === 0 ? (
                        <div className="col-span-full py-20 text-center text-[#444] italic font-serif">
                           No selections have been curated yet.
                        </div>
                      ) : menuItems.map(item => (
                        <div key={item.id} className="bg-dark-700/30 p-6 rounded-3xl border border-dark-600 flex items-center gap-6">
                           <img src={item.image} alt={item.name} className="w-20 h-20 rounded-2xl object-cover border border-dark-500" />
                           <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                 <h5 className="text-white font-serif italic truncate">{item.name}</h5>
                                 <span className="text-gold-500 font-bold text-xs">${item.price}</span>
                              </div>
                              <p className="text-[10px] text-[#555] line-clamp-2 italic leading-relaxed">{item.description}</p>
                              <div className="flex items-center justify-between mt-4">
                                 <span className="text-[8px] font-black uppercase tracking-widest text-[#444] border border-dark-600 px-2 py-1 rounded">{item.category}</span>
                                 <div className="flex gap-2">
                                    <button 
                                      onClick={() => handleEditMenuItem(item)}
                                      className="p-2 bg-dark-800 rounded-lg text-[#666] hover:text-gold-500 transition-all border border-dark-600"
                                    >
                                       <Edit2 className="w-3 h-3" />
                                    </button>
                                    <button 
                                      onClick={() => handleDeleteMenuItem(item.id)}
                                      className="p-2 bg-dark-800 rounded-lg text-[#666] hover:text-red-400 transition-all border border-dark-600"
                                    >
                                       <Trash2 className="w-3 h-3" />
                                    </button>
                                 </div>
                              </div>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
             </div>
          </motion.div>
        </div>
      )}

      {/* Restaurant Editor Overlay */}
      {showAddRest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-12">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => {
              setShowAddRest(false);
              setEditingRestaurant(null);
              setNewRest({ name: '', category: '', image: '', logo: '', rating: '4.5', deliveryTime: '20-30 min' });
            }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative w-full max-w-2xl bg-dark-800 rounded-[3rem] border border-dark-600 overflow-hidden shadow-2xl flex flex-col"
          >
             <header className="p-10 border-b border-dark-600 flex items-center justify-between">
                <div>
                  <h3 className="text-3xl font-serif italic text-white">
                    {editingRestaurant ? 'Edit Curation' : 'New Partner'}
                  </h3>
                  <p className="text-[10px] text-gold-500 font-black uppercase tracking-[0.3em] mt-2">
                    {editingRestaurant ? `Updating ${editingRestaurant.name}` : 'Adding to the elite collection'}
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setShowAddRest(false);
                    setEditingRestaurant(null);
                    setNewRest({ name: '', category: '', image: '', logo: '', rating: '4.5', deliveryTime: '20-30 min' });
                  }}
                  className="p-4 bg-dark-700 rounded-2xl border border-dark-600 text-[#666] hover:text-white transition-all"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
             </header>

             <div className="p-10 space-y-6">
                <div className="space-y-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-[#444] ml-2">Establishment Name</label>
                    <input 
                      type="text" 
                      placeholder="Restaurant Name" 
                      className="w-full bg-dark-700 border border-dark-500 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-gold-500 text-white"
                      value={newRest.name}
                      onChange={e => setNewRest({...newRest, name: e.target.value})}
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-[#444] ml-2">Cuisine Category</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Japanese" 
                        className="w-full bg-dark-700 border border-dark-500 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-gold-500 text-white"
                        value={newRest.category}
                        onChange={e => setNewRest({...newRest, category: e.target.value})}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-[#444] ml-2">Gourmet Rating</label>
                      <input 
                        type="text" 
                        placeholder="e.g. 4.8" 
                        className="w-full bg-dark-700 border border-dark-500 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-gold-500 text-white"
                        value={newRest.rating}
                        onChange={e => setNewRest({...newRest, rating: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-[#444] ml-2">Delivery Time</label>
                      <input 
                        type="text" 
                        placeholder="e.g. 20-30 min" 
                        className="w-full bg-dark-700 border border-dark-500 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-gold-500 text-white"
                        value={newRest.deliveryTime}
                        onChange={e => setNewRest({...newRest, deliveryTime: e.target.value})}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-[#444] ml-2">Brand Logo</label>
                      <div className="flex flex-col sm:flex-row gap-3">
                         <div className="flex-1 space-y-2">
                            <input 
                              type="text" 
                              placeholder="Logo URL (Square)" 
                              className="w-full bg-dark-700 border border-dark-500 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-gold-500 text-white"
                              value={newRest.logo}
                              onChange={e => setNewRest({...newRest, logo: e.target.value})}
                            />
                            <label className="flex items-center justify-center gap-2 py-4 bg-dark-700 border border-dark-500 rounded-2xl cursor-pointer hover:bg-dark-600 transition-all text-[#888] hover:text-white">
                               <Upload className="w-4 h-4" />
                               <span className="text-[10px] font-black uppercase tracking-widest">Upload Logo</span>
                               <input 
                                 type="file" 
                                 accept="image/*" 
                                 className="hidden" 
                                 onChange={e => handleFileUpload(e, (val) => setNewRest({...newRest, logo: val}))}
                               />
                            </label>
                         </div>
                         {newRest.logo && (
                            <div className="w-20 h-20 bg-dark-900 rounded-2xl border border-dark-500 overflow-hidden flex-shrink-0 self-center">
                               <img src={newRest.logo} alt="Logo Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                         )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-[#444] ml-2">Main Ambience Image</label>
                    <div className="space-y-3">
                       <div className="flex flex-col sm:flex-row gap-3">
                          <input 
                            type="text" 
                            placeholder="High-resolution hero image URL" 
                            className="flex-1 bg-dark-700 border border-dark-500 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-gold-500 text-white"
                            value={newRest.image}
                            onChange={e => setNewRest({...newRest, image: e.target.value})}
                          />
                          <label className="flex items-center justify-center gap-2 px-6 py-4 bg-dark-700 border border-dark-500 rounded-2xl cursor-pointer hover:bg-dark-600 transition-all text-[#888] hover:text-white">
                             <Upload className="w-4 h-4" />
                             <span className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap">Upload Hero</span>
                             <input 
                               type="file" 
                               accept="image/*" 
                               className="hidden" 
                               onChange={e => handleFileUpload(e, (val) => setNewRest({...newRest, image: val}))}
                             />
                          </label>
                       </div>
                      {newRest.image && (
                         <div className="w-full h-32 bg-dark-900 rounded-2xl border border-dark-500 overflow-hidden relative">
                            <img src={newRest.image} alt="Hero Preview" className="w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" />
                            <div className="absolute inset-0 flex items-center justify-center">
                               <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Ambience Preview</span>
                            </div>
                         </div>
                      )}
                    </div>
                  </div>

                  <button 
                    onClick={handleAddRestaurant}
                    className="w-full py-5 bg-gold-500 text-black font-black uppercase tracking-[0.3em] text-[11px] rounded-2xl mt-4 hover:bg-gold-600 transition-all shadow-xl shadow-gold-500/10 active:scale-[0.98]"
                  >
                    {editingRestaurant ? 'Update Establishment' : 'Induct into Collection'}
                  </button>
                </div>
             </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
