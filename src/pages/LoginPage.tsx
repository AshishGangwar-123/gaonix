import React, { useState } from 'react';
import { supabase } from '../supabase/config';
import { useAppStore } from '../store/useAppStore';
import { Mail, Lock, Phone, User, Home, ArrowLeft } from 'lucide-react';

interface LoginPageProps {
  role: 'customer' | 'shop' | 'delivery' | 'admin';
  onBack: () => void;
  onLoginSuccess: (sessionUser: any) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ role, onBack, onLoginSuccess }) => {
  const language = useAppStore((state) => state.language);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const t = {
    titleLogin: language === 'hi' ? 'लॉगिन करें' : 'Login',
    titleSignUp: language === 'hi' ? 'खाता बनाएं' : 'Create Account',
    emailLabel: language === 'hi' ? 'ईमेल' : 'Email Address',
    passwordLabel: language === 'hi' ? 'पासवर्ड (कम से कम 6 अक्षर)' : 'Password (Min 6 chars)',
    nameLabel: language === 'hi' ? 'आपका नाम' : 'Full Name',
    phoneLabel: language === 'hi' ? '10-अंकों का मोबाइल नंबर' : '10-digit Mobile Number',
    villageLabel: language === 'hi' ? 'गाँव / पता' : 'Village / Address',
    btnSubmitLogin: language === 'hi' ? 'लॉगिन' : 'Login',
    btnSubmitSignUp: language === 'hi' ? 'रजिस्टर करें' : 'Register',
    switchSignUp: language === 'hi' ? 'खाता नहीं है? नया खाता बनाएं' : "Don't have an account? Sign Up",
    switchLogin: language === 'hi' ? 'पहले से खाता है? लॉगिन करें' : 'Already have an account? Login',
    roleTag: {
      customer: language === 'hi' ? 'ग्राहक' : 'Customer',
      shop: language === 'hi' ? 'रेस्टोरेंट पार्टनर' : 'Restaurant Partner',
      delivery: language === 'hi' ? 'डिलिवरी पार्टनर' : 'Delivery Partner',
      admin: language === 'hi' ? 'सुपर एडमिन' : 'Super Admin',
    }[role],
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    if (!email.trim() || !password.trim()) {
      setErrorMsg(language === 'hi' ? 'कृपया सभी फील्ड भरें' : 'Please fill all fields');
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        // Sign Up Flow
        if (!name.trim() || !phone.trim() || (role === 'customer' && !village.trim())) {
          setErrorMsg(language === 'hi' ? 'कृपया सभी प्रोफाइल फील्ड भरें' : 'Please fill all profile fields');
          setLoading(false);
          return;
        }

        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length !== 10) {
          setErrorMsg(language === 'hi' ? '10 अंकों का सही मोबाइल नंबर डालें' : 'Please enter valid 10-digit number');
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name: name.trim(),
              phone: cleanPhone,
              role: role,
              village: village.trim(),
            },
          },
        });

        if (error) {
          throw error;
        }
        if (data.user) {
          alert(language === 'hi' ? 'रजिस्ट्रेशन सफल रहा!' : 'Registration Successful!');
          onLoginSuccess(data.user);
        }
      } else {
        // Login Flow
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        // Verify if user matches role in profile
        if (data.user) {
          const { data: profile, error: profileErr } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .single();

          if (profileErr) throw profileErr;

          if (profile.role !== role) {
            await supabase.auth.signOut();
            setErrorMsg(language === 'hi' ? `आपका खाता ${t.roleTag} भूमिका के लिए नहीं है!` : `Your account does not match the ${t.roleTag} role!`);
            setLoading(false);
            return;
          }

          onLoginSuccess(data.user);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Authentication failed');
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
        padding: '24px 20px',
        minHeight: '100vh',
        background: 'var(--bg-light)',
        width: '100%',
      }}
    >
      {/* Back Button */}
      <button
        onClick={onBack}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: 'none',
          border: 'none',
          color: 'var(--text-gray)',
          fontSize: '14px',
          fontWeight: '600',
          cursor: 'pointer',
          alignSelf: 'flex-start',
          marginBottom: '24px',
        }}
      >
        <ArrowLeft size={16} />
        {language === 'hi' ? 'वापस जाएं' : 'Back'}
      </button>

      <div style={{ maxWidth: '360px', width: '100%', margin: '0 auto', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          {role !== 'admin' && (
            <span
              style={{
                background: 'var(--primary)',
                color: 'var(--text-light)',
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              {t.roleTag}
            </span>
          )}
          <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '24px', fontWeight: '800', marginTop: '12px', color: 'var(--text-dark)' }}>
            {isSignUp ? t.titleSignUp : t.titleLogin}
          </h2>
        </div>

        <form onSubmit={handleAuth} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {isSignUp && (
            <>
              {/* Full Name */}
              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-gray)', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
                  {t.nameLabel}
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={18} color="var(--text-gray)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={language === 'hi' ? 'जैसे: रामू चौधरी' : 'e.g. Ramu Chaudhary'}
                    className="input-field"
                    style={{ paddingLeft: '38px', width: '100%' }}
                    autoComplete="off"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-gray)', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
                  {t.phoneLabel}
                </label>
                <div style={{ position: 'relative' }}>
                  <Phone size={18} color="var(--text-gray)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="input-field"
                    style={{ paddingLeft: '38px', width: '100%' }}
                    autoComplete="off"
                  />
                </div>
              </div>

              {/* Village/Address */}
              <div>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-gray)', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
                  {t.villageLabel}
                </label>
                <div style={{ position: 'relative' }}>
                  <Home size={18} color="var(--text-gray)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    required
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder={language === 'hi' ? 'जैसे: रामपुर खुर्द' : 'e.g. Rampur Khurd'}
                    className="input-field"
                    style={{ paddingLeft: '38px', width: '100%' }}
                    autoComplete="off"
                  />
                </div>
              </div>
            </>
          )}

          {/* Email */}
          <div>
            <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-gray)', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
              {t.emailLabel}
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} color="var(--text-gray)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@mail.com"
                className="input-field"
                style={{ paddingLeft: '38px', width: '100%' }}
                autoComplete="new-email"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-gray)', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
              {t.passwordLabel}
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} color="var(--text-gray)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
                style={{ paddingLeft: '38px', width: '100%' }}
                autoComplete="new-password"
              />
            </div>
          </div>

          {errorMsg && (
            <div style={{ color: 'red', fontSize: '13px', fontWeight: '600', textAlign: 'center', marginTop: '6px' }}>
              ⚠️ {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{ width: '100%', padding: '14px', marginTop: '10px' }}
          >
            {loading ? '...' : isSignUp ? t.btnSubmitSignUp : t.btnSubmitLogin}
          </button>
        </form>

        {role !== 'admin' && (
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary)',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              marginTop: '16px',
              textAlign: 'center',
            }}
          >
            {isSignUp ? t.switchLogin : t.switchSignUp}
          </button>
        )}
      </div>
    </div>
  );
};
