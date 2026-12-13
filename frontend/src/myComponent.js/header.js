
import React from 'react';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import './heder.css';

export default function PageHeader() {
    return (
        <header className="page-header">
            <div className="header-icon">
                <RestaurantIcon />
            </div>

            <h1>
                مكونات الوجبات الغربية
            </h1>

            <h2>
                مطعم فارس بيك
            </h2>

            <div className="header-line"></div>

            {/* <p>
                تعرف على المكونات والتفاصيل الخاصة بوجباتنا
            </p> */}
        </header>
    );
}
