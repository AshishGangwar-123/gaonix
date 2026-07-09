import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, ShoppingBag, User, Pizza, Flame, ClipboardList, Package, LogOut, Gift, HelpCircle, Star, ShieldCheck, ArrowRight, UserPlus, Bike, ArrowLeft, Store, MapPin, ChevronLeft } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { supabase } from '../supabase/config';
import { ProductCard } from '../components/ProductCard';

interface MainAppPageProps {
  userId?: string;
  onLogout: () => void;
  onNavigatePartner: (role: 'shop' | 'delivery' | 'admin') => void;
}

export const MainAppPage: React.FC<MainAppPageProps> = ({ userId, onLogout, onNavigatePartner }) => {
  const language = useAppStore((state) => state.language);
  const setScreen = useAppStore((state) => state.setScreen);
  const cart = useAppStore((state) => state.cart);
  const clearCart = useAppStore((state) => state.clearCart);

  const [activeTab, setActiveTab] = useState<'home' | 'orders' | 'cart' | 'profile' | 'explore'>('home');
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [profile, setProfile] = useState<any>(null);

  // New checkout flow states
  const [checkoutStep, setCheckoutStep] = useState<'none' | 'auth' | 'address' | 'payment' | 'razorpay' | 'success'>('none');
  const [useGpsAddress, setUseGpsAddress] = useState<boolean>(true);
  const [gpsCoordinates, setGpsCoordinates] = useState<{lat: number, lng: number} | null>(null);
  const [gpsAddressString, setGpsAddressString] = useState<string>('');
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [landmarkDetails, setLandmarkDetails] = useState<string>('');
  const [manualAddress, setManualAddress] = useState({
    village: '',
    street: '',
    landmark: '',
    pincode: ''
  });
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');
  const [selectedUpiApp, setSelectedUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'other' | null>(null);
  const [razorpayTimer, setRazorpayTimer] = useState<number>(300);
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<any>(null);

  // Guest Auth State
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [isCustomerLogin, setIsCustomerLogin] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authVillage, setAuthVillage] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  
  // Secret Click counter for hidden admin
  const [secretClicks, setSecretClicks] = useState(0);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [appSettings, setAppSettings] = useState<Record<string, string>>({});
  const [flashStrip, setFlashStrip] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Explore tab state
  const [exploreCategory, setExploreCategory] = useState<'cafe' | 'restaurant' | 'street_food' | 'hotel'>('cafe');
  const [localVendors, setLocalVendors] = useState<any[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<any>(null);
  const [vendorProducts, setVendorProducts] = useState<any[]>([]);
  const [exploreLoading, setExploreLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const settings = await fetchAppSettings();
        await Promise.all([
          userId ? fetchProfile() : Promise.resolve(),
          userId ? fetchOrders() : Promise.resolve(),
          fetchCategories(),
          fetchProducts(settings),
          fetchPromotions(),
          fetchFlashStrip()
        ]);
      } catch (err) {
        console.error('Error loading data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [userId]);

  useEffect(() => {
    if (checkoutStep === 'razorpay' && razorpayTimer > 0) {
      const interval = setInterval(() => {
        setRazorpayTimer((t) => t - 1);
      }, 1000);
      return () => clearInterval(interval);
    } else if (checkoutStep === 'razorpay' && razorpayTimer === 0) {
      alert(language === 'hi' ? 'भुगतान का समय समाप्त हो गया!' : 'Payment session expired!');
      setCheckoutStep('payment');
      setRazorpayTimer(300);
    }
  }, [checkoutStep, razorpayTimer, language]);

  useEffect(() => {
    if (userId && checkoutStep === 'auth') {
      fetchProfile().then(() => {
        setCheckoutStep('address');
      });
    }
  }, [userId, checkoutStep]);

  const fetchFlashStrip = async () => {
    try {
      const { data } = await supabase
        .from('flash_strips')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) setFlashStrip(data);
      else setFlashStrip(null);
    } catch (err) {
      console.error('Error fetching flash strip:', err);
    }
  };

  const fetchAppSettings = async () => {
    try {
      const { data } = await supabase.from('app_settings').select('key, value');
      if (data) {
        const settingsMap: Record<string, string> = {};
        data.forEach((item: any) => {
          settingsMap[item.key] = item.value;
        });
        setAppSettings(settingsMap);
        return settingsMap;
      }
    } catch (err) {
      console.error('Error fetching app settings:', err);
    }
    return {};
  };

  const fetchPromotions = async () => {
    try {
      const { data } = await supabase
        .from('promotions')
        .select('*')
        .eq('is_active', true);
      
      if (data) {
        // Filter by start_time and end_time locally to ensure active status
        const activePromos = data.filter((p: any) => {
          const startOk = !p.start_time || new Date(p.start_time) <= new Date();
          const endOk = !p.end_time || new Date(p.end_time) >= new Date();
          return startOk && endOk;
        });
        setPromotions(activePromos);
      }
    } catch (err) {
      console.error('Error fetching promotions:', err);
    }
  };

  const handleSecretClick = () => {
    const clicks = secretClicks + 1;
    setSecretClicks(clicks);
    if (clicks >= 5) {
      setSecretClicks(0);
      onNavigatePartner('admin');
    }
  };

  const fetchProfile = async () => {
    if (!userId) return;
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) {
      setProfile(data);
      useAppStore.getState().updateProfile({
        name: data.name || '',
        village: data.village || '',
        phone: data.phone || ''
      });
    }
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('*').eq('is_active', true);
    if (data) setCategories(data);
  };

  const fetchProducts = async (settings?: Record<string, string>) => {
    const { data } = await supabase.from('products').select('*').eq('is_active', true);
    if (data) {
      const currentSettings = settings || appSettings;
      const productsForState = data.map((p: any) => {
        const overpricePercent = Number(currentSettings[`overprice_partner_category_${p.category_id}`] || 0);
        const finalPrice = Math.round(Number(p.price) * (1 + overpricePercent / 100));
        return {
          ...p,
          price: finalPrice
        };
      });
      const productsForStore = productsForState.map((p: any) => ({
        id: p.id,
        nameEn: p.name_en,
        nameHi: p.name_hi,
        price: p.price,
        image: p.image,
        category: p.category_id,
        deliveryTime: '20 min',
        rating: p.rating || 5.0,
        shop_id: p.shop_id,
        tags: p.tags || [],
        descriptionEn: p.description_en || '',
        descriptionHi: p.description_hi || '',
        reviews: p.reviews || []
      }));
      setProducts(productsForState);
      useAppStore.setState({ products: productsForStore });
    }
  };

  const fetchOrders = async () => {
    if (!userId) return;
    const { data } = await supabase.from('orders').select('*').eq('customer_id', userId).order('created_at', { ascending: false });
    if (data) setOrders(data);
  };

  const fetchLocalVendors = async (category: string) => {
    setExploreLoading(true);
    const { data } = await supabase.from('local_vendors').select('*').eq('is_active', true).eq('category', category);
    if (data) setLocalVendors(data);
    setExploreLoading(false);
  };

  const fetchVendorProducts = async (vendorId: string) => {
    setExploreLoading(true);
    const { data } = await supabase.from('local_vendor_products').select('*').eq('vendor_id', vendorId).eq('is_available', true);
    if (data) {
      const vendor = localVendors.find(v => v.id === vendorId);
      const vendorCategory = vendor?.category || 'cafe';
      const overpricePercent = Number(appSettings[`overprice_vendor_${vendorCategory}`] || 0);
      const mapped = data.map((p: any) => ({
        ...p,
        price: Math.round(Number(p.price) * (1 + overpricePercent / 100))
      }));
      setVendorProducts(mapped);
    } else {
      setVendorProducts([]);
    }
    setExploreLoading(false);
  };

  const handleGuestRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    if (!authEmail.trim() || !authPassword.trim() || !authName.trim() || !authPhone.trim() || !authVillage.trim()) {
      setAuthError(language === 'hi' ? 'कृपया सभी फील्ड भरें' : 'Please fill all fields');
      setAuthLoading(false);
      return;
    }

    const cleanPhone = authPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setAuthError(language === 'hi' ? '10 अंकों का सही मोबाइल नंबर डालें' : 'Please enter valid 10-digit number');
      setAuthLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: authEmail,
        password: authPassword,
        options: {
          data: {
            name: authName.trim(),
            phone: cleanPhone,
            role: 'customer',
            village: authVillage.trim()
          }
        }
      });
      if (error) throw error;
      if (data.user) {
        setIsCustomerLogin(false);
        alert(language === 'hi' ? 'खाता सफलतापूर्वक बन गया!' : 'Account created successfully!');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Signup failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password: authPassword
      });
      if (error) throw error;
      if (data.user) {
        // verify customer role
        const { data: prof } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
        if (prof?.role !== 'customer') {
          await supabase.auth.signOut();
          setAuthError(language === 'hi' ? 'यह खाता पार्टनर रोल के लिए है' : 'This account belongs to a partner role');
        }
      }
    } catch (err: any) {
      setAuthError(err.message || 'Login failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    if (!userId || !profile) {
      setCheckoutStep('auth');
    } else {
      setCheckoutStep('address');
    }
  };

  const handleGetGpsLocation = () => {
    setGpsLoading(true);
    if (!navigator.geolocation) {
      alert(language === 'hi' ? 'आपके ब्राउज़र में जीपीएस सपोर्ट नहीं है' : 'GPS is not supported by your browser');
      setGpsLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setGpsCoordinates({ lat: latitude, lng: longitude });
        setGpsAddressString(`GPS: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
        
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            {
              headers: {
                'User-Agent': 'GaonixApp/1.0'
              }
            }
          );
          if (response.ok) {
            const data = await response.json();
            if (data && data.address) {
              const addr = data.address;
              const villageVal = addr.village || addr.hamlet || addr.suburb || addr.town || addr.city_district || addr.city || addr.county || '';
              const streetVal = addr.road || addr.neighbourhood || addr.suburb || '';
              const landmarkVal = addr.amenity || addr.building || addr.shop || addr.house_number || '';
              const postcodeVal = addr.postcode || '';

              setManualAddress({
                village: villageVal,
                street: streetVal,
                landmark: landmarkVal,
                pincode: postcodeVal
              });
            }
          }
        } catch (err) {
          console.error("Reverse geocoding error: ", err);
        }
        
        setGpsLoading(false);
      },
      (error) => {
        console.error("Error getting location: ", error);
        alert(language === 'hi' 
          ? 'जीपीएस लोकेशन प्राप्त करने में विफल! कृपया अपनी डिवाइस की लोकेशन / जीपीएस चालू करें और अनुमति जांचें।' 
          : 'Failed to get GPS location! Please turn on device GPS/location and check permissions.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submitFinalOrder = async () => {
    if (cart.length === 0) return;

    const firstItem = cart[0];
    const shopId = firstItem.product.shop_id || 'xmjuzpahenjsnzvibiiy';

    // Check if the shopId belongs to a local vendor
    let isLocalVendor = false;
    let vendorData: any = null;
    try {
      const { data } = await supabase.from('local_vendors').select('*').eq('id', shopId).maybeSingle();
      if (data) {
        isLocalVendor = true;
        vendorData = data;
      }
    } catch (e) {
      console.error("Error checking local vendor:", e);
    }

    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const formattedItems = cart.map(item => ({
      product: {
        id: item.product.id,
        nameEn: item.product.nameEn || item.product.name_en,
        nameHi: item.product.nameHi || item.product.name_hi,
        price: item.product.price,
        image: item.product.image
      },
      quantity: item.quantity
    }));

    const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    
    // Platform charge calculation
    let platformCharge = 0;
    if (isLocalVendor && vendorData) {
      platformCharge = Math.round((cartTotal * (vendorData.platform_charge_percent || 10)) / 100);
    }

    const finalAddress = `${manualAddress.village}, ${manualAddress.street}${manualAddress.landmark ? `, Landmark: ${manualAddress.landmark}` : ''} - ${manualAddress.pincode}`;

    const orderId = 'ORD-' + Date.now().toString(36).toUpperCase();
    const surcharge = paymentMethod === 'cod' ? 11 : 0;
    const finalTotal = cartTotal + 30 + platformCharge + surcharge;

    try {
      const { data, error } = await supabase.from('orders').insert([
        {
          id: orderId,
          customer_id: userId,
          customer_name: profile?.name || authName || 'Guest User',
          customer_phone: profile?.phone || authPhone || '0000000000',
          customer_address: finalAddress,
          items: formattedItems,
          total: finalTotal,
          delivery_charge: 30,
          distance_km: 2.5,
          status: 'placed',
          otp: generatedOtp,
          shop_id: isLocalVendor ? null : shopId,
          vendor_id: isLocalVendor ? shopId : null,
          source_type: isLocalVendor ? 'local_vendor' : 'partner',
          pickup_address: isLocalVendor ? vendorData.address : null,
          platform_charge: platformCharge,
          shop_name: isLocalVendor ? vendorData.name_en : 'Local Restaurant',
          shop_address: isLocalVendor ? vendorData.address : 'Main Market Road',
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'online' ? 'completed' : 'pending',
          latitude: gpsCoordinates ? gpsCoordinates.lat : null,
          longitude: gpsCoordinates ? gpsCoordinates.lng : null,
          address_type: gpsCoordinates ? 'gps' : 'manual',
          cod_surcharge: surcharge
        }
      ]).select();

      if (error) throw error;
      
      const placedOrder = data?.[0] || {
        id: orderId,
        total: finalTotal,
        otp: generatedOtp
      };
      
      setLastPlacedOrder(placedOrder);
      clearCart();
      fetchOrders();
      setCheckoutStep('success');
    } catch (err: any) {
      alert(err.message);
    }
  };


  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.category_id === selectedCategory;
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      p.name_en.toLowerCase().includes(searchLower) ||
      p.name_hi.includes(searchLower);
    return matchesCategory && matchesSearch;
  });

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  const t = {
    searchPlaceholder: language === 'hi' ? 'पिज्जा, बर्गर या पास्ता खोजें...' : 'Search pizza, burger, pasta...',
    categories: language === 'hi' ? 'खाद्य श्रेणियां' : 'Food Categories',
    all: language === 'hi' ? 'सभी' : 'All',
    popularTitle: language === 'hi' ? 'लोकप्रिय व्यंजन 🌟' : 'Popular Dishes 🌟',
    noItems: language === 'hi' ? 'कोई उत्पाद नहीं मिला' : 'No products found',
    cartTitle: language === 'hi' ? 'आपकी कार्ट' : 'Your Cart',
    profileTitle: language === 'hi' ? 'आपका प्रोफ़ाइल' : 'Your Profile',
    checkout: language === 'hi' ? 'ऑर्डर करें (कैश ऑन डिलीवरी)' : 'Place Order (Cash on Delivery)',
  };

  const profileRowStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 0',
    borderBottom: '1px solid var(--border)',
    background: 'none',
    border: 'none',
    width: '100%',
    textAlign: 'left' as const,
    cursor: 'pointer',
    color: 'var(--text-dark)'
  };

  // Gradient and animation calculation for hourly flash strip
  const flashStripBackground = flashStrip 
    ? (flashStrip.color_middle 
        ? `linear-gradient(90deg, ${flashStrip.color_start}, ${flashStrip.color_middle}, ${flashStrip.color_end})` 
        : `linear-gradient(90deg, ${flashStrip.color_start}, ${flashStrip.color_end})`)
    : 'var(--primary)';

  const flashStripAnimationClass = flashStrip 
    ? (flashStrip.animation === 'pulse' ? ' anim-pulse' : flashStrip.animation === 'shake' ? ' anim-shake' : '') 
    : '';

  const renderCheckoutWizard = () => {
    const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    
    const platformCharge = Math.round((cartTotal * 10) / 100);
    const deliveryCharge = 30;
    const codFee = 11;
    
    const totalWithoutCod = cartTotal + deliveryCharge + platformCharge;
    const totalWithCod = totalWithoutCod + codFee;

    const handleBackStep = () => {
      if (checkoutStep === 'auth') setCheckoutStep('none');
      else if (checkoutStep === 'address') setCheckoutStep('none');
      else if (checkoutStep === 'payment') setCheckoutStep('address');
      else if (checkoutStep === 'razorpay') setCheckoutStep('payment');
      else if (checkoutStep === 'success') {
        setCheckoutStep('none');
        setActiveTab('orders');
      }
    };

    switch (checkoutStep) {
      case 'auth':
        return (
          <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button onClick={handleBackStep} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dark)' }}>
                <ArrowLeft size={24} />
              </button>
              <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', margin: 0 }}>
                {isCustomerLogin ? (language === 'hi' ? 'लॉगिन करें' : 'Login') : (language === 'hi' ? 'रजिस्टर करें' : 'Register')}
              </h2>
            </div>
            
            <div style={{ background: 'var(--bg-card)', padding: '24px 20px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
              <form onSubmit={isCustomerLogin ? handleGuestLogin : handleGuestRegister} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {!isCustomerLogin && (
                  <>
                    <input type="text" placeholder={language === 'hi' ? 'पूरा नाम' : 'Full Name'} value={authName} onChange={(e) => setAuthName(e.target.value)} required className="input-field" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)' }} />
                    <input type="tel" maxLength={10} placeholder={language === 'hi' ? '10-अंकों का मोबाइल नंबर' : '10-digit mobile'} value={authPhone} onChange={(e) => setAuthPhone(e.target.value)} required className="input-field" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)' }} />
                    <input type="text" placeholder={language === 'hi' ? 'गाँव / पता' : 'Village / Address'} value={authVillage} onChange={(e) => setAuthVillage(e.target.value)} required className="input-field" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)' }} />
                  </>
                )}
                <input type="email" placeholder="Email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required className="input-field" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)' }} />
                <input type="password" minLength={6} placeholder="Password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} required className="input-field" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)' }} />
                
                {authError && <div style={{ color: 'red', fontSize: '12px', fontWeight: '700', textAlign: 'center' }}>⚠️ {authError}</div>}
                
                <button type="submit" disabled={authLoading} className="btn-primary" style={{ padding: '14px', marginTop: '8px', borderRadius: 'var(--radius-md)', width: '100%', background: 'var(--primary)', color: '#fff', border: 'none', fontWeight: '700', cursor: 'pointer' }}>
                  {authLoading ? '...' : (isCustomerLogin ? (language === 'hi' ? 'लॉगिन' : 'Login') : (language === 'hi' ? 'रजिस्टर' : 'Register'))}
                </button>
              </form>
              <button onClick={() => { setIsCustomerLogin(!isCustomerLogin); setAuthError(''); }} style={{ background: 'none', border: 'none', color: 'var(--primary)', display: 'block', margin: '16px auto 0 auto', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                {isCustomerLogin ? (language === 'hi' ? 'नया खाता बनाएं (Sign Up)' : "Don't have account? Sign Up") : (language === 'hi' ? 'पहले से खाता है? लॉगिन करें' : 'Already have account? Login')}
              </button>
            </div>
          </div>
        );

      case 'address':
        return (
          <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button onClick={handleBackStep} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dark)' }}>
                <ArrowLeft size={24} />
              </button>
              <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', margin: 0 }}>
                {language === 'hi' ? 'डिलिवरी पता' : 'Delivery Address'}
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border)' }}>
              
              {/* GPS Auto-Fill Button at the Top */}
              <button
                type="button"
                onClick={handleGetGpsLocation}
                disabled={gpsLoading}
                style={{
                  background: 'linear-gradient(135deg, var(--primary) 0%, #115e20 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '14px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '14px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(27,122,43,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginBottom: '10px',
                  transition: 'opacity 0.2s',
                  width: '100%'
                }}
              >
                <span>📍</span>
                <span>
                  {gpsLoading 
                    ? (language === 'hi' ? 'लोकेशन प्राप्त कर रहे हैं...' : 'Fetching Location...') 
                    : (language === 'hi' ? 'जीपीएस से पता भरें (Auto-fill)' : 'Auto-fill from GPS')}
                </span>
              </button>

              {gpsCoordinates && (
                <div style={{ background: 'rgba(34,187,51,0.08)', border: '1px solid #22bb33', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#155724', fontWeight: '600', textAlign: 'center', marginTop: '-4px', marginBottom: '6px' }}>
                  ✅ {language === 'hi' ? 'जीपीएस लोकेशन कैप्चर हो गई!' : 'GPS Coordinates Captured!'}
                </div>
              )}

              {/* Form Input Fields */}
              <div>
                <label style={{ fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '6px', color: 'var(--text-dark)' }}>
                  {language === 'hi' ? 'गाँव / शहर का नाम *' : 'Village / Town Name *'}
                </label>
                <input 
                  type="text" 
                  value={manualAddress.village} 
                  onChange={(e) => setManualAddress({...manualAddress, village: e.target.value})} 
                  required 
                  placeholder={language === 'hi' ? 'उदा. रामपुर खुर्द' : 'e.g. Rampur Khurd'} 
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)', fontSize: '13px' }} 
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '6px', color: 'var(--text-dark)' }}>
                  {language === 'hi' ? 'गली / वार्ड नंबर *' : 'Street / Ward No *'}
                </label>
                <input 
                  type="text" 
                  value={manualAddress.street} 
                  onChange={(e) => setManualAddress({...manualAddress, street: e.target.value})} 
                  required 
                  placeholder={language === 'hi' ? 'उदा. वार्ड ५, राजपूत टोला' : 'e.g. Ward 5, Rajput Tola'} 
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)', fontSize: '13px' }} 
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '6px', color: 'var(--text-dark)' }}>
                  {language === 'hi' ? 'प्रसिद्ध लैंडमार्क (वैकल्पिक)' : 'Famous Landmark (Optional)'}
                </label>
                <input 
                  type="text" 
                  value={manualAddress.landmark} 
                  onChange={(e) => setManualAddress({...manualAddress, landmark: e.target.value})} 
                  placeholder={language === 'hi' ? 'उदा. सरकारी स्कूल के पास' : 'e.g. Near Govt School'} 
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)', fontSize: '13px' }} 
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '6px', color: 'var(--text-dark)' }}>
                  {language === 'hi' ? 'पिन कोड *' : 'Pincode *'}
                </label>
                <input 
                  type="tel" 
                  maxLength={6} 
                  value={manualAddress.pincode} 
                  onChange={(e) => setManualAddress({...manualAddress, pincode: e.target.value})} 
                  required 
                  placeholder="e.g. 841301" 
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-light)', color: 'var(--text-dark)', fontSize: '13px' }} 
                />
              </div>

              <button
                onClick={() => {
                  if (!manualAddress.village.trim() || !manualAddress.street.trim() || !manualAddress.pincode.trim()) {
                    alert(language === 'hi' ? 'कृपया सभी आवश्यक फ़ील्ड भरें!' : 'Please fill all required fields!');
                    return;
                  }
                  setCheckoutStep('payment');
                }}
                className="btn-primary"
                style={{ width: '100%', padding: '14px', borderRadius: '12px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: '700', cursor: 'pointer', marginTop: '10px' }}
              >
                {language === 'hi' ? 'भुगतान पर जाएं' : 'Proceed to Payment'}
              </button>
            </div>
          </div>
        );

      case 'payment':
        return (
          <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button onClick={handleBackStep} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dark)' }}>
                <ArrowLeft size={24} />
              </button>
              <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', margin: 0 }}>
                {language === 'hi' ? 'भुगतान विकल्प' : 'Payment Details'}
              </h2>
            </div>

            {/* Bill Details Summary */}
            <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '800', margin: '0 0 4px 0', borderBottom: '1px solid var(--border)', paddingBottom: '6px', color: 'var(--text-dark)' }}>
                {language === 'hi' ? 'बिल विवरण' : 'Bill Summary'}
              </h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-dark)' }}>
                <span style={{ color: 'var(--text-gray)' }}>{language === 'hi' ? 'कार्ट टोटल' : 'Cart Total'}</span>
                <span>₹{cartTotal}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-dark)' }}>
                <span style={{ color: 'var(--text-gray)' }}>{language === 'hi' ? 'डिलिवरी चार्ज' : 'Delivery Charge'}</span>
                <span>₹{deliveryCharge}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-dark)' }}>
                <span style={{ color: 'var(--text-gray)' }}>{language === 'hi' ? 'प्लेटफार्म चार्ज' : 'Platform Charge'}</span>
                <span>₹{platformCharge}</span>
              </div>
              {paymentMethod === 'cod' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#ff3b30', fontWeight: '700' }}>
                  <span>{language === 'hi' ? 'COD अतिरिक्त शुल्क' : 'COD Extra Fee'}</span>
                  <span>+₹{codFee}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: '800', borderTop: '1px dashed var(--border)', paddingTop: '8px', marginTop: '4px', color: 'var(--text-dark)' }}>
                <span>{language === 'hi' ? 'कुल राशि (Grand Total)' : 'Grand Total'}</span>
                <span style={{ color: 'var(--primary)' }}>₹{paymentMethod === 'cod' ? totalWithCod : totalWithoutCod}</span>
              </div>
            </div>

            {/* Surcharge Option Box */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              {/* Online payment (Recommended) */}
              <div
                onClick={() => setPaymentMethod('online')}
                style={{
                  border: `2.5px solid ${paymentMethod === 'online' ? '#2ecc71' : 'var(--border)'}`,
                  background: paymentMethod === 'online' ? 'rgba(46,204,113,0.04)' : 'var(--bg-card)',
                  borderRadius: '16px',
                  padding: '16px',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s',
                  boxShadow: paymentMethod === 'online' ? '0 4px 15px rgba(46,204,113,0.15)' : 'none'
                }}
              >
                {/* Glowing tag */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  background: '#2ecc71',
                  color: '#fff',
                  fontSize: '9px',
                  fontWeight: '900',
                  padding: '4px 12px',
                  borderRadius: '0 0 0 12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  {language === 'hi' ? '₹११ बचाएं' : 'Save ₹11'}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    border: `2px solid ${paymentMethod === 'online' ? '#2ecc71' : 'var(--text-gray)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {paymentMethod === 'online' && <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#2ecc71' }} />}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-dark)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      Online UPI Payment <span style={{ background: '#e8f5e9', color: '#2e7d32', fontSize: '10px', padding: '2px 8px', borderRadius: '12px' }}>Instant</span>
                    </h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-gray)', marginTop: '4px', lineHeight: '1.4' }}>
                      {language === 'hi' ? 'GooglePay, PhonePe, Paytm द्वारा सुरक्षित भुगतान। कोई अतिरिक्त शुल्क नहीं।' : 'Pay securely using GooglePay, PhonePe, Paytm. Zero extra charges.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Cash on Delivery (Demoted with surcharge warning) */}
              <div
                onClick={() => setPaymentMethod('cod')}
                style={{
                  border: `2px solid ${paymentMethod === 'cod' ? '#ff3b30' : 'var(--border)'}`,
                  background: paymentMethod === 'cod' ? 'rgba(255,59,48,0.03)' : 'var(--bg-card)',
                  borderRadius: '16px',
                  padding: '16px',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s',
                }}
              >
                {/* Warning tag */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  background: '#ff3b30',
                  color: '#fff',
                  fontSize: '9px',
                  fontWeight: '900',
                  padding: '4px 12px',
                  borderRadius: '0 0 0 12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  {language === 'hi' ? '+₹११ अतिरिक्त' : '+₹11 Extra'}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    border: `2px solid ${paymentMethod === 'cod' ? '#ff3b30' : 'var(--text-gray)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {paymentMethod === 'cod' && <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ff3b30' }} />}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#ff3b30', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      Cash on Delivery (COD) <span style={{ background: '#ffebee', color: '#c62828', fontSize: '9px', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold' }}>Surcharge</span>
                    </h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-gray)', marginTop: '4px', lineHeight: '1.4' }}>
                      {language === 'hi' ? 'कैश हैंडलिंग के कारण ₹11 अतिरिक्त शुल्क लागू होगा। कृपया ऑनलाइन पेमेंट का उपयोग करके बचत करें।' : 'Additional ₹11 applies due to cash handling cost. Save money by choosing Online UPI payment.'}
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {paymentMethod === 'online' ? (
              <button
                onClick={() => {
                  setRazorpayTimer(300);
                  setCheckoutStep('razorpay');
                }}
                className="btn-primary"
                style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: '#2ecc71', color: '#fff', fontWeight: '800', fontSize: '15px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 14px rgba(46,204,113,0.3)', marginTop: '10px' }}
              >
                <span>💳</span> {language === 'hi' ? 'सुरक्षित ऑनलाइन भुगतान करें' : 'Pay Securely Online'}
              </button>
            ) : (
              <button
                onClick={submitFinalOrder}
                className="btn-primary"
                style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: '800', fontSize: '15px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '10px' }}
              >
                <span>📦</span> {language === 'hi' ? 'ऑर्डर की पुष्टि करें (COD)' : 'Confirm Order (COD)'}
              </button>
            )}

          </div>
        );

      case 'razorpay':
        const minutes = Math.floor(razorpayTimer / 60);
        const seconds = razorpayTimer % 60;
        const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

        const triggerMockPayment = async () => {
          if (!selectedUpiApp) {
            alert(language === 'hi' ? 'कृपया भुगतान के लिए एक यूपीआई ऐप चुनें!' : 'Please select a UPI app to pay!');
            return;
          }
          setIsProcessingPayment(true);
          // Wait 2 seconds to simulate payment app handshake
          setTimeout(async () => {
            setIsProcessingPayment(false);
            await submitFinalOrder();
          }, 2000);
        };

        return (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#f5f7fa' }}>
            {/* Razorpay Brand Header */}
            <div style={{ background: '#091e42', padding: '16px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '20px', fontWeight: '900', color: '#3399ff', letterSpacing: '0.5px' }}>Razorpay</span>
                <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.15)', padding: '2px 8px', borderRadius: '4px', color: '#8993a4' }}>Secure</span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: '#8993a4' }}>Amount to Pay</div>
                <div style={{ fontSize: '16px', fontWeight: '800', color: '#3399ff' }}>₹{totalWithoutCod}</div>
              </div>
            </div>

            {/* Countdown and warning */}
            <div style={{ background: '#fff9e6', borderBottom: '1px solid #ffeeba', padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#856404' }}>
              <span>Do not press back or refresh</span>
              <span style={{ fontWeight: '800', background: '#ffeeba', padding: '2px 8px', borderRadius: '4px' }}>⏱️ {formattedTime}</span>
            </div>

            {/* Mock Payment Options */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {isProcessingPayment ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', height: '250px' }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    border: '4px solid rgba(51, 153, 255, 0.2)',
                    borderTop: '4px solid #3399ff',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#091e42' }}>
                    {language === 'hi' ? 'यूपीआई भुगतान सत्यापित किया जा रहा है...' : 'Verifying transaction with your UPI app...'}
                  </div>
                  <p style={{ fontSize: '11px', color: '#8993a4', textAlign: 'center', margin: 0 }}>
                    Please wait. Do not close this window.
                  </p>
                </div>
              ) : (
                <>
                  <h3 style={{ fontSize: '14px', fontWeight: '800', color: '#5e6c84', margin: '0 0 -4px 0' }}>
                    SELECT UPI APPLICATION
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {([
                      { id: 'gpay', label: 'Google Pay', logo: '🟢', color: '#ea4335' },
                      { id: 'phonepe', label: 'PhonePe', logo: '🟣', color: '#5f259f' },
                      { id: 'paytm', label: 'Paytm UPI', logo: '🔵', color: '#00baf2' },
                      { id: 'other', label: 'Other UPI ID / QR', logo: '📱', color: '#666' }
                    ] as const).map(app => (
                      <div
                        key={app.id}
                        onClick={() => setSelectedUpiApp(app.id)}
                        style={{
                          background: '#fff',
                          border: `1.5px solid ${selectedUpiApp === app.id ? '#3399ff' : '#e2e8f0'}`,
                          borderRadius: '12px',
                          padding: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                          boxShadow: selectedUpiApp === app.id ? '0 2px 10px rgba(51,153,255,0.08)' : 'none'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '24px' }}>{app.logo}</span>
                          <span style={{ fontWeight: '700', color: '#091e42', fontSize: '14px' }}>{app.label}</span>
                        </div>
                        <div style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          border: `2px solid ${selectedUpiApp === app.id ? '#3399ff' : '#cbd5e0'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {selectedUpiApp === app.id && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3399ff' }} />}
                        </div>
                      </div>
                    ))}
                  </div>

                  {selectedUpiApp === 'other' && (
                    <div style={{ background: '#fff', border: '1px dashed #cbd5e0', padding: '16px', borderRadius: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '120px', height: '120px', background: '#f5f7fa', border: '1px solid #cbd5e0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: '#7a869a', textAlign: 'center', fontWeight: 'bold' }}>
                        [MOCK QR CODE]<br/>Scan & Pay ₹{totalWithoutCod}
                      </div>
                      <span style={{ fontSize: '11px', color: '#7a869a' }}>Scan QR from any UPI App to simulate scanning</span>
                    </div>
                  )}

                  <button
                    onClick={triggerMockPayment}
                    style={{
                      background: '#3399ff',
                      color: '#fff',
                      border: 'none',
                      padding: '16px',
                      borderRadius: '12px',
                      fontWeight: '800',
                      fontSize: '15px',
                      cursor: 'pointer',
                      boxShadow: '0 4px 14px rgba(51,153,255,0.3)',
                      marginTop: '10px'
                    }}
                  >
                    {language === 'hi' ? `₹${totalWithoutCod} का भुगतान करें` : `Pay ₹${totalWithoutCod}`}
                  </button>

                  <button
                    onClick={() => setCheckoutStep('payment')}
                    style={{ background: 'none', border: 'none', color: '#5e6c84', fontSize: '13px', fontWeight: '700', cursor: 'pointer', textAlign: 'center' }}
                  >
                    Cancel & Go Back
                  </button>
                </>
              )}
            </div>
            
            <style>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        );

      case 'success':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', textAlign: 'center', minHeight: '80%', gap: '20px' }} className="animate-fade-in">
            
            {/* Celebration Ring */}
            <div style={{
              width: '88px',
              height: '88px',
              borderRadius: '50%',
              background: '#e8f5e9',
              border: '2px solid #2ecc71',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '44px',
              boxShadow: '0 8px 24px rgba(46,204,113,0.2)',
              position: 'relative'
            }}>
              🎉
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '24px', fontWeight: '900', color: 'var(--primary)', margin: '0 0 6px 0' }}>
                {language === 'hi' ? 'बधाई हो! 🎉' : 'Congratulations! 🎉'}
              </h2>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-dark)', margin: 0 }}>
                {language === 'hi' ? 'ऑर्डर सफलतापूर्वक स्वीकार किया गया!' : 'Order Placed Successfully!'}
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-gray)', marginTop: '8px' }}>
                Order ID: <span style={{ fontWeight: '700', color: 'var(--text-dark)' }}>#{lastPlacedOrder?.id}</span>
              </p>
            </div>

            {/* Informational Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '320px' }}>
              
              <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border)', textAlign: 'left', display: 'flex', gap: '10px', alignItems: 'center' }}>
                <span style={{ fontSize: '20px' }}>🍳</span>
                <div>
                  <h4 style={{ fontSize: '13px', fontWeight: '800', margin: 0, color: 'var(--text-dark)' }}>
                    {language === 'hi' ? 'रेस्टोरेंट को सूचित कर दिया गया है' : 'Restaurant Notified'}
                  </h4>
                  <p style={{ fontSize: '11px', color: 'var(--text-gray)', margin: '2px 0 0 0' }}>
                    {language === 'hi' ? 'दुकानदार आपका खाना तैयार करना शुरू कर रहे हैं।' : 'The shop partner is preparing your order.'}
                  </p>
                </div>
              </div>

              <div style={{ background: 'var(--bg-card)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border)', textAlign: 'left', display: 'flex', gap: '10px', alignItems: 'center' }}>
                <span style={{ fontSize: '20px' }}>🚴</span>
                <div>
                  <h4 style={{ fontSize: '13px', fontWeight: '800', margin: 0, color: 'var(--text-dark)' }}>
                    {language === 'hi' ? 'डिलिवरी पार्टनर असाइनमेंट' : 'Live Delivery Accepting'}
                  </h4>
                  <p style={{ fontSize: '11px', color: 'var(--text-gray)', margin: '2px 0 0 0' }}>
                    {language === 'hi' ? 'राइडर तुरंत आर्डर स्वीकार करके पहुँचाने निकलेंगे।' : 'Delivery boys have live order acceptance enabled.'}
                  </p>
                </div>
              </div>

              <div style={{ background: 'var(--bg-card)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: '700', color: 'var(--text-dark)' }}>
                <span style={{ color: 'var(--text-gray)' }}>{language === 'hi' ? 'राइडर कोड (OTP):' : 'Rider Code (OTP):'}</span>
                <span style={{ color: '#e65100', fontSize: '15px', fontWeight: '900', letterSpacing: '1px' }}>{lastPlacedOrder?.otp}</span>
              </div>

            </div>

            <button
              onClick={() => {
                setCheckoutStep('none');
                setActiveTab('orders');
              }}
              className="btn-primary"
              style={{ width: '100%', maxWidth: '320px', padding: '14px', borderRadius: '12px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: '800', fontSize: '14px', cursor: 'pointer', marginTop: '10px' }}
            >
              {language === 'hi' ? 'ऑर्डर्स ट्रैक करें' : 'Track My Orders'}
            </button>

          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-light)' }}>
        <div 
          style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(30, 92, 73, 0.1)',
            borderTop: '3px solid var(--primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}
        />
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      className="animate-fade-in"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-light)',
        overflow: 'hidden',
      }}
    >
      {/* Header (merged with dynamic flash strip) */}
      <div
        style={{
          padding: '12px 16px',
          background: flashStripBackground,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px 12px',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 200px', minWidth: 0 }}>
          {/* Secret Tap Handler on dynamic/animated text instead of logo */}
          <span 
            onClick={handleSecretClick}
            className={`animate-fade-in${flashStripAnimationClass}`}
            style={{ 
              fontSize: '13px', 
              fontWeight: '800', 
              color: flashStrip?.text_color || '#fff', 
              cursor: 'pointer', 
              userSelect: 'none',
              display: 'block',
              lineHeight: '1.4',
              minWidth: '80px',
              minHeight: '20px'
            }}
          >
            {flashStrip 
              ? (language === 'hi' ? flashStrip.text_hi : flashStrip.text_en) 
              : ''}
          </span>
        </div>

        {(flashStrip ? (flashStrip.pill_text_en || flashStrip.pill_text_hi) : true) && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            background: flashStrip?.pill_bg_color || 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(8px)',
            padding: '5px 12px',
            borderRadius: '20px',
            border: '1px solid rgba(255,255,255,0.3)',
            flexShrink: 0,
          }}>
            <span style={{ fontSize: '13px' }}>{flashStrip?.pill_icon || '🎁'}</span>
            <span style={{ fontSize: '11px', fontWeight: '700', color: flashStrip?.pill_text_color || 'var(--text-light)', letterSpacing: '0.3px' }}>
              {flashStrip 
                ? (language === 'hi' ? flashStrip.pill_text_hi : flashStrip.pill_text_en)
                : (language === 'hi' ? (appSettings.free_delivery_text_hi || '₹149 से फ्री डिलीवरी') : (appSettings.free_delivery_text_en || 'Free delivery ₹149+'))
              }
            </span>
          </div>
        )}
      </div>

      {/* Main Content Area (Scrollable) */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', minHeight: 0 }}>
        {checkoutStep !== 'none' ? (
          renderCheckoutWizard()
        ) : (
          <>
            {activeTab === 'home' && (
          <>
            {/* Search Bar section */}
            <div style={{ padding: '12px 16px 12px 16px', display: 'flex', gap: '10px', background: flashStripBackground }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
                <Search
                  size={18}
                  color="var(--text-gray)"
                  style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px 12px 40px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    background: '#ffffff',
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#000000',
                    outline: 'none',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                />
              </div>
              <button
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: 'var(--radius-md)',
                  background: '#ffffff',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'var(--shadow-sm)',
                  flexShrink: 0,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <SlidersHorizontal size={20} />
              </button>
            </div>

            {/* Premium Interactive Offer Banner */}
            <div style={{ padding: '12px 16px' }}>
              {promotions.filter(p => p.type === 'banner').length > 0 ? (
                // Render Dynamic Banner from Supabase Promotions Table
                promotions.filter(p => p.type === 'banner').map((banner, index) => (
                  <div 
                    key={banner.id}
                    style={{
                      background: banner.bg_color || 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
                      borderRadius: 'var(--radius-lg)',
                      padding: '18px',
                      color: banner.text_color || 'var(--text-light)',
                      position: 'relative',
                      overflow: 'hidden',
                      boxShadow: 'var(--shadow-md)',
                      marginBottom: index < promotions.filter(p => p.type === 'banner').length - 1 ? '12px' : '0'
                    }}
                  >
                    <div style={{ width: '70%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', background: 'rgba(255, 255, 255, 0.2)', padding: '4px 8px', borderRadius: '20px', width: 'fit-content', fontWeight: '700' }}>
                        <Flame size={12} fill="currentColor" />
                        <span>{banner.discount_percent > 0 ? `${banner.discount_percent}% OFF` : 'SPECIAL OFFER'}</span>
                      </div>
                      <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '18px', fontWeight: '800', lineHeight: '1.2' }}>
                        {banner.title}
                      </h2>
                      {banner.subtitle && (
                        <p style={{ fontSize: '12px', opacity: 0.9 }}>
                          {banner.subtitle}
                        </p>
                      )}
                    </div>
                    
                    <div 
                      style={{
                        position: 'absolute',
                        bottom: '10px',
                        right: '12px',
                        width: '80px',
                        height: '80px',
                        background: 'url("https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=200&q=80")',
                        backgroundSize: 'cover',
                        borderRadius: 'var(--radius-md)',
                        border: '3px solid var(--secondary)',
                        boxShadow: 'var(--shadow-md)',
                        transform: 'rotate(6deg)'
                      }}
                    />
                  </div>
                ))
              ) : (
                // Fallback static banner
                <div 
                  style={{
                    background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '18px',
                    color: 'var(--text-light)',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: 'var(--shadow-md)'
                  }}
                >
                  <div style={{ width: '65%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', background: 'rgba(255, 255, 255, 0.2)', padding: '4px 8px', borderRadius: '20px', width: 'fit-content', fontWeight: '700' }}>
                      <Flame size={12} fill="currentColor" />
                      <span>SUPER SAVER</span>
                    </div>
                    <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '18px', fontWeight: '800', lineHeight: '1.2' }}>
                      {language === 'hi' ? 'मुफ़्त डिलीवरी सभी गाँवों में!' : 'FREE Delivery in All Villages!'}
                    </h2>
                    <p style={{ fontSize: '12px', opacity: 0.9 }}>
                      {language === 'hi' ? '₹149 से ऊपर के सभी ऑर्डर्स पर' : 'On all orders above ₹149'}
                    </p>
                  </div>
                  
                  <div 
                    style={{
                      position: 'absolute',
                      bottom: '10px',
                      right: '12px',
                      width: '100px',
                      height: '100px',
                      background: 'url("https://images.unsplash.com/photo-1571066811602-716837d681de?auto=format&fit=crop&w=200&q=80")',
                      backgroundSize: 'cover',
                      borderRadius: 'var(--radius-md)',
                      border: '3px solid var(--secondary)',
                      boxShadow: 'var(--shadow-md)',
                      transform: 'rotate(6deg)'
                    }}
                  />
                </div>
              )}
            </div>

            {/* Categories Horizontal Scroll */}
            <div style={{ padding: '8px 0 12px 0' }}>
              <h3 style={{ padding: '0 16px 10px 16px', fontSize: '15px', fontWeight: '700', color: 'var(--text-dark)' }}>
                {t.categories}
              </h3>
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  overflowX: 'auto',
                  padding: '0 16px',
                  scrollbarWidth: 'none',
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                <button
                  onClick={() => setSelectedCategory('all')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '30px',
                    background: selectedCategory === 'all' ? 'var(--primary)' : 'var(--bg-card)',
                    color: selectedCategory === 'all' ? 'var(--text-light)' : 'var(--text-dark)',
                    border: '1px solid var(--border)',
                    fontSize: '13px',
                    fontWeight: '600',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <span>🍽️</span>
                  <span>{t.all}</span>
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 16px',
                      borderRadius: '30px',
                      background: selectedCategory === cat.id ? 'var(--primary)' : 'var(--bg-card)',
                      color: selectedCategory === cat.id ? 'var(--text-light)' : 'var(--text-dark)',
                      border: '1px solid var(--border)',
                      fontSize: '13px',
                      fontWeight: '600',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    <span>{cat.icon}</span>
                    <span>{language === 'hi' ? cat.name_hi : cat.name_en}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Product Section */}
            <div style={{ padding: '8px 16px 24px 16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '14px' }}>
                {t.popularTitle}
              </h3>

              {filteredProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-gray)', fontSize: '14px' }}>
                  {t.noItems}
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '12px'
                  }}
                >
                  {filteredProducts.map((p) => {
                    const legacyProduct = {
                      id: p.id,
                      nameEn: p.name_en,
                      nameHi: p.name_hi,
                      price: p.price,
                      image: p.image,
                      category: p.category_id,
                      deliveryTime: '20 min',
                      rating: p.rating || 5.0,
                      shop_id: p.shop_id,
                      tags: p.tags || [],
                      descriptionEn: p.description_en || '',
                      descriptionHi: p.description_hi || '',
                      reviews: p.reviews || []
                    };
                    return <ProductCard key={p.id} product={legacyProduct as any} />;
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'cart' && (
          <div style={{ padding: '20px 16px' }} className="animate-fade-in">
            <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>
              {t.cartTitle}
            </h2>
            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-gray)' }}>
                <ShoppingBag size={48} style={{ margin: '0 auto 16px auto', opacity: 0.5 }} />
                <p>{language === 'hi' ? 'आपकी कार्ट खाली है' : 'Your cart is empty'}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    style={{
                      background: 'var(--bg-card)',
                      borderRadius: 'var(--radius-md)',
                      padding: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <img
                      src={item.product.image}
                      alt=""
                      style={{ width: '56px', height: '56px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ fontSize: '14px', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {language === 'hi' ? item.product.nameHi : item.product.nameEn}
                      </h4>
                      <p style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: '600', marginTop: '2px' }}>
                        ₹{item.product.price}
                      </p>
                    </div>
                    {/* Quantity controls */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <button
                        onClick={() => useAppStore.getState().updateCartQuantity(item.product.id, item.quantity - 1)}
                        style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}
                      >
                        -
                      </button>
                      <span style={{ fontSize: '14px', fontWeight: '700' }}>{item.quantity}</span>
                      <button
                        onClick={() => useAppStore.getState().updateCartQuantity(item.product.id, item.quantity + 1)}
                        style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--primary)', color: 'var(--text-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}

                <div style={{ borderTop: '2px dashed var(--border)', paddingTop: '16px', marginTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700', fontSize: '16px' }}>
                    <span>{language === 'hi' ? 'कुल राशि' : 'Grand Total'}</span>
                    <span style={{ color: 'var(--primary)' }}>₹{cartTotal}</span>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  className="btn-primary"
                  style={{ width: '100%', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: '16px' }}
                >
                  {t.checkout}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div style={{ padding: '20px 16px' }} className="animate-fade-in">
            {showAuthForm && !profile ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <button 
                    onClick={() => setShowAuthForm(false)} 
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dark)' }}
                  >
                    <ArrowLeft size={24} />
                  </button>
                  <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', margin: 0 }}>
                    {isCustomerLogin ? (language === 'hi' ? 'ग्राहक लॉगिन' : 'Customer Login') : (language === 'hi' ? 'नया ग्राहक रजिस्ट्रेशन' : 'Customer Registration')}
                  </h2>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: '24px 20px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                  <form onSubmit={isCustomerLogin ? handleGuestLogin : handleGuestRegister} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {!isCustomerLogin && (
                      <>
                        <input type="text" placeholder={language === 'hi' ? 'पूरा नाम' : 'Full Name'} value={authName} onChange={(e) => setAuthName(e.target.value)} required className="input-field" />
                        <input type="tel" maxLength={10} placeholder={language === 'hi' ? '10-अंकों का मोबाइल नंबर' : '10-digit mobile'} value={authPhone} onChange={(e) => setAuthPhone(e.target.value)} required className="input-field" />
                        <input type="text" placeholder={language === 'hi' ? 'गाँव / पता' : 'Village / Address'} value={authVillage} onChange={(e) => setAuthVillage(e.target.value)} required className="input-field" />
                      </>
                    )}
                    <input type="email" placeholder="Email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required className="input-field" />
                    <input type="password" minLength={6} placeholder="Password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} required className="input-field" />
                    
                    {authError && <div style={{ color: 'red', fontSize: '12px', fontWeight: '700', textAlign: 'center' }}>⚠️ {authError}</div>}
                    
                    <button type="submit" disabled={authLoading} className="btn-primary" style={{ padding: '14px', marginTop: '8px', borderRadius: 'var(--radius-md)' }}>
                      {authLoading ? '...' : (isCustomerLogin ? (language === 'hi' ? 'लॉगिन' : 'Login') : (language === 'hi' ? 'रजिस्टर' : 'Register'))}
                    </button>
                  </form>
                  <button onClick={() => { setIsCustomerLogin(!isCustomerLogin); setAuthError(''); }} style={{ background: 'none', border: 'none', color: 'var(--primary)', display: 'block', margin: '16px auto 0 auto', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                    {isCustomerLogin ? (language === 'hi' ? 'नया खाता बनाएं (Sign Up)' : "Don't have account? Sign Up") : (language === 'hi' ? 'पहले से खाता है? लॉगिन करें' : 'Already have account? Login')}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>
                  {t.profileTitle}
                </h2>

                {/* Profile Header Card */}
                <div 
                  onClick={() => !profile && setShowAuthForm(true)}
                  style={{ 
                    background: 'var(--bg-card)', 
                    padding: '20px', 
                    borderRadius: '16px', 
                    border: '1px solid var(--border)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    gap: '16px', 
                    marginBottom: '20px',
                    cursor: !profile ? 'pointer' : 'default',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyItems: 'center', color: '#fff', fontSize: '24px', fontWeight: 'bold', justifyContent: 'center' }}>
                      {profile ? profile.name[0].toUpperCase() : 'G'}
                    </div>
                    <div>
                      <h3 style={{ fontSize: '18px', fontWeight: '800' }}>{profile ? profile.name : (language === 'hi' ? 'मेहमान (Guest)' : 'Guest User')}</h3>
                      <p style={{ fontSize: '13px', color: 'var(--text-gray)', marginTop: '2px' }}>{profile ? `+91 ${profile.phone}` : (language === 'hi' ? 'ऑर्डर करने के लिए लॉगिन करें' : 'Login to place orders')}</p>
                    </div>
                  </div>
                  {!profile && (
                    <ArrowRight size={20} color="var(--primary)" />
                  )}
                </div>

                {!profile && (
                  <button 
                    onClick={() => setShowAuthForm(true)}
                    className="btn-primary"
                    style={{ 
                      width: '100%', 
                      padding: '14px', 
                      borderRadius: '12px', 
                      fontWeight: '700', 
                      marginBottom: '20px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      gap: '8px' 
                    }}
                  >
                    <User size={18} />
                    {language === 'hi' ? 'लॉगिन / रजिस्ट्रेशन' : 'Login / Register'}
                  </button>
                )}

            {/* Meesho Style Options List */}
            <div style={{ background: 'var(--bg-card)', padding: '0 16px', borderRadius: '16px', border: '1px solid var(--border)' }}>
              
              <button style={profileRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <HelpCircle size={20} color="var(--primary)" />
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>{language === 'hi' ? 'सहायता केंद्र' : 'Help Centre'}</span>
                </div>
                <ArrowRight size={16} color="var(--text-gray)" />
              </button>

              <button style={profileRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Gift size={20} color="#e65100" />
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>{language === 'hi' ? 'रेफर करें और कमाएं' : 'Refer & Earn'}</span>
                </div>
                <ArrowRight size={16} color="var(--text-gray)" />
              </button>

              {/* Become a Supplier */}
              <button onClick={() => onNavigatePartner('shop')} style={profileRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <UserPlus size={20} color="#af52de" />
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>{language === 'hi' ? 'विक्रेता बनें (Become Supplier)' : 'Become a Supplier'}</span>
                </div>
                <ArrowRight size={16} color="var(--text-gray)" />
              </button>

              {/* Become a Delivery Partner */}
              <button onClick={() => onNavigatePartner('delivery')} style={profileRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Bike size={20} color="#1a73e8" />
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>{language === 'hi' ? 'डिलिवरी पार्टनर बनें' : 'Become a Delivery Partner'}</span>
                </div>
                <ArrowRight size={16} color="var(--text-gray)" />
              </button>

              {/* Change Language */}
              <button onClick={() => setScreen('language')} style={profileRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <SlidersHorizontal size={20} color="#34c759" />
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>{language === 'hi' ? 'भाषा बदलें (Change Language)' : 'Change Language'}</span>
                </div>
                <ArrowRight size={16} color="var(--text-gray)" />
              </button>

              {/* Rate Gaonix */}
              <button style={profileRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Star size={20} color="#ff9500" />
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>{language === 'hi' ? 'गाँविक्स को रेट करें' : 'Rate Gaonix'}</span>
                </div>
                <ArrowRight size={16} color="var(--text-gray)" />
              </button>

              {/* Legal & Policies */}
              <button style={profileRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <ShieldCheck size={20} color="#555" />
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>{language === 'hi' ? 'कानूनी और नीतियां' : 'Legal and Policies'}</span>
                </div>
                <ArrowRight size={16} color="var(--text-gray)" />
              </button>

              {/* Logout Button */}
              {profile && (
                <button onClick={onLogout} style={{ ...profileRowStyle, borderBottom: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#ff3b30' }}>
                    <LogOut size={20} />
                    <span style={{ fontSize: '14px', fontWeight: '700' }}>{language === 'hi' ? 'लॉग आउट' : 'Logout'}</span>
                  </div>
                  <ArrowRight size={16} color="#ff3b30" />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    )}

        {activeTab === 'orders' && (
          <div style={{ padding: '20px 16px' }} className="animate-fade-in">
            <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>
              {language === 'hi' ? 'मेरे ऑर्डर्स' : 'My Orders'}
            </h2>
            {!userId ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-gray)' }}>
                <Package size={48} style={{ margin: '0 auto 16px auto', opacity: 0.5 }} />
                <p style={{ marginBottom: '16px' }}>{language === 'hi' ? 'ऑर्डर देखने के लिए कृपया लॉगिन करें' : 'Please login to view orders'}</p>
                <button 
                  onClick={() => {
                    setActiveTab('profile');
                    setShowAuthForm(true);
                  }}
                  className="btn-primary" 
                  style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '13px' }}
                >
                  {language === 'hi' ? 'लॉगिन / रजिस्ट्रेशन' : 'Login / Register'}
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-gray)' }}>
                <Package size={48} style={{ margin: '0 auto 16px auto', opacity: 0.5 }} />
                <p>{language === 'hi' ? 'अभी तक कोई ऑर्डर नहीं' : 'No orders yet'}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {orders.map((order) => {
                  const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
                    placed: { label: language === 'hi' ? 'ऑर्डर लिया ✅' : 'Order Placed ✅', color: '#1b7a2b', bg: '#e6f9ec' },
                    ready: { label: language === 'hi' ? 'तैयार है 🍳' : 'Food Ready 🍳', color: '#b06d00', bg: '#fff6e0' },
                    accepted: { label: language === 'hi' ? 'राइडर आ रहा है 🚴' : 'Rider Assigned 🚴', color: '#0059b3', bg: '#e0f0ff' },
                    picked_up: { label: language === 'hi' ? 'डिलीवरी में 🚴' : 'Out for Delivery 🚴', color: '#0288d1', bg: '#e1f5fe' },
                    delivered: { label: language === 'hi' ? 'डिलीवर हो गया 🎉' : 'Delivered 🎉', color: '#555', bg: '#f0f0f0' },
                    cancelled: { label: language === 'hi' ? 'रद्द किया ❌' : 'Cancelled ❌', color: '#d32f2f', bg: '#ffebee' }
                  };
                  const status = statusConfig[order.status] || statusConfig.placed;
                  const dateStr = new Date(order.created_at).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
                    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                  });

                  return (
                    <div
                      key={order.id}
                      style={{
                        background: 'var(--bg-card)',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid var(--border)',
                        overflow: 'hidden',
                        boxShadow: 'var(--shadow-sm)'
                      }}
                    >
                      <div style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', background: 'var(--bg-light)' }}>
                        <div>
                          <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-dark)' }}>#{order.id}</span>
                          <p style={{ fontSize: '11px', color: 'var(--text-gray)', marginTop: '2px' }}>{dateStr}</p>
                        </div>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: status.color, background: status.bg, padding: '4px 10px', borderRadius: '20px' }}>
                          {status.label}
                        </span>
                      </div>

                      {/* Items */}
                      <div style={{ padding: '10px 14px' }}>
                        {order.items.map((item: any, i: number) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '4px 0' }}>
                            <span>{language === 'hi' ? item.product.nameHi : item.product.nameEn} × {item.quantity}</span>
                            <span style={{ fontWeight: '700' }}>₹{item.product.price * item.quantity}</span>
                          </div>
                        ))}
                      </div>

                      {/* OTP Display Box (if rider assigned) */}
                      {order.status === 'accepted' && (
                        <div style={{ padding: '12px 14px', background: '#ffe0b2', borderTop: '1px dashed #ffb74d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: '#e65100' }}>
                            {language === 'hi' ? 'राइडर को देने के लिए कोड (OTP):' : 'Rider Pickup Code (OTP):'}
                          </span>
                          <span style={{ fontSize: '18px', fontWeight: '900', color: '#e65100', letterSpacing: '2px' }}>
                            {order.otp}
                          </span>
                        </div>
                      )}

                      <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: '700' }}>
                        <span style={{ color: 'var(--text-gray)' }}>{language === 'hi' ? 'कुल राशि' : 'Total'}</span>
                        <span style={{ color: 'var(--primary)' }}>₹{order.total}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {/* ═══ EXPLORE TAB CONTENT ═══ */}
        {activeTab === 'explore' && (
          <div style={{ padding: '16px' }}>
            {!selectedVendor ? (
              <>
                {/* Category Tabs */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', overflowX: 'auto', paddingBottom: '4px' }}>
                  {([
                    { id: 'cafe', label: language === 'hi' ? 'कैफे' : 'Cafe', emoji: '☕' },
                    { id: 'restaurant', label: language === 'hi' ? 'रेस्टोरेंट' : 'Restaurant', emoji: '🍽️' },
                    { id: 'street_food', label: language === 'hi' ? 'स्ट्रीट फूड' : 'Street Food', emoji: '🛒' },
                    { id: 'hotel', label: language === 'hi' ? 'होटल' : 'Hotel', emoji: '🏨' },
                  ] as const).map(cat => (
                    <button key={cat.id} onClick={() => { setExploreCategory(cat.id); fetchLocalVendors(cat.id); }}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '30px', border: 'none', background: exploreCategory === cat.id ? 'var(--primary)' : 'var(--bg-card)', color: exploreCategory === cat.id ? '#fff' : 'var(--text-dark)', fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap', flexShrink: 0, cursor: 'pointer', boxShadow: exploreCategory === cat.id ? '0 4px 12px rgba(30,92,73,0.3)' : 'none', transition: 'all 0.2s' }}>
                      <span>{cat.emoji}</span>{cat.label}
                    </button>
                  ))}
                </div>

                {/* Vendor List */}
                {exploreLoading ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-gray)' }}>Loading…</div>
                ) : localVendors.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-gray)', fontSize: '14px' }}>
                    <div style={{ fontSize: '36px', marginBottom: '12px' }}>🏪</div>
                    {language === 'hi' ? 'इस श्रेणी में अभी कोई vendor उपलब्ध नहीं है' : 'No vendors available in this category yet'}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {localVendors.map(v => (
                      <button key={v.id} onClick={() => { setSelectedVendor(v); fetchVendorProducts(v.id); }}
                        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: 0, cursor: 'pointer', textAlign: 'left', overflow: 'hidden', boxShadow: 'var(--shadow-sm)', display: 'flex', transition: 'transform 0.15s', width: '100%' }}>
                        {v.image_url ? (
                          <img src={v.image_url} alt={v.name_en} style={{ width: '90px', height: '90px', objectFit: 'cover', flexShrink: 0 }} />
                        ) : (
                          <div style={{ width: '90px', height: '90px', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', flexShrink: 0 }}>
                            {exploreCategory === 'cafe' ? '☕' : exploreCategory === 'restaurant' ? '🍽️' : exploreCategory === 'street_food' ? '🛒' : '🏨'}
                          </div>
                        )}
                        <div style={{ padding: '12px 14px', flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '2px' }}>{language === 'hi' ? v.name_hi : v.name_en}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-gray)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <MapPin size={10} /> {v.address}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '11px', fontWeight: '700', color: '#ff9500' }}>★ {v.rating || '4.0'}</span>
                            <span style={{ fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px', background: '#fff3cd', color: '#856404' }}>
                              {language === 'hi' ? 'प्लेटफ़ॉर्म चार्ज लागू' : 'Platform charge applies'}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', paddingRight: '14px' }}>
                          <ArrowRight size={16} color="var(--text-gray)" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Vendor Detail / Product List */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <button onClick={() => { setSelectedVendor(null); setVendorProducts([]); }}
                    style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '10px', padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>
                    <ChevronLeft size={16} />
                  </button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-dark)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{language === 'hi' ? selectedVendor.name_hi : selectedVendor.name_en}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-gray)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={10} /> {selectedVendor.address}
                    </div>
                  </div>
                </div>

                {/* Non-partner notice */}
                <div style={{ background: '#fff3cd', border: '1px solid #ffc107', borderRadius: '10px', padding: '8px 12px', marginBottom: '14px', fontSize: '11px', color: '#856404', fontWeight: '600' }}>
                  ⚠️ {language === 'hi' ? `यह हमारा partner नहीं है। ऑर्डर पर ${selectedVendor.platform_charge_percent}% platform charge लागू होगा।` : `Not a platform partner. ${selectedVendor.platform_charge_percent}% platform charge applies on this order.`}
                </div>

                {/* Product list */}
                {exploreLoading ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-gray)' }}>Loading…</div>
                ) : vendorProducts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-gray)', fontSize: '14px' }}>
                    {language === 'hi' ? 'अभी कोई item उपलब्ध नहीं है' : 'No items available right now'}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
                    {vendorProducts.map(p => (
                      <div key={p.id} style={{ background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                        {p.image ? (
                          <img src={p.image} alt={p.name_en} style={{ width: '100%', height: '100px', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '100%', height: '100px', background: 'linear-gradient(135deg, var(--primary), var(--primary-light))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '36px' }}>🍽️</div>
                        )}
                        <div style={{ padding: '10px' }}>
                          <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '2px' }}>{language === 'hi' ? p.name_hi : p.name_en}</div>
                          {(language === 'hi' ? p.description_hi : p.description_en) && (
                            <div style={{ fontSize: '10px', color: 'var(--text-gray)', marginBottom: '6px', lineHeight: '1.3' }}>{language === 'hi' ? p.description_hi : p.description_en}</div>
                          )}
                          <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--primary)', marginBottom: '8px' }}>₹{p.price}</div>
                          <button
                            onClick={() => {
                              const storeAddToCart = useAppStore.getState().addToCart;
                              storeAddToCart({ id: p.id, nameEn: p.name_en, nameHi: p.name_hi, price: p.price, rating: 4.5, deliveryTime: '30 min', image: p.image || '', descriptionEn: p.description_en || '', descriptionHi: p.description_hi || '', reviews: [], tags: [], category: 'pizza', shop_id: selectedVendor.id, name_en: p.name_en, name_hi: p.name_hi });
                            }}
                            style={{ width: '100%', background: 'var(--primary)', color: '#fff', border: 'none', padding: '7px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                            + {language === 'hi' ? 'कार्ट में जोड़ें' : 'Add to Cart'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
          </>
        )}
      </div>

      {/* Bottom Nav */}
      <div style={{ height: '62px', background: 'var(--bg-card)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-around', alignItems: 'center', boxShadow: '0 -4px 16px rgba(0,0,0,0.08)', flexShrink: 0 }}>
        {[
          { id: 'home' as const, icon: Pizza, label: language === 'hi' ? 'होम' : 'Home' },
          { id: 'orders' as const, icon: ClipboardList, label: language === 'hi' ? 'ऑर्डर्स' : 'Orders' },
          { id: 'cart' as const, icon: ShoppingBag, label: language === 'hi' ? 'कार्ट' : 'Cart' },
          { id: 'profile' as const, icon: User, label: language === 'hi' ? 'प्रोफ़ाइल' : 'Profile' },
          { id: 'explore' as const, icon: Store, label: language === 'hi' ? 'एक्सप्लोर' : 'Explore' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          const isCart = tab.id === 'cart';
          const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'explore' && localVendors.length === 0) fetchLocalVendors('cafe');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: isActive ? 'var(--primary)' : 'var(--text-gray)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                flex: 1
              }}
            >
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={20} />
                {isCart && cartCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-8px',
                      background: 'var(--secondary)',
                      color: 'var(--text-dark)',
                      fontSize: '9px',
                      fontWeight: '800',
                      borderRadius: '50%',
                      minWidth: '15px',
                      height: '15px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 3px',
                      border: '1.5px solid var(--bg-card)',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                  >
                    {cartCount}
                  </span>
                )}
              </div>
              <span style={{ fontSize: '10px', fontWeight: isActive ? '700' : '500' }}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
