import React from "react";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import MenuPage from "./MenuPage";
import { api } from "../services/api";

const crud = {
    list: api.getMeals,
    create: api.createMeal,
    update: api.updateMeal,
    remove: api.deleteMeal,
};

const text = {
    noun: "وجبة",
    addButton: "إضافة وجبة",
    addFirst: "أضف أول وجبة",
    newTitle: "وجبة جديدة",
    editTitle: "تعديل الوجبة",
    nameLabel: "اسم الوجبة",
    deleteTitle: "حذف الوجبة؟",
    searchPlaceholder: "ابحث باسم الوجبة أو بأحد مكوّناتها…",
    empty: "لا توجد وجبات بعد.",
    created: "تمت إضافة الوجبة",
    updated: "تم تعديل الوجبة",
    deleted: "تم حذف الوجبة",
};

export default function FoodMenuRecipes() {
    return (
        <MenuPage
            icon={<RestaurantIcon />}
            title="مكونات الوجبات الغربية"
            description="مطعم فارس بيك: مكوّنات كل طبق كما يُقدَّم للضيف."
            api={crud}
            text={text}
        />
    );
}
