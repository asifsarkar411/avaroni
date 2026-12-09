'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { getImageUrl } from '@/utils/image';
import { calculateDiscountedPrice, formatDiscountTag } from '@/utils/price';
import { getProductUrl } from '@/utils/product';
import { getProductColors } from '@/utils/color';

export default function ProductDetailPage() {
    const params = useParams();
    const router = useRouter();
    const slug = params?.slug;
    const { addToCart } = useCart();
    const { toggleWishlist, isInWishlist } = useWishlist();

    const [loading, setLoading] = useState(true);
    const [product, setProduct] = useState(null);
    const [relatedProducts, setRelatedProducts] = useState([]);

    const [selectedSize, setSelectedSize] = useState('');
    const [selectedColour, setSelectedColour] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [activeTab, setActiveTab] = useState('DESCRIPTION');

    // Review state
    const [reviewName, setReviewName] = useState('');
    const [reviewComment, setReviewComment] = useState('');
    const [reviewRating, setReviewRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);

    useEffect(() => {
        if (!slug) return;
        let cancelled = false;

        async function fetchProduct() {
            setLoading(true);
            try {
                const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, { cache: 'no-store' });
                const data = await res.json();
                if (!cancelled && data.success && data.product) {
                    setProduct(data.product);
                    setSelectedSize('');
                    const parsedColors = getProductColors(data.product);
                    setSelectedColour(parsedColors.length > 0 ? parsedColors[0].name : '');
                    setQuantity(1);
                    setActiveTab('DESCRIPTION');

                    if (Array.isArray(data.relatedProducts) && data.relatedProducts.length > 0) {
                        setRelatedProducts(data.relatedProducts.slice(0, 4));
                    } else if (data.product.category) {
                        const relRes = await fetch(`/api/products?category=${encodeURIComponent(data.product.category)}&limit=5`);
                        const relData = await relRes.json();
                        if (!cancelled && relData.success) {
                            setRelatedProducts(relData.products.filter(p => p._id !== data.product._id).slice(0, 4));
                        }
                    }
                } else if (!cancelled) {
                    setProduct(null);
                }
            } catch (err) {
                console.error('Failed to fetch product details:', err);
                if (!cancelled) setProduct(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchProduct();
        return () => { cancelled = true; };
    }, [slug]);

    const handleAddToCart = () => {
        if (!product) return;
        const colors = getProductColors(product);
        const activeColor = colors.find(c => c.name === selectedColour) || null;
        const activePrice = (activeColor && activeColor.price > 0) ? activeColor.price : product.price;
        addToCart(product, quantity, selectedSize, selectedColour, activePrice);
    };

    const handleBuyNow = () => {
        if (!product) return;
        const colors = getProductColors(product);
        const activeColor = colors.find(c => c.name === selectedColour) || null;
        const activePrice = (activeColor && activeColor.price > 0) ? activeColor.price : product.price;
        addToCart(product, quantity, selectedSize, selectedColour, activePrice);
        router.push('/checkout');
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!reviewName.trim() || !reviewComment.trim()) {
            alert('Please enter your name and comment.');
            return;
        }

        setIsSubmittingReview(true);
        try {
            const response = await fetch('/api/reviews', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productId: product._id,
                    productName: product.name,
                    reviewerName: reviewName.trim(),
                    rating: reviewRating,
                    comment: reviewComment.trim()
                })
            });
            const data = await response.json();
            if (data.success) {
                alert(data.message || 'Thank you! Your review has been submitted for admin approval.');
                setReviewName('');
                setReviewComment('');
                setReviewRating(5);
            } else {
                alert(data.message || 'Failed to submit review.');
            }
        } catch (error) {
            console.error('Error submitting review:', error);
            alert('Failed to submit review.');
        } finally {
            setIsSubmittingReview(false);
        }
    };

    if (loading) {
        return (
            <div style={{ maxWidth: '1200px', margin: '30px auto', padding: '0 20px', minHeight: '65vh' }}>
                <div className="product-modal-body modal-two-column" style={{ background: '#fff', borderRadius: '14px', padding: '24px', border: '1px solid #eee' }}>
                    <div className="skeleton-shimmer" style={{ width: '100%', aspectRatio: '4/5', borderRadius: '10px' }}></div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '10px' }}>
                        <div className="skeleton-shimmer" style={{ width: '75%', height: '32px', borderRadius: '6px' }}></div>
                        <div className="skeleton-shimmer" style={{ width: '40%', height: '20px', borderRadius: '6px' }}></div>
                        <div className="skeleton-shimmer" style={{ width: '35%', height: '34px', borderRadius: '6px' }}></div>
                        <div className="skeleton-shimmer" style={{ width: '100%', height: '48px', borderRadius: '6px', marginTop: '20px' }}></div>
                    </div>
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div style={{ maxWidth: '800px', margin: '60px auto', padding: '40px 20px', textAlign: 'center', minHeight: '55vh' }}>
                <h2 style={{ fontSize: '1.8rem', marginBottom: '12px', color: '#111' }}>Product Not Found</h2>
                <p style={{ color: '#666', marginBottom: '24px' }}>The product you are looking for may have been removed or is unavailable.</p>
                <Link href="/" className="btn" style={{ display: 'inline-block', padding: '12px 28px', background: '#111', color: '#fff', borderRadius: '6px', textDecoration: 'none', fontWeight: '600' }}>
                    Back to Home
                </Link>
            </div>
        );
    }

    const productColors = getProductColors(product);
    const activeColorVar = productColors.find(c => c.name === selectedColour) || null;
    const activeBasePrice = (activeColorVar && activeColorVar.price > 0) ? activeColorVar.price : product.price;
    const activeStock = (Array.isArray(product.colorVariations) && product.colorVariations.length > 0 && activeColorVar)
        ? activeColorVar.stock
        : product.stockQuantity;
    const isOutOfStock = product.isAvailable === false || activeStock <= 0;

    const discountTag = formatDiscountTag(product.discountType, product.discountValue);
    const finalPrice = calculateDiscountedPrice(activeBasePrice, product.discountType, product.discountValue);

    return (
        <div style={{ maxWidth: '1200px', margin: '24px auto 60px', padding: '0 20px', minHeight: '65vh' }}>
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#666', marginBottom: '20px', flexWrap: 'wrap' }}>
                <Link href="/" style={{ color: '#666', textDecoration: 'none' }}>Home</Link>
                <span>/</span>
                {product.category && (
                    <>
                        <Link href={`/category/${encodeURIComponent(product.category)}`} style={{ color: '#666', textDecoration: 'none', textTransform: 'capitalize' }}>
                            {product.category}
                        </Link>
                        <span>/</span>
                    </>
                )}
                <span style={{ color: '#111', fontWeight: '600' }}>{product.name}</span>
            </nav>

            <div style={{ background: '#fff', borderRadius: '14px', padding: 'clamp(16px, 3vw, 32px)', border: '1px solid #eee', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                <div className="product-modal-body modal-two-column">
                    <div className="modal-left-column" style={{ position: 'relative' }}>
                        {discountTag && (
                            <div style={{ position: 'absolute', top: '15px', left: '15px', background: '#3b82f6', color: 'white', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', fontSize: '13px', fontWeight: 'bold', zIndex: 2 }}>
                                {discountTag}
                            </div>
                        )}
                        <button
                            type="button"
                            className="wishlist-card-btn"
                            title="Save to Wishlist"
                            onClick={() => toggleWishlist(product)}
                            style={{ position: 'absolute', top: '15px', right: '15px', zIndex: 2, color: isInWishlist(product._id) ? '#e60050' : '#888' }}
                        >
                            <i className={isInWishlist(product._id) ? 'fas fa-heart' : 'far fa-heart'}></i>
                        </button>
                        <img
                            src={getImageUrl(product.imageUrl)}
                            alt={product.name}
                            style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '4/5', objectFit: 'cover', borderRadius: '10px' }}
                        />
                    </div>

                    <div className="modal-right-column">
                        <h1 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 'bold', margin: '0 0 12px 0', color: '#111' }}>{product.name}</h1>

                        <div className="modal-meta-row" style={{ display: 'flex', gap: '15px', fontSize: '13px', color: '#555', marginBottom: '10px', flexWrap: 'wrap' }}>
                            <div>
                                <strong>Availability:</strong>{' '}
                                <span style={{ background: isOutOfStock ? '#fee2e2' : '#d1fae5', color: isOutOfStock ? '#991b1b' : '#065f46', padding: '2px 8px', borderRadius: '4px', fontWeight: '600' }}>
                                    {isOutOfStock ? 'Out of Stock' : `In Stock${activeStock > 0 ? ` (${activeStock})` : ''}`}
                                </span>
                            </div>
                            <div><strong>SKU:</strong> {product._id.substring(0, 6).toUpperCase()}</div>
                        </div>

                        <div style={{ fontSize: '13px', color: '#555', marginBottom: '20px' }}>
                            <strong>Category:</strong>{' '}
                            <Link href={`/category/${encodeURIComponent(product.category)}`} style={{ textTransform: 'capitalize', color: '#111', textDecoration: 'underline' }}>
                                {product.category}
                            </Link>
                        </div>

                        <div className="modal-price-area" style={{ marginBottom: '20px' }}>
                            {discountTag ? (
                                <>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#111' }}>৳ {finalPrice}</span>
                                        <span style={{ textDecoration: 'line-through', color: '#999', fontSize: '16px' }}>৳ {activeBasePrice}</span>
                                    </div>
                                    <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#333', marginTop: '5px' }}>
                                        YOU SAVE ৳ {activeBasePrice - finalPrice} ({discountTag.replace('-', '')} OFF)
                                    </div>
                                </>
                            ) : (
                                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#111' }}>৳ {activeBasePrice}</div>
                            )}
                        </div>

                        {product.size && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '10px' }}>SELECT SIZE: <span style={{ color: 'red' }}>*</span></div>
                                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                    {product.size.split(',').map(s => s.trim()).map(sz => sz && (
                                        <button
                                            key={sz}
                                            type="button"
                                            className={`size-selector-btn ${selectedSize === sz ? 'active' : ''}`}
                                            onClick={() => setSelectedSize(sz)}
                                        >
                                            {sz}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {productColors.length > 0 && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '10px' }}>
                                    SELECT COLOUR:{selectedColour ? <span style={{ fontWeight: '600', color: '#444', marginLeft: '6px' }}>{selectedColour}</span> : null}
                                </div>
                                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                                    {productColors.map((col, idx) => {
                                        const isSelected = selectedColour === col.name;
                                        return (
                                            <button
                                                key={`${col.name}-${idx}`}
                                                type="button"
                                                title={`${col.name}${col.price > 0 ? ` — ৳${col.price}` : ''}`}
                                                onClick={() => setSelectedColour(col.name)}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    padding: '5px 10px 5px 5px',
                                                    border: isSelected ? '2px solid #111' : '1px solid #d1d5db',
                                                    borderRadius: '4px',
                                                    background: isSelected ? '#f8fafc' : '#fff',
                                                    cursor: 'pointer',
                                                    fontSize: '12px',
                                                    fontWeight: isSelected ? '700' : '500',
                                                    color: '#111'
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        width: '24px',
                                                        height: '24px',
                                                        backgroundColor: col.hex,
                                                        border: '1px solid rgba(0,0,0,0.2)',
                                                        borderRadius: '2px',
                                                        display: 'inline-block',
                                                        flexShrink: 0
                                                    }}
                                                />
                                                <span>{col.name}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div style={{ marginBottom: '25px' }}>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '10px' }}>QUANTITY:</div>
                            <div className="quantity-selector">
                                <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
                                <input type="text" value={quantity} readOnly />
                                <button type="button" onClick={() => setQuantity(quantity + 1)}>+</button>
                            </div>
                        </div>

                        <div className="action-btn-group" style={{ display: 'flex', gap: '15px', marginBottom: '25px' }}>
                            <button type="button" className="btn add-to-cart-outline" onClick={handleAddToCart} style={{ flex: 1, padding: '12px', background: 'transparent', border: '1px solid #111', color: '#111', fontWeight: 'bold', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                <i className="fas fa-shopping-cart"></i> Add to Cart
                            </button>
                            <button type="button" className="btn buy-now-fill" onClick={handleBuyNow} style={{ flex: 1, padding: '12px', background: '#111', border: '1px solid #111', color: '#fff', fontWeight: 'bold', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                <i className="fas fa-lock"></i> Buy Now
                            </button>
                        </div>

                        <div style={{ borderTop: '1px solid #eee', paddingTop: '15px' }}>
                            <div style={{ fontSize: '12px', color: '#888', fontWeight: 'bold', marginBottom: '10px' }}>NEED HELP? CONTACT US:</div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <a href="tel:+8801628628300" style={{ flex: 1, padding: '8px', border: '1px solid #eee', textAlign: 'center', color: '#333', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold' }}><i className="fas fa-phone"></i> Call</a>
                                <a href="https://wa.me/8801628628300" target="_blank" rel="noreferrer" style={{ flex: 1, padding: '8px', border: '1px solid #eee', textAlign: 'center', color: '#333', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold' }}><i className="fab fa-whatsapp"></i> WhatsApp</a>
                                <a href="https://www.facebook.com/profile.php?id=61572879166588#" target="_blank" rel="noreferrer" style={{ flex: 1, padding: '8px', border: '1px solid #eee', textAlign: 'center', color: '#333', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold' }}><i className="fab fa-facebook-messenger"></i> Messenger</a>
                            </div>
                        </div>
                    </div>
                </div>

                {/* TABBED SECTION */}
                <div style={{ marginTop: '36px' }}>
                    <div className="product-modal-tabs-container">
                        {[
                            { key: 'DESCRIPTION', icon: 'fas fa-file-alt', label: 'Description' },
                            { key: 'ADDITIONAL INFORMATION', icon: 'fas fa-info-circle', label: 'Additional Info' },
                            { key: 'REVIEWS (1)', icon: 'fas fa-comments', label: 'Reviews' }
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`product-modal-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                            >
                                <i className={tab.icon} style={{ marginRight: '6px', fontSize: '12px' }}></i>
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="product-modal-tab-content">
                        {activeTab === 'DESCRIPTION' && (
                            <div className="tab-panel-description">
                                {product.description && product.description.replace(/<[^>]*>/g, '').trim() ? (
                                    <div dangerouslySetInnerHTML={{ __html: product.description }}></div>
                                ) : (
                                    <div className="tab-empty-state">
                                        <i className="fas fa-file-alt"></i>
                                        <p>Premium quality product crafted with care and attention to detail.</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'ADDITIONAL INFORMATION' && (
                            <div className="tab-panel-info">
                                <table className="info-table">
                                    <tbody>
                                        <tr>
                                            <td className="info-label"><i className="fas fa-tag"></i> Brand</td>
                                            <td className="info-value">{product.brand || 'N/A'}</td>
                                        </tr>
                                        {product.category && (
                                            <tr>
                                                <td className="info-label"><i className="fas fa-folder"></i> Category</td>
                                                <td className="info-value">{product.category}</td>
                                            </tr>
                                        )}
                                        {product.size && (
                                            <tr>
                                                <td className="info-label"><i className="fas fa-ruler"></i> Available Sizes</td>
                                                <td className="info-value">{product.size}</td>
                                            </tr>
                                        )}
                                        {product.colour && (
                                            <tr>
                                                <td className="info-label"><i className="fas fa-palette"></i> Colors</td>
                                                <td className="info-value">{product.colour}</td>
                                            </tr>
                                        )}
                                        {product.weight && (
                                            <tr>
                                                <td className="info-label"><i className="fas fa-weight-hanging"></i> Weight</td>
                                                <td className="info-value">{product.weight}</td>
                                            </tr>
                                        )}
                                        {product.care && (
                                            <tr>
                                                <td className="info-label"><i className="fas fa-tshirt"></i> Care</td>
                                                <td className="info-value">{product.care}</td>
                                            </tr>
                                        )}
                                        {product.additionalInfo && (
                                            <tr>
                                                <td className="info-label"><i className="fas fa-info-circle"></i> Additional Info</td>
                                                <td className="info-value" style={{ whiteSpace: 'pre-wrap' }}>{product.additionalInfo}</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {activeTab === 'REVIEWS (1)' && (
                            <div className="tab-panel-reviews">
                                <div className="review-form-card">
                                    <div className="review-form-header">
                                        <h4><i className="fas fa-star" style={{ color: '#ffc107' }}></i> Rate & Review Product</h4>
                                        <p>Share your star rating and honest opinion</p>
                                    </div>

                                    <form onSubmit={handleReviewSubmit} className="review-form">
                                        <div className="review-form-group">
                                            <label>Star Rating <span className="required">*</span></label>
                                            <div className="star-rating-row">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <i
                                                        key={star}
                                                        className={star <= (hoverRating || reviewRating) ? 'fas fa-star' : 'far fa-star'}
                                                        onMouseEnter={() => setHoverRating(star)}
                                                        onMouseLeave={() => setHoverRating(0)}
                                                        onClick={() => setReviewRating(star)}
                                                        style={{ transition: 'transform 0.2s', transform: star <= hoverRating ? 'scale(1.2)' : 'scale(1)' }}
                                                    ></i>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="review-form-group">
                                            <label>Your Name <span className="required">*</span></label>
                                            <input type="text" value={reviewName} onChange={(e) => setReviewName(e.target.value)} placeholder="Enter your full name" required />
                                        </div>

                                        <div className="review-form-group">
                                            <label>Review Comment <span className="required">*</span></label>
                                            <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Write your review comments here..." required rows="4"></textarea>
                                        </div>

                                        <button type="submit" disabled={isSubmittingReview} className="review-submit-btn">
                                            <i className="fas fa-paper-plane"></i> {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                                        </button>
                                    </form>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* RELATED PRODUCTS */}
                {relatedProducts.length > 0 && (
                    <div className="related-products-section" style={{ marginTop: '40px' }}>
                        <h3><i className="fas fa-th-large"></i> Related Products</h3>
                        <div className="related-products-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '15px', marginTop: '15px' }}>
                            {relatedProducts.map(rel => {
                                const relFinalPrice = calculateDiscountedPrice(rel.price, rel.discountType, rel.discountValue);
                                const relDiscountTag = formatDiscountTag(rel.discountType, rel.discountValue);
                                return (
                                    <Link
                                        key={rel._id}
                                        href={getProductUrl(rel)}
                                        className="related-product-card"
                                        style={{ cursor: 'pointer', border: '1px solid #eee', borderRadius: '8px', padding: '10px', textAlign: 'center', position: 'relative', textDecoration: 'none', color: 'inherit', display: 'block' }}
                                    >
                                        {relDiscountTag && <div style={{ position: 'absolute', top: '5px', left: '5px', background: '#e60050', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold', zIndex: 2 }}>{relDiscountTag}</div>}
                                        <img src={getImageUrl(rel.imageUrl)} alt={rel.name} loading="lazy" style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '6px' }} />
                                        <h4 style={{ fontSize: '14px', margin: '10px 0 5px', color: '#111' }}>{rel.name}</h4>
                                        <p style={{ color: '#111111', fontWeight: 'bold', margin: 0 }}>
                                            {relDiscountTag ? (
                                                <>
                                                    <span style={{ textDecoration: 'line-through', color: '#999', marginRight: '5px', fontSize: '12px' }}>BDT {rel.price}</span>
                                                    <span style={{ color: '#e60050' }}>BDT {relFinalPrice}</span>
                                                </>
                                            ) : (
                                                `BDT ${rel.price}`
                                            )}
                                        </p>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
