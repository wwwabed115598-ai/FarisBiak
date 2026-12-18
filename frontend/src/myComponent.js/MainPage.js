
import "./mainPage.css";
import { Link } from "react-router-dom";
import {
    Box,
    Card,
    Typography,
} from "@mui/material";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";

import RestaurantIcon from "@mui/icons-material/Restaurant";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import CampaignIcon from "@mui/icons-material/Campaign";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import LockIcon from "@mui/icons-material/Lock";
import CakeIcon from "@mui/icons-material/Cake";

const services = [
    {
        title: "دليل الموظف",
        description: "معايير الخدمة والتعامل وأساسيات العمل",
        path: "/roles",
        icon: <MenuBookIcon />,
        number: "01",
    },
    {
        title: "جدول دوام الموظفين",
        description: "مواعيد العمل وتنظيم ساعات الدوام",
        path: "/employeesSchedule",
        icon: <CalendarMonthIcon />,
        number: "02",
    },
    {
        title: "مكونات الوجبات الغربية",
        description: "تعرف على الأطباق والمكونات والوصفات",
        path: "/recipes",
        icon: <RestaurantIcon />,
        number: "03",
    },
    {
        title: "مكونات الحلويات الغربية ",
        description: " مكونات الحلويات ونكهاتها المميزة.  ",
        path: "/desserts",
        icon: <CakeIcon />,
        number: "05",
    },
    {
        title: "الإعلانات",
        description: "آخر الأخبار والتحديثات والتنبيهات",
        path: "/addes",
        icon: <CampaignIcon />,
        number: "04",
    },
    {
        title: "آراء وانتقادات",
        description: "آراء الموظفين وملاحظات الزبائن",
        path: "/feedback",
        icon: <ForumOutlinedIcon />,
        number: "06",
    },

];

export default function MainPage() {
    return (
        <main className="main-page">

            {/* Hero Section */}
            <section className="hero-section">

                <div className="hero-content">

                    <div className="hero-badge">
                        <span className="hero-badge-dot"></span>
                        نظام فريق العمل
                    </div>

                    <Typography className="hero-welcome">
                        أهلاً وسهلاً بكم في
                    </Typography>

                    <Typography component="h1" className="hero-title">
                        فارس بيك
                        <span className="hero-title-dot"></span>
                    </Typography>

                    <Typography className="hero-description">
                        كل ما يحتاجه فريق العمل
                        <span> (قسم الضيافة) </span>
                        في مكان واحد.
                    </Typography>

                    <div className="hero-divider">
                        <span></span>
                    </div>

                    <div className="hero-bottom-text">
                        <RestaurantIcon />
                        <span>الجودة تبدأ من فريقنا</span>
                    </div>

                </div>

                {/* Decorative Elements */}
                <div className="hero-decoration hero-decoration-one"></div>
                <div className="hero-decoration hero-decoration-two"></div>

            </section>

            {/* Services Section */}
            <section className="services-section">

                <div className="section-heading">

                    <div className="section-heading-label">
                        <span>WORKSPACE</span>
                    </div>

                    <Typography component="h2" className="section-title">
                        الخدمات الرئيسية
                    </Typography>

                    <Typography className="section-description">
                        وصول سريع لجميع الأدوات والمعلومات التي تحتاجها أثناء العمل.
                    </Typography>

                </div>

                <Box className="services-grid">

                    {services.map((service) => (
                        service.disabled ? (
                            <div
                                key={service.number}
                                className="service-link disabled-service"
                            >
                                <Card className="service-card" elevation={0}>

                                    <div className="service-card-top">
                                        <div className="service-icon">
                                            {service.icon}
                                        </div>

                                        <span className="service-number">
                                            {service.number}
                                        </span>
                                    </div>

                                    <div className="service-card-content">
                                        <Typography
                                            component="h3"
                                            className="service-title"
                                        >
                                            {service.title}
                                        </Typography>

                                        <Typography className="service-description">
                                            {service.description}
                                        </Typography>
                                    </div>

                                    <div className="service-card-footer">
                                        <span className="service-access">
                                            قريباً
                                        </span>

                                        <div className="service-arrow">
                                            <LockIcon />
                                        </div>
                                    </div>

                                </Card>
                            </div>
                        ) : (
                            <Link
                                to={service.path}
                                className="service-link"
                                key={service.path}
                            >
                                <Card className="service-card" elevation={0}>

                                    <div className="service-card-top">
                                        <div className="service-icon">
                                            {service.icon}
                                        </div>

                                        <span className="service-number">
                                            {service.number}
                                        </span>
                                    </div>

                                    <div className="service-card-content">
                                        <Typography
                                            component="h3"
                                            className="service-title"
                                        >
                                            {service.title}
                                        </Typography>

                                        <Typography className="service-description">
                                            {service.description}
                                        </Typography>
                                    </div>

                                    <div className="service-card-footer">
                                        <span className="service-access">
                                            استكشف القسم
                                        </span>

                                        <div className="service-arrow">
                                            <ArrowBackIosNewIcon />
                                        </div>
                                    </div>

                                </Card>
                            </Link>
                        )
                    ))}

                </Box>

            </section>

            {/* Footer */}
            <footer className="main-page-footer">

                <div className="footer-line"></div>

                <Typography className="footer-brand">
                    فارس بيك
                </Typography>

                <Typography className="footer-caption">
                    بوابتك لتنظيم العمل والوصول إلى المعلومات بسهولة
                </Typography>

            </footer>

        </main>
    );
}
