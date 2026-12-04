import React, { useState, useEffect } from 'react';
import SizeChartModal from './SizeChartModal';
import ProductPrice from './ProductPrice';
import { lockBodyScroll, unlockBodyScroll } from '../lib/scrollLock';
import { productSizes } from '../lib/sizes';

export default function SizePopup({ isOpen, onClose, product, onAddToBag, onBuyNow }) {
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedSecondSize, setSelectedSecondSize] = useState('');
  const [showChart, setShowChart] = useState(false);
  const [sizeError, setSizeError] = useState('');

  useEffect(() => {
    setSizeError('');
  }, [selectedSize, selectedSecondSize]);

  useEffect(() => {
    if (isOpen) {
      lockBodyScroll();
      setSelectedSize(''); // Reset size selection on open
      setSelectedSecondSize('');
      setSizeError('');
    }
    return () => {
      if (isOpen) unlockBodyScroll();
    };
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  // Sizes come from the product, so XXL / XS / Free Size all work.
  const sizesList = productSizes(product);

  const isDrop = product.isPreorder === true;

  // Size stocks helper
  const getStockForSize = (size) => {
    if (isDrop) {
      if (product.soldOut) return 0;
      if (product.sizes) {
        return product.sizes[size] !== undefined ? Number(product.sizes[size]) : 0;
      }
      return 0;
    }
    if (product.sizes) {
      return product.sizes[size] !== undefined ? product.sizes[size] : 0;
    }
    // Fallback if older product schema
    return product.stock > 0 ? 10 : 0;
  };

  const handleAdd = () => {
    if (product.bogoOffer?.enabled) {
      if (!selectedSize || !selectedSecondSize) {
        setSizeError('Please select both sizes for the BOGO offer');
        return;
      }
      onAddToBag(product, selectedSize, selectedSecondSize);
    } else {
      if (!selectedSize) {
        setSizeError('Please select a size first');
        return;
      }
      onAddToBag(product, selectedSize);
    }
    onClose();
  };

  const handleBuy = () => {
    if (product.bogoOffer?.enabled) {
      if (!selectedSize || !selectedSecondSize) {
        setSizeError('Please select both sizes for the BOGO offer');
        return;
      }
      onBuyNow(product, selectedSize, selectedSecondSize);
    } else {
      if (!selectedSize) {
        setSizeError('Please select a size first');
        return;
      }
      onBuyNow(product, selectedSize);
    }
    onClose();
  };

  return (
    <>
      <div className="size-popup-overlay" onClick={onClose}>
        <div className="size-popup" onClick={(e) => e.stopPropagation()}>
          <button className="size-popup-close" onClick={onClose} aria-label="Close size selector">&times;</button>
          
          <div className="size-popup-content">
            <h2 className="size-popup-title">{product.name}</h2>
            {product.bogoOffer?.enabled && (
              <div className="product-offer-badge size-popup-offer-badge">
                {product.bogoOffer.label || 'BOGO OFFER'}
              </div>
            )}
            <ProductPrice
              product={product}
              className="size-popup-prices"
              currentClassName="size-popup-price"
            />
            <p className="size-popup-desc">{product.desc}</p>
            


            {product.bogoOffer?.enabled ? (
              <>
                {/* Size Selector 1 */}
                <div className="size-selection-area">
                  <div className="size-selection-header">
                    <span className="select-size-label">Select First Size</span>
                    <button 
                      className="size-guide-btn" 
                      onClick={() => setShowChart(true)}
                    >
                      Size Guide
                    </button>
                  </div>

                  <div className="size-buttons-grid">
                    {sizesList.map(size => {
                      const stock = getStockForSize(size);
                      const isOutOfStock = stock <= 0;
                      
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => setSelectedSize(size)}
                          className={`size-select-btn ${selectedSize === size ? 'active' : ''} ${isOutOfStock ? 'disabled' : ''}`}
                        >
                          <span className="size-name">{size}</span>
                          <span className={`size-stock-status${isOutOfStock ? ' is-sold-out' : ''}`}>
                            {isOutOfStock ? 'Sold Out' : isDrop ? (product.preorderPhase === 'after' ? 'New Drop' : 'Pre-order') : `${stock} left`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Size Selector 2 */}
                <div className="size-selection-area" style={{ marginTop: '20px' }}>
                  <div className="size-selection-header">
                    <span className="select-size-label">Select Second Size (BOGO Free Piece)</span>
                  </div>

                  <div className="size-buttons-grid">
                    {sizesList.map(size => {
                      const stock = getStockForSize(size);
                      const isOutOfStock = stock <= 0;
                      
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => setSelectedSecondSize(size)}
                          className={`size-select-btn ${selectedSecondSize === size ? 'active' : ''} ${isOutOfStock ? 'disabled' : ''}`}
                        >
                          <span className="size-name">{size}</span>
                          <span className={`size-stock-status${isOutOfStock ? ' is-sold-out' : ''}`}>
                            {isOutOfStock ? 'Sold Out' : isDrop ? (product.preorderPhase === 'after' ? 'New Drop' : 'Pre-order') : `${stock} left`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              /* Original Size Selector */
              <div className="size-selection-area">
                <div className="size-selection-header">
                  <span className="select-size-label">Select Size</span>
                  <button 
                    className="size-guide-btn" 
                    onClick={() => setShowChart(true)}
                  >
                    Size Guide
                  </button>
                </div>

                <div className="size-buttons-grid">
                  {sizesList.map(size => {
                    const stock = getStockForSize(size);
                    const isOutOfStock = stock <= 0;
                    
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => setSelectedSize(size)}
                        className={`size-select-btn ${selectedSize === size ? 'active' : ''} ${isOutOfStock ? 'disabled' : ''}`}
                      >
                        <span className="size-name">{size}</span>
                        <span className={`size-stock-status${isOutOfStock ? ' is-sold-out' : ''}`}>
                          {isOutOfStock ? 'Sold Out' : isDrop ? (product.preorderPhase === 'after' ? 'New Drop' : 'Pre-order') : `${stock} left`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {sizeError && <p className="size-error" role="alert">{sizeError}</p>}
            <div className="size-popup-actions">
              <button className="btn btn-outline" onClick={handleAdd}>
                ADD TO BAG
              </button>
              <button className="btn btn-accent" onClick={handleBuy}>
                BUY NOW
              </button>
            </div>
          </div>
        </div>
      </div>

      <SizeChartModal 
        isOpen={showChart} 
        onClose={() => setShowChart(false)} 
        sizeChart={product?.sizeChart}
      />
    </>
  );
}
