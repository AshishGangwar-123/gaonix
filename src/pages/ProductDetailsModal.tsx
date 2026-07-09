import React from 'react';
import { X, Star, Clock, ShoppingCart } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export const ProductDetailsModal: React.FC = () => {
  const selectedProduct = useAppStore((state) => state.selectedProduct);
  const setSelectedProduct = useAppStore((state) => state.setSelectedProduct);
  const addToCart = useAppStore((state) => state.addToCart);
  const products = useAppStore((state) => state.products);
  const language = useAppStore((state) => state.language);
  const userProfile = useAppStore((state) => state.userProfile);

  if (!selectedProduct) return null;

  const title = language === 'hi' ? selectedProduct.nameHi : selectedProduct.nameEn;
  const description = language === 'hi' ? selectedProduct.descriptionHi : selectedProduct.descriptionEn;

  // Labels
  const lblDelivery = language === 'hi' ? 'डिलीवरी समय' : 'Delivery Time';
  const lblRating = language === 'hi' ? 'रेटिंग' : 'Rating';
  const lblReviews = language === 'hi' ? 'समीक्षाएं (रिव्यूज)' : 'Reviews & Comments';
  const lblSuggestions = language === 'hi' ? 'यह भी आज़माएं' : 'You Might Also Like';
  const btnCart = language === 'hi' ? 'कार्ट में डालें' : 'Add to Cart';
  const btnOrder = language === 'hi' ? 'अभी आर्डर करें' : 'Order Now';

  // Find suggestions (products of same category or different, excluding current one)
  const suggestions = products
    .filter((p) => p.id !== selectedProduct.id)
    .slice(0, 3);

  const handleOrderNow = () => {
    if (!userProfile) {
      useAppStore.getState().setAuthModalOpen(true);
      return;
    }
    addToCart(selectedProduct);
    alert(language === 'hi' ? 'आइटम कार्ट में जोड़ा गया और ऑर्डर प्रोसेस हो गया! 🎉' : 'Item added to cart and order processed! 🎉');
    setSelectedProduct(null);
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
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
      onClick={() => setSelectedProduct(null)}
    >
      {/* Drawer Sheet */}
      <div 
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-light)',
          borderTopLeftRadius: 'var(--radius-xl)',
          borderTopRightRadius: 'var(--radius-xl)',
          maxHeight: '85%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 -10px 30px rgba(0,0,0,0.15)'
        }}
      >
        {/* Top visual bar for pull indicator */}
        <div style={{ width: '40px', height: '5px', background: 'var(--border)', borderRadius: '10px', margin: '12px auto' }} />

        {/* Content Container (Scrollable) */}
        <div style={{ overflowY: 'auto', padding: '0 20px 24px 20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Header Image Frame */}
          <div style={{ position: 'relative', width: '100%', height: '220px', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            <img 
              src={selectedProduct.image} 
              alt={title} 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
            />
            {/* Close Button */}
            <button 
              onClick={() => setSelectedProduct(null)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(255, 255, 255, 0.9)',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-md)',
                color: 'var(--text-dark)'
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Details */}
          <div>
            <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '22px', fontWeight: '800', color: 'var(--text-dark)' }}>
              {title}
            </h2>
            <div style={{ display: 'flex', gap: '16px', marginTop: '10px', fontSize: '13px', color: 'var(--text-gray)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--secondary-dark)', fontWeight: '600' }}>
                <Star size={16} fill="currentColor" />
                <span>{selectedProduct.rating} ({lblRating})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={16} />
                <span>{selectedProduct.deliveryTime} ({lblDelivery})</span>
              </div>
            </div>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--text-dark)', opacity: 0.85, marginTop: '12px' }}>
              {description}
            </p>
          </div>

          {/* Reviews section */}
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '10px' }}>
              {lblReviews}
            </h3>
            {(!selectedProduct.reviews || selectedProduct.reviews.length === 0) ? (
              <p style={{ fontSize: '12px', color: 'var(--text-gray)', fontStyle: 'italic' }}>
                {language === 'hi' ? 'अभी तक कोई रिव्यु नहीं है। पहले आप आज़माएं!' : 'No reviews yet. Be the first to try!'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedProduct.reviews.map((rev, idx) => (
                  <div key={idx} style={{ background: 'var(--bg-card)', padding: '10px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '13px', fontWeight: '700' }}>{rev.user}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--secondary-dark)' }}>
                        <Star size={12} fill="currentColor" />
                        <span style={{ fontSize: '11px', fontWeight: '600' }}>{rev.rating}</span>
                      </div>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--text-gray)' }}>{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Suggestions row */}
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '12px' }}>
              {lblSuggestions}
            </h3>
            <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '4px' }}>
              {suggestions.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => setSelectedProduct(item)}
                  style={{
                    flex: '0 0 140px',
                    background: 'var(--bg-card)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  <img src={item.image} alt={item.nameEn} style={{ width: '100%', height: '80px', objectFit: 'cover' }} />
                  <div style={{ padding: '8px' }}>
                    <h4 style={{ fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {language === 'hi' ? item.nameHi : item.nameEn}
                    </h4>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--primary)', marginTop: '4px', display: 'block' }}>
                      ₹{item.price}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Footer actions fixed at bottom of sheet */}
        <div 
          style={{
            padding: '16px 20px',
            background: 'var(--bg-card)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            gap: '12px',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-gray)' }}>
              {language === 'hi' ? 'कुल कीमत' : 'Total Price'}
            </span>
            <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--primary)' }}>
              ₹{selectedProduct.price}
            </span>
          </div>

          {/* Add to Cart button */}
          <button 
            onClick={() => {
              addToCart(selectedProduct);
              alert(language === 'hi' ? 'सफलतापूर्वक कार्ट में जोड़ा गया!' : 'Successfully added to cart!');
            }}
            style={{
              flex: 1,
              background: 'var(--bg-light)',
              color: 'var(--primary)',
              border: '1px solid var(--primary)',
              padding: '14px 0',
              borderRadius: 'var(--radius-md)',
              fontWeight: '700',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <ShoppingCart size={16} />
            <span>{btnCart}</span>
          </button>

          {/* Order Now button */}
          <button 
            onClick={handleOrderNow}
            className="btn-primary"
            style={{
              flex: 1,
              padding: '14px 0',
              borderRadius: 'var(--radius-md)',
              fontWeight: '700',
              fontSize: '14px'
            }}
          >
            {btnOrder}
          </button>
        </div>

      </div>
    </div>
  );
};
