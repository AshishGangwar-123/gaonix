import React, { useState } from 'react';
import { X, User, MapPin, Phone } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export const AuthModal: React.FC = () => {
  const isAuthModalOpen = useAppStore((state) => state.isAuthModalOpen);
  const setAuthModalOpen = useAppStore((state) => state.setAuthModalOpen);
  const login = useAppStore((state) => state.login);
  const language = useAppStore((state) => state.language);

  const [name, setName] = useState('');
  const [village, setVillage] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  if (!isAuthModalOpen) return null;

  // Translations
  const t = {
    title: language === 'hi' ? 'साइन इन / नया खाता बनाएँ' : 'Sign In / Register',
    subtitle: language === 'hi' ? 'ऑर्डर करने के लिए कृपया अपनी जानकारी भरें' : 'Please fill in details to place your order',
    nameLabel: language === 'hi' ? 'आपका नाम (Full Name)' : 'Full Name',
    namePlaceholder: language === 'hi' ? 'जैसे: रामू चौधरी' : 'e.g. Ramu Chaudhary',
    villageLabel: language === 'hi' ? 'गाँव / पता (Village / Address)' : 'Village / Address',
    villagePlaceholder: language === 'hi' ? 'जैसे: रामपुर खुर्द' : 'e.g. Rampur Khurd',
    phoneLabel: language === 'hi' ? 'मोबाइल नंबर (Phone Number)' : 'Phone Number',
    phonePlaceholder: language === 'hi' ? '10 अंकों का नंबर' : '10-digit mobile number',
    submit: language === 'hi' ? 'रजिस्टर करें और जारी रखें' : 'Register & Continue',
    validationError: language === 'hi' ? 'कृपया सभी फ़ील्ड सही से भरें' : 'Please fill all fields correctly',
    phoneError: language === 'hi' ? 'कृपया सही 10 अंकों का मोबाइल नंबर डालें' : 'Please enter a valid 10-digit phone number',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !village.trim() || !phone.trim()) {
      setError(t.validationError);
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError(t.phoneError);
      return;
    }

    login({
      name: name.trim(),
      village: village.trim(),
      phone: cleanPhone,
    });
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
        zIndex: 200,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
      onClick={() => setAuthModalOpen(false)}
    >
      {/* Sliding Auth Sheet */}
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-light)',
          borderTopLeftRadius: 'var(--radius-xl)',
          borderTopRightRadius: 'var(--radius-xl)',
          maxHeight: '90%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 -10px 30px rgba(0,0,0,0.15)',
        }}
      >
        {/* Pull indicator */}
        <div style={{ width: '40px', height: '5px', background: 'var(--border)', borderRadius: '10px', margin: '12px auto' }} />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px 10px 20px' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', fontWeight: '800', color: 'var(--text-dark)' }}>
              {t.title}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-gray)', marginTop: '2px' }}>
              {t.subtitle}
            </p>
          </div>
          <button
            onClick={() => setAuthModalOpen(false)}
            style={{
              background: 'var(--border)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-dark)',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Name Field */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={14} color="var(--primary)" />
              <span>{t.nameLabel}</span>
            </label>
            <input
              type="text"
              className="input-field"
              placeholder={t.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Village Field */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={14} color="var(--primary)" />
              <span>{t.villageLabel}</span>
            </label>
            <input
              type="text"
              className="input-field"
              placeholder={t.villagePlaceholder}
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              required
            />
          </div>

          {/* Phone Field */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Phone size={14} color="var(--primary)" />
              <span>{t.phoneLabel}</span>
            </label>
            <input
              type="tel"
              className="input-field"
              placeholder={t.phonePlaceholder}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={10}
              required
            />
          </div>

          {/* Error Message */}
          {error && (
            <div style={{ color: 'red', fontSize: '13px', fontWeight: '600', textAlign: 'center' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-primary"
            style={{
              width: '100%',
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              fontSize: '16px',
              marginTop: '10px',
            }}
          >
            {t.submit}
          </button>
        </form>
      </div>
    </div>
  );
};
