import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAppStore } from '../../store/useAppStore';
import { Bike, Navigation, MapPin, CheckCircle, LogOut } from 'lucide-react';

interface DeliveryDashboardProps {
  userId: string;
  onLogout: () => void;
}

interface SwipeToAcceptProps {
  onSwipeComplete: () => void;
  language: string;
}

const SwipeToAccept: React.FC<SwipeToAcceptProps> = ({ onSwipeComplete, language }) => {
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const handleStart = () => {
    setIsDragging(true);
  };

  const handleMove = (clientX: number) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const handleWidth = 46;
    const maxDrag = rect.width - handleWidth - 4;
    let newX = clientX - rect.left - (handleWidth / 2);
    if (newX < 0) newX = 0;
    if (newX > maxDrag) newX = maxDrag;
    setDragX(newX);
  };

  const handleEnd = () => {
    if (!isDragging || !containerRef.current) return;
    setIsDragging(false);
    const rect = containerRef.current.getBoundingClientRect();
    const handleWidth = 46;
    const maxDrag = rect.width - handleWidth - 4;
    
    if (dragX >= maxDrag * 0.85) {
      setDragX(maxDrag);
      onSwipeComplete();
    } else {
      setDragX(0);
    }
  };

  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e: MouseEvent) => handleMove(e.clientX);
      const handleGlobalMouseUp = () => handleEnd();
      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleGlobalMouseMove);
        window.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isDragging, dragX]);

  const label = language === 'hi' ? 'स्वीकार करने के लिए स्वाइप करें >>' : 'Swipe to Accept >>';

  return (
    <div 
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '50px',
        background: '#f2f2f7',
        border: '1px solid var(--border)',
        borderRadius: '25px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        userSelect: 'none',
        boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.06)'
      }}
    >
      <div 
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${dragX + 25}px`,
          background: 'rgba(27, 122, 43, 0.12)',
          borderRadius: '25px 0 0 25px',
          pointerEvents: 'none',
          transition: isDragging ? 'none' : 'width 0.2s ease'
        }}
      />
      <span 
        style={{
          fontSize: '12px',
          fontWeight: '700',
          color: '#8e8e93',
          pointerEvents: 'none',
          zIndex: 1,
          opacity: Math.max(0.2, 1 - (dragX / 150))
        }}
      >
        {label}
      </span>
      <div
        onMouseDown={() => handleStart()}
        onTouchStart={() => handleStart()}
        onTouchMove={(e) => {
          if (e.touches.length > 0) handleMove(e.touches[0].clientX);
        }}
        onTouchEnd={() => handleEnd()}
        style={{
          position: 'absolute',
          left: `${dragX + 2}px`,
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          background: 'var(--primary)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'grab',
          boxShadow: '0 2px 6px rgba(27, 122, 43, 0.35)',
          transition: isDragging ? 'none' : 'left 0.2s ease',
          zIndex: 2,
          touchAction: 'none'
        }}
      >
        <Bike size={18} />
      </div>
    </div>
  );
};

export const DeliveryDashboard: React.FC<DeliveryDashboardProps> = ({ userId, onLogout }) => {
  const language = useAppStore((state) => state.language);
  const [activeTab, setActiveTab] = useState<'available' | 'active'>('available');
  const [availableOrders, setAvailableOrders] = useState<any[]>([]);
  const [activeOrder, setActiveOrder] = useState<any>(null);
  const [riderName, setRiderName] = useState('');
  const [radius, setRadius] = useState<number>(5); // Default 5km radius
  
  // OTP input state
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  useEffect(() => {
    fetchProfile();
    fetchOrders();

    // Subscribe to ready orders changes in realtime
    const subscription = supabase
      .channel('delivery-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [radius]);

  const fetchProfile = async () => {
    const { data } = await supabase.from('profiles').select('name').eq('id', userId).single();
    if (data) setRiderName(data.name);
  };

  const fetchOrders = async () => {
    try {
      // Fetch available orders (status = 'ready')
      const { data: avail } = await supabase
        .from('orders')
        .select('*')
        .eq('status', 'ready');

      // Filter by radius locally (simulate distance constraint)
      if (avail) {
        const filtered = avail.filter((o) => Number(o.distance_km || 0) <= radius);
        setAvailableOrders(filtered);
      }

      // Fetch active order assigned to this driver
      const { data: active } = await supabase
        .from('orders')
        .select('*')
        .eq('delivery_boy_id', userId)
        .in('status', ['accepted', 'picked_up'])
        .maybeSingle();

      setActiveOrder(active || null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAcceptOrder = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          status: 'accepted',
          delivery_boy_id: userId,
          delivery_boy_name: riderName,
          accepted_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) throw error;
      setActiveTab('active');
      fetchOrders();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');

    if (!activeOrder) return;

    if (otpInput.trim() === activeOrder.otp) {
      // Success: mark as picked up / out for delivery
      const { error } = await supabase
        .from('orders')
        .update({ status: 'picked_up' })
        .eq('id', activeOrder.id);

      if (error) {
        setOtpError(error.message);
      } else {
        setOtpInput('');
        fetchOrders();
      }
    } else {
      setOtpError(language === 'hi' ? 'गलत ओटीपी! कृपया ग्राहक से सही कोड पूछें' : 'Invalid OTP! Please check with customer');
    }
  };

  const handleMarkAsDelivered = async () => {
    if (!activeOrder) return;

    const { error } = await supabase
      .from('orders')
      .update({
        status: 'delivered',
        delivered_at: new Date().toISOString()
      })
      .eq('id', activeOrder.id);

    if (error) {
      alert(error.message);
    } else {
      setActiveOrder(null);
      setActiveTab('available');
      fetchOrders();
      alert(language === 'hi' ? 'ऑर्डर सफलतापूर्वक डिलीवर किया गया!' : 'Order delivered successfully!');
    }
  };

  const t = {
    availableTab: language === 'hi' ? 'उपलब्ध ऑर्डर्स' : 'Available Orders',
    activeTab: language === 'hi' ? 'सक्रिय डिलिवरी' : 'Active Delivery',
    radiusLabel: language === 'hi' ? 'दूरी दायरा (किमी)' : 'Search Radius (KM)',
    pickupFrom: language === 'hi' ? 'यहाँ से पिकअप करें:' : 'Pickup From:',
    dropTo: language === 'hi' ? 'यहाँ पहुंचाएं:' : 'Deliver To:',
    otpLabel: language === 'hi' ? 'सत्यापन कोड (OTP डालें)' : 'Verification Code (Enter OTP)',
    verifyBtn: language === 'hi' ? 'पुष्टि करें' : 'Verify & Pickup',
    deliveredBtn: language === 'hi' ? 'डिलीवर कर दिया 🎉' : 'Mark as Delivered 🎉',
    distance: language === 'hi' ? 'दूरी' : 'Distance',
    charge: language === 'hi' ? 'डिलिवरी शुल्क' : 'Earnings',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg-light)', width: '100%' }}>
      {/* Top Header */}
      <div style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)', padding: '16px 20px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: '800' }}>{riderName || 'Rider'}</h2>
          <p style={{ fontSize: '11px', opacity: 0.9 }}>Delivery Partner App</p>
        </div>
        <button onClick={onLogout} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', padding: '8px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
          <LogOut size={14} /> {language === 'hi' ? 'बाहर जाएं' : 'Logout'}
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--bg-card)' }}>
        <button
          onClick={() => setActiveTab('available')}
          style={{
            flex: 1,
            padding: '16px',
            border: 'none',
            background: 'none',
            fontSize: '14px',
            fontWeight: '700',
            color: activeTab === 'available' ? 'var(--primary)' : 'var(--text-gray)',
            borderBottom: activeTab === 'available' ? '3px solid var(--primary)' : 'none',
            cursor: 'pointer'
          }}
        >
          {t.availableTab} ({availableOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('active')}
          style={{
            flex: 1,
            padding: '16px',
            border: 'none',
            background: 'none',
            fontSize: '14px',
            fontWeight: '700',
            color: activeTab === 'active' ? 'var(--primary)' : 'var(--text-gray)',
            borderBottom: activeTab === 'active' ? '3px solid var(--primary)' : 'none',
            cursor: 'pointer'
          }}
        >
          {t.activeTab} {activeOrder ? '🔴' : ''}
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, padding: '16px', overflowY: 'auto' }}>
        {activeTab === 'available' && (
          <div>
            {/* Radius Selector */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '16px' }}>
              <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{t.radiusLabel}</span>
              <select value={radius} onChange={(e) => setRadius(Number(e.target.value))} style={{ border: '1px solid var(--border)', padding: '6px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '700' }}>
                <option value={1}>1 km</option>
                <option value={3}>3 km</option>
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
              </select>
            </div>

            {/* List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {availableOrders.map((ord) => (
                <div key={ord.id} style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '800' }}>#{ord.id}</span>
                      {ord.source_type === 'local_vendor' && (
                        <span style={{ fontSize: '10px', fontWeight: '700', background: '#ffe6e6', color: '#ff3b30', padding: '2px 6px', borderRadius: '4px' }}>
                          ⚠️ {language === 'hi' ? 'नॉन-पार्टनर' : 'Non-Partner'}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--primary)' }}>₹{ord.total}</span>
                      <span style={{ fontSize: '10px', fontWeight: '700', padding: '2px 6px', borderRadius: '4px', background: ord.payment_method === 'online' ? '#e8f5e9' : '#fff3cd', color: ord.payment_method === 'online' ? '#2e7d32' : '#856404' }}>
                        {ord.payment_method === 'online' ? (language === 'hi' ? 'ऑनलाइन (प्रीपेड)' : 'Online (Prepaid)') : (language === 'hi' ? 'कैश ऑन डिलीवरी (Collect)' : 'Cash on Delivery (Collect)')}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-gray)', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}><MapPin size={16} /> <b>{t.pickupFrom}</b> {ord.shop_name} ({ord.pickup_address || ord.shop_address})</div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                      <Navigation size={16} style={{ marginTop: '2px', flexShrink: 0 }} /> 
                      <div>
                        <b>{t.dropTo}</b> {ord.customer_address}
                        <span style={{ marginLeft: '8px', fontSize: '10px', fontWeight: '800', padding: '2px 6px', borderRadius: '4px', background: ord.address_type === 'gps' ? '#e0f0ff' : '#f0f0f5', color: ord.address_type === 'gps' ? '#0059b3' : '#666' }}>
                          {ord.address_type === 'gps' ? '📍 GPS Location' : '✏️ Manual'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: '13px' }}>
                        <span>{t.distance}: <b>{ord.distance_km} km</b></span>
                      </div>
                      <div style={{ fontSize: '13px', color: '#137333', fontWeight: '700' }}>
                        <span>{t.charge}: <b>₹{ord.delivery_charge || '30'}</b></span>
                      </div>
                    </div>

                    <SwipeToAccept 
                      language={language}
                      onSwipeComplete={() => handleAcceptOrder(ord.id)}
                    />
                  </div>
                </div>
              ))}

              {availableOrders.length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-gray)' }}>
                  {language === 'hi' ? 'कोई ऑर्डर उपलब्ध नहीं है' : 'No available orders nearby'}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'active' && (
          <div>
            {activeOrder ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '16px', fontWeight: '800' }}>#{activeOrder.id}</span>
                      {activeOrder.source_type === 'local_vendor' && (
                        <span style={{ fontSize: '10px', fontWeight: '700', background: '#ffe6e6', color: '#ff3b30', padding: '2px 6px', borderRadius: '4px' }}>
                          ⚠️ {language === 'hi' ? 'नॉन-पार्टनर' : 'Non-Partner'}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '13px', fontWeight: '700', padding: '4px 10px', borderRadius: '20px', background: '#ffebee', color: '#c62828', textTransform: 'uppercase' }}>
                      {activeOrder.status}
                    </span>
                  </div>

                  {/* Pickup & Drop addresses */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', gap: '8px', fontSize: '13px' }}>
                      <MapPin size={18} color="#e65100" />
                      <div>
                        <div style={{ fontWeight: '700' }}>{t.pickupFrom}</div>
                        <div>{activeOrder.shop_name}</div>
                        <div style={{ color: 'var(--text-gray)', fontSize: '12px' }}>{activeOrder.pickup_address || activeOrder.shop_address}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', fontSize: '13px' }}>
                      <Navigation size={18} color="#1565c0" />
                      <div>
                        <div style={{ fontWeight: '700' }}>{t.dropTo}</div>
                        <div>{activeOrder.customer_name}</div>
                        <div>
                          {activeOrder.customer_address}
                          <span style={{ marginLeft: '8px', fontSize: '10px', fontWeight: '800', padding: '2px 6px', borderRadius: '4px', background: activeOrder.address_type === 'gps' ? '#e0f0ff' : '#f0f0f5', color: activeOrder.address_type === 'gps' ? '#0059b3' : '#666' }}>
                            {activeOrder.address_type === 'gps' ? '📍 GPS Location' : '✏️ Manual'}
                          </span>
                        </div>
                        <div style={{ color: 'var(--primary)', fontWeight: '600', marginTop: '2px' }}>Ph: {activeOrder.customer_phone}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', fontSize: '13px', background: activeOrder.payment_method === 'online' ? '#e8f5e9' : '#fff3cd', padding: '8px 12px', borderRadius: '8px', border: `1px solid ${activeOrder.payment_method === 'online' ? '#a5d6a7' : '#ffeeba'}`, marginTop: '4px' }}>
                      <span style={{ fontSize: '16px' }}>{activeOrder.payment_method === 'online' ? '💳' : '💵'}</span>
                      <div>
                        <div style={{ fontWeight: '700', color: activeOrder.payment_method === 'online' ? '#2e7d32' : '#856404' }}>
                          {activeOrder.payment_method === 'online' ? (language === 'hi' ? 'ऑनलाइन भुगतान (प्रीपेड)' : 'Prepaid Online Payment') : (language === 'hi' ? 'कैश ऑन डिलीवरी (COD)' : 'Cash on Delivery (COD)')}
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: '800', color: activeOrder.payment_method === 'online' ? '#1b5e20' : '#b71c1c', marginTop: '2px' }}>
                          {activeOrder.payment_method === 'online' ? (language === 'hi' ? 'ग्राहक से पैसे न लें' : 'DO NOT COLLECT CASH') : (language === 'hi' ? `ग्राहक से ₹${activeOrder.total} नगद लें` : `COLLECT CASH FROM CUSTOMER: ₹${activeOrder.total}`)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Items Summary */}
                  <div style={{ background: 'var(--bg-light)', padding: '10px 14px', borderRadius: '12px', marginBottom: '20px' }}>
                    {activeOrder.items.map((item: any, i: number) => (
                      <div key={i} style={{ fontSize: '13px', fontWeight: '600' }}>
                        • {language === 'hi' ? (item.product.nameHi || item.product.name_hi) : (item.product.nameEn || item.product.name_en)} x {item.quantity}
                      </div>
                    ))}
                  </div>

                  {/* OTP Verification form (Only if accepted) */}
                  {activeOrder.status === 'accepted' && (
                    <div style={{ borderTop: '1px dashed var(--border)', paddingTop: '16px' }}>
                      <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-dark)' }}>{t.otpLabel}</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <input
                            type="text"
                            required
                            maxLength={4}
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value)}
                            placeholder="e.g. 1234"
                            style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '16px', fontWeight: '800', textAlign: 'center' }}
                          />
                          <button type="submit" className="btn-primary" style={{ padding: '0 20px', borderRadius: '8px' }}>
                            {t.verifyBtn}
                          </button>
                        </div>
                        {otpError && (
                          <div style={{ color: 'red', fontSize: '12px', fontWeight: '600', textAlign: 'center' }}>
                            ⚠️ {otpError}
                          </div>
                        )}
                      </form>
                    </div>
                  )}

                  {/* Complete Delivery Action */}
                  {activeOrder.status === 'picked_up' && (
                    <button onClick={handleMarkAsDelivered} className="btn-primary" style={{ width: '100%', padding: '16px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      <CheckCircle size={18} />
                      {t.deliveredBtn}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-gray)' }}>
                {language === 'hi' ? 'कोई सक्रिय डिलिवरी नहीं है' : 'No active delivery assigned'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
