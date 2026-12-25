const express = require("express");
const router = express.Router();

const HallDistribution = require("../models/HallDistribution");
const { requireAdmin } = require("../middleware/auth");

// جلب جدول التوزيع
router.get("/", async (req, res, next) => {
    try {
        const filter = req.query.date
            ? { date: req.query.date }
            : {};

        const schedule = await HallDistribution.findOne(filter).lean();

        res.json(schedule);
    } catch (error) {
        next(error);
    }
});

// إضافة أو تعديل جدول التوزيع
router.put("/", requireAdmin, async (req, res, next) => {
    try {
        const { date, day, youthHall, familyHall } = req.body;

        if (
            !date ||
            !day ||
            !youthHall ||
            !familyHall
        ) {
            return res.status(400).json({
                error: "يرجى إدخال جميع بيانات جدول التوزيع",
            });
        }

        const schedule = await HallDistribution.findOneAndUpdate(
            { date },
            {
                date,
                day,
                youthHall,
                familyHall,
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true,
            }
        );

        res.json(schedule);
    } catch (error) {
        next(error);
    }
});

// حذف جدول توزيع بتاريخ معين
router.delete("/:date", requireAdmin, async (req, res, next) => {
    try {
        const deleted = await HallDistribution.findOneAndDelete({
            date: req.params.date,
        });

        if (!deleted) {
            return res.status(404).json({
                error: "جدول التوزيع غير موجود",
            });
        }

        res.json({ message: "تم حذف جدول التوزيع بنجاح" });
    } catch (error) {
        next(error);
    }
});

module.exports = router;