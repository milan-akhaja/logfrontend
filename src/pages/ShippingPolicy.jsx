import React from 'react';

export default function ShippingPolicy() {
  return (
    <div className="policy-page-container" style={{ padding: '140px 20px', maxWidth: '850px', margin: '0 auto', color: 'var(--ink)' }}>
      <h1 style={{ fontSize: '32px', fontWeight: '900', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '-0.5px' }}>Shipping Policy</h1>
      <p style={{ color: 'var(--grey-muted)', fontSize: '14px', marginBottom: '30px' }}>Last Updated: December 2026</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', lineHeight: '1.7', fontSize: '15px' }}>
        <section style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase' }}>Courier Partners</h2>
          <p>
            Orders are shipped through registered domestic courier companies, logistics partners, and/or speed post services within India.
          </p>
        </section>

        <section style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase' }}>Dispatch Timeline</h2>
          <p>
            Regular products and ready-stock numbered drop pieces (like No Permission 3.0) are dispatched within 1–3 business days of order confirmation and/or payment, and usually delivered within 3–5 business days after dispatch. Pieces ordered during a pre-order window ship once production is complete. Exact delivery time depends on the courier company and your PIN code.
          </p>
        </section>

        <section style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase' }}>Delivery Responsibility</h2>
          <p>
            LOG shall not be liable for delay in delivery caused by courier companies, logistics providers, postal authorities, weather, strikes, operational disruptions, or events beyond our reasonable control.
          </p>
        </section>

        <section style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase' }}>Delivery Address</h2>
          <p>
            Delivery of all orders will be made to the address provided by the customer at the time of purchase. Please ensure your name, phone number, PIN code, and complete shipping address are accurate before placing the order.
          </p>
        </section>

        <section style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase' }}>Shipping Charges</h2>
          <p>
            Shipping is free on all orders.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase' }}>Delivery Confirmation & Support</h2>
          <p>
            Delivery updates and order confirmation may be shared on the email ID or phone number provided during checkout. For shipping support, contact <a href="mailto:contact@logcloth.com" style={{ fontWeight: '700', color: 'var(--ink)', textDecoration: 'underline' }}>contact@logcloth.com</a>.
          </p>
        </section>
      </div>
    </div>
  );
}
