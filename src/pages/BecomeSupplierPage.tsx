import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase/config';
import { useAppStore } from '../store/useAppStore';
import { ArrowLeft, User, Phone, Mail, Lock, Building, MapPin, CreditCard, Sparkles, CheckCircle, Store, Eye } from 'lucide-react';

interface BecomeSupplierPageProps {
  userId?: string;
  onBack: () => void;
  onLoginSuccess: (sessionUser: any) => void;
}

export const BecomeSupplierPage: React.FC<BecomeSupplierPageProps> = ({ userId, onBack, onLoginSuccess }) => {
  const language = useAppStore((state) => state.language);
  const [isLoginView, setIsLoginView] = useState(false);
  const [activeUserId, setActiveUserId] = useState<string | null>(userId || null);
  const [step, setStep] = useState(userId ? 2 : 1);
  const [infoMsg, setInfoMsg] = useState('');

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [shopName, setShopName] = useState('');
  const [category, setCategory] = useState('Restaurant');
  const [village, setVillage] = useState('');
  const [address, setAddress] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bannerGradient, setBannerGradient] = useState('linear-gradient(135deg, #FF9A8B 0%, #FF6A88 55%, #FF99AC 100%)');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (activeUserId) {
      supabase.from('profiles').select('*').eq('id', activeUserId).single().then(({ data }) => {
        if (data) {
          setOwnerName(data.name || '');
          setPhone(data.phone || '');
          setVillage(data.village || '');
          if (data.role === 'customer') {
            setInfoMsg(language === 'hi' 
              ? 'आप ग्राहक के रूप में लॉग इन हैं। विक्रेता बनने के लिए कृपया अपनी दुकान का विवरण भरें।' 
              : 'You are logged in as a customer. Please fill in shop details to upgrade to a supplier account.');
            setStep(2);
          }
        }
      });
    }
  }, [activeUserId]);

  // Translations
  const t = {
    back: language === 'hi' ? 'वापस' : 'Back',
    headerTitle: language === 'hi' ? 'Gaonix विक्रेता ऑनबोर्डिंग' : 'Gaonix Seller Onboarding',
    headerSubtitle: language === 'hi' ? 'अपनी दुकान को गाँव-गाँव तक पहुँचाएँ' : 'Take your business to every village',
    loginLink: language === 'hi' ? 'पहले से विक्रेता हैं? लॉगिन करें' : 'Already a seller? Login',
    signupLink: language === 'hi' ? 'नया विक्रेता पंजीकरण (Sign Up)' : 'Register as a new seller',
    loginTitle: language === 'hi' ? 'विक्रेता लॉगिन' : 'Seller Login',
    next: language === 'hi' ? 'आगे बढ़ें' : 'Next Step',
    prev: language === 'hi' ? 'पीछे जाएँ' : 'Previous',
    submit: language === 'hi' ? 'दुकान रजिस्टर करें' : 'Register Shop',
    step1: language === 'hi' ? 'खाता सेटअप' : 'Account Setup',
    step2: language === 'hi' ? 'दुकान का विवरण' : 'Shop Details',
    step3: language === 'hi' ? 'भुगतान और सत्यापन' : 'Payout & Verification',
    livePreview: language === 'hi' ? 'लाइव प्रीव्यू (ऐप में ऐसा दिखेगा)' : 'Live Preview (How it looks in App)',
  };

  const gradients = [
    { name: 'Sunset Warmth', value: 'linear-gradient(135deg, #FF9A8B 0%, #FF6A88 55%, #FF99AC 100%)' },
    { name: 'Fresh Mint', value: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)' },
    { name: 'Royal Purple', value: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)' },
    { name: 'Golden Spice', value: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
    { name: 'Ocean Wave', value: 'linear-gradient(135deg, #2af598 0%, #009efd 100%)' },
  ];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    if (activeUserId) {
      if (!ownerName.trim() || !phone.trim() || !shopName.trim() || !village.trim() || !upiId.trim()) {
        setErrorMsg(language === 'hi' ? 'कृपया सभी आवश्यक फ़ील्ड भरें' : 'Please fill all required fields');
        setLoading(false);
        return;
      }
      await handleUpgrade(activeUserId);
      return;
    }

    if (!email.trim() || !password.trim() || !ownerName.trim() || !phone.trim() || !shopName.trim() || !village.trim() || !upiId.trim()) {
      setErrorMsg(language === 'hi' ? 'कृपया सभी आवश्यक फ़ील्ड भरें' : 'Please fill all required fields');
      setLoading(false);
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMsg(language === 'hi' ? '10 अंकों का सही मोबाइल नंबर डालें' : 'Please enter valid 10-digit phone number');
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: `${shopName.trim()} (${ownerName.trim()})`,
            phone: cleanPhone,
            role: 'shop',
            village: village.trim(),
            address_detail: address.trim(),
            upi_id: upiId.trim(),
            banner_style: bannerGradient,
            category: category,
            owner_name: ownerName.trim(),
            shop_name: shopName.trim()
          },
        },
      });

      if (error) {
        // If email is already registered, try to log them in and upgrade
        if (error.message.toLowerCase().includes('already registered') || error.status === 422) {
          const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
            email,
            password
          });

          if (!signInErr && signInData.user) {
            // Upgrade user profile
            await handleUpgrade(signInData.user.id);
            return;
          } else {
            throw new Error(language === 'hi' 
              ? 'यह ईमेल पहले से रजिस्टर्ड है। कृपया सही पासवर्ड डालें या लॉगिन बटन का उपयोग करें।' 
              : 'This email is already registered. Please enter correct password or use login page.');
          }
        }
        throw error;
      }

      if (data.user) {
        alert(language === 'hi' ? 'विक्रेता खाता सफलतापूर्वक बन गया!' : 'Seller Account registered successfully!');
        onLoginSuccess(data.user);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (uid: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const cleanPhone = phone.replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        setErrorMsg(language === 'hi' ? '10 अंकों का सही मोबाइल नंबर डालें' : 'Please enter valid 10-digit phone number');
        setLoading(false);
        return;
      }

      // 1. Update profiles table
      const { error: profileErr } = await supabase
        .from('profiles')
        .update({
          role: 'shop',
          name: `${shopName.trim()} (${ownerName.trim()})`,
          phone: cleanPhone,
          village: village.trim(),
          owner_name: ownerName.trim(),
          shop_name: shopName.trim(),
          email: email.trim() || undefined,
          address_detail: address.trim(),
          upi_id: upiId.trim(),
          banner_style: bannerGradient,
          category: category
        })
        .eq('id', uid);

      if (profileErr) throw profileErr;

      // 2. Update auth user metadata
      const { error: authErr } = await supabase.auth.updateUser({
        data: {
          name: `${shopName.trim()} (${ownerName.trim()})`,
          phone: cleanPhone,
          role: 'shop',
          village: village.trim(),
          address_detail: address.trim(),
          upi_id: upiId.trim(),
          banner_style: bannerGradient,
          category: category,
          owner_name: ownerName.trim(),
          shop_name: shopName.trim()
        }
      });

      if (authErr) throw authErr;

      alert(language === 'hi' ? 'आपका खाता सफलतापूर्वक विक्रेता के रूप में अपग्रेड हो गया है!' : 'Your account has been successfully upgraded to Supplier!');
      
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        onLoginSuccess(session.user);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Upgrade failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        const { data: profile, error: profileErr } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        if (profileErr) throw profileErr;

        if (profile.role === 'customer') {
          // Instead of rejecting, let them upgrade
          setActiveUserId(data.user.id);
          setIsLoginView(false);
          setStep(2);
          setLoading(false);
          return;
        }

        if (profile.role !== 'shop') {
          await supabase.auth.signOut();
          setErrorMsg(language === 'hi' ? 'यह खाता रेस्टोरेंट/विक्रेता पार्टनर के लिए नहीं है!' : 'This account is not registered as a Shop Partner!');
          setLoading(false);
          return;
        }

        onLoginSuccess(data.user);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 16px',
        minHeight: '100vh',
        background: 'var(--bg-light)',
        width: '100%',
        boxSizing: 'border-box',
        overflowY: 'auto'
      }}
    >
      {/* Header Back Button */}
      <button
        onClick={onBack}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'none',
          border: 'none',
          color: 'var(--text-gray)',
          fontSize: '14px',
          fontWeight: '600',
          cursor: 'pointer',
          alignSelf: 'flex-start',
          marginBottom: '16px',
          padding: '4px 0'
        }}
      >
        <ArrowLeft size={18} />
        {t.back}
      </button>

      {/* Main Title Banner */}
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', fontFamily: 'var(--font-title)', color: 'var(--primary)' }}>
          {isLoginView ? t.loginTitle : t.headerTitle}
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-gray)', marginTop: '4px' }}>
          {t.headerSubtitle}
        </p>
      </div>

      {!isLoginView && (
        /* Stepper Navigation Indicator */
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', padding: '0 10px' }}>
          {[1, 2, 3].map((s) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', flex: s < 3 ? 1 : 'none' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: step >= s ? 'var(--primary)' : 'var(--border)',
                  color: step >= s ? '#fff' : 'var(--text-gray)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700',
                  fontSize: '14px',
                  transition: 'all 0.3s ease',
                  boxShadow: step === s ? '0 0 8px var(--primary-light)' : 'none'
                }}
              >
                {step > s ? '✓' : s}
              </div>
              {s < 3 && (
                <div
                  style={{
                    height: '3px',
                    flex: 1,
                    background: step > s ? 'var(--primary)' : 'var(--border)',
                    margin: '0 8px',
                    transition: 'all 0.3s ease'
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Live Storefront Preview Card (Shown in Registration View) */}
      {!isLoginView && (
        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-gray)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Eye size={14} />
            {t.livePreview}
          </div>
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: '20px',
              overflow: 'hidden',
              border: '1px solid var(--border)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.06)'
            }}
          >
            {/* Banner Background */}
            <div
              style={{
                height: '90px',
                background: bannerGradient,
                display: 'flex',
                alignItems: 'flex-end',
                padding: '12px 16px',
                color: '#fff',
                position: 'relative',
                transition: 'background 0.4s ease'
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '10px',
                  right: '10px',
                  background: 'rgba(0,0,0,0.4)',
                  padding: '4px 8px',
                  borderRadius: '12px',
                  fontSize: '10px',
                  fontWeight: '700',
                  backdropFilter: 'blur(4px)'
                }}
              >
                ⭐ 5.0 (Mock)
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    background: 'rgba(255,255,255,0.9)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary)',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                  }}
                >
                  <Store size={22} />
                </div>
                <div style={{ flex: 1, textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>
                    {shopName.trim() || (language === 'hi' ? 'दुकान का नाम' : 'My Awesome Shop')}
                  </h4>
                  <span style={{ fontSize: '11px', opacity: 0.9, fontWeight: '600' }}>
                    📍 {village.trim() || (language === 'hi' ? 'गाँव / क्षेत्र' : 'Village Area')}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom details of preview */}
            <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card)' }}>
              <div>
                <span
                  style={{
                    fontSize: '11px',
                    background: 'var(--primary-light)',
                    color: 'var(--primary)',
                    padding: '3px 8px',
                    borderRadius: '8px',
                    fontWeight: '700'
                  }}
                >
                  {category}
                </span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-gray)', fontWeight: '600' }}>
                🛵 {language === 'hi' ? '25 मिनट में सुपरफास्ट डिलीवरी' : 'Superfast 25-min Delivery'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info Message for Upgrading */}
      {infoMsg && (
        <div style={{
          background: '#e6f4ea',
          color: '#137333',
          padding: '12px 16px',
          borderRadius: '12px',
          fontSize: '13px',
          fontWeight: '700',
          marginBottom: '16px',
          border: '1px solid #c2e7c9',
          lineHeight: '1.4'
        }}>
          💡 {infoMsg}
        </div>
      )}

      {/* Auth Card Container */}
      <div
        style={{
          background: 'var(--bg-card)',
          borderRadius: '24px',
          border: '1px solid var(--border)',
          padding: '24px 20px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
        }}
      >
        {isLoginView ? (
          /* LOGIN FORM */
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'ईमेल आईडी' : 'Email Address'}</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                <input
                  type="email"
                  required
                  placeholder="name@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'पासवर्ड' : 'Password'}</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="******"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {errorMsg && <div style={{ color: '#d32f2f', fontSize: '13px', fontWeight: '700', textAlign: 'center' }}>⚠️ {errorMsg}</div>}

            <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '14px', borderRadius: '12px', marginTop: '8px' }}>
              {loading ? '...' : (language === 'hi' ? 'लॉगिन करें' : 'Login')}
            </button>
          </form>
        ) : (
          /* MULTI-STEP SIGNUP FORM */
          <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            
            {/* STEP 1: Account Setup */}
            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-fade-in">
                <h3 style={{ fontSize: '16px', fontWeight: '800', borderBottom: '1px solid var(--border)', paddingBottom: '8px', color: 'var(--text-dark)' }}>
                  {t.step1}
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'संचालक / मालिक का नाम' : 'Owner Full Name'} *</label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                    <input
                      type="text"
                      required
                      placeholder={language === 'hi' ? 'उदा. राम शरण' : 'e.g. Ram Charan'}
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'मोबाइल नंबर' : 'Mobile Number'} *</label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'ईमेल एड्रेस' : 'Email Address'} *</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                    <input
                      type="email"
                      required
                      placeholder="shop@gaonix.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'पासवर्ड (न्यूनतम 6 अक्षर)' : 'Password (min 6 chars)'} *</label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="******"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Shop Details */}
            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-fade-in">
                <h3 style={{ fontSize: '16px', fontWeight: '800', borderBottom: '1px solid var(--border)', paddingBottom: '8px', color: 'var(--text-dark)' }}>
                  {t.step2}
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'दुकान / स्टोर का नाम' : 'Shop / Business Name'} *</label>
                  <div style={{ position: 'relative' }}>
                    <Building size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                    <input
                      type="text"
                      required
                      placeholder={language === 'hi' ? 'उदा. रामू स्वीट्स' : 'e.g. Ramu Sweets'}
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'व्यवसाय श्रेणी' : 'Business Category'} *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input-field"
                    style={{ width: '100%' }}
                  >
                    <option value="Restaurant">{language === 'hi' ? 'रेस्टोरेंट / फ़ास्ट फ़ूड' : 'Restaurant & Fast Food'}</option>
                    <option value="Grocery">{language === 'hi' ? 'किराना / जनरल स्टोर' : 'Kirana & Grocery'}</option>
                    <option value="Sweets">{language === 'hi' ? 'मिठाई / बेकरी' : 'Sweets & Bakery'}</option>
                    <option value="Dairy">{language === 'hi' ? 'डेयरी उत्पाद (दूध/पनीर)' : 'Dairy Products (Milk/Paneer)'}</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'गाँव / कस्बा' : 'Village / Town'} *</label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                    <input
                      type="text"
                      required
                      placeholder={language === 'hi' ? 'उदा. रामपुर खुर्द' : 'e.g. Rampur Khurd'}
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'विस्तृत पता (वैकल्पिक)' : 'Detailed Address (Optional)'}</label>
                  <input
                    type="text"
                    placeholder={language === 'hi' ? 'उदा. मेन मार्केट रोड, मंदिर के पास' : 'e.g. Main Market Road, Near Temple'}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="input-field"
                  />
                </div>

                {/* Banner Style Selection */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={14} color="var(--primary)" />
                    {language === 'hi' ? 'दुकान की थीम / बैनर चुनें' : 'Choose Store Theme Banner'}
                  </label>
                  <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '4px 0' }}>
                    {gradients.map((grad, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setBannerGradient(grad.value)}
                        style={{
                          flexShrink: 0,
                          width: '45px',
                          height: '45px',
                          borderRadius: '50%',
                          background: grad.value,
                          border: bannerGradient === grad.value ? '3px solid var(--primary)' : '1px solid rgba(0,0,0,0.1)',
                          cursor: 'pointer',
                          transform: bannerGradient === grad.value ? 'scale(1.1)' : 'scale(1.0)',
                          transition: 'all 0.2s ease',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                        }}
                        title={grad.name}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Settlement Setup & Verification */}
            {step === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-fade-in">
                <h3 style={{ fontSize: '16px', fontWeight: '800', borderBottom: '1px solid var(--border)', paddingBottom: '8px', color: 'var(--text-dark)' }}>
                  {t.step3}
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>{language === 'hi' ? 'UPI आईडी (भुगतान पाने के लिए)' : 'UPI ID (For payouts)'} *</label>
                  <div style={{ position: 'relative' }}>
                    <CreditCard size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-gray)' }} />
                    <input
                      type="text"
                      required
                      placeholder="storename@upi"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '40px', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--text-gray)' }}>
                    {language === 'hi' ? 'सभी ऑर्डर्स का पेमेंट इसी UPI आईडी पर ट्रांसफर किया जाएगा।' : 'All sales payouts will be processed to this UPI address.'}
                  </span>
                </div>

                <div style={{ background: '#f5f5f7', padding: '12px 14px', borderRadius: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start', border: '1px solid var(--border)' }}>
                  <CheckCircle size={18} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ fontSize: '12px', color: 'var(--text-gray)', margin: 0, lineHeight: '1.4' }}>
                    {language === 'hi' 
                      ? 'Gaonix नियम और शर्तों के अनुसार, मैं घोषणा करता हूँ कि मेरी दुकान के उत्पाद स्वच्छ, ताज़ा और उत्तम गुणवत्ता के हैं।'
                      : 'By signing up, I declare that all products provided by my shop will be hygienic, fresh, and of highest standards.'}
                  </p>
                </div>

                {errorMsg && <div style={{ color: '#d32f2f', fontSize: '13px', fontWeight: '700', textAlign: 'center' }}>⚠️ {errorMsg}</div>}
              </div>
            )}

            {/* Step Controls */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  style={{
                    flex: 1,
                    background: '#e5e5ea',
                    border: 'none',
                    color: 'var(--text-dark)',
                    padding: '14px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {t.prev}
                </button>
              )}
              
              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{ flex: 2, padding: '14px', borderRadius: '12px' }}
              >
                {loading ? '...' : (step < 3 ? t.next : t.submit)}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Switch between Login and Signup */}
      <button
        onClick={() => {
          setIsLoginView(!isLoginView);
          setErrorMsg('');
          setStep(1);
        }}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--primary)',
          display: 'block',
          margin: '24px auto 0 auto',
          fontSize: '14px',
          fontWeight: '700',
          cursor: 'pointer'
        }}
      >
        {isLoginView ? t.signupLink : t.loginLink}
      </button>
    </div>
  );
};
