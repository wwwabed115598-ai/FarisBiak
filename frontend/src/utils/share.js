/* مشاركة نص عبر واتساب: يفتح التطبيق على الجوال أو واتساب ويب على الكمبيوتر */
export function shareWhatsApp(text) {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
}

/* shifts: قائمة الورديات [{ code, label }] */
export function scheduleDayText(row, shifts) {
    const lines = [`📅 دوام يوم ${row.day} - مطعم فارس بيك`, ""];
    shifts.forEach((s) => {
        lines.push(`🕘 ${s.label}`);
        lines.push(row[s.code] ? row[s.code] : "لا أحد");
        lines.push("");
    });
    return lines.join("\n").trim();
}

export function announcementText(a) {
    return `📢 ${a.title}\n\n${a.description}\n\n— مطعم فارس بيك`;
}
