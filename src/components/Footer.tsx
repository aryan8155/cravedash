import { Instagram, Twitter, Facebook, Mail, MapPin, Phone, ArrowRight } from 'lucide-react';

export function Footer() {
  return (
    <footer id="main-footer" className="bg-[#050505] border-t border-dark-500 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-24">
          {/* Brand Section */}
          <div className="space-y-6">
            <h2 className="text-2xl font-serif italic text-white tracking-tighter">NOCTURNE</h2>
            <p className="text-[#666] text-sm leading-relaxed max-w-xs">
              Curated gastronomy delivered with discretion. We partner with the city's finest kitchens to bring Michelin-standard dining to your private residence.
            </p>
            <div className="flex items-center gap-4">
              <a href="#" className="p-2 bg-dark-800 rounded-full text-[#666] hover:text-gold-500 transition-colors border border-dark-600">
                <Instagram size={18} />
              </a>
              <a href="#" className="p-2 bg-dark-800 rounded-full text-[#666] hover:text-gold-500 transition-colors border border-dark-600">
                <Twitter size={18} />
              </a>
              <a href="#" className="p-2 bg-dark-800 rounded-full text-[#666] hover:text-gold-500 transition-colors border border-dark-600">
                <Facebook size={18} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gold-500">The Collection</h3>
            <ul className="space-y-4 text-sm text-[#888]">
              <li><a href="#" className="hover:text-white transition-colors">Michelin Starred</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Late Night Selection</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Exclusive Partners</a></li>
              <li><a href="#" className="hover:text-white transition-colors">New Additions</a></li>
            </ul>
          </div>

          {/* Concierge Service */}
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gold-500">Concierge</h3>
            <ul className="space-y-4 text-sm text-[#888]">
              <li className="flex items-center gap-3">
                <Phone size={14} className="text-dark-500" />
                <span>+1 (888) NOCTURNE</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={14} className="text-dark-500" />
                <span>platinum@nocturne.com</span>
              </li>
              <li className="flex items-center gap-3">
                <MapPin size={14} className="text-dark-500" />
                <span>Upper East Side, NY</span>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gold-500">Newsletter</h3>
            <p className="text-sm text-[#666]">Receive curated invitations and seasonal updates.</p>
            <div className="relative group">
              <input 
                type="email" 
                placeholder="Email address"
                className="w-full bg-dark-800 border border-dark-600 rounded-full px-6 py-4 text-sm text-white focus:outline-none focus:border-gold-500 transition-all"
              />
              <button className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-gold-500 rounded-full text-black hover:bg-gold-600 transition-all">
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="pt-12 border-t border-dark-600 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-[10px] text-[#444] font-bold uppercase tracking-widest">
            © 2026 Nocturne Gastronomy Collective. All rights reserved.
          </p>
          <div className="flex items-center gap-8 text-[10px] text-[#444] font-bold uppercase tracking-widest">
            <a href="#" className="hover:text-gold-500 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-gold-500 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-gold-500 transition-colors">Dietary Standards</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
