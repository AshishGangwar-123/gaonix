import { create } from 'zustand';

export interface Product {
  id: string;
  nameEn: string;
  nameHi: string;
  category: 'pizza' | 'burger' | 'pasta' | 'dessert' | 'drinks';
  price: number;
  rating: number;
  deliveryTime: string;
  image: string;
  descriptionEn: string;
  descriptionHi: string;
  reviews: { user: string; rating: number; comment: string }[];
  tags: string[];
  shop_id?: string;
  name_en?: string;
  name_hi?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  date: string;
  status: 'placed' | 'preparing' | 'out_for_delivery' | 'delivered';
}

interface AppState {
  language: 'en' | 'hi';
  screen: 'loader' | 'language' | 'main';
  products: Product[];
  selectedCategory: string;
  searchQuery: string;
  cart: CartItem[];
  orders: Order[];
  selectedProduct: Product | null;
  userProfile: {
    name: string;
    village: string;
    phone: string;
  } | null;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  setLanguage: (lang: 'en' | 'hi') => void;
  setScreen: (screen: 'loader' | 'language' | 'main') => void;
  setSelectedCategory: (category: string) => void;
  setSearchQuery: (query: string) => void;
  setSelectedProduct: (product: Product | null) => void;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  placeOrder: () => void;
  updateProfile: (profile: { name: string; village: string; phone: string }) => void;
  login: (profile: { name: string; village: string; phone: string }) => void;
  logout: () => void;
}


export const useAppStore = create<AppState>((set) => ({
  language: 'en',
  screen: 'loader',
  products: [],
  selectedCategory: 'all',
  searchQuery: '',
  cart: [],
  orders: [],
  selectedProduct: null,
  userProfile: null,
  isAuthModalOpen: false,
  setAuthModalOpen: (open) => set({ isAuthModalOpen: open }),
  setLanguage: (lang) => set({ language: lang }),
  setScreen: (screen) => set({ screen }),
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedProduct: (product) => set({ selectedProduct: product }),
  
  addToCart: (product) => set((state) => {
    const existing = state.cart.find((item) => item.product.id === product.id);
    if (existing) {
      return {
        cart: state.cart.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        ),
      };
    }
    return { cart: [...state.cart, { product, quantity: 1 }] };
  }),
  
  removeFromCart: (productId) => set((state) => ({
    cart: state.cart.filter((item) => item.product.id !== productId)
  })),
  
  updateCartQuantity: (productId, quantity) => set((state) => {
    if (quantity <= 0) {
      return { cart: state.cart.filter((item) => item.product.id !== productId) };
    }
    return {
      cart: state.cart.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      ),
    };
  }),
  
  clearCart: () => set({ cart: [] }),
  
  placeOrder: () => set((state) => {
    if (state.cart.length === 0) return state;
    const newOrder: Order = {
      id: 'ORD-' + Date.now().toString(36).toUpperCase(),
      items: [...state.cart],
      total: state.cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0),
      date: new Date().toISOString(),
      status: 'placed',
    };
    return { orders: [newOrder, ...state.orders], cart: [] };
  }),
  
  updateProfile: (profile) => set({ userProfile: profile }),
  login: (profile) => set({ userProfile: profile, isAuthModalOpen: false }),
  logout: () => set({ userProfile: null, cart: [] }),
}));
