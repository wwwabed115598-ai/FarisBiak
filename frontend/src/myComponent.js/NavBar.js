import "./Navbar.css";
import { useState } from "react";
import {
    AppBar,
    Toolbar,
    Typography,
    Box,
    IconButton,
    Drawer,
    Container,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";
import { NavLink, Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { AdminLoginDialog } from "./AdminUI";

const navLinks = [
    { title: "الرئيسية", path: "/" },
    { title: "وصفات الوجبات الغربية", path: "/recipes" },
    { title: "مكونات الحلويات", path: "/desserts" },
    { title: "جدول دوام الموظفين", path: "/employeesSchedule" },
    { title: "تعليمات إدارية", path: "/roles" },
    { title: "الإعلانات", path: "/addes" },
    { title: "آراء وانتقادات", path: "/feedback" },
];

export default function Navbar() {
    const [open, setOpen] = useState(false);
    const [loginOpen, setLoginOpen] = useState(false);
    const { isAdmin, logout, canInstall, installApp } = useApp();

    const closeDrawer = () => setOpen(false);

    const adminButton = (className) =>
        isAdmin ? (
            <button
                type="button"
                className={`${className} is-admin`}
                title="خروج من وضع الإدارة"
                aria-label="خروج من وضع الإدارة"
                onClick={() => { logout(); closeDrawer(); }}
            >
                <span className="admin-dot" />
                <span className="nav-btn-label">وضع الإدارة</span>
                <LogoutIcon fontSize="small" />
            </button>
        ) : (
            <button
                type="button"
                className={className}
                title="دخول الإدارة"
                aria-label="دخول الإدارة"
                onClick={() => { closeDrawer(); setLoginOpen(true); }}
            >
                <LockOutlinedIcon fontSize="small" />
                <span className="nav-btn-label">دخول الإدارة</span>
            </button>
        );

    const installButton = (className) =>
        canInstall ? (
            <button
                type="button"
                className={`${className} is-install`}
                title="تثبيت التطبيق"
                aria-label="تثبيت التطبيق"
                onClick={() => { installApp(); closeDrawer(); }}
            >
                <InstallMobileIcon fontSize="small" />
                <span className="nav-btn-label">تثبيت التطبيق</span>
            </button>
        ) : null;

    return (
        <>
            <AppBar className="navbar" position="sticky" elevation={0}>
                <Container maxWidth="xl">
                    <Toolbar className="navbar-toolbar" disableGutters>

                        

                        <Box className="navbar-desktop-links">
                            {navLinks.map((link) => (
                                <NavLink
                                    key={link.path}
                                    to={link.path}
                                    end={link.path === "/"}
                                    className={({ isActive }) =>
                                        `navbar-item ${isActive ? "active" : ""}`
                                    }
                                >
                                    {link.title}
                                </NavLink>
                            ))}
                            <div className="navbar-actions">
                                {installButton("nav-admin-btn")}
                                {adminButton("nav-admin-btn")}
                            </div>
                        </Box>

                        <IconButton
                            className="navbar-menu-button"
                            onClick={() => setOpen(true)}
                            aria-label="فتح القائمة"
                        >
                            <MenuIcon />
                        </IconButton>
                        <Link to="/" className="navbar-brand">
                            <Box className="brand-icon">F</Box>
                            <Box className="brand-text">
                                <Typography className="brand-name">فارس بيك</Typography>
                            </Box>
                        </Link>
                    </Toolbar>
                </Container>
            </AppBar>

            <Drawer
                anchor="right"
                open={open}
                onClose={closeDrawer}
                PaperProps={{ className: "navbar-drawer" }}
            >
                <Box className="drawer-content">
                    <Box className="drawer-header">
                        <Link to="/" className="navbar-brand" onClick={closeDrawer}>
                            <Box className="brand-icon">ف</Box>
                            <Box className="brand-text">
                                <Typography className="brand-name">فارس بيك</Typography>
                                <Typography className="brand-subtitle">نظام الموظفين</Typography>
                            </Box>
                        </Link>

                        <IconButton className="drawer-close" onClick={closeDrawer} aria-label="إغلاق القائمة">
                            <CloseIcon />
                        </IconButton>
                    </Box>

                    <Box className="drawer-links">
                        {navLinks.map((link) => (
                            <NavLink
                                key={link.path}
                                to={link.path}
                                end={link.path === "/"}
                                onClick={closeDrawer}
                                className={({ isActive }) =>
                                    `drawer-link ${isActive ? "active" : ""}`
                                }
                            >
                                <span>{link.title}</span>
                            </NavLink>
                        ))}
                    </Box>

                    <Box className="drawer-footer">
                        {installButton("nav-admin-btn drawer-admin")}
                        {adminButton("nav-admin-btn drawer-admin")}
                    </Box>
                </Box>
            </Drawer>

            <AdminLoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} />
        </>
    );
}