import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SizeChartModal from '../components/SizeChartModal';
import SEO, { SITE_URL } from '../components/SEO';
import ProductPrice from '../components/ProductPrice';
import { ProductGridCard } from './Shop';
import { mediaSrcSet, mediaUrl, srcSetFallback } from '../lib/urls';
import { getProducts, getCachedProducts, findProductByParam, productPath, productSlug } from '../lib/products';
import { FALLBACK_COUPONS, getCoupons, couponBadge, couponPill, couponOfferWhere, couponAppliesToProduct, couponFinalPrice } from '../lib/coupons';
import { productSizes } from '../lib/sizes';
import { scrollToTopInstant } from '../lib/scrollRestoration';
import { trackGA4Event, trackMetaEvent, canTrackGA4, canTrackMeta, trackProductStep } from '../lib/analytics';

export default function ProductDetail({ onAddToCart, onBuyNow }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(() => {
    const list = getCachedProducts();
    if (list) {
      return findProductByParam(list, id);
    }
    return null;
  });
  const [loading, setLoading] = useState(!product);
  const [activeTab, setActiveTab] = useState('details'); // details, washcare, shipping
  const [descExpanded, setDescExpanded] = useState(false);
  const toPoints = (text, splitSentences = false) => (splitSentences ? String(text || '').replace(/\.\s+/g, '.\n') : String(text || ''))
    .split(/\n+/)
    .map((line) => line.replace(/^\s*[*•-]\s*/, '').trim())
    .filter(Boolean);
  const [selectedSize, setSelectedSize] = useState(() => {
    if (!product) return '';
    const available = productSizes(product);
    return available.length === 1 ? available[0] : '';
  });
  const [selectedSecondSize, setSelectedSecondSize] = useState(() => {
    if (!product) return '';
    const available = productSizes(product);
    return available.length === 1 ? available[0] : '';
  });
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState(() => {
    const list = getCachedProducts();
    if (list && product) {
      return list.filter(p => String(p.id) !== String(product.id));
    }
    return [];
  });
  
  const [slideIdx, setSlideIdx] = useState(0);
  const [offerCoupons, setOfferCoupons] = useState(FALLBACK_COUPONS);
  const [sizeError, setSizeError] = useState('');
  useEffect(() => { setSizeError(''); }, [selectedSize, selectedSecondSize]);

  useEffect(() => {
    let active = true;
    getCoupons().then((list) => {
      if (active) setOfferCoupons(list);
    });
    return () => { active = false; };
  }, []);
  const mobileGalleryRef = useRef(null);
  const detailsSectionRef = useRef(null);

  // Each product page step is counted once per product visit.
  const sentStepsRef = useRef(new Set());
  const productStep = useCallback((step) => {
    if (sentStepsRef.current.has(step)) return;
    if (trackProductStep(step)) sentStepsRef.current.add(step);
  }, []);

  useEffect(() => {
    sentStepsRef.current = new Set();
  }, [product?.id]);

  useEffect(() => {
    const node = detailsSectionRef.current;
    if (!product?.id || !node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        productStep('pdp_scroll_details');
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [product?.id, productStep]);

  // Sold-out size buttons are disabled and send no click, so a press on one
  // is read from the size grid around them.
  const handleSizeGridPointerDown = (event) => {
    const button = event.target?.closest?.('button');
    if (button?.disabled) productStep('pdp_soldout_size_tap');
  };

  // Guarantee scroll starts at top instantly on route change & when product is ready
  useLayoutEffect(() => {
    scrollToTopInstant();
  }, [id]);

  useEffect(() => {
    if (product) {
      scrollToTopInstant();
    }
  }, [product?.id]);

  useEffect(() => {
    let active = true;
    getProducts()
      .then(data => {
        if (!active) return;
        const found = findProductByParam(data, id);
        setProduct(found || null);
        setLoading(false);
        if (found) {
          const onlySize = productSizes(found);
          if (onlySize.length === 1) {
            setSelectedSize(prev => prev || onlySize[0]);
            setSelectedSecondSize(prev => prev || onlySize[0]);
          }
          const related = data.filter(p => String(p.id) !== String(found.id));
          setRelatedProducts(related);
        }
      })
      .catch(err => {
        console.error(err);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  // Old id URLs (shared before name URLs existed) move to the name URL,
  // keeping any tracking query such as utm_source.
  useEffect(() => {
    if (!product) return;
    const slug = productSlug(product);
    if (slug && String(id) !== slug) {
      navigate({ pathname: productPath(product), search: window.location.search, hash: window.location.hash }, { replace: true });
    }
  }, [product, id, navigate]);

  const viewedMetaProductIdRef = useRef(null);
  const viewedGA4ProductIdRef = useRef(null);

  const sendViewContentEvents = useCallback((currentProduct) => {
    if (!currentProduct || !currentProduct.id) return;
    const prodId = String(currentProduct.id);
    const variant = selectedSize || (productSizes(currentProduct)[0] || '');
    const price = Number(
      currentProduct.preorderPrice !== null && currentProduct.preorderPrice !== undefined
        ? currentProduct.preorderPrice
        : (currentProduct.price || 0)
    );

    if (viewedGA4ProductIdRef.current !== prodId && canTrackGA4()) {
      trackGA4Event('view_item', {
        currency: 'INR',
        value: price,
        items: [{
          item_id: prodId,
          item_name: currentProduct.name,
          price: price,
          quantity: 1,
          item_variant: variant
        }]
      });
      viewedGA4ProductIdRef.current = prodId;
    }

    if (viewedMetaProductIdRef.current !== prodId && canTrackMeta()) {
      try {
        const sent = trackMetaEvent('ViewContent', {
          content_ids: [prodId],
          content_type: 'product',
          content_name: currentProduct.name,
          value: price,
          currency: 'INR'
        });
        if (sent) {
          viewedMetaProductIdRef.current = prodId;
        }
      } catch {}
    }
  }, [selectedSize]);

  useEffect(() => {
    if (product?.id) {
      sendViewContentEvents(product);
    }
  }, [product?.id, sendViewContentEvents]);

  useEffect(() => {
    const handleConsentUpdate = () => {
      if (product?.id) {
        sendViewContentEvents(product);
      }
    };
    document.addEventListener('cookieyes_consent_update', handleConsentUpdate);
    return () => {
      document.removeEventListener('cookieyes_consent_update', handleConsentUpdate);
    };
  }, [product, sendViewContentEvents]);

  useEffect(() => {
    setSlideIdx(0);
    if (mobileGalleryRef.current) {
      mobileGalleryRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [id]);

  const handleMobileGalleryScroll = () => {
    const node = mobileGalleryRef.current;
    if (!node || !node.clientWidth) return;
    setSlideIdx(Math.round(node.scrollLeft / node.clientWidth));
  };

  // Rendered size buttons follow the product, not a fixed list.
  const sizeOptions = productSizes(product);

  if (loading && !product) {
    return (
      <div className="product-detail-page-container" style={{ padding: '160px 20px', textAlign: 'center', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-detail-page-container" style={{ padding: '160px 20px', textAlign: 'center', minHeight: '100vh' }}>
        <SEO title="Product Not Found | logcloth" description="The requested logcloth product could not be found." noindex canonicalPath={id ? `/product/${id}` : '/shop'} />
        <h2 style={{ fontSize: '24px', fontWeight: '900', textTransform: 'uppercase' }}>Product Not Found</h2>
        <button className="btn btn-accent" style={{ marginTop: '20px' }} onClick={() => navigate('/')}>
          Back to Shop
        </button>
      </div>
    );
  }

  const displayImages = product.imageUrls && product.imageUrls.length > 0 
    ? product.imageUrls 
    : (product.imageUrl ? [product.imageUrl] : []);
  const primaryImage = displayImages[0] || product.imageUrl || `${SITE_URL}/assets/hero_streetwear.webp`;

  // Title, description and structured data follow the same rules as the
  // server-rendered page in api/page.js - keep the two in step, or the page
  // changes its own title once JavaScript loads.
  const productColour = Array.isArray(product.colors) && product.colors.find(Boolean)
    ? String(product.colors.find(Boolean)).trim().toLowerCase()
    : '';
  const isDropDesign = Number(product?.piecesTotal || 0) > 0;
  const dropTotal = Number(product?.piecesTotal || 40);
  const seoTitle = isDropDesign
    ? `${product.name} — ${/oversized/i.test(product.name) ? '240 GSM' : 'Oversized 240 GSM Tee'} | logcloth`
    : `${product.name} | logcloth`;
  const seoDescriptionFull = isDropDesign
    ? `${product.name} — ${/oversized/i.test(product.name) ? `unisex fit${productColour ? ` in ${productColour}` : ''}` : `unisex oversized ${productColour ? `${productColour} ` : ''}tee`}, 240 GSM cotton, for men and women. One of ${dropTotal} numbered pieces from the No Permission 3.0 drop.`
    : `${product.name}${productColour ? ` in ${productColour}` : ''} — unisex tee from logcloth. Heavyweight 240 GSM cotton streetwear for men and women. ${product.description || product.desc || ''}`.replace(/\s+/g, ' ').trim();
  const productDescription = seoDescriptionFull.length <= 155
    ? seoDescriptionFull
    : `${seoDescriptionFull.slice(0, 154).replace(/\s+\S*$/, '')}…`;
  const imageAlt = productColour ? `${product.name} – ${productColour}` : product.name;
  let seoAvailability = Number(product.stock || 0) > 0 ? 'InStock' : 'OutOfStock';
  if (product.isPreorder === true) {
    if (product.soldOut === true) seoAvailability = 'SoldOut';
    else seoAvailability = product.preorderPhase === 'after' ? 'InStock' : 'PreOrder';
  }
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: displayImages.length ? displayImages : [primaryImage],
    description: productDescription,
    sku: String(product.id),
    audience: {
      '@type': 'PeopleAudience',
      suggestedGender: 'unisex'
    },
    ...(productColour ? { color: productColour } : {}),
    brand: {
      '@type': 'Brand',
      name: 'logcloth'
    },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}${productPath(product)}`,
      priceCurrency: 'INR',
      price: product.preorderPrice !== null && product.preorderPrice !== undefined ? product.preorderPrice : product.price,
      availability: `https://schema.org/${seoAvailability}`,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE_URL}/#organization` },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' }
      },
      hasMerchantReturnPolicy: product.isPreorder === true
        ? {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'IN',
          returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
          merchantReturnLink: `${SITE_URL}/refund-policy`
        }
        : {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'IN',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 7,
          restockingFee: { '@type': 'MonetaryAmount', value: 23, currency: 'INR' },
          itemDefectReturnFees: 'https://schema.org/FreeReturn',
          merchantReturnLink: `${SITE_URL}/refund-policy`
        }
    }
  };

  const chooseSize = (setSize, size) => {
    setSize(size);
    productStep('pdp_size_tap');
  };

  const handleAddToBag = () => {
    if (isChosenSoldOut) return;
    productStep('pdp_add_to_bag_tap');
    if (product.bogoOffer?.enabled) {
      if (!selectedSize || !selectedSecondSize) {
        setSizeError('Please select both sizes for the BOGO offer');
        productStep('pdp_bag_no_size');
        return;
      }
      onAddToCart(product, selectedSize, selectedSecondSize);
    } else {
      if (!selectedSize) {
        setSizeError('Please select a size first');
        productStep('pdp_bag_no_size');
        return;
      }
      onAddToCart(product, selectedSize);
    }
  };

  const handleBuyNow = () => {
    if (isChosenSoldOut) return;
    productStep('pdp_buy_now_tap');
    if (product.bogoOffer?.enabled) {
      if (!selectedSize || !selectedSecondSize) {
        setSizeError('Please select both sizes for the BOGO offer');
        productStep('pdp_bag_no_size');
        return;
      }
      onBuyNow(product, selectedSize, selectedSecondSize);
    } else {
      if (!selectedSize) {
        setSizeError('Please select a size first');
        productStep('pdp_bag_no_size');
        return;
      }
      onBuyNow(product, selectedSize);
    }
  };

  // Numbered drop: every field below is decided by the server.
  const isDrop = product.isPreorder === true;
  const isDropAllSizesZero = Boolean(
    isDrop &&
    product.sizes &&
    typeof product.sizes === 'object' &&
    !Array.isArray(product.sizes) &&
    Object.keys(product.sizes).length > 0 &&
    Object.values(product.sizes).every(count => Number(count) <= 0)
  );
  // Pieces sold offline only come off the size stock, never off the numbered
  // pieces, so never show more pieces left than there is stock.
  const sizeStockTotal = product.sizes && typeof product.sizes === 'object' && !Array.isArray(product.sizes)
    ? Object.values(product.sizes).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0)
    : Number(product.stock ?? Infinity);
  const dropPiecesLeft = Math.min(Math.max(0, Number(product.piecesTotal) - Number(product.piecesClaimed || 0)), sizeStockTotal);
  const dropNotOpen = isDrop && product.preorderPhase === 'before';
  const dropSoldOut = isDrop && (product.soldOut === true || isDropAllSizesZero);
  const dropBlocked = dropNotOpen || dropSoldOut;
  const dropOpensLabel = dropNotOpen && product.preorderOpensAt
    ? new Date(product.preorderOpensAt).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit'
    }).replace('/', '.')
    : '';
  let dropButtonLabel = '';
  if (dropSoldOut) dropButtonLabel = 'SOLD OUT';
  else if (dropNotOpen) dropButtonLabel = dropOpensLabel ? `OPENS ${dropOpensLabel.toUpperCase()}` : 'OPENING SOON';

  // Helper check if size is available in stock
  const isSizeAvailable = (size) => {
    if (!product.sizes || product.soldOut) return false;
    if (Array.isArray(product.sizes)) {
      return product.sizes.includes(size);
    }
    return product.sizes[size] !== undefined && Number(product.sizes[size]) > 0;
  };

  const hasActivePreorderDiscount = Boolean(
    isDrop &&
    product.preorderPrice !== null &&
    product.preorderPrice !== undefined &&
    Number(product.preorderDiscount) > 0
  );
  const isRegularSoldOut = Boolean(
    product.soldOut === true ||
    (
      product.sizes &&
      typeof product.sizes === 'object' &&
      !Array.isArray(product.sizes) &&
      Object.keys(product.sizes).length > 0
        ? Object.values(product.sizes).every(count => Number(count) <= 0)
        : Number(product.stock || 0) <= 0
    )
  );
  const isProductSoldOut = isDrop ? dropSoldOut : isRegularSoldOut;
  const showOfferCard = !hasActivePreorderDiscount && !isProductSoldOut;

  const isChosenSoldOut = product.bogoOffer?.enabled
    ? Boolean((selectedSize && !isSizeAvailable(selectedSize)) || (selectedSecondSize && !isSizeAvailable(selectedSecondSize)))
    : Boolean(selectedSize && !isSizeAvailable(selectedSize));
  // Every size gone: say so on the buttons straight away, since a sold-out
  // size cannot be picked and isChosenSoldOut alone would never turn true.
  const showSoldOutButtons = isChosenSoldOut || isProductSoldOut;

  return (
    <div className="product-detail-page-container">
      <SEO
        title={seoTitle}
        description={productDescription}
        image={primaryImage}
        type="product"
        canonicalPath={productPath(product)}
        jsonLd={productJsonLd}
      />
      <div className="container">
        <div className="product-detail-layout">
          
          {/* Left Side: Product Gallery (Shows all images stacked vertically in log/long line form) */}
          <div className="product-detail-gallery product-detail-gallery-desktop">
            {displayImages.length > 0 ? (
              displayImages.map((imgUrl, idx) => (
                <div 
                  key={idx} 
                  className="main-display-image-frame"
                  style={{ display: 'flex', height: 'auto', aspectRatio: 'auto' }}
                >
                  <img 
                    src={mediaUrl(imgUrl)} 
                    srcSet={mediaSrcSet(imgUrl)}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    onError={srcSetFallback}
                    alt={idx === 0 ? imageAlt : `${imageAlt} (view ${idx + 1})`} 
                    className="main-detail-img" 
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchpriority={idx === 0 ? 'high' : 'auto'}
                    decoding="async"
                    style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '12px' }}
                  />
                </div>
              ))
            ) : (
              <div className="main-display-image-frame">
                <div className={`product-graphic ${product.graphicClass}`} style={{ width: '100%', height: '100%', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div className={product.printClass} style={{ fontSize: '24px', fontWeight: '900', textTransform: 'uppercase' }}>{product.printText}</div>
                </div>
              </div>
            )}
          </div>

          <div className="product-detail-gallery-mobile">
            {displayImages.length > 0 ? (
              <div className="main-display-image-frame mobile-swipe-frame">
                <div
                  ref={mobileGalleryRef}
                  className="mobile-gallery-scroll"
                  onScroll={handleMobileGalleryScroll}
                >
                  {displayImages.map((imgUrl, idx) => (
                    <div className="mobile-gallery-slide" key={`${imgUrl}-${idx}`}>
                      <img
                        src={mediaUrl(imgUrl)}
                        srcSet={mediaSrcSet(imgUrl)}
                        sizes="100vw"
                        onError={srcSetFallback}
                        alt={idx === 0 ? imageAlt : `${imageAlt} (view ${idx + 1})`}
                        className="main-detail-img"
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        fetchpriority={idx === 0 ? 'high' : 'auto'}
                        decoding="async"
                      />
                    </div>
                  ))}
                </div>
                <div className="mobile-gallery-count">
                  {slideIdx + 1} / {displayImages.length}
                </div>
              </div>
            ) : (
              <div className="main-display-image-frame mobile-swipe-frame">
                <div className={`product-graphic ${product.graphicClass}`} style={{ width: '100%', height: '100%', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div className={product.printClass} style={{ fontSize: '24px', fontWeight: '900', textTransform: 'uppercase' }}>{product.printText}</div>
                </div>
              </div>
            )}
          </div>

          {/* Right Side: Product Configuration Info */}
          <div className="product-detail-config">
            <div className="detail-header-meta">
              <h1 className="detail-product-title">{product.name}</h1>
              {product.bogoOffer?.enabled && (
                <div className="product-offer-badge detail-offer-badge">
                  {product.bogoOffer.label || 'BOGO OFFER'}
                </div>
              )}
              <div className="detail-price-row">
                {isDrop && product.preorderPrice !== null && product.preorderPrice !== undefined ? (
                  <div className="detail-product-prices">
                    <div className="product-price-line">
                      <span className="detail-product-price">₹{Number(product.preorderPrice).toLocaleString('en-IN')}</span>
                      <span className="price-original detail-price-original">₹{Number(product.price).toLocaleString('en-IN')}</span>
                    </div>
                    <span className="preorder-note">pre-order · ₹{product.preorderDiscount} off per piece</span>
                  </div>
                ) : (
                  <ProductPrice
                    product={product}
                    className="detail-product-prices"
                    currentClassName="detail-product-price"
                    originalClassName="price-original detail-price-original"
                  />
                )}
                {(isDrop || isDropDesign) && product.preorderPhase === 'after' && (
                  <span className="product-tag tag-best detail-new-drop-tag">NEW DROP</span>
                )}
              </div>
              {isDrop && Number(product.piecesTotal) > 0 && (
                <div className="drop-claimed-count">
                  {dropPiecesLeft} of {product.piecesTotal} left
                </div>
              )}
            </div>

            {product.bogoOffer?.enabled ? (
              <>
                {/* Size Selector 1 */}
                <div className="detail-size-selector-section">
                  <div className="size-selector-header-row">
                    <span className="size-section-label">Select First Size</span>
                    <button 
                      className="size-guide-trigger-btn"
                      onClick={() => { setShowSizeChart(true); productStep('pdp_size_chart_open'); }}
                    >
                      Size Guide
                    </button>
                  </div>

                  <div className="detail-size-options-grid" onPointerDown={handleSizeGridPointerDown}>
                    {sizeOptions.map(size => {
                      const isAvailable = isSizeAvailable(size);
                      return (
                        <button
                          key={size}
                          className={`detail-size-option-btn ${selectedSize === size ? 'selected' : ''} ${!isAvailable ? 'disabled' : ''}`}
                          onClick={() => isAvailable && chooseSize(setSelectedSize, size)}
                          disabled={!isAvailable}
                          aria-label={isAvailable ? `First item size ${size}` : `First item size ${size}, sold out`}
                          aria-pressed={selectedSize === size}
                          style={!isAvailable ? { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } : undefined}
                        >
                          <span className="size-name">{size}</span>
                          {!isAvailable && <span className="size-stock-status is-sold-out">Sold Out</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Size Selector 2 */}
                <div className="detail-size-selector-section" style={{ marginTop: '20px' }}>
                  <div className="size-selector-header-row">
                    <span className="size-section-label">Select Second Size (BOGO Free Piece)</span>
                  </div>

                  <div className="detail-size-options-grid" onPointerDown={handleSizeGridPointerDown}>
                    {sizeOptions.map(size => {
                      const isAvailable = isSizeAvailable(size);
                      return (
                        <button
                          key={size}
                          className={`detail-size-option-btn ${selectedSecondSize === size ? 'selected' : ''} ${!isAvailable ? 'disabled' : ''}`}
                          onClick={() => isAvailable && chooseSize(setSelectedSecondSize, size)}
                          disabled={!isAvailable}
                          aria-label={isAvailable ? `Second item size ${size}` : `Second item size ${size}, sold out`}
                          aria-pressed={selectedSecondSize === size}
                          style={!isAvailable ? { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } : undefined}
                        >
                          <span className="size-name">{size}</span>
                          {!isAvailable && <span className="size-stock-status is-sold-out">Sold Out</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              /* Original Size Selector */
              <div className="detail-size-selector-section">
                <div className="size-selector-header-row">
                  <span className="size-section-label">Select Size</span>
                  <button 
                    className="size-guide-trigger-btn"
                    onClick={() => { setShowSizeChart(true); productStep('pdp_size_chart_open'); }}
                  >
                    Size Guide
                  </button>
                </div>

                <div className="detail-size-options-grid" onPointerDown={handleSizeGridPointerDown}>
                  {sizeOptions.map(size => {
                    const isAvailable = isSizeAvailable(size);
                    return (
                      <button
                        key={size}
                        className={`detail-size-option-btn ${selectedSize === size ? 'selected' : ''} ${!isAvailable ? 'disabled' : ''}`}
                        onClick={() => isAvailable && chooseSize(setSelectedSize, size)}
                        disabled={!isAvailable}
                        aria-label={isAvailable ? `Size ${size}` : `Size ${size}, sold out`}
                        aria-pressed={selectedSize === size}
                        style={!isAvailable ? { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } : undefined}
                      >
                        <span className="size-name">{size}</span>
                        {!isAvailable && <span className="size-stock-status is-sold-out">Sold Out</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CTA Buy Buttons */}
            {sizeError && <p className="size-error" role="alert">{sizeError}</p>}
            {dropBlocked ? (
              <div className="detail-actions-row">
                <button className={`detail-action-btn btn-add-bag${dropSoldOut ? ' is-sold-out' : ''}`} disabled>
                  {dropButtonLabel}
                </button>
              </div>
            ) : (
              <div className="detail-actions-row">
                <button 
                  className={`detail-action-btn btn-add-bag${showSoldOutButtons ? ' is-sold-out' : ''}`} 
                  disabled={showSoldOutButtons} 
                  onClick={handleAddToBag}
                >
                  {showSoldOutButtons ? 'SOLD OUT' : 'ADD TO BAG'}
                </button>
                <button 
                  className={`detail-action-btn btn-buy-now${showSoldOutButtons ? ' is-sold-out' : ''}`} 
                  disabled={showSoldOutButtons} 
                  onClick={handleBuyNow}
                >
                  {showSoldOutButtons ? 'SOLD OUT' : 'BUY NOW'}
                </button>
              </div>
            )}

            {!showSoldOutButtons && !(isDrop && product.preorderPhase !== 'after') && (
              <p className="product-delivery-line">
                Order today, delivery by <strong>{new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}</strong>
              </p>
            )}

            <p className="product-policy-line">
              {isDrop
                ? (product.preorderPhase === 'after'
                  ? (
                    <>
                      ready stock · dispatched in 1–3 days · COD available · free shipping
                      <span className="product-support-line">free size exchange with doorstep pickup · 7-day returns with a full refund</span>
                    </>
                  )
                  : 'pre-order: size exchange only within 7 days.')
                : 'free shipping · free pan-india exchange · 7-day returns with a full refund.'}
              <span className="product-support-line">
                Questions? <a href={`https://wa.me/917878623123?text=${encodeURIComponent(`Hi logcloth, I have a question about ${product.name}.`)}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
              </span>
            </p>

            {/* PRODUCT OFFER CARDS - the coupons managed in Admin > Coupons, no drop facts */}
            {showOfferCard && offerCoupons.some((def) => couponAppliesToProduct(def, product.id)) && (
              <div className="product-offer-cards-container">
                {offerCoupons.filter((def) => couponAppliesToProduct(def, product.id)).map((def) => {
                  const onPreorderPrice = isDrop && product.preorderPrice !== null && product.preorderPrice !== undefined;
                  const finalPrice = onPreorderPrice ? null : couponFinalPrice(def, product.price);
                  return (
                    <div className="product-offer-card product-offer-card-promo" key={def.code}>
                      <div className="product-offer-pill">{couponPill(def)}</div>
                      <h3 className="product-offer-headline">{couponBadge(def)}</h3>
                      <p className="product-offer-text">
                        {finalPrice !== null ? (
                          <>Pay ₹{finalPrice.toLocaleString('en-IN')} with code <span className="product-offer-highlight">{def.code}</span>{couponOfferWhere(def)}.</>
                        ) : (
                          <>Use code <span className="product-offer-highlight">{def.code}</span> at checkout{couponOfferWhere(def)}.</>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tabbed Info Description */}
            <div className="detail-info-tabs-card" ref={detailsSectionRef}>
              <div className="detail-tabs-header">
                <button 
                  className={`detail-tab-btn ${activeTab === 'details' ? 'active' : ''}`}
                  onClick={() => setActiveTab('details')}
                >
                  Details & Description
                </button>
                <button 
                  className={`detail-tab-btn ${activeTab === 'washcare' ? 'active' : ''}`}
                  onClick={() => setActiveTab('washcare')}
                >
                  Washcare
                </button>
                <button 
                  className={`detail-tab-btn ${activeTab === 'shipping' ? 'active' : ''}`}
                  onClick={() => setActiveTab('shipping')}
                >
                  Shipping
                </button>
              </div>

              <div className="detail-tabs-content">
                {activeTab === 'details' && (
                  <div className="tab-details-view" style={{ whiteSpace: 'pre-line' }}>
                    {/* Admin-defined specification rows, if this product has any. */}
                    {Array.isArray(product.specifications) && product.specifications.length > 0 && (
                      <div className="details-list-block" style={{ marginBottom: '15px' }}>
                        <strong>Specifications</strong>
                        <ul>
                          {product.specifications.map((spec, index) => (
                            <li key={`${spec.label}-${index}`}>{spec.label}: {spec.value}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {product.details ? (
                      <div>
                        <ul className="detail-points">
                          {toPoints(product.details).map((point, index) => <li key={index}>{point}</li>)}
                        </ul>
                        {product.desc && (
                          <div className="description-text-block detail-desc-block">
                            <strong>Description</strong>
                            <p className={descExpanded ? '' : 'detail-desc-clamp'}>{product.desc}</p>
                            {String(product.desc).length > 110 && (
                              <button type="button" className="detail-desc-toggle" onClick={() => setDescExpanded((open) => !open)}>
                                {descExpanded ? 'Show less' : 'Read more'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="details-list-block">
                          <strong>Details</strong>
                          <ul>
                            <li>Heavyweight 240 GSM cotton.</li>
                            <li>Double Bio Washed.</li>
                            <li>High Density DTF printing.</li>
                            <li>Oversized Fit / Half Sleeve design.</li>
                          </ul>
                        </div>
                        <div className="description-text-block" style={{ marginTop: '15px' }}>
                          <strong>Description</strong>
                          <p>{product.desc || 'Unisex oversized graphic t-shirt in heavyweight 240 GSM cotton for men and women.'}</p>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'washcare' && (
                  <div className="tab-washcare-view" style={{ whiteSpace: 'pre-line' }}>
                    {product.washcare ? (
                      <ul className="detail-points">
                        {toPoints(product.washcare).map((point, index) => <li key={index}>{point}</li>)}
                      </ul>
                    ) : (
                      <ul>
                        <li>Cold machine wash inside out.</li>
                        <li>Do not bleach or dry clean.</li>
                        <li>Iron inside out on low heat settings.</li>
                        <li>Do not tumble dry.</li>
                      </ul>
                    )}
                  </div>
                )}

                {activeTab === 'shipping' && (
                  <div className="tab-shipping-view" style={{ whiteSpace: 'pre-line' }}>
                    <ul className="detail-points">
                      {toPoints(product.shipping || 'Free standard shipping across India. Standard orders are dispatched within 1–3 business days and delivered within 3–5 business days after dispatch. Easy exchanges and hassle-free returns within 7 days of delivery.', true).map((point, index) => <li key={index}>{point}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* You may also like Section */}
        {relatedProducts.length > 0 && (
          <div className="related-products-section" style={{ marginTop: '80px', borderTop: '1px solid var(--grey-light)', paddingTop: '40px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '900', textTransform: 'uppercase', marginBottom: '30px', textAlign: 'center', letterSpacing: '0.05em' }}>You May Also Like</h2>
            <div className="related-products-row">
              {relatedProducts.map(p => (
                <ProductGridCard 
                  key={p.id}
                  product={p}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          </div>
        )}

      </div>

      <SizeChartModal 
        isOpen={showSizeChart} 
        onClose={() => setShowSizeChart(false)} 
        sizeChart={product?.sizeChart}
      />
    </div>
  );
}
