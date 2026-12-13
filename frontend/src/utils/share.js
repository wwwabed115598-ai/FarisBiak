/* مشاركة نص عبر واتساب: يفتح التطبيق على الجوال أو واتساب ويب على الكمبيوتر */
export function shareWhatsApp(text) {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
}

export function scheduleDayText(row, labels) {
    const lines = [`📅 دوام يوم ${row.day} - مطعم فارس بيك`, ""];
    ["morning", "evening", "night"].forEach((s) => {
        lines.push(`🕘 ${labels[s]}`);
        lines.push(row[s] ? row[s] : "لا أحد");
        lines.push("");
    });
    return lines.join("\n").trim();
}

export function announcementText(a) {
    return `📢 ${a.title}\n\n${a.description}\n\n— مطعم فارس بيك`;
}
