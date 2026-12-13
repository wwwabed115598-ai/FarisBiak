import React from "react";
import CakeIcon from "@mui/icons-material/Cake";
import MenuPage from "./MenuPage";
import { api } from "../services/api";

const crud = {
    list: api.getDesserts,
    create: api.createDessert,
    update: api.updateDessert,
    remove: api.deleteDessert,
};

const text = {
    noun: "حلوى",
    addButton: "إضافة حلوى",
    addFirst: "أضف أول حلوى",
    newTitle: "حلوى جديدة",
    editTitle: "تعديل الحلوى",
    nameLabel: "اسم الحلوى",
    deleteTitle: "حذف الحلوى؟",
    searchPlaceholder: "ابحث باسم الحلوى أو بأحد مكوّناتها…",
    empty: "لم تُضف أي حلويات بعد.",
    created: "تمت إضافة الحلوى",
    updated: "تم تعديل الحلوى",
    deleted: "تم حذف الحلوى",
};

export default function DessertsMenu() {
    return (
        <MenuPage
            icon={<CakeIcon />}
            title="مكونات الحلويات الغربية"
            description="مطعم فارس بيك: مكوّنات الحلويات ونكهاتها المميزة."
            api={crud}
            text={text}
        />
    );
}
