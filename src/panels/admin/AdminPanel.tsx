import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabase/config';
import logoImg from '../../image.png';
import {
  LayoutDashboard, ListFilter, ClipboardList, Store, Bike, LogOut,
  Plus, Trash2, Users, Megaphone, Settings, Search, RefreshCw,
  CheckCircle, XCircle,
  ChevronRight, Eye, Ban, Save, X,
  Activity, DollarSign, Filter, Zap, MapPin, Coffee
} from 'lucide-react';

interface AdminPanelProps {
  onLogout: () => void;
}

type Section = 'dashboard' | 'orders' | 'shops' | 'delivery' | 'customers' | 'promotions' | 'categories' | 'settings' | 'flash_strip' | 'local_vendors';

// ─── Helpers ────────────────────────────────────────────────────────────────
const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  placed:     { bg: '#fff3cd', color: '#856404' },
  preparing:  { bg: '#cfe2ff', color: '#084298' },
  ready:      { bg: '#d1ecf1', color: '#0c5460' },
  accepted:   { bg: '#d4edda', color: '#155724' },
  picked_up:  { bg: '#e2d9f3', color: '#4b2c8c' },
  delivered:  { bg: '#d4edda', color: '#155724' },
  cancelled:  { bg: '#f8d7da', color: '#721c24' },
};

const Badge = ({ status }: { status: string }) => {
  const c = STATUS_COLORS[status] || { bg: '#e5e5ea', color: '#1c1c1e' };
  return (
    <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: c.bg, color: c.color, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
      {status.replace('_', ' ')}
    </span>
  );
};

const StatCard = ({ label, value, icon: Icon, color, sub }: { label: string; value: string | number; icon: any; color: string; sub?: string }) => (
  <div style={{ padding: '20px 24px', background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '16px' }}>
    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={22} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '12px', color: '#8e8e93', fontWeight: '600', marginBottom: '2px' }}>{label}</div>
      <div style={{ fontSize: '26px', fontWeight: '800', color: '#1c1c1e', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: '11px', color: '#8e8e93', marginTop: '3px' }}>{sub}</div>}
    </div>
  </div>
);

const SectionHeader = ({ title, onRefresh }: { title: string; onRefresh?: () => void }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#1c1c1e', margin: 0 }}>{title}</h2>
    {onRefresh && (
      <button onClick={onRefresh} style={{ background: '#f2f2f7', border: 'none', padding: '8px 14px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: '#3c3c3c' }}>
        <RefreshCw size={14} /> Refresh
      </button>
    )}
  </div>
);

const SearchBar = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div style={{ position: 'relative', marginBottom: '16px' }}>
    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#8e8e93' }} />
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '10px', border: '1px solid #e5e5ea', fontSize: '14px', outline: 'none', boxSizing: 'border-box', background: '#f9f9f9' }}
    />
  </div>
);

