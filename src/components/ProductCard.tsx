import React from 'react';
import { Star, Clock } from 'lucide-react';
import { Product, useAppStore } from '../store/useAppStore';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const language = useAppStore((state) => state.language);
  const addToCart = useAppStore((state) => state.addToCart);
  const setSelectedProduct = useAppStore((state) => state.setSelectedProduct);

  const title = language === 'hi' ? product.nameHi : product.nameEn;
  const btnCartText = language === 'hi' ? 'कार्ट में जोड़ें' : 'Add to Cart';

  return (
    <div 
      className="product-card"
      onClick={() => setSelectedProduct(product)}
      style={{
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid var(--border)',
        cursor: 'pointer',
        transition: 'var(--transition-fast)',
        position: 'relative'
      }}
    >
      {/* Product Image & Tags */}
      <div style={{ position: 'relative', width: '100%', height: '140px' }}>
        <img 
          src={product.image} 
          alt={title} 
          style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
        />
        {product.tags && product.tags.length > 0 && (
          <span 
            style={{
              position: 'absolute',
              top: '8px',
              left: '8px',
              background: 'var(--secondary)',
              color: 'var(--text-dark)',
              fontSize: '10px',
              fontWeight: '700',
              padding: '4px 8px',
              borderRadius: '20px',
              textTransform: 'uppercase',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            {product.tags[0]}
          </span>
        )}
      </div>

      {/* Product Info */}
      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', flexGrow: 1, gap: '6px' }}>
        <h3 
          style={{ 
            fontFamily: 'var(--font-title)', 
            fontSize: '15px', 
            fontWeight: '700',
            color: 'var(--text-dark)',
            lineHeight: '1.3',
            height: '40px',
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical'
          }}
        >
          {title}
        </h3>

        {/* Rating and Time */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-gray)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--secondary-dark)', fontWeight: '600' }}>
            <Star size={12} fill="currentColor" />
            <span>{product.rating}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
            <Clock size={12} />
            <span>{product.deliveryTime || '20 min'}</span>
          </div>
        </div>

        {/* Price & Order Action */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
          <span style={{ fontSize: '16px', fontWeight: '800', color: 'var(--primary)' }}>
            ₹{product.price}
          </span>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              addToCart(product);
            }}
            style={{
              background: 'var(--primary)',
              color: 'var(--text-light)',
              fontSize: '11px',
              fontWeight: '600',
              padding: '6px 10px',
              borderRadius: '8px',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            {btnCartText}
          </button>
        </div>
      </div>
      
      {/* Hover styling simulation */}
      <style>{`
        .product-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-md);
          border-color: var(--primary-light);
        }
      `}</style>
    </div>
  );
};
