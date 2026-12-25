const mongoose = require("mongoose");

const hallDistributionSchema = new mongoose.Schema(
    {
        date: {
            type: String,
            required: true,
            trim: true,
        },
        day: {
            type: String,
            required: true,
            trim: true,
        },
        youthHall: {
            type: mongoose.Schema.Types.Mixed,
            default: {
                sectors: [],
                assignment: "",
            },
        },
        familyHall: {
            type: mongoose.Schema.Types.Mixed,
            default: {
                sectors: [],
                assignment: "",
            },
        },
    },
    { timestamps: true }
);

hallDistributionSchema.index({ date: 1 }, { unique: true });

module.exports = mongoose.model(
    "HallDistribution",
    hallDistributionSchema
);