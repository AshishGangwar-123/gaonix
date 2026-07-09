import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { ShoppingBag, Store, Bike, ShieldAlert } from 'lucide-react';

interface RoleSelectPageProps {
  onRoleSelect: (role: 'customer' | 'shop' | 'delivery' | 'admin') => void;
}

export const RoleSelectPage: React.FC<RoleSelectPageProps> = ({ onRoleSelect }) => {
  const language = useAppStore((state) => state.language);

  const t = {
    title: language === 'hi' ? 'अपनी भूमिका चुनें' : 'Choose Your Role',
    subtitle: language === 'hi' ? 'ऐप का उपयोग किस लिए करना चाहते हैं?' : 'How would you like to use the app?',
    customerTitle: language === 'hi' ? 'ग्राहक (ऑर्डर करें)' : 'Customer (Order Food)',
    customerDesc: language === 'hi' ? 'स्वादिष्ट खाना अपने घर मंगाएं' : 'Order delicious meals to your doorstep',
    shopTitle: language === 'hi' ? 'रेस्टोरेंट पार्टनर' : 'Restaurant Partner',
    shopDesc: language === 'hi' ? 'अपने उत्पाद बेचें और ऑर्डर मैनेज करें' : 'Sell your items and manage orders',
    deliveryTitle: language === 'hi' ? 'डिलिवरी पार्टनर' : 'Delivery Partner',
    deliveryDesc: language === 'hi' ? 'ऑर्डर डिलीवर करके पैसे कमाएं' : 'Deliver orders and earn money',
    adminTitle: language === 'hi' ? 'सुपर एडमिन' : 'Super Admin',
    adminDesc: language === 'hi' ? 'पूरे सिस्टम को मैनेज करें' : 'Manage system configuration',
  };

  const cardStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    borderRadius: '16px',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: 'var(--shadow-sm)',
    width: '100%',
    textAlign: 'left' as const,
    outline: 'none',
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '30px 20px',
        minHeight: '100vh',
        background: 'var(--bg-light)',
        width: '100%',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: '32px', maxWidth: '400px' }}>
        <h1 style={{ fontFamily: 'var(--font-title)', fontSize: '26px', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '8px' }}>
          {t.title}
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-gray)' }}>{t.subtitle}</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '360px' }}>
        {/* Customer Card */}
        <button
          onClick={() => onRoleSelect('customer')}
          style={cardStyle}
          className="role-card-btn"
        >
          <div style={{ padding: '12px', borderRadius: '12px', background: '#e6f4ea', color: '#137333' }}>
            <ShoppingBag size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-dark)' }}>{t.customerTitle}</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-gray)', marginTop: '2px' }}>{t.customerDesc}</p>
          </div>
        </button>

        {/* Shop Partner Card */}
        <button
          onClick={() => onRoleSelect('shop')}
          style={cardStyle}
          className="role-card-btn"
        >
          <div style={{ padding: '12px', borderRadius: '12px', background: '#feefe3', color: '#b06000' }}>
            <Store size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-dark)' }}>{t.shopTitle}</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-gray)', marginTop: '2px' }}>{t.shopDesc}</p>
          </div>
        </button>

        {/* Delivery Partner Card */}
        <button
          onClick={() => onRoleSelect('delivery')}
          style={cardStyle}
          className="role-card-btn"
        >
          <div style={{ padding: '12px', borderRadius: '12px', background: '#e8f0fe', color: '#1a73e8' }}>
            <Bike size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-dark)' }}>{t.deliveryTitle}</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-gray)', marginTop: '2px' }}>{t.deliveryDesc}</p>
          </div>
        </button>

        {/* Admin Card */}
        <button
          onClick={() => onRoleSelect('admin')}
          style={cardStyle}
          className="role-card-btn"
        >
          <div style={{ padding: '12px', borderRadius: '12px', background: '#fce8e6', color: '#c5221f' }}>
            <ShieldAlert size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-dark)' }}>{t.adminTitle}</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-gray)', marginTop: '2px' }}>{t.adminDesc}</p>
          </div>
        </button>
      </div>
    </div>
  );
};
