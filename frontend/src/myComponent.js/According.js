import * as React from "react";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Typography from "@mui/material/Typography";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";

import "./According.css";
import "./MenuImages.css";

export default function AccordionUsage({ title, description, imageUrl, onEdit, onDelete }) {
    const id = React.useId();
    const hasActions = Boolean(onEdit || onDelete);
    // إن فشل تحميل الصورة نرجع للحرف الأول بدل أيقونة مكسورة
    const [broken, setBroken] = React.useState(false);
    const showPhoto = Boolean(imageUrl) && !broken;

    return (
        <Accordion className="fb-meal" elevation={0} disableGutters square dir="rtl">
            <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                aria-controls={`${id}-content`}
                id={`${id}-header`}
                className="fb-meal-summary"
            >
                {showPhoto ? (
                    <img
                        className="fb-meal-thumb"
                        src={imageUrl}
                        alt=""
                        loading="lazy"
                        crossOrigin="anonymous"
                        onError={() => setBroken(true)}
                    />
                ) : (
                    <span className="fb-meal-mark" aria-hidden="true">{title.trim().charAt(0)}</span>
                )}
                <Typography className="fb-meal-title">{title}</Typography>
            </AccordionSummary>

            <AccordionDetails className="fb-meal-details">
                <div className="fb-meal-body">
                    <div className="fb-meal-text">
                        <p className="fb-meal-desc">{description}</p>

                        {hasActions && (
                            <div className="fb-meal-actions">
                                {onEdit && (
                                    <button type="button" className="fb-icon-btn" onClick={onEdit} aria-label="تعديل">
                                        <EditOutlinedIcon />
                                    </button>
                                )}
                                {onDelete && (
                                    <button type="button" className="fb-icon-btn is-danger" onClick={onDelete} aria-label="حذف">
                                        <DeleteOutlineIcon />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {showPhoto && (
                        <img
                            className="fb-meal-photo"
                            src={imageUrl}
                            alt={title}
                            loading="lazy"
                            crossOrigin="anonymous"
                            onError={() => setBroken(true)}
                        />
                    )}
                </div>
            </AccordionDetails>
        </Accordion>
    );
}
