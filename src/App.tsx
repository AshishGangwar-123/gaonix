import React, { useState, useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { supabase } from './supabase/config';
import { LoaderPage } from './pages/LoaderPage';
import { LanguagePage } from './pages/LanguagePage';
import { LoginPage } from './pages/LoginPage';
import { MainAppPage } from './pages/MainAppPage';
import { ShopDashboard } from './panels/shop/ShopDashboard';
import { DeliveryDashboard } from './panels/delivery/DeliveryDashboard';
import { AdminPanel } from './panels/admin/AdminPanel';
import { ProductDetailsModal } from './pages/ProductDetailsModal';
import { BecomeSupplierPage } from './pages/BecomeSupplierPage';
import { AuthModal } from './components/AuthModal';

const App: React.FC = () => {
  const screen = useAppStore((state) => state.screen);
  const setScreen = useAppStore((state) => state.setScreen);
  const [selectedRole, setSelectedRole] = useState<'customer' | 'shop' | 'delivery' | 'admin'>('customer');
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [isNavigatingToPartnerLogin, setIsNavigatingToPartnerLogin] = useState<boolean>(false);
  const [partnerRoleChoice, setPartnerRoleChoice] = useState<'shop' | 'delivery' | 'admin' | null>(null);

  useEffect(() => {
    // Check initial auth session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setSessionUser(session.user);
        // Load role from profile
        supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .single()
          .then(({ data }) => {
            if (data?.role) {
              setSelectedRole(data.role as any);
              setScreen('main');
            }
          });
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user || null);
      if (!session?.user) {
        setSelectedRole('customer');
        useAppStore.getState().logout();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handlePartnerRoute = async (role: 'shop' | 'delivery' | 'admin') => {
    if (sessionUser) {
      await supabase.auth.signOut();
    }
    setPartnerRoleChoice(role);
    setIsNavigatingToPartnerLogin(true);
  };

  const handleLoginSuccess = async (user: any) => {
    setSessionUser(user);
    const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (data?.role) {
      setSelectedRole(data.role as any);
    }
    setIsNavigatingToPartnerLogin(false);
    setPartnerRoleChoice(null);
    setScreen('main');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSessionUser(null);
    setSelectedRole('customer');
    setIsNavigatingToPartnerLogin(false);
    setPartnerRoleChoice(null);
    useAppStore.getState().logout();
    setScreen('language');
  };

  return (
    <div className="app-container" id="app-root-container">
      {screen === 'loader' && <LoaderPage />}
      {screen === 'language' && <LanguagePage />}
      {screen === 'main' && (
        <>
          {/* Main screens based on selected role */}
          {!isNavigatingToPartnerLogin && selectedRole === 'customer' && (
            <MainAppPage
              onLogout={handleLogout}
              userId={sessionUser?.id}
              onNavigatePartner={handlePartnerRoute}
            />
          )}
          {!isNavigatingToPartnerLogin && selectedRole === 'shop' && (
            <ShopDashboard userId={sessionUser?.id} onLogout={handleLogout} />
          )}
          {!isNavigatingToPartnerLogin && selectedRole === 'delivery' && (
            <DeliveryDashboard userId={sessionUser?.id} onLogout={handleLogout} />
          )}
          {!isNavigatingToPartnerLogin && selectedRole === 'admin' && (
            <AdminPanel onLogout={handleLogout} />
          )}

          {/* Login wrapper for partners / admin */}
          {isNavigatingToPartnerLogin && partnerRoleChoice && (
            partnerRoleChoice === 'shop' ? (
              <BecomeSupplierPage
                userId={sessionUser?.id}
                onBack={() => {
                  setIsNavigatingToPartnerLogin(false);
                  setPartnerRoleChoice(null);
                }}
                onLoginSuccess={handleLoginSuccess}
              />
            ) : (
              <LoginPage
                role={partnerRoleChoice}
                onBack={() => {
                  setIsNavigatingToPartnerLogin(false);
                  setPartnerRoleChoice(null);
                }}
                onLoginSuccess={handleLoginSuccess}
              />
            )
          )}
          
          <ProductDetailsModal />
          <AuthModal />
        </>
      )}
    </div>
  );
};

export default App;
