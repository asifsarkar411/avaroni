const mongoose = require('mongoose');

const colorSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true, uppercase: true }
}, { timestamps: true });

colorSchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('Color', colorSchema);