const Table = ({ headers, children, empty }: { headers: string[]; children: React.ReactNode; empty?: string }) => (
  <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', overflow: 'hidden' }}>
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
        <thead>
          <tr style={{ background: '#f8f8fc', borderBottom: '1px solid #e5e5ea' }}>
            {headers.map(h => (
              <th key={h} style={{ padding: '12px 20px', fontSize: '11px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
    {!React.Children.count(children) && (
      <div style={{ textAlign: 'center', padding: '40px', color: '#8e8e93', fontSize: '14px' }}>{empty || 'No data found'}</div>
    )}
  </div>
);

const TR = ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
  <tr onClick={onClick} style={{ borderBottom: '1px solid #f2f2f7', cursor: onClick ? 'pointer' : 'default', transition: 'background 0.15s' }}
    onMouseEnter={e => { if (onClick) (e.currentTarget as HTMLElement).style.background = '#fafafa'; }}
    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
    {children}
  </tr>
);
const TD = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <td style={{ padding: '13px 20px', fontSize: '13px', color: '#1c1c1e', ...style }}>{children}</td>
);

const ActionBtn = ({ label, color, onClick, icon: Icon }: { label: string; color: string; onClick: () => void; icon?: any }) => (
  <button onClick={e => { e.stopPropagation(); onClick(); }} style={{ background: color, border: 'none', color: '#fff', padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
    {Icon && <Icon size={12} />} {label}
  </button>
);

// ─── Order Detail Modal ──────────────────────────────────────────────────────
const OrderModal = ({ order, onClose, onStatusChange }: { order: any; onClose: () => void; onStatusChange: () => void }) => {
  const [updating, setUpdating] = useState(false);

  const forceStatus = async (status: string) => {
    if (!confirm(`Force update order status to "${status}"?`)) return;
    setUpdating(true);
    const { error } = await supabase.from('orders').update({ status }).eq('id', order.id);
    setUpdating(false);
    if (error) alert(error.message);
    else { onStatusChange(); onClose(); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', padding: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>Order #{order.id}</h3>
            <div style={{ marginTop: '6px' }}><Badge status={order.status} /></div>
          </div>
          <button onClick={onClose} style={{ background: '#f2f2f7', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
        </div>

        {/* Grid info */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
          {[
            { label: 'Customer', value: `${order.customer_name} (${order.customer_phone})` },
            { label: 'Address', value: order.customer_address },
            { label: 'Shop', value: `${order.shop_name}` },
            { label: 'Shop Address', value: order.shop_address },
            { label: 'Delivery Partner', value: order.delivery_boy_name || '—' },
            { label: 'OTP', value: order.otp || '—' },
            { label: 'Total', value: `₹${order.total}` },
            { label: 'Delivery Charge', value: `₹${order.delivery_charge || 0}` },
            { label: 'Placed At', value: new Date(order.created_at).toLocaleString('en-IN') },
            { label: 'Delivered At', value: order.delivered_at ? new Date(order.delivered_at).toLocaleString('en-IN') : '—' },
          ].map(({ label, value }) => (
            <div key={label} style={{ background: '#f8f8fc', borderRadius: '10px', padding: '10px 12px' }}>
              <div style={{ fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase', marginBottom: '3px' }}>{label}</div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#1c1c1e' }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Items */}
        <div style={{ background: '#f8f8fc', borderRadius: '12px', padding: '14px', marginBottom: '20px' }}>
          <div style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', marginBottom: '8px', textTransform: 'uppercase' }}>Items Ordered</div>
          {order.items?.map((item: any, i: number) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '600', padding: '3px 0' }}>
              <span>• {item.product?.nameEn || item.product?.name_en} x{item.quantity}</span>
              <span style={{ color: '#34c759' }}>₹{(item.product?.price || 0) * item.quantity}</span>
            </div>
          ))}
        </div>

        {/* Admin Actions */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', marginBottom: '10px', textTransform: 'uppercase' }}>Admin Force Actions</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {['preparing', 'ready', 'accepted', 'picked_up', 'delivered', 'cancelled'].map(s => (
              <button key={s} onClick={() => forceStatus(s)} disabled={updating || order.status === s}
                style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #e5e5ea', background: order.status === s ? '#f2f2f7' : '#fff', fontSize: '12px', fontWeight: '700', cursor: order.status === s ? 'default' : 'pointer', color: order.status === s ? '#8e8e93' : '#1c1c1e' }}>
                → {s.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Shop Detail Modal ──────────────────────────────────────────────────────
const ShopModal = ({ shop, orders, loading, onClose }: { shop: any; orders: any[]; loading: boolean; onClose: () => void }) => {
  const getElapsedTime = (createdTimeStr: string) => {
    const created = new Date(createdTimeStr);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const diffMin = Math.max(0, Math.floor(diffMs / 60000));
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    return `${diffDays}d ago`;
  };

  const totalOrders = orders.length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
  const activeOrders = orders.filter(o => ['placed', 'preparing', 'ready', 'accepted', 'picked_up'].includes(o.status)).length;
  const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;
  const totalRevenue = orders
    .filter(o => o.status === 'delivered')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  // Parse owner and shop name if they are not stored separately yet (for backward compatibility)
  let owner = shop.owner_name;
  let shopNameVal = shop.shop_name;
  if (!owner || !shopNameVal) {
    const match = shop.name?.match(/^(.*?)\s*\((.*?)\)$/);
    if (match) {
      shopNameVal = match[1];
      owner = match[2];
    } else {
      shopNameVal = shop.name;
      owner = '—';
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '780px', maxHeight: '90vh', overflowY: 'auto', padding: '28px', boxSizing: 'border-box' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              🏪 {shopNameVal || shop.name}
              <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: shop.is_approved ? '#d4edda' : '#f8d7da', color: shop.is_approved ? '#155724' : '#721c24' }}>
                {shop.is_approved ? 'APPROVED' : 'SUSPENDED'}
              </span>
            </h3>
            <div style={{ fontSize: '13px', color: '#8e8e93', marginTop: '4px' }}>Owner: <b>{owner}</b></div>
          </div>
          <button onClick={onClose} style={{ background: '#f2f2f7', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
        </div>

        {/* Banner Gradient Preview if available */}
        {shop.banner_style && (
          <div style={{ background: shop.banner_style, height: '60px', borderRadius: '12px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '14px', fontWeight: '800', textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
            Banner Preview
          </div>
        )}

        {/* Onboarding Details Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          {[
            { label: 'Shop Name', value: shopNameVal || '—' },
            { label: 'Owner Name', value: owner || '—' },
            { label: 'Category', value: shop.category ? shop.category.toUpperCase() : '—' },
            { label: 'Phone', value: shop.phone },
            { label: 'Email', value: shop.email || '—' },
            { label: 'Village', value: shop.village || '—' },
            { label: 'UPI ID (Payouts)', value: shop.upi_id || '—' },
            { label: 'Address Details', value: shop.address_detail || '—' },
            { label: 'Joined Date', value: new Date(shop.created_at).toLocaleString('en-IN') },
          ].map(({ label, value }) => (
            <div key={label} style={{ background: '#f8f8fc', borderRadius: '10px', padding: '10px 12px' }}>
              <div style={{ fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase', marginBottom: '3px' }}>{label}</div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#1c1c1e', wordBreak: 'break-all' }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Stats Summary Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          {[
            { label: 'Total Orders', value: totalOrders, color: '#af52de' },
            { label: 'Delivered', value: deliveredOrders, color: '#34c759' },
            { label: 'Active/Pending', value: activeOrders, color: '#ff9500' },
            { label: 'Cancelled', value: cancelledOrders, color: '#ff3b30' },
            { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, color: '#007aff' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ border: `1px solid ${color}33`, background: `${color}06`, borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase', marginBottom: '4px' }}>{label}</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Orders list */}
        <div>
          <div style={{ fontSize: '14px', fontWeight: '800', marginBottom: '12px', color: '#1c1c1e' }}>📦 Order History & Status</div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#8e8e93' }}>Loading orders...</div>
          ) : orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', background: '#f8f8fc', borderRadius: '12px', border: '1px dashed #e5e5ea' }}>No orders placed with this shop yet.</div>
          ) : (
            <div style={{ overflowX: 'auto', maxHeight: '300px', border: '1px solid #e5e5ea', borderRadius: '12px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8f8fc', borderBottom: '1px solid #e5e5ea', position: 'sticky', top: 0 }}>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Order ID</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Customer</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Amount</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Delivery Partner</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Ordered Time</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id} style={{ borderBottom: '1px solid #f2f2f7', fontSize: '12px' }}>
                      <td style={{ padding: '10px 16px', fontWeight: '700', color: '#007aff' }}>#{o.id}</td>
                      <td style={{ padding: '10px 16px' }}>{o.customer_name}<br /><span style={{ fontSize: '10px', color: '#8e8e93' }}>{o.customer_phone}</span></td>
                      <td style={{ padding: '10px 16px', fontWeight: '700', color: '#34c759' }}>₹{o.total}</td>
                      <td style={{ padding: '10px 16px' }}><Badge status={o.status} /></td>
                      <td style={{ padding: '10px 16px', color: '#5c5c5c' }}>{o.delivery_boy_name || '—'}</td>
                      <td style={{ padding: '10px 16px', color: '#8e8e93' }}>
                        <div>{new Date(o.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</div>
                        <div style={{ fontSize: '10px', fontWeight: '600', color: '#007aff', marginTop: '2px' }}>({getElapsedTime(o.created_at)})</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Delivery Boy Detail Modal ──────────────────────────────────────────────
const DeliveryBoyModal = ({ boy, orders, loading, onClose, onRecordPayment }: { boy: any; orders: any[]; loading: boolean; onClose: () => void; onRecordPayment: (additional: number) => void }) => {
  const [payInput, setPayInput] = useState('');

  const getElapsedTime = (createdTimeStr: string) => {
    const created = new Date(createdTimeStr);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const diffMin = Math.max(0, Math.floor(diffMs / 60000));
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    return `${diffDays}d ago`;
  };

  const totalAssigned = orders.length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
  const activeOrders = orders.filter(o => ['accepted', 'preparing', 'ready', 'picked_up'].includes(o.status)).length;
  
  // Total earned = sum of delivery charges for all delivered orders
  const totalEarned = orders
    .filter(o => o.status === 'delivered')
    .reduce((sum, o) => sum + Number(o.delivery_charge || 0), 0);

  const totalPaid = Number(boy.total_paid || 0);
  const remainingBalance = totalEarned - totalPaid;

  const handleSubmitPay = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(payInput);
    if (isNaN(val) || val <= 0) {
      alert('Please enter a valid positive number');
      return;
    }
    onRecordPayment(val);
    setPayInput('');
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', padding: '28px', boxSizing: 'border-box' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              🛵 {boy.name}
              <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: boy.is_approved ? '#d4edda' : '#f8d7da', color: boy.is_approved ? '#155724' : '#721c24' }}>
                {boy.is_approved ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </h3>
            <div style={{ fontSize: '13px', color: '#8e8e93', marginTop: '4px' }}>Phone: <b>{boy.phone}</b> · Village: <b>{boy.village || '—'}</b></div>
          </div>
          <button onClick={onClose} style={{ background: '#f2f2f7', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
        </div>

        {/* Stats & Ledger Summary */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          {[
            { label: 'Assigned Orders', value: totalAssigned, color: '#af52de' },
            { label: 'Delivered', value: deliveredOrders, color: '#34c759' },
            { label: 'Active Tasks', value: activeOrders, color: '#ff9500' },
            { label: 'Total Earned', value: `₹${totalEarned.toLocaleString('en-IN')}`, color: '#34c759' },
            { label: 'Total Paid', value: `₹${totalPaid.toLocaleString('en-IN')}`, color: '#007aff' },
            { label: 'Remaining Balance', value: `₹${remainingBalance.toLocaleString('en-IN')}`, color: remainingBalance >= 0 ? '#ff3b30' : '#8e8e93' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ border: `1px solid ${color}33`, background: `${color}06`, borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase', marginBottom: '4px' }}>{label}</div>
              <div style={{ fontSize: '18px', fontWeight: '800', color }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Record Payout Form */}
        <div style={{ background: '#f8f8fc', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '16px 20px', marginBottom: '24px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: '800', marginTop: 0, marginBottom: '10px', color: '#1c1c1e' }}>💸 Record Payout / Transfer</h4>
          <form onSubmit={handleSubmitPay} style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '6px' }}>Amount to Pay (₹)</label>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={payInput}
                onChange={e => setPayInput(e.target.value)}
                placeholder="e.g. 500"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }}
              />
            </div>
            <button type="submit" style={{ background: '#007aff', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', height: '38px', whiteSpace: 'nowrap' }}>
              Record Payment
            </button>
          </form>
        </div>

        {/* Orders list */}
        <div>
          <div style={{ fontSize: '14px', fontWeight: '800', marginBottom: '12px', color: '#1c1c1e' }}>🛵 Delivery & Route Details</div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#8e8e93' }}>Loading route logs...</div>
          ) : orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#8e8e93', background: '#f8f8fc', borderRadius: '12px', border: '1px dashed #e5e5ea' }}>No delivery tasks assigned yet.</div>
          ) : (
            <div style={{ overflowX: 'auto', maxHeight: '300px', border: '1px solid #e5e5ea', borderRadius: '12px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8f8fc', borderBottom: '1px solid #e5e5ea', position: 'sticky', top: 0 }}>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Order ID</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Pickup (Where From)</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Drop (Where To)</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Delivery Charge</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '10px 16px', fontSize: '10px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase' }}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id} style={{ borderBottom: '1px solid #f2f2f7', fontSize: '12px' }}>
                      <td style={{ padding: '10px 16px', fontWeight: '700', color: '#007aff' }}>#{o.id}</td>
                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ fontWeight: '700' }}>{o.shop_name}</div>
                        <div style={{ fontSize: '10px', color: '#8e8e93' }}>{o.pickup_address || o.shop_address}</div>
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ fontWeight: '700' }}>{o.customer_name}</div>
                        <div style={{ fontSize: '10px', color: '#8e8e93' }}>{o.customer_address}</div>
                      </td>
                      <td style={{ padding: '10px 16px', fontWeight: '700', color: '#34c759' }}>₹{o.delivery_charge || 0}</td>
                      <td style={{ padding: '10px 16px' }}><Badge status={o.status} /></td>
                      <td style={{ padding: '10px 16px', color: '#8e8e93' }}>
                        <div>{new Date(o.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</div>
                        <div style={{ fontSize: '10px', fontWeight: '600', color: '#007aff', marginTop: '2px' }}>({getElapsedTime(o.created_at)})</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// MAIN ADMIN PANEL
// ═══════════════════════════════════════════════════════════════════════════
export const AdminPanel: React.FC<AdminPanelProps> = ({ onLogout }) => {
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [adminName, setAdminName] = useState('Admin');

  // Dashboard
  const [stats, setStats] = useState({ orders: 0, revenue: 0, shops: 0, deliveryBoys: 0, customers: 0, todayOrders: 0 });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  // Orders
  const [orders, setOrders] = useState<any[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  // Shops
  const [shops, setShops] = useState<any[]>([]);
  const [shopSearch, setShopSearch] = useState('');
  const [selectedShop, setSelectedShop] = useState<any>(null);
  const [shopOrders, setShopOrders] = useState<any[]>([]);
  const [loadingShopOrders, setLoadingShopOrders] = useState(false);

  // Delivery
  const [deliveryBoys, setDeliveryBoys] = useState<any[]>([]);
  const [deliverySearch, setDeliverySearch] = useState('');
  const [selectedDeliveryBoy, setSelectedDeliveryBoy] = useState<any>(null);
  const [deliveryBoyOrders, setDeliveryBoyOrders] = useState<any[]>([]);
  const [loadingDeliveryBoyOrders, setLoadingDeliveryBoyOrders] = useState(false);

  // Customers
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');

  // Promotions
  const [promotions, setPromotions] = useState<any[]>([]);
  const [promoForm, setPromoForm] = useState({ type: 'top_strip', title: '', subtitle: '', target_url: '', discount_percent: 0, bg_color: '#1B7A2B', text_color: '#FFFFFF', start_time: '', end_time: '' });
  const [showPromoForm, setShowPromoForm] = useState(false);

  // Categories
  const [categories, setCategories] = useState<any[]>([]);
  const [catForm, setCatForm] = useState({ name_en: '', name_hi: '', icon: '🍕' });

  // Settings
  const [settings, setSettings] = useState<{ key: string; value: string; label: string }[]>([]);
  const [settingEdits, setSettingEdits] = useState<Record<string, string>>({});
  const [settingSaving, setSettingSaving] = useState<string | null>(null);

  // Local Vendors
  const [localVendors, setLocalVendors] = useState<any[]>([]);
  const [vendorSearch, setVendorSearch] = useState('');
  const [vendorCategoryFilter, setVendorCategoryFilter] = useState('all');
  const [selectedVendor, setSelectedVendor] = useState<any>(null);
  const [vendorProducts, setVendorProducts] = useState<any[]>([]);
  const [showVendorForm, setShowVendorForm] = useState(false);
  const [showVendorProductForm, setShowVendorProductForm] = useState(false);
  const [vendorForm, setVendorForm] = useState({ name_en: '', name_hi: '', category: 'cafe', address: '', phone: '', image_url: '', platform_charge_percent: 10 });
  const [vendorProductForm, setVendorProductForm] = useState({ name_en: '', name_hi: '', price: '', image: '', description_en: '', description_hi: '' });

  // Hourly Flash Strip
  const [flashStrips, setFlashStrips] = useState<any[]>([]);
  const [flashForm, setFlashForm] = useState({
    text_en: '',
    text_hi: '',
    color_start: '#1B7A2B',
    color_middle: '',
    color_end: '#115E20',
    text_color: '#FFFFFF',
    animation: 'none',
    pill_text_en: 'Free delivery ₹149+',
    pill_text_hi: '₹149 से फ्री डिलीवरी',
    pill_bg_color: '#155e2e',
    pill_text_color: '#FFFFFF',
    pill_icon: '🎁'
  });
  const [showFlashForm, setShowFlashForm] = useState(false);

  // ── Fetch Functions ────────────────────────────────────────────────────
  const fetchDashboard = useCallback(async () => {
    try {
      const today = new Date(); today.setHours(0, 0, 0, 0);

      const [
        { count: ordersCount },
        { data: revenueData },
        { count: shopsCount },
        { count: deliveryCount },
        { count: customerCount },
        { count: todayCount },
        { data: recent },
      ] = await Promise.all([
        supabase.from('orders').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('total').eq('status', 'delivered'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'shop'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'delivery'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer'),
        supabase.from('orders').select('*', { count: 'exact', head: true }).gte('created_at', today.toISOString()),
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(8),
      ]);

      const totalRev = revenueData?.reduce((s, o) => s + Number(o.total), 0) || 0;
      setStats({ orders: ordersCount || 0, revenue: totalRev, shops: shopsCount || 0, deliveryBoys: deliveryCount || 0, customers: customerCount || 0, todayOrders: todayCount || 0 });
      if (recent) setRecentOrders(recent);
    } catch (e) { console.error(e); }
  }, []);

  const fetchOrders = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200);
    if (data) setOrders(data);
  }, []);

  const fetchShops = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'shop').order('created_at', { ascending: false });
    if (data) setShops(data);
  }, []);

  const fetchDelivery = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'delivery').order('created_at', { ascending: false });
    if (data) setDeliveryBoys(data);
  }, []);

  const fetchCustomers = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false });
    if (data) setCustomers(data);
  }, []);

  const fetchPromotions = useCallback(async () => {
    const { data } = await supabase.from('promotions').select('*').order('created_at', { ascending: false });
    if (data) setPromotions(data);
  }, []);

  const fetchCategories = useCallback(async () => {
    const { data } = await supabase.from('categories').select('*').order('created_at', { ascending: false });
    if (data) setCategories(data);
  }, []);

  const fetchSettings = useCallback(async () => {
    const { data } = await supabase.from('app_settings').select('*');
    if (data) {
      setSettings(data as any);
      const edits: Record<string, string> = {};
      data.forEach((s: any) => { edits[s.key] = s.value; });
      setSettingEdits(edits);
    }
  }, []);

  const fetchFlashStrips = useCallback(async () => {
    const { data } = await supabase.from('flash_strips').select('*').order('created_at', { ascending: false });
    if (data) setFlashStrips(data);
  }, []);

  const fetchAdminProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('name').eq('id', user.id).single();
      if (data) setAdminName(data.name);
    }
  }, []);

  // ── Section change triggers fetch ─────────────────────────────────────
  useEffect(() => {
    fetchAdminProfile();
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (activeSection === 'dashboard') fetchDashboard();
    else if (activeSection === 'orders') fetchOrders();
    else if (activeSection === 'shops') { fetchShops(); fetchCategories(); fetchSettings(); }
    else if (activeSection === 'delivery') fetchDelivery();
    else if (activeSection === 'customers') fetchCustomers();
    else if (activeSection === 'promotions') fetchPromotions();
    else if (activeSection === 'categories') fetchCategories();
    else if (activeSection === 'settings') fetchSettings();
    else if (activeSection === 'flash_strip') fetchFlashStrips();
    else if (activeSection === 'local_vendors') { fetchLocalVendors(); fetchSettings(); }
  }, [activeSection]);

  // ── Real-time subscription for dashboard ──────────────────────────────
  useEffect(() => {
    const sub = supabase.channel('admin-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        if (activeSection === 'dashboard') fetchDashboard();
        if (activeSection === 'orders') fetchOrders();
      }).subscribe();
    return () => { supabase.removeChannel(sub); };
  }, [activeSection]);

  // ── Action Handlers ────────────────────────────────────────────────────
  const toggleShopApproval = async (id: string, val: boolean) => {
    const { error } = await supabase.from('profiles').update({ is_approved: val }).eq('id', id);
    if (error) alert(error.message); else fetchShops();
  };

  const viewShopDetails = async (shop: any) => {
    setSelectedShop(shop);
    setLoadingShopOrders(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('shop_id', shop.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (data) {
        setShopOrders(data);
      }
    } catch (e) {
      console.error('Error fetching shop orders:', e);
    } finally {
      setLoadingShopOrders(false);
    }
  };

  const toggleDeliveryApproval = async (id: string, val: boolean) => {
    const { error } = await supabase.from('profiles').update({ is_approved: val }).eq('id', id);
    if (error) alert(error.message); else fetchDelivery();
  };

  const viewDeliveryBoyDetails = async (boy: any) => {
    setSelectedDeliveryBoy(boy);
    setLoadingDeliveryBoyOrders(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('delivery_boy_id', boy.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (data) {
        setDeliveryBoyOrders(data);
      }
    } catch (e) {
      console.error('Error fetching delivery boy orders:', e);
    } finally {
      setLoadingDeliveryBoyOrders(false);
    }
  };

  const updateDeliveryBoyPayment = async (boyId: string, currentPaid: number, additionalAmount: number) => {
    if (additionalAmount <= 0 || isNaN(additionalAmount)) {
      alert('Please enter a valid amount.');
      return;
    }
    const newTotalPaid = Number(currentPaid || 0) + additionalAmount;
    const { error } = await supabase
      .from('profiles')
      .update({ total_paid: newTotalPaid })
      .eq('id', boyId);
    if (error) {
      alert(error.message);
    } else {
      alert('Payment recorded successfully!');
      const { data } = await supabase.from('profiles').select('*').eq('id', boyId).single();
      if (data) {
        setSelectedDeliveryBoy(data);
        fetchDelivery();
      }
    }
  };

  const toggleCustomerBlock = async (id: string, val: boolean) => {
    if (!confirm(val ? 'Unblock this customer?' : 'Block this customer?')) return;
    const { error } = await supabase.from('profiles').update({ is_approved: val }).eq('id', id);
    if (error) alert(error.message); else fetchCustomers();
  };

  const handleAddPromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('promotions').insert([{
      ...promoForm,
      discount_percent: Number(promoForm.discount_percent),
      start_time: promoForm.start_time || null,
      end_time: promoForm.end_time || null,
    }]);
    if (error) alert(error.message);
    else { setShowPromoForm(false); setPromoForm({ type: 'top_strip', title: '', subtitle: '', target_url: '', discount_percent: 0, bg_color: '#1B7A2B', text_color: '#FFFFFF', start_time: '', end_time: '' }); fetchPromotions(); }
  };

  const togglePromotion = async (id: string, val: boolean) => {
    const { error } = await supabase.from('promotions').update({ is_active: val }).eq('id', id);
    if (error) alert(error.message); else fetchPromotions();
  };

  const deletePromotion = async (id: string) => {
    if (!confirm('Delete this promotion?')) return;
    const { error } = await supabase.from('promotions').delete().eq('id', id);
    if (error) alert(error.message); else fetchPromotions();
  };
  const handleAddFlashStrip = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('flash_strips').insert([
      {
        ...flashForm,
        color_middle: flashForm.color_middle || null
      }
    ]);
    if (error) alert(error.message);
    else {
      setShowFlashForm(false);
      setFlashForm({
        text_en: '',
        text_hi: '',
        color_start: '#1B7A2B',
        color_middle: '',
        color_end: '#115E20',
        text_color: '#FFFFFF',
        animation: 'none',
        pill_text_en: 'Free delivery ₹149+',
        pill_text_hi: '₹149 से फ्री डिलीवरी',
        pill_bg_color: '#155e2e',
        pill_text_color: '#FFFFFF',
        pill_icon: '🎁'
      });
      fetchFlashStrips();
    }
  };

  const toggleFlashStrip = async (id: string, val: boolean) => {
    if (val) {
      // Deactivate all others first
      await supabase.from('flash_strips').update({ is_active: false }).neq('id', id);
    }
    const { error } = await supabase.from('flash_strips').update({ is_active: val }).eq('id', id);
    if (error) alert(error.message); else fetchFlashStrips();
  };

  const deleteFlashStrip = async (id: string) => {
    if (!confirm('Delete this flash strip?')) return;
    const { error } = await supabase.from('flash_strips').delete().eq('id', id);
    if (error) alert(error.message); else fetchFlashStrips();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name_en || !catForm.name_hi) return;
    const { error } = await supabase.from('categories').insert([catForm]);
    if (error) alert(error.message);
    else { setCatForm({ name_en: '', name_hi: '', icon: '🍕' }); fetchCategories(); }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) alert(error.message); else fetchCategories();
  };

  const saveSetting = async (key: string) => {
    setSettingSaving(key);
    const val = settingEdits[key] || '0';
    const labelVal = key.startsWith('overprice_partner_category_') 
      ? 'Partner Overprice Cat ' + key.replace('overprice_partner_category_', '')
      : 'Vendor Overprice ' + key.replace('overprice_vendor_', '').toUpperCase();
    const { error } = await supabase.from('app_settings').upsert({ 
      key, 
      value: val, 
      label: labelVal,
      updated_at: new Date().toISOString() 
    });
    setSettingSaving(null);
    if (error) alert(error.message); else fetchSettings();
  };

  // ── Local Vendors ───────────────────────────────────────────────────────
  const fetchLocalVendors = useCallback(async () => {
    const { data } = await supabase.from('local_vendors').select('*').order('created_at', { ascending: false });
    if (data) setLocalVendors(data);
  }, []);

  const fetchVendorProducts = useCallback(async (vendorId: string) => {
    const { data } = await supabase.from('local_vendor_products').select('*').eq('vendor_id', vendorId).order('created_at', { ascending: false });
    if (data) setVendorProducts(data);
  }, []);

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('local_vendors').insert([{
      ...vendorForm,
      platform_charge_percent: Number(vendorForm.platform_charge_percent)
    }]);
    if (error) alert(error.message);
    else { setShowVendorForm(false); setVendorForm({ name_en: '', name_hi: '', category: 'cafe', address: '', phone: '', image_url: '', platform_charge_percent: 10 }); fetchLocalVendors(); }
  };

  const toggleVendorActive = async (id: string, val: boolean) => {
    const { error } = await supabase.from('local_vendors').update({ is_active: val }).eq('id', id);
    if (error) alert(error.message); else fetchLocalVendors();
  };

  const deleteVendor = async (id: string) => {
    if (!confirm('Delete this vendor and all their products?')) return;
    const { error } = await supabase.from('local_vendors').delete().eq('id', id);
    if (error) alert(error.message); else { if (selectedVendor?.id === id) setSelectedVendor(null); fetchLocalVendors(); }
  };

  const handleAddVendorProduct = async (e: React.FormEvent) => {
    if (!selectedVendor) return;
    e.preventDefault();
    const { error } = await supabase.from('local_vendor_products').insert([{
      ...vendorProductForm,
      vendor_id: selectedVendor.id,
      price: Number(vendorProductForm.price)
    }]);
    if (error) alert(error.message);
    else { setShowVendorProductForm(false); setVendorProductForm({ name_en: '', name_hi: '', price: '', image: '', description_en: '', description_hi: '' }); fetchVendorProducts(selectedVendor.id); }
  };

  const toggleVendorProductAvailable = async (id: string, val: boolean) => {
    const { error } = await supabase.from('local_vendor_products').update({ is_available: val }).eq('id', id);
    if (error) alert(error.message); else fetchVendorProducts(selectedVendor?.id);
  };

  const deleteVendorProduct = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    const { error } = await supabase.from('local_vendor_products').delete().eq('id', id);
    if (error) alert(error.message); else fetchVendorProducts(selectedVendor?.id);
  };

  // ── Filtered Data ──────────────────────────────────────────────────────
  const filteredOrders = orders.filter(o => {
    const matchSearch = !orderSearch || o.id.toLowerCase().includes(orderSearch.toLowerCase()) || o.customer_name?.toLowerCase().includes(orderSearch.toLowerCase()) || o.customer_phone?.includes(orderSearch);
    const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    return matchSearch && matchStatus;
  });

  const filteredShops = shops.filter(s => !shopSearch || s.name?.toLowerCase().includes(shopSearch.toLowerCase()) || s.phone?.includes(shopSearch) || s.village?.toLowerCase().includes(shopSearch.toLowerCase()));
  const filteredDelivery = deliveryBoys.filter(d => !deliverySearch || d.name?.toLowerCase().includes(deliverySearch.toLowerCase()) || d.phone?.includes(deliverySearch));
  const filteredCustomers = customers.filter(c => !customerSearch || c.name?.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone?.includes(customerSearch) || c.village?.toLowerCase().includes(customerSearch.toLowerCase()));

  // ─── NAV ITEMS ─────────────────────────────────────────────────────────
  const navItems: { id: Section; label: string; icon: any; badge?: number }[] = [
    { id: 'dashboard',    label: 'Dashboard',         icon: LayoutDashboard },
    { id: 'orders',       label: 'Orders',             icon: ClipboardList,   badge: stats.todayOrders },
    { id: 'shops',        label: 'Shops / Suppliers',  icon: Store },
    { id: 'local_vendors',label: 'Local Vendors',      icon: Coffee },
    { id: 'delivery',     label: 'Delivery Partners',  icon: Bike },
    { id: 'customers',    label: 'Customers',          icon: Users },
    { id: 'promotions',   label: 'Promotions',         icon: Megaphone },
    { id: 'flash_strip',  label: 'Flash Strip (Hourly)',icon: Zap },
    { id: 'categories',   label: 'Categories',         icon: ListFilter },
    { id: 'settings',     label: 'Platform Settings',  icon: Settings },
  ];

  // ─── RENDER ────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f4f4f8', width: '100%', fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── SIDEBAR ── */}
      <div style={{ width: '248px', background: '#13131a', color: '#fff', display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' }}>
        {/* Logo area */}
        <div style={{ padding: '22px 20px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img 
              src={logoImg} 
              alt="Geonix Logo" 
              style={{ height: '72px', width: 'auto', objectFit: 'contain' }}
            />
            <div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#fff', letterSpacing: '-0.3px' }}>Admin Portal</div>
              <div style={{ fontSize: '10px', color: '#6b6b7b', fontWeight: '600' }}>Master Control Panel</div>
            </div>
          </div>
          <div style={{ marginTop: '14px', padding: '8px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', fontSize: '12px', color: '#8e8e93' }}>
            👤 {adminName}
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const active = activeSection === id;
            return (
              <button key={id} onClick={() => setActiveSection(id)}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', border: 'none', background: active ? 'rgba(52,199,89,0.15)' : 'transparent', color: active ? '#34c759' : '#9494a5', cursor: 'pointer', textAlign: 'left', fontSize: '13px', fontWeight: '600', width: '100%', transition: 'all 0.15s', position: 'relative' }}>
                <Icon size={16} />
                <span style={{ flex: 1 }}>{label}</span>
                {badge != null && badge > 0 && (
                  <span style={{ background: '#ff3b30', color: '#fff', fontSize: '10px', fontWeight: '800', padding: '2px 6px', borderRadius: '10px', minWidth: '20px', textAlign: 'center' }}>{badge}</span>
                )}
                {active && <ChevronRight size={14} style={{ marginLeft: 'auto' }} />}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div style={{ padding: '10px' }}>
          <button onClick={onLogout}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', borderRadius: '10px', border: 'none', background: 'rgba(255,59,48,0.12)', color: '#ff453a', cursor: 'pointer', fontSize: '13px', fontWeight: '700', width: '100%' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto', minWidth: 0 }}>

        {/* ════ DASHBOARD ════ */}
        {activeSection === 'dashboard' && (
          <div>
            <SectionHeader title="📊 Live Dashboard" onRefresh={fetchDashboard} />

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
              <StatCard label="Total Revenue" value={`₹${stats.revenue.toLocaleString('en-IN')}`} icon={DollarSign} color="#34c759" sub="Delivered orders only" />
              <StatCard label="Today's Orders" value={stats.todayOrders} icon={Activity} color="#007aff" sub="Since midnight" />
              <StatCard label="Total Orders" value={stats.orders} icon={ClipboardList} color="#af52de" />
              <StatCard label="Active Shops" value={stats.shops} icon={Store} color="#ff9500" />
              <StatCard label="Delivery Partners" value={stats.deliveryBoys} icon={Bike} color="#30b0c7" />
              <StatCard label="Customers" value={stats.customers} icon={Users} color="#ff6b6b" />
            </div>

            {/* Recent Orders Feed */}
            <div>
              <div style={{ fontSize: '16px', fontWeight: '800', marginBottom: '14px', color: '#1c1c1e' }}>🔴 Live Order Feed</div>
              <Table headers={['Order ID', 'Customer', 'Shop', 'Amount', 'Status', 'Partner', 'Time']}>
                {recentOrders.map(o => (
                  <TR key={o.id} onClick={() => setSelectedOrder(o)}>
                    <TD style={{ fontWeight: '700', color: '#007aff' }}>#{o.id}</TD>
                    <TD>{o.customer_name}<br /><span style={{ fontSize: '11px', color: '#8e8e93' }}>{o.customer_phone}</span></TD>
                    <TD>{o.shop_name}</TD>
                    <TD style={{ fontWeight: '700', color: '#34c759' }}>₹{o.total}</TD>
                    <TD><Badge status={o.status} /></TD>
                    <TD style={{ color: '#8e8e93' }}>{o.delivery_boy_name || '—'}</TD>
                    <TD style={{ color: '#8e8e93', fontSize: '12px' }}>{new Date(o.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</TD>
                  </TR>
                ))}
              </Table>
            </div>
          </div>
        )}

        {/* ════ ORDERS CONTROL ROOM ════ */}
        {activeSection === 'orders' && (
          <div>
            <SectionHeader title="📦 Orders Control Room" onRefresh={fetchOrders} />

            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '240px' }}>
                <SearchBar value={orderSearch} onChange={setOrderSearch} placeholder="Search by Order ID, Customer name, Phone..." />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={14} color="#8e8e93" />
                <select value={orderStatusFilter} onChange={e => setOrderStatusFilter(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #e5e5ea', fontSize: '13px', fontWeight: '600', background: '#f9f9f9', cursor: 'pointer' }}>
                  <option value="all">All Status</option>
                  {['placed', 'preparing', 'ready', 'accepted', 'picked_up', 'delivered', 'cancelled'].map(s =>
                    <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>
                  )}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '12px', fontSize: '13px', color: '#8e8e93', fontWeight: '600' }}>
              Showing {filteredOrders.length} of {orders.length} orders · Click any row to see full details & admin actions
            </div>

            <Table headers={['Order ID', 'Customer', 'Shop', 'Delivery Partner', 'Amount', 'Status', 'Time', '']}
              empty="No orders found for the selected filters">
              {filteredOrders.map(o => (
                <TR key={o.id} onClick={() => setSelectedOrder(o)}>
                  <TD style={{ fontWeight: '700', color: '#007aff' }}>#{o.id}</TD>
                  <TD>{o.customer_name}<br /><span style={{ fontSize: '11px', color: '#8e8e93' }}>{o.customer_phone}</span></TD>
                  <TD>{o.shop_name}</TD>
                  <TD style={{ color: '#8e8e93' }}>{o.delivery_boy_name || '—'}</TD>
                  <TD style={{ fontWeight: '700', color: '#34c759' }}>₹{o.total}</TD>
                  <TD><Badge status={o.status} /></TD>
                  <TD style={{ fontSize: '11px', color: '#8e8e93' }}>{new Date(o.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</TD>
                  <TD><Eye size={15} color="#8e8e93" /></TD>
                </TR>
              ))}
            </Table>
          </div>
        )}

        {/* ════ SHOPS MANAGEMENT ════ */}
        {activeSection === 'shops' && (
          <div>
            <SectionHeader title="🏪 Shops / Suppliers Management" onRefresh={fetchShops} />

            {/* Category Overpricing Card */}
            <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '20px', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '14px', marginTop: 0 }}>📈 Category Overpricing for Supplier Partners (%)</h3>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                {categories.map(cat => {
                  const settingKey = `overprice_partner_category_${cat.id}`;
                  const currentVal = settingEdits[settingKey] ?? (settings.find(s => s.key === settingKey)?.value ?? '0');
                  return (
                    <div key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f8f8fc', padding: '8px 12px', borderRadius: '10px', border: '1px solid #e5e5ea' }}>
                      <span style={{ fontSize: '18px' }}>{cat.icon}</span>
                      <span style={{ fontSize: '13px', fontWeight: '600' }}>{cat.name_en}</span>
                      <input 
                        type="number" 
                        value={currentVal}
                        onChange={e => {
                          const val = e.target.value;
                          setSettingEdits(prev => ({ ...prev, [settingKey]: val }));
                        }}
                        style={{ width: '60px', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '13px', fontWeight: '600' }}
                      />
                      <button 
                        onClick={() => saveSetting(settingKey)}
                        disabled={settingSaving === settingKey || currentVal === (settings.find(s => s.key === settingKey)?.value ?? '0')}
                        style={{ background: '#34c759', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                      >
                        {settingSaving === settingKey ? '...' : 'Save'}
                      </button>
                    </div>
                  );
                })}
                {categories.length === 0 && (
                  <span style={{ fontSize: '12px', color: '#8e8e93' }}>No categories loaded. Go to Categories tab or refresh.</span>
                )}
              </div>
            </div>

            <SearchBar value={shopSearch} onChange={setShopSearch} placeholder="Search by name, phone, village..." />
            <div style={{ marginBottom: '12px', fontSize: '13px', color: '#8e8e93', fontWeight: '600' }}>{filteredShops.length} shops registered</div>

            <Table headers={['Shop / Owner', 'Phone', 'Village', 'Status', 'Joined', 'Actions', '']}
              empty="No shops registered yet">
              {filteredShops.map(shop => (
                <TR key={shop.id} onClick={() => viewShopDetails(shop)}>
                  <TD>
                    <div style={{ fontWeight: '700' }}>{shop.name}</div>
                    <div style={{ fontSize: '11px', color: '#8e8e93' }}>{shop.id.slice(0, 12)}...</div>
                  </TD>
                  <TD>{shop.phone}</TD>
                  <TD style={{ color: '#8e8e93' }}>{shop.village || '—'}</TD>
                  <TD>
                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: shop.is_approved ? '#d4edda' : '#f8d7da', color: shop.is_approved ? '#155724' : '#721c24' }}>
                      {shop.is_approved ? '✓ APPROVED' : '✗ SUSPENDED'}
                    </span>
                  </TD>
                  <TD style={{ fontSize: '11px', color: '#8e8e93' }}>{new Date(shop.created_at).toLocaleDateString('en-IN')}</TD>
                  <TD>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {shop.is_approved
                        ? <ActionBtn label="Suspend" color="#ff3b30" onClick={() => toggleShopApproval(shop.id, false)} icon={Ban} />
                        : <ActionBtn label="Approve" color="#34c759" onClick={() => toggleShopApproval(shop.id, true)} icon={CheckCircle} />
                      }
                    </div>
                  </TD>
                  <TD>
                    <button onClick={(e) => { e.stopPropagation(); viewShopDetails(shop); }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Eye size={16} color="#8e8e93" />
                    </button>
                  </TD>
                </TR>
              ))}
            </Table>
          </div>
        )}

        {/* ════ DELIVERY PARTNERS ════ */}
        {activeSection === 'delivery' && (
          <div>
            <SectionHeader title="🛵 Delivery Partners Management" onRefresh={fetchDelivery} />
            <SearchBar value={deliverySearch} onChange={setDeliverySearch} placeholder="Search by name or phone..." />
            <div style={{ marginBottom: '12px', fontSize: '13px', color: '#8e8e93', fontWeight: '600' }}>{filteredDelivery.length} delivery partners registered</div>

            <Table headers={['Partner Name', 'Phone', 'Village', 'Status', 'Joined', 'Actions', '']}
              empty="No delivery partners registered yet">
              {filteredDelivery.map(boy => (
                <TR key={boy.id} onClick={() => viewDeliveryBoyDetails(boy)}>
                  <TD>
                    <div style={{ fontWeight: '700' }}>{boy.name}</div>
                    <div style={{ fontSize: '11px', color: '#8e8e93' }}>{boy.id.slice(0, 12)}...</div>
                  </TD>
                  <TD>{boy.phone}</TD>
                  <TD style={{ color: '#8e8e93' }}>{boy.village || '—'}</TD>
                  <TD>
                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: boy.is_approved ? '#d4edda' : '#f8d7da', color: boy.is_approved ? '#155724' : '#721c24' }}>
                      {boy.is_approved ? '✓ ACTIVE' : '✗ INACTIVE'}
                    </span>
                  </TD>
                  <TD style={{ fontSize: '11px', color: '#8e8e93' }}>{new Date(boy.created_at).toLocaleDateString('en-IN')}</TD>
                  <TD>
                    {boy.is_approved
                      ? <ActionBtn label="Deactivate" color="#ff3b30" onClick={() => toggleDeliveryApproval(boy.id, false)} icon={XCircle} />
                      : <ActionBtn label="Activate" color="#34c759" onClick={() => toggleDeliveryApproval(boy.id, true)} icon={CheckCircle} />
                    }
                  </TD>
                  <TD>
                    <button onClick={(e) => { e.stopPropagation(); viewDeliveryBoyDetails(boy); }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Eye size={16} color="#8e8e93" />
                    </button>
                  </TD>
                </TR>
              ))}
            </Table>
          </div>
        )}

        {/* ════ CUSTOMERS ════ */}
        {activeSection === 'customers' && (
          <div>
            <SectionHeader title="👥 Customers Management" onRefresh={fetchCustomers} />
            <SearchBar value={customerSearch} onChange={setCustomerSearch} placeholder="Search by name, phone, village..." />
            <div style={{ marginBottom: '12px', fontSize: '13px', color: '#8e8e93', fontWeight: '600' }}>{filteredCustomers.length} customers registered</div>

            <Table headers={['Customer', 'Phone', 'Village', 'Status', 'Joined', 'Actions']}
              empty="No customers registered yet">
              {filteredCustomers.map(c => (
                <TR key={c.id}>
                  <TD>
                    <div style={{ fontWeight: '700' }}>{c.name}</div>
                    <div style={{ fontSize: '11px', color: '#8e8e93' }}>{c.id.slice(0, 12)}...</div>
                  </TD>
                  <TD>{c.phone}</TD>
                  <TD style={{ color: '#8e8e93' }}>{c.village || '—'}</TD>
                  <TD>
                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: c.is_approved ? '#d4edda' : '#f8d7da', color: c.is_approved ? '#155724' : '#721c24' }}>
                      {c.is_approved !== false ? '✓ ACTIVE' : '✗ BLOCKED'}
                    </span>
                  </TD>
                  <TD style={{ fontSize: '11px', color: '#8e8e93' }}>{new Date(c.created_at).toLocaleDateString('en-IN')}</TD>
                  <TD>
                    {c.is_approved !== false
                      ? <ActionBtn label="Block" color="#ff9500" onClick={() => toggleCustomerBlock(c.id, false)} icon={Ban} />
                      : <ActionBtn label="Unblock" color="#34c759" onClick={() => toggleCustomerBlock(c.id, true)} icon={CheckCircle} />
                    }
                  </TD>
                </TR>
              ))}
            </Table>
          </div>
        )}

        {/* ════ PROMOTIONS & BANNERS ════ */}
        {activeSection === 'promotions' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: '800', margin: 0 }}>📣 Promotions & Banners</h2>
              <button onClick={() => setShowPromoForm(!showPromoForm)}
                style={{ background: '#007aff', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={15} /> Add Promotion
              </button>
            </div>

            {/* Add Form */}
            {showPromoForm && (
              <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '24px', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '18px', marginTop: 0 }}>New Promotion</h3>
                <form onSubmit={handleAddPromotion}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                    {[
                      { label: 'Type', key: 'type', el: (
                        <select value={promoForm.type} onChange={e => setPromoForm(p => ({ ...p, type: e.target.value }))}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }}>
                          <option value="top_strip">🔴 Top Strip (Announcement Bar)</option>
                          <option value="banner">🖼️ Banner (Homepage Carousel)</option>
                        </select>
                      )},
                      { label: 'Title *', key: 'title', el: <input required value={promoForm.title} onChange={e => setPromoForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. 🎉 50% off today only!" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} /> },
                      { label: 'Subtitle', key: 'subtitle', el: <input value={promoForm.subtitle} onChange={e => setPromoForm(p => ({ ...p, subtitle: e.target.value }))} placeholder="e.g. Use code: SAVE50" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} /> },
                      { label: 'Target URL', key: 'target_url', el: <input value={promoForm.target_url} onChange={e => setPromoForm(p => ({ ...p, target_url: e.target.value }))} placeholder="/offers or /category/pizza" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} /> },
                      { label: 'Discount %', key: 'discount_percent', el: <input type="number" min={0} max={100} value={promoForm.discount_percent} onChange={e => setPromoForm(p => ({ ...p, discount_percent: Number(e.target.value) }))} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} /> },
                      { label: 'Background Color', key: 'bg_color', el: <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}><input type="color" value={promoForm.bg_color} onChange={e => setPromoForm(p => ({ ...p, bg_color: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} /><input value={promoForm.bg_color} onChange={e => setPromoForm(p => ({ ...p, bg_color: e.target.value }))} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} /></div> },
                      { label: 'Text Color', key: 'text_color', el: <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}><input type="color" value={promoForm.text_color} onChange={e => setPromoForm(p => ({ ...p, text_color: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} /><input value={promoForm.text_color} onChange={e => setPromoForm(p => ({ ...p, text_color: e.target.value }))} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} /></div> },
                      { label: 'Start Time (optional)', key: 'start_time', el: <input type="datetime-local" value={promoForm.start_time} onChange={e => setPromoForm(p => ({ ...p, start_time: e.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} /> },
                      { label: 'End Time (optional)', key: 'end_time', el: <input type="datetime-local" value={promoForm.end_time} onChange={e => setPromoForm(p => ({ ...p, end_time: e.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} /> },
                    ].map(({ label, key, el }) => (
                      <div key={key}>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>{label}</label>
                        {el}
                      </div>
                    ))}
                  </div>

                  {/* Preview */}
                  <div style={{ background: promoForm.bg_color, color: promoForm.text_color, padding: '10px 16px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px', fontWeight: '700' }}>
                    Preview: {promoForm.title} {promoForm.subtitle && `— ${promoForm.subtitle}`} {promoForm.discount_percent > 0 && `(${promoForm.discount_percent}% OFF)`}
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" style={{ background: '#34c759', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                      ✓ Publish Promotion
                    </button>
                    <button type="button" onClick={() => setShowPromoForm(false)} style={{ background: '#f2f2f7', color: '#1c1c1e', border: 'none', padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Promotions list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {promotions.map(p => (
                <div key={p.id} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e5e5ea', overflow: 'hidden' }}>
                  <div style={{ background: p.bg_color, color: p.text_color, padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: '800' }}>{p.title}</span>
                      {p.subtitle && <span style={{ fontSize: '12px', marginLeft: '8px', opacity: 0.85 }}>— {p.subtitle}</span>}
                    </div>
                    <span style={{ fontSize: '10px', fontWeight: '800', background: 'rgba(0,0,0,0.2)', padding: '3px 8px', borderRadius: '6px' }}>
                      {p.type === 'top_strip' ? 'TOP STRIP' : 'BANNER'}
                    </span>
                  </div>
                  <div style={{ padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#8e8e93' }}>
                      {p.discount_percent > 0 && <span>💰 {p.discount_percent}% off</span>}
                      {p.target_url && <span>🔗 {p.target_url}</span>}
                      {p.start_time && <span>⏰ From: {new Date(p.start_time).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
                      {p.end_time && <span>⏱ Until: {new Date(p.end_time).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: p.is_active ? '#d4edda' : '#f8d7da', color: p.is_active ? '#155724' : '#721c24' }}>
                        {p.is_active ? '● LIVE' : '○ PAUSED'}
                      </span>
                      <button onClick={() => togglePromotion(p.id, !p.is_active)}
                        style={{ background: p.is_active ? '#f2f2f7' : '#007aff', color: p.is_active ? '#1c1c1e' : '#fff', border: 'none', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                        {p.is_active ? 'Pause' : 'Activate'}
                      </button>
                      <button onClick={() => deletePromotion(p.id)}
                        style={{ background: 'none', border: 'none', color: '#ff3b30', cursor: 'pointer', padding: '4px' }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {promotions.length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px', color: '#8e8e93', background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea' }}>
                  No promotions yet. Click "Add Promotion" to create your first banner.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════ HOURLY FLASH STRIP ════ */}
        {activeSection === 'flash_strip' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: '800', margin: 0 }}>⚡ Hourly Flash Strip Manager</h2>
              <button onClick={() => setShowFlashForm(!showFlashForm)}
                style={{ background: '#007aff', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Plus size={15} /> Add Flash Strip
              </button>
            </div>

            {/* Add Form */}
            {showFlashForm && (
              <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '24px', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '18px', marginTop: 0 }}>New Flash Strip Offer</h3>
                <form onSubmit={handleAddFlashStrip}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>English Text *</label>
                      <input required value={flashForm.text_en} onChange={e => setFlashForm(p => ({ ...p, text_en: e.target.value }))} placeholder="e.g. 🎁 Free delivery on all orders!" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Hindi Text *</label>
                      <input required value={flashForm.text_hi} onChange={e => setFlashForm(p => ({ ...p, text_hi: e.target.value }))} placeholder="जैसे: 🎁 सभी ऑर्डर पर फ्री डिलीवरी!" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Gradient Start Color</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" value={flashForm.color_start} onChange={e => setFlashForm(p => ({ ...p, color_start: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} />
                        <input value={flashForm.color_start} onChange={e => setFlashForm(p => ({ ...p, color_start: e.target.value }))} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Gradient Middle Color (Optional)</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" value={flashForm.color_middle || '#115E20'} onChange={e => setFlashForm(p => ({ ...p, color_middle: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} />
                        <input value={flashForm.color_middle} onChange={e => setFlashForm(p => ({ ...p, color_middle: e.target.value }))} placeholder="Optional for 3-color gradient" style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Gradient End Color</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" value={flashForm.color_end} onChange={e => setFlashForm(p => ({ ...p, color_end: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} />
                        <input value={flashForm.color_end} onChange={e => setFlashForm(p => ({ ...p, color_end: e.target.value }))} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Text Color</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" value={flashForm.text_color} onChange={e => setFlashForm(p => ({ ...p, text_color: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} />
                        <input value={flashForm.text_color} onChange={e => setFlashForm(p => ({ ...p, text_color: e.target.value }))} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Animation</label>
                      <select value={flashForm.animation} onChange={e => setFlashForm(p => ({ ...p, animation: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }}>
                        <option value="none">None (Static)</option>
                        <option value="pulse">Pulse (Scale In/Out)</option>
                        <option value="shake">Shake (Wiggle Left/Right)</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Right Pill Text (English)</label>
                      <input value={flashForm.pill_text_en} onChange={e => setFlashForm(p => ({ ...p, pill_text_en: e.target.value }))} placeholder="e.g. Free delivery ₹149+" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Right Pill Text (Hindi)</label>
                      <input value={flashForm.pill_text_hi} onChange={e => setFlashForm(p => ({ ...p, pill_text_hi: e.target.value }))} placeholder="जैसे: ₹149 से फ्री डिलीवरी" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Right Pill Icon (Emoji)</label>
                      <input value={flashForm.pill_icon} onChange={e => setFlashForm(p => ({ ...p, pill_icon: e.target.value }))} placeholder="e.g. 🎁" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Right Pill Background Color</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" value={flashForm.pill_bg_color.startsWith('#') ? flashForm.pill_bg_color : '#155e2e'} onChange={e => setFlashForm(p => ({ ...p, pill_bg_color: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} />
                        <input value={flashForm.pill_bg_color} onChange={e => setFlashForm(p => ({ ...p, pill_bg_color: e.target.value }))} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Right Pill Text Color</label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input type="color" value={flashForm.pill_text_color} onChange={e => setFlashForm(p => ({ ...p, pill_text_color: e.target.value }))} style={{ width: '40px', height: '38px', border: 'none', borderRadius: '8px', cursor: 'pointer' }} />
                        <input value={flashForm.pill_text_color} onChange={e => setFlashForm(p => ({ ...p, pill_text_color: e.target.value }))} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }} />
                      </div>
                    </div>
                  </div>

                  {/* Preview */}
                  <div style={{ 
                    background: flashForm.color_middle 
                      ? `linear-gradient(90deg, ${flashForm.color_start}, ${flashForm.color_middle}, ${flashForm.color_end})` 
                      : `linear-gradient(90deg, ${flashForm.color_start}, ${flashForm.color_end})`, 
                    color: flashForm.text_color, 
                    padding: '8px 16px', 
                    borderRadius: '8px', 
                    marginBottom: '16px', 
                    fontSize: '12px', 
                    fontWeight: '700',
                    textAlign: 'center'
                  }}>
                    Preview: {flashForm.text_en || 'Your offer text here'} | {flashForm.text_hi || 'आपका ऑफर टेक्स्ट यहाँ दिखेगा'} (Animation: {flashForm.animation.toUpperCase()})
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" style={{ background: '#34c759', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                      ✓ Publish Flash Strip
                    </button>
                    <button type="button" onClick={() => setShowFlashForm(false)} style={{ background: '#f2f2f7', color: '#1c1c1e', border: 'none', padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {flashStrips.map(p => {
                const previewBg = p.color_middle 
                  ? `linear-gradient(90deg, ${p.color_start}, ${p.color_middle}, ${p.color_end})` 
                  : `linear-gradient(90deg, ${p.color_start}, ${p.color_end})`;
                return (
                  <div key={p.id} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e5e5ea', overflow: 'hidden' }}>
                    <div style={{ background: previewBg, color: p.text_color || '#fff', padding: '12px 20px', textAlign: 'center', fontSize: '12px', fontWeight: '800' }}>
                      {p.text_hi} | {p.text_en}
                    </div>
                    <div style={{ padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#8e8e93' }}>
                        <span>🎬 Animation: <b>{p.animation.toUpperCase()}</b></span>
                        <span>🎨 Colors: {p.color_start} → {p.color_middle ? `${p.color_middle} → ` : ''}{p.color_end}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: p.is_active ? '#d4edda' : '#f8d7da', color: p.is_active ? '#155724' : '#721c24' }}>
                          {p.is_active ? '● ACTIVE (ON APP)' : '○ INACTIVE'}
                        </span>
                        <button onClick={() => toggleFlashStrip(p.id, !p.is_active)}
                          style={{ background: p.is_active ? '#f2f2f7' : '#007aff', color: p.is_active ? '#1c1c1e' : '#fff', border: 'none', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                          {p.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onClick={() => deleteFlashStrip(p.id)}
                          style={{ background: 'none', border: 'none', color: '#ff3b30', cursor: 'pointer', padding: '4px' }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {flashStrips.length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px', color: '#8e8e93', background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea' }}>
                  No flash strip offers created yet. Click "Add Flash Strip" to create one.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════ LOCAL VENDORS ════ */}
        {activeSection === 'local_vendors' && (
          <div>
            {!selectedVendor ? (
              <>
                {/* Vendor List View */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                  <h2 style={{ fontSize: '22px', fontWeight: '800', margin: 0 }}>🏪 Local Vendors Manager</h2>
                  <button onClick={() => setShowVendorForm(!showVendorForm)}
                    style={{ background: '#007aff', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Plus size={15} /> Add Vendor
                  </button>
                </div>

                {/* Local Vendor Category Overpricing Card */}
                <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '20px', marginBottom: '24px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '14px', marginTop: 0 }}>📈 Category Overpricing for Local Vendors (%)</h3>
                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                    {[
                      { code: 'cafe', name: 'Cafe ☕' },
                      { code: 'restaurant', name: 'Restaurant 🍽️' },
                      { code: 'street_food', name: 'Street Food 🛒' },
                      { code: 'hotel', name: 'Hotel 🏨' }
                    ].map(cat => {
                      const settingKey = `overprice_vendor_${cat.code}`;
                      const currentVal = settingEdits[settingKey] ?? (settings.find(s => s.key === settingKey)?.value ?? '0');
                      return (
                        <div key={cat.code} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f8f8fc', padding: '8px 12px', borderRadius: '10px', border: '1px solid #e5e5ea' }}>
                          <span style={{ fontSize: '13px', fontWeight: '600' }}>{cat.name}</span>
                          <input 
                            type="number" 
                            value={currentVal}
                            onChange={e => {
                              const val = e.target.value;
                              setSettingEdits(prev => ({ ...prev, [settingKey]: val }));
                            }}
                            style={{ width: '60px', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '13px', fontWeight: '600' }}
                          />
                          <button 
                            onClick={() => saveSetting(settingKey)}
                            disabled={settingSaving === settingKey || currentVal === (settings.find(s => s.key === settingKey)?.value ?? '0')}
                            style={{ background: '#34c759', color: '#fff', border: 'none', padding: '6px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                          >
                            {settingSaving === settingKey ? '...' : 'Save'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Vendor Search Bar */}
                <SearchBar value={vendorSearch} onChange={setVendorSearch} placeholder="Search vendors by name..." />

                {/* Category Filter */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                  {['all', 'cafe', 'restaurant', 'street_food', 'hotel'].map(c => (
                    <button key={c} onClick={() => setVendorCategoryFilter(c)}
                      style={{ padding: '6px 14px', borderRadius: '20px', border: 'none', background: vendorCategoryFilter === c ? '#007aff' : '#f2f2f7', color: vendorCategoryFilter === c ? '#fff' : '#1c1c1e', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                      {c === 'all' ? '🌐 All' : c === 'cafe' ? '☕ Cafe' : c === 'restaurant' ? '🍽️ Restaurant' : c === 'street_food' ? '🛒 Street Food' : '🏨 Hotel'}
                    </button>
                  ))}
                </div>

                {/* Add Vendor Form */}
                {showVendorForm && (
                  <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '24px', marginBottom: '24px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '18px', marginTop: 0 }}>Add New Local Vendor</h3>
                    <form onSubmit={handleAddVendor}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Name (English) *</label>
                          <input required value={vendorForm.name_en} onChange={e => setVendorForm(p => ({ ...p, name_en: e.target.value }))} placeholder="e.g. Raja's Chai Corner" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Name (Hindi) *</label>
                          <input required value={vendorForm.name_hi} onChange={e => setVendorForm(p => ({ ...p, name_hi: e.target.value }))} placeholder="जैसे: राजा की चाय की दुकान" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Category *</label>
                          <select required value={vendorForm.category} onChange={e => setVendorForm(p => ({ ...p, category: e.target.value }))}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px' }}>
                            <option value="cafe">☕ Cafe</option>
                            <option value="restaurant">🍽️ Restaurant</option>
                            <option value="street_food">🛒 Street Food</option>
                            <option value="hotel">🏨 Hotel</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Address / Location *</label>
                          <input required value={vendorForm.address} onChange={e => setVendorForm(p => ({ ...p, address: e.target.value }))} placeholder="Full address for pickup" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Phone</label>
                          <input value={vendorForm.phone} onChange={e => setVendorForm(p => ({ ...p, phone: e.target.value }))} placeholder="+91-XXXXXXXXXX" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Image URL</label>
                          <input value={vendorForm.image_url} onChange={e => setVendorForm(p => ({ ...p, image_url: e.target.value }))} placeholder="https://..." style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Platform Charge %</label>
                          <input type="number" value={vendorForm.platform_charge_percent} onChange={e => setVendorForm(p => ({ ...p, platform_charge_percent: Number(e.target.value) }))} min="0" max="50" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button type="submit" style={{ background: '#34c759', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>✓ Add Vendor</button>
                        <button type="button" onClick={() => setShowVendorForm(false)} style={{ background: '#f2f2f7', color: '#1c1c1e', border: 'none', padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Vendor List */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {localVendors
                    .filter(v => vendorCategoryFilter === 'all' || v.category === vendorCategoryFilter)
                    .filter(v => !vendorSearch || v.name_en.toLowerCase().includes(vendorSearch.toLowerCase()) || v.name_hi.includes(vendorSearch))
                    .map(v => (
                    <div key={v.id} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e5e5ea', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                      {v.image_url && <img src={v.image_url} alt={v.name_en} style={{ width: '100%', height: '120px', objectFit: 'cover' }} />}
                      <div style={{ padding: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: '800', color: '#1c1c1e' }}>{v.name_en}</div>
                            <div style={{ fontSize: '12px', color: '#8e8e93' }}>{v.name_hi}</div>
                          </div>
                          <span style={{ fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '20px', background: '#f2f2f7', color: '#3c3c3c' }}>
                            {v.category === 'cafe' ? '☕' : v.category === 'restaurant' ? '🍽️' : v.category === 'street_food' ? '🛒' : '🏨'} {v.category.replace('_', ' ')}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#8e8e93', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={10} /> {v.address}
                        </div>
                        <div style={{ fontSize: '11px', color: '#ff9500', marginBottom: '10px' }}>Platform Charge: {v.platform_charge_percent}%</div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button onClick={() => { setSelectedVendor(v); fetchVendorProducts(v.id); }}
                            style={{ background: '#007aff', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', flex: 1 }}>
                            📦 Manage Products
                          </button>
                          <button onClick={() => toggleVendorActive(v.id, !v.is_active)}
                            style={{ background: v.is_active ? '#f2f2f7' : '#34c759', color: v.is_active ? '#1c1c1e' : '#fff', border: 'none', padding: '6px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>
                            {v.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button onClick={() => deleteVendor(v.id)} style={{ background: 'none', border: 'none', color: '#ff3b30', cursor: 'pointer', padding: '4px' }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {localVendors.filter(v => vendorCategoryFilter === 'all' || v.category === vendorCategoryFilter).length === 0 && (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: '#8e8e93', background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea' }}>
                      No vendors yet. Click "Add Vendor" to add your first one.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Vendor Products Management */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <button onClick={() => { setSelectedVendor(null); setVendorProducts([]); }} style={{ background: '#f2f2f7', border: 'none', padding: '8px 14px', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    ← Back
                  </button>
                  <div>
                    <h2 style={{ fontSize: '20px', fontWeight: '800', margin: 0 }}>{selectedVendor.name_en} — Products</h2>
                    <div style={{ fontSize: '12px', color: '#8e8e93', display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={10} /> {selectedVendor.address}</div>
                  </div>
                  <button onClick={() => setShowVendorProductForm(!showVendorProductForm)}
                    style={{ marginLeft: 'auto', background: '#007aff', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Plus size={15} /> Add Product
                  </button>
                </div>

                {showVendorProductForm && (
                  <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '24px', marginBottom: '24px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px', marginTop: 0 }}>Add Product for {selectedVendor.name_en}</h3>
                    <form onSubmit={handleAddVendorProduct}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Name (English) *</label>
                          <input required value={vendorProductForm.name_en} onChange={e => setVendorProductForm(p => ({ ...p, name_en: e.target.value }))} placeholder="e.g. Masala Chai" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Name (Hindi) *</label>
                          <input required value={vendorProductForm.name_hi} onChange={e => setVendorProductForm(p => ({ ...p, name_hi: e.target.value }))} placeholder="जैसे: मसाला चाय" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Price (₹) *</label>
                          <input required type="number" value={vendorProductForm.price} onChange={e => setVendorProductForm(p => ({ ...p, price: e.target.value }))} placeholder="e.g. 15" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Image URL</label>
                          <input value={vendorProductForm.image} onChange={e => setVendorProductForm(p => ({ ...p, image: e.target.value }))} placeholder="https://..." style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Description (English)</label>
                          <input value={vendorProductForm.description_en} onChange={e => setVendorProductForm(p => ({ ...p, description_en: e.target.value }))} placeholder="Short description..." style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Description (Hindi)</label>
                          <input value={vendorProductForm.description_hi} onChange={e => setVendorProductForm(p => ({ ...p, description_hi: e.target.value }))} placeholder="संक्षिप्त विवरण..." style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button type="submit" style={{ background: '#34c759', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>✓ Add Product</button>
                        <button type="button" onClick={() => setShowVendorProductForm(false)} style={{ background: '#f2f2f7', color: '#1c1c1e', border: 'none', padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                      </div>
                    </form>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '14px' }}>
                  {vendorProducts.map(p => (
                    <div key={p.id} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e5e5ea', overflow: 'hidden' }}>
                      {p.image && <img src={p.image} alt={p.name_en} style={{ width: '100%', height: '100px', objectFit: 'cover' }} />}
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '14px', fontWeight: '800', marginBottom: '2px' }}>{p.name_en}</div>
                        <div style={{ fontSize: '12px', color: '#8e8e93', marginBottom: '6px' }}>{p.name_hi}</div>
                        <div style={{ fontSize: '16px', fontWeight: '800', color: '#34c759', marginBottom: '10px' }}>₹{p.price}</div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button onClick={() => toggleVendorProductAvailable(p.id, !p.is_available)}
                            style={{ flex: 1, background: p.is_available ? '#f2f2f7' : '#34c759', color: p.is_available ? '#1c1c1e' : '#fff', border: 'none', padding: '6px', borderRadius: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>
                            {p.is_available ? '● Available' : '○ Unavailable'}
                          </button>
                          <button onClick={() => deleteVendorProduct(p.id)} style={{ background: 'none', border: 'none', color: '#ff3b30', cursor: 'pointer', padding: '4px' }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {vendorProducts.length === 0 && (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: '#8e8e93', background: '#f8f8fc', borderRadius: '16px', border: '1px dashed #e5e5ea' }}>
                      No products yet for this vendor. Click "Add Product" to add items.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ════ CATEGORIES ════ */}
        {activeSection === 'categories' && (
          <div>
            <SectionHeader title="🏷️ Categories Management" onRefresh={fetchCategories} />

            <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea', padding: '20px', marginBottom: '24px', maxWidth: '600px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '14px', marginTop: 0 }}>Add New Category</h3>
              <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ flex: '1 1 150px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>English Name *</label>
                  <input required value={catForm.name_en} onChange={e => setCatForm(f => ({ ...f, name_en: e.target.value }))} placeholder="e.g. Pizza" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} />
                </div>
                <div style={{ flex: '1 1 150px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Hindi Name *</label>
                  <input required value={catForm.name_hi} onChange={e => setCatForm(f => ({ ...f, name_hi: e.target.value }))} placeholder="जैसे: पिज्जा" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '13px', boxSizing: 'border-box' as const }} />
                </div>
                <div style={{ width: '80px' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Icon</label>
                  <input value={catForm.icon} onChange={e => setCatForm(f => ({ ...f, icon: e.target.value }))} maxLength={2} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '20px', textAlign: 'center' }} />
                </div>
                <button type="submit" style={{ background: '#34c759', color: '#fff', border: 'none', padding: '11px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                  <Plus size={15} /> Add
                </button>
              </form>
            </div>

            <Table headers={['Icon', 'English', 'Hindi', 'Status', 'Actions']} empty="No categories found">
              {categories.map(cat => (
                <TR key={cat.id}>
                  <TD style={{ fontSize: '22px' }}>{cat.icon}</TD>
                  <TD style={{ fontWeight: '600' }}>{cat.name_en}</TD>
                  <TD style={{ fontWeight: '600' }}>{cat.name_hi}</TD>
                  <TD>
                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', background: cat.is_active ? '#d4edda' : '#f8d7da', color: cat.is_active ? '#155724' : '#721c24' }}>
                      {cat.is_active ? 'ACTIVE' : 'HIDDEN'}
                    </span>
                  </TD>
                  <TD>
                    <button onClick={() => deleteCategory(cat.id)} style={{ background: 'none', border: 'none', color: '#ff3b30', cursor: 'pointer' }}>
                      <Trash2 size={17} />
                    </button>
                  </TD>
                </TR>
              ))}
            </Table>
          </div>
        )}

        {/* ════ PLATFORM SETTINGS ════ */}
        {activeSection === 'settings' && (
          <div>
            <SectionHeader title="⚙️ Platform Settings" onRefresh={fetchSettings} />
            <div style={{ background: '#fff3cd', border: '1px solid #ffeeba', borderRadius: '12px', padding: '12px 16px', marginBottom: '20px', fontSize: '13px', color: '#856404', fontWeight: '600' }}>
              ⚠️ These settings affect the entire app. Change carefully.
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '640px' }}>
              {settings.map(setting => (
                <div key={setting.key} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e5e5ea', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#8e8e93', textTransform: 'uppercase', marginBottom: '4px' }}>{setting.label || setting.key}</div>
                    <input
                      value={settingEdits[setting.key] ?? setting.value}
                      onChange={e => setSettingEdits(prev => ({ ...prev, [setting.key]: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #e5e5ea', fontSize: '14px', fontWeight: '600', boxSizing: 'border-box' as const, background: '#f9f9f9' }}
                    />
                  </div>
                  <button
                    onClick={() => saveSetting(setting.key)}
                    disabled={settingSaving === setting.key || settingEdits[setting.key] === setting.value}
                    style={{ background: settingEdits[setting.key] === setting.value ? '#f2f2f7' : '#007aff', color: settingEdits[setting.key] === setting.value ? '#8e8e93' : '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: settingEdits[setting.key] === setting.value ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {settingSaving === setting.key ? <RefreshCw size={13} /> : <Save size={13} />}
                    {settingSaving === setting.key ? 'Saving...' : 'Save'}
                  </button>
                </div>
              ))}
              {settings.length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px', color: '#8e8e93', background: '#fff', borderRadius: '16px', border: '1px solid #e5e5ea' }}>
                  Settings not found. Please run the updated schema.sql in Supabase first.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={() => { fetchOrders(); fetchDashboard(); }}
        />
      )}

      {/* Shop Detail Modal */}
      {selectedShop && (
        <ShopModal
          shop={selectedShop}
          orders={shopOrders}
          loading={loadingShopOrders}
          onClose={() => { setSelectedShop(null); setShopOrders([]); }}
        />
      )}

      {/* Delivery Boy Detail Modal */}
      {selectedDeliveryBoy && (
        <DeliveryBoyModal
          boy={selectedDeliveryBoy}
          orders={deliveryBoyOrders}
          loading={loadingDeliveryBoyOrders}
          onClose={() => { setSelectedDeliveryBoy(null); setDeliveryBoyOrders([]); }}
          onRecordPayment={(additional) => updateDeliveryBoyPayment(selectedDeliveryBoy.id, selectedDeliveryBoy.total_paid, additional)}
        />
      )}
    </div>
  );
};
