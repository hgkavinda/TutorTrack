const asyncHandler = require('../middleware/asyncHandler');
const Material = require('../models/Material');

const ALLOWED_FIELDS = ['title', 'subject', 'assignedClass', 'description', 'fileUrl', 'uploadDate'];

const pickAllowed = (source) => {
    const result = {};
    ALLOWED_FIELDS.forEach((field) => {
        if (source && source[field] !== undefined) {
            result[field] = source[field];
        }
    });
    return result;
};

exports.getMaterials = asyncHandler(async (req, res) => {
    let query = Material.find();
    if (req.query.assignedClass) {
        query = Material.find({ assignedClass: req.query.assignedClass });
    }

    const materials = await query.populate({ path: 'assignedClass', select: 'className subject' });

    res.status(200).json({ success: true, count: materials.length, data: materials });
});

exports.createMaterial = asyncHandler(async (req, res) => {
    const payload = pickAllowed(req.body);
    const material = await Material.create(payload);
    res.status(201).json({ success: true, data: material });
});

exports.updateMaterial = asyncHandler(async (req, res) => {
    const updates = pickAllowed(req.body);
    const material = await Material.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
    });
    if (!material) return res.status(404).json({ success: false, error: 'Not found' });
    res.status(200).json({ success: true, data: material });
});

exports.deleteMaterial = asyncHandler(async (req, res) => {
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ success: false, error: 'Not found' });
    await material.deleteOne();
    res.status(200).json({ success: true, data: {} });
});
