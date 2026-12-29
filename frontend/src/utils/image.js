/*
  تجهيز الصورة قبل رفعها: تصغيرها وتحويلها إلى JPEG بجودة جيدة،
  فتصير صور الهاتف الكبيرة (5 إلى 10 ميغابايت) حوالي 100 كيلوبايت فتُحمَّل بسرعة على جوالات الفريق.
*/
const MAX_INPUT = 20 * 1024 * 1024;

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, close() {} });
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("تعذّر قراءة الصورة، جرّب صورة أخرى"));
        };
        img.src = url;
    });
}

async function readBitmap(file) {
    if ("createImageBitmap" in window) {
        try {
            const bmp = await createImageBitmap(file); // يراعي اتجاه التصوير (EXIF) تلقائياً
            return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
        } catch {
            /* ننتقل إلى الطريقة العادية */
        }
    }
    return loadImage(file);
}

const toBlob = (canvas, quality) => new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

export async function compressImage(file, { maxSide = 1000, quality = 0.82, maxBytes = 900 * 1024 } = {}) {
    if (!file || !file.type || !file.type.startsWith("image/")) throw new Error("الملف المختار ليس صورة");
    if (file.size > MAX_INPUT) throw new Error("الصورة كبيرة جداً (الحد 20 ميغابايت)");

    const img = await readBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff"; // الصور الشفافة (PNG) تُرسم على أبيض
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img.source, 0, 0, width, height);
    img.close();

    let q = quality;
    let blob = await toBlob(canvas, q);
    while (blob && blob.size > maxBytes && q > 0.45) {
        q -= 0.1;
        blob = await toBlob(canvas, q);
    }
    if (!blob) throw new Error("تعذّر تجهيز الصورة");
    return blob;
}
