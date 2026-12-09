const NAMED_COLORS = {
    red: '#EF4444',
    crimson: '#DC143C',
    maroon: '#800000',
    pink: '#EC4899',
    rose: '#F43F5E',
    magenta: '#D946EF',
    purple: '#9333EA',
    violet: '#8B5CF6',
    indigo: '#4F46E5',
    blue: '#3B82F6',
    navy: '#1E3A8A',
    sky: '#0EA5E9',
    cyan: '#06B6D4',
    teal: '#14B8A6',
    green: '#22C55E',
    olive: '#65A30D',
    lime: '#84CC16',
    yellow: '#EAB308',
    gold: '#D4AF37',
    amber: '#F59E0B',
    orange: '#F97316',
    brown: '#78350F',
    beige: '#F5F5DC',
    cream: '#FFFDD0',
    ivory: '#FFFFF0',
    white: '#FFFFFF',
    silver: '#C0C0C0',
    gray: '#6B7280',
    grey: '#6B7280',
    charcoal: '#374151',
    black: '#111111',
};

export function resolveColorHex(nameOrHex) {
    if (!nameOrHex) return '#111111';
    const raw = String(nameOrHex).trim();
    if (/^#[0-9a-fA-F]{3,6}$/.test(raw)) return raw;
    const lower = raw.toLowerCase();
    if (NAMED_COLORS[lower]) return NAMED_COLORS[lower];
    for (const [key, hex] of Object.entries(NAMED_COLORS)) {
        if (lower.includes(key)) return hex;
    }
    return raw;
}

export function getProductColors(product) {
    if (!product) return [];
    if (Array.isArray(product.colorVariations) && product.colorVariations.length > 0) {
        return product.colorVariations.map(cv => ({
            name: cv.name,
            hex: cv.hex || resolveColorHex(cv.name),
            price: Number(cv.price) || Number(product.price) || 0,
            stock: cv.stock !== undefined ? Number(cv.stock) : Number(product.stockQuantity || 0),
        }));
    }
    if (product.colour && String(product.colour).trim()) {
        return String(product.colour)
            .split(',')
            .map(c => c.trim())
            .filter(Boolean)
            .map(name => ({
                name,
                hex: resolveColorHex(name),
                price: Number(product.price) || 0,
                stock: Number(product.stockQuantity || 0),
            }));
    }
    return [];
}
