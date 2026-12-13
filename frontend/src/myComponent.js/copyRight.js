
import React from 'react';
import './Copyright.css';

export default function Copyright() {
    return (
        <footer className="copyright">
            <p>
                © {new Date().getFullYear()} 
                <strong>  Abd Alrahman Subaihi </strong>
                | جميع الحقوق محفوظة
            </p>
            <span>
                صُنع لخدمة فريق فارس بيك ❤️
            </span>
        </footer>
    );
}
