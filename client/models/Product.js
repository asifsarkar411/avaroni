const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    slug: { type: String, trim: true, lowercase: true },
    buyingPrice: { type: Number, default: 0 },
    price: { type: Number, required: true },
    category: { type: String, required: true },
    imageUrl: { type: String, required: true },
    description: { type: String },
    subcategory: { type: String, default: "" },
    size: { type: String, default: "" },
    colour: { type: String, default: "" },
    colorVariations: {
        type: [
            {
                name: { type: String, required: true, trim: true },
                hex: { type: String, required: true, trim: true },
                price: { type: Number, default: 0 },
                stock: { type: Number, default: 0 }
            }
        ],
        default: []
    },
    brand: { type: String, default: "" },
    weight: { type: String, default: "" },
    care: { type: String, default: "" },
    additionalInfo: { type: String, default: "" },
    // 🌟 NEW: Track availability (defaults to true)
    isAvailable: { type: Boolean, default: true },
    stockQuantity: { type: Number, required: true, default: 1 }, // 🌟 NEW: Added Stock tracker
    discountType: { type: String, enum: ['flat', 'percentage', 'none'], default: 'none' },
    discountValue: { type: Number, default: 0 },
    // 🌟 NEW: Flags for homepage sections
    isTopSelling: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    isTopRated: { type: Boolean, default: false }
});

productSchema.index({ slug: 1 });
productSchema.index({ category: 1, isAvailable: 1 });
productSchema.index({ isTopSelling: 1 });
productSchema.index({ isTrending: 1 });
productSchema.index({ isTopRated: 1 });

module.exports = mongoose.model('Product', productSchema);