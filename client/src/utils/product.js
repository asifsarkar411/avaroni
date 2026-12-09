export function getProductSlug(product) {
    if (!product) return '';
    if (product.slug && String(product.slug).trim()) {
        return String(product.slug).trim();
    }
    return product._id ? String(product._id) : '';
}

export function getProductUrl(product) {
    const slug = getProductSlug(product);
    return slug ? `/product/${encodeURIComponent(slug)}` : '/';
}
