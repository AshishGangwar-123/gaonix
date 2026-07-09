import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAppStore } from '../../store/useAppStore';
import { ClipboardList, Trash2, LogOut, Coffee } from 'lucide-react';

interface ShopDashboardProps {
  userId: string;
  onLogout: () => void;
}

export const ShopDashboard: React.FC<ShopDashboardProps> = ({ userId, onLogout }) => {
  const language = useAppStore((state) => state.language);
  const [activeTab, setActiveTab] = useState<'orders' | 'products'>('orders');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [shopName, setShopName] = useState('');
  const [newOrderAlert, setNewOrderAlert] = useState<string | null>(null);

  // Product Form State
  const [prodNameEn, setProdNameEn] = useState('');
  const [prodNameHi, setProdNameHi] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCatId, setProdCatId] = useState('');
  const [prodDescEn, setProdDescEn] = useState('');
  const [prodDescHi, setProdDescHi] = useState('');
  const [prodImage, setProdImage] = useState('');

  useEffect(() => {
    fetchProfile();
    fetchCategories();
    fetchProducts();
    fetchOrders();

    // Subscribe to new orders realtime
    const ordersSubscription = supabase
      .channel('live-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `shop_id=eq.${userId}` },
        (payload) => {
          console.log('Realtime Order Change:', payload);
          if (payload.eventType === 'INSERT') {
            try {
              new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-120.wav').play().catch((e) => console.log("Audio play failed:", e));
            } catch (e) {
              console.log("Audio failed to load:", e);
            }
            setNewOrderAlert(payload.new.id);
          }
          fetchOrders(); // Refresh orders list
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ordersSubscription);
    };
  }, []);

  const fetchProfile = async () => {
    const { data } = await supabase.from('profiles').select('name').eq('id', userId).single();
    if (data) setShopName(data.name);
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('*').eq('is_active', true);
    if (data) {
      setCategories(data);
      if (data.length > 0) setProdCatId(data[0].id);
    }
  };

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('*, categories(name_en, name_hi)').eq('shop_id', userId);
    if (data) setProducts(data);
  };

  const fetchOrders = async () => {
    const { data } = await supabase.from('orders').select('*').eq('shop_id', userId).order('created_at', { ascending: false });
    if (data) setOrders(data);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodNameEn.trim() || !prodNameHi.trim() || !prodPrice || !prodCatId) return;

    try {
      const { error } = await supabase.from('products').insert([
        {
          name_en: prodNameEn.trim(),
          name_hi: prodNameHi.trim(),
          price: Number(prodPrice),
          category_id: prodCatId,
          description_en: prodDescEn.trim(),
          description_hi: prodDescHi.trim(),
          image: prodImage.trim() || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80',
          shop_id: userId,
        }
      ]);

      if (error) throw error;
      setProdNameEn('');
      setProdNameHi('');
      setProdPrice('');
      setProdDescEn('');
      setProdDescHi('');
      setProdImage('');
      fetchProducts();
      alert(language === 'hi' ? 'उत्पाद सफलतापूर्वक जोड़ा गया!' : 'Product added successfully!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm(language === 'hi' ? 'क्या आप इस उत्पाद को हटाना चाहते हैं?' : 'Are you sure?')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) alert(error.message);
    else fetchProducts();
  };

  const handleMarkAsReady = async (orderId: string) => {
    const { error } = await supabase.from('orders').update({ status: 'ready' }).eq('id', orderId);
    if (error) alert(error.message);
    else fetchOrders();
  };

  const t = {
    ordersTab: language === 'hi' ? 'ऑर्डर्स' : 'Orders',
    productsTab: language === 'hi' ? 'उत्पाद' : 'Products',
    addNewProduct: language === 'hi' ? 'नया उत्पाद जोड़ें' : 'Add New Product',
    activeOrders: language === 'hi' ? 'सक्रिय ऑर्डर्स' : 'Active Orders',
    readyBtn: language === 'hi' ? 'तैयार है 🍳' : 'Food Ready 🍳',
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: isMobile ? 'column' : 'row', 
      minHeight: '100vh', 
      background: '#f5f5f5', 
      width: '100%',
      paddingBottom: isMobile ? '60px' : 0
    }}>
      {/* Mobile Top Bar */}
      {isMobile && (
        <div style={{
          background: '#1c1c1e',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid #2c2c2e'
        }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--primary)', margin: 0 }}>{shopName || 'Shop Partner'}</h2>
            <span style={{ fontSize: '10px', color: '#8e8e93' }}>Restaurant Panel</span>
          </div>
          <button
            onClick={onLogout}
            style={{
              background: '#ff3b30',
              color: '#fff',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <LogOut size={14} />
            {language === 'hi' ? 'लॉगआउट' : 'Logout'}
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      {!isMobile && (
        <div style={{ width: '220px', background: '#1c1c1e', color: '#fff', display: 'flex', flexDirection: 'column', padding: '20px 0' }}>
          <div style={{ padding: '0 20px 20px 20px', borderBottom: '1px solid #2c2c2e', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--primary)' }}>{shopName || 'Shop Partner'}</h2>
            <p style={{ fontSize: '11px', color: '#8e8e93', marginTop: '2px' }}>Restaurant Panel</p>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', padding: '0 10px' }}>
            <button
              onClick={() => setActiveTab('orders')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'orders' ? 'rgba(255,255,255,0.1)' : 'none',
                color: activeTab === 'orders' ? 'var(--primary)' : '#c7c7cc',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                textAlign: 'left',
              }}
            >
              <ClipboardList size={18} />
              {t.ordersTab}
            </button>

            <button
              onClick={() => setActiveTab('products')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'products' ? 'rgba(255,255,255,0.1)' : 'none',
                color: activeTab === 'products' ? 'var(--primary)' : '#c7c7cc',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                textAlign: 'left',
              }}
            >
              <Coffee size={18} />
              {t.productsTab}
            </button>
          </div>

          <button
            onClick={onLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              margin: '0 10px',
              borderRadius: '8px',
              border: 'none',
              background: '#ff3b30',
              color: '#fff',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
            }}
          >
            <LogOut size={18} />
            {language === 'hi' ? 'लॉगआउट' : 'Logout'}
          </button>
        </div>
      )}

      {/* Content View */}
      <div style={{ flex: 1, padding: isMobile ? '16px' : '30px', overflowY: 'auto' }}>
        {newOrderAlert && (
          <div style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, #115e20 100%)',
            color: '#fff',
            padding: '16px 20px',
            borderRadius: '16px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 8px 24px rgba(27,122,43,0.25)'
          }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>
                {language === 'hi' ? '🎉 नया ऑर्डर प्राप्त हुआ!' : '🎉 New Order Received!'}
              </h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', opacity: 0.9 }}>
                Order ID: #{newOrderAlert}
              </p>
            </div>
            <button
              onClick={() => setNewOrderAlert(null)}
              style={{
                background: '#fff',
                color: 'var(--primary)',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontWeight: '700',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              {language === 'hi' ? 'देखा' : 'Dismiss'}
            </button>
          </div>
        )}

        {activeTab === 'orders' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '20px' }}>{t.activeOrders}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {orders.filter(o => o.status === 'placed' || o.status === 'preparing' || o.status === 'ready').map((ord) => (
                <div key={ord.id} style={{ background: '#fff', padding: '20px', borderRadius: '16px', border: '1px solid #e5e5ea', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: '800' }}>#{ord.id}</h3>
                    <p style={{ fontSize: '13px', color: '#8e8e93', marginTop: '4px' }}>Customer: {ord.customer_name} ({ord.customer_phone})</p>
                    <p style={{ fontSize: '13px', color: '#8e8e93' }}>Address: {ord.customer_address}</p>
                    
                    <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '700',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        background: ord.payment_method === 'online' ? '#e8f5e9' : '#fff3cd',
                        color: ord.payment_method === 'online' ? '#2e7d32' : '#856404',
                        border: `1px solid ${ord.payment_method === 'online' ? '#a5d6a7' : '#ffeeba'}`
                      }}>
                        {ord.payment_method === 'online' ? '💳 Prepaid (Online)' : '💵 Cash on Delivery'}
                      </span>
                      {ord.payment_method === 'cod' && (
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#c62828', background: '#ffebee', padding: '2px 8px', borderRadius: '12px' }}>
                          Includes ₹11 Surcharge
                        </span>
                      )}
                    </div>

                    {/* Ordered Items list */}
                    <div style={{ marginTop: '10px', background: '#f2f2f7', padding: '8px 12px', borderRadius: '8px' }}>
                      {ord.items.map((item: any, i: number) => (
                        <div key={i} style={{ fontSize: '13px', fontWeight: '600' }}>
                          • {language === 'hi' ? item.product.nameHi : item.product.nameEn} x {item.quantity}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    {ord.status === 'placed' && (
                      <button onClick={() => handleMarkAsReady(ord.id)} className="btn-primary" style={{ padding: '12px 20px' }}>
                        {t.readyBtn}
                      </button>
                    )}
                    {ord.status === 'ready' && (
                      <span style={{ fontSize: '13px', fontWeight: '700', color: '#137333', background: '#e6f4ea', padding: '8px 14px', borderRadius: '20px' }}>
                        {language === 'hi' ? 'तैयार है (डिलिवरी पार्टनर का इंतजार)' : 'Ready (Waiting for Rider)'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {orders.filter(o => o.status === 'placed' || o.status === 'preparing' || o.status === 'ready').length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px', color: '#8e8e93' }}>
                  {language === 'hi' ? 'कोई नया ऑर्डर नहीं' : 'No active orders'}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '20px' }}>{t.productsTab}</h2>

            {/* Add product form */}
            <div style={{ background: '#fff', padding: '20px', borderRadius: '16px', border: '1px solid #e5e5ea', marginBottom: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>{t.addNewProduct}</h3>
              <form onSubmit={handleAddProduct} style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#8e8e93', fontWeight: '600' }}>Product Name (English)</label>
                  <input type="text" value={prodNameEn} onChange={(e) => setProdNameEn(e.target.value)} required className="input-field" style={{ marginTop: '4px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#8e8e93', fontWeight: '600' }}>Product Name (Hindi)</label>
                  <input type="text" value={prodNameHi} onChange={(e) => setProdNameHi(e.target.value)} required className="input-field" style={{ marginTop: '4px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#8e8e93', fontWeight: '600' }}>Price (₹)</label>
                  <input type="number" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} required className="input-field" style={{ marginTop: '4px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#8e8e93', fontWeight: '600' }}>Category</label>
                  <select value={prodCatId} onChange={(e) => setProdCatId(e.target.value)} className="input-field" style={{ marginTop: '4px' }}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{language === 'hi' ? c.name_hi : c.name_en}</option>
                    ))}
                  </select>
                </div>
                <div style={{ gridColumn: isMobile ? 'span 1' : 'span 2' }}>
                  <label style={{ fontSize: '11px', color: '#8e8e93', fontWeight: '600' }}>Description (English)</label>
                  <textarea value={prodDescEn} onChange={(e) => setProdDescEn(e.target.value)} className="input-field" style={{ marginTop: '4px', height: '60px' }} />
                </div>
                <div style={{ gridColumn: isMobile ? 'span 1' : 'span 2' }}>
                  <label style={{ fontSize: '11px', color: '#8e8e93', fontWeight: '600' }}>Description (Hindi)</label>
                  <textarea value={prodDescHi} onChange={(e) => setProdDescHi(e.target.value)} className="input-field" style={{ marginTop: '4px', height: '60px' }} />
                </div>
                <div style={{ gridColumn: isMobile ? 'span 1' : 'span 2' }}>
                  <label style={{ fontSize: '11px', color: '#8e8e93', fontWeight: '600' }}>Image URL (Optional)</label>
                  <input type="text" value={prodImage} onChange={(e) => setProdImage(e.target.value)} className="input-field" style={{ marginTop: '4px' }} />
                </div>
                <button type="submit" className="btn-primary" style={{ gridColumn: isMobile ? 'span 1' : 'span 2', padding: '14px' }}>
                  {t.addNewProduct}
                </button>
              </form>
            </div>

            {/* Products list table */}
            <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f2f2f7', borderBottom: '1px solid #e5e5ea' }}>
                    <th style={{ padding: '12px 20px', fontSize: '12px', color: '#8e8e93' }}>Product</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', color: '#8e8e93' }}>Category</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', color: '#8e8e93' }}>Price</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', color: '#8e8e93', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((prod) => (
                    <tr key={prod.id} style={{ borderBottom: '1px solid #e5e5ea' }}>
                      <td style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img src={prod.image} alt="" style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} />
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '14px' }}>{language === 'hi' ? prod.name_hi : prod.name_en}</div>
                          <div style={{ fontSize: '11px', color: '#8e8e93' }}>{language === 'hi' ? prod.description_hi : prod.description_en}</div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '14px' }}>{language === 'hi' ? prod.categories?.name_hi : prod.categories?.name_en}</td>
                      <td style={{ padding: '14px 20px', fontSize: '14px', fontWeight: '700', color: 'var(--primary)' }}>₹{prod.price}</td>
                      <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                        <button onClick={() => handleDeleteProduct(prod.id)} style={{ background: 'none', border: 'none', color: '#ff3b30', cursor: 'pointer' }}>
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {isMobile && (
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: '60px',
          background: '#1c1c1e',
          borderTop: '1px solid #2c2c2e',
          display: 'flex',
          zIndex: 1000
        }}>
          <button
            onClick={() => setActiveTab('orders')}
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              color: activeTab === 'orders' ? 'var(--primary)' : '#c7c7cc',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              cursor: 'pointer'
            }}
          >
            <ClipboardList size={20} />
            <span style={{ fontSize: '11px', fontWeight: '700' }}>{t.ordersTab}</span>
          </button>
          <button
            onClick={() => setActiveTab('products')}
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              color: activeTab === 'products' ? 'var(--primary)' : '#c7c7cc',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              cursor: 'pointer'
            }}
          >
            <Coffee size={20} />
            <span style={{ fontSize: '11px', fontWeight: '700' }}>{t.productsTab}</span>
          </button>
        </div>
      )}
    </div>
  );
};
