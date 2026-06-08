/** @type {HTMLCanvasElement} */
const m_canvas = document.getElementById("canvas");
const m_ctx = m_canvas.getContext('2d');
m_ctx.fillStyle = "black";
m_ctx.font = "15px Arial";
m_ctx.fillText("(currently unavailable)", 10, 20);
m_ctx.fillText("[Main Preview Canvas]", 330, 480);

const p_canvas = document.getElementById("sheet-cvs");
const p_ctx = p_canvas.getContext('2d');
p_ctx.fillStyle = "black";
p_ctx.font = "15px Arial";
p_ctx.fillText("(currently unavailable)", 10, 20);
p_ctx.fillText("[Spritesheet Canvas]", 150, 290);

// -------------------------------------------------------
// Editor
// -------------------------------------------------------
const editorMenu = document.getElementById("editor-menu");
const categoryContainers = {};
let filenameInput;

// Image cache for layers
let spriteImages = {};

function loadSpriteImage(category, name) {
    const key = `${category}-${name}`;
    if (spriteImages[key]) return spriteImages[key];
    const img = new Image();
    img.src = `../assets/${category}/${name}.png`;
    spriteImages[key] = img;
    return img;
}

function getTintColor(category) {
    const colorInput = document.getElementById(category);
    return colorInput ? parseInt(colorInput.value.substring(1).substr(0, 6), 16) : null;
}

function drawTintedImage(ctx, img, dx, dy, tintHex) {
    ctx.save();
    if (tintHex !== null) {
        const r = (tintHex >> 16) & 0xFF;
        const g = (tintHex >> 8) & 0xFF;
        const b = tintHex & 0xFF;
        
        ctx.globalCompositeOperation = "source-over";
        ctx.filter = `sepia(1) saturate(5) hue-rotate(${((r - 0x79) / 0xFF) * 360}deg)`;
    }
    ctx.drawImage(img, dx, dy);
    ctx.restore();
}

// Hidden sprite sheet canvas for export
const sheetCanvas = document.createElement("canvas");
sheetCanvas.id = "sprite-sheet-canvas";
sheetCanvas.style.display = "none";
document.body.appendChild(sheetCanvas);

function drawAllOverlays() {
    const baseName = categoryContainers["base"].options[categoryContainers["base"].count];
    const hairName = categoryContainers["hair"].options[categoryContainers["hair"].count];
    const shirtName = categoryContainers["shirt"].options[categoryContainers["shirt"].count];
    const pantsName = categoryContainers["pants"].options[categoryContainers["pants"].count];
    
    const hairTint = getTintColor("hair");
    const shirtTint = getTintColor("shirt");
    const pantsTint = getTintColor("pants");
    
    const baseImg = new Image();
    baseImg.onload = () => {
        const hairImg = loadSpriteImage("hair", hairName);
        const shirtImg = loadSpriteImage("shirt", shirtName);
        const pantsImg = loadSpriteImage("pants", pantsName);
        
        const baseTint = getTintColor("base");
        
        // Update p_canvas with all overlays
        p_ctx.clearRect(0, 0, p_canvas.width, p_canvas.height);
        const scale = Math.min(p_canvas.width / baseImg.naturalWidth, p_canvas.height / baseImg.naturalHeight);
        const w = Math.round(baseImg.naturalWidth * scale);
        const h = Math.round(baseImg.naturalHeight * scale);
        const x = Math.round((p_canvas.width - w) / 2);
        const y = Math.round((p_canvas.height - h) / 2);
        
        const tmp = document.createElement("canvas");
        tmp.width = baseImg.naturalWidth;
        tmp.height = baseImg.naturalHeight;
        const t = tmp.getContext("2d");
        t.drawImage(baseImg, 0, 0);
        let currentData = t.getImageData(0, 0, baseImg.naturalWidth, baseImg.naturalHeight);
        currentData = tintImageData(currentData, baseTint);
        t.putImageData(currentData, 0, 0);
        
        // Shirt overlay with proper blending
        if (shirtName !== "none" && shirtImg.complete && shirtImg.naturalWidth) {
            const tmpShirt = document.createElement("canvas");
            tmpShirt.width = shirtImg.naturalWidth;
            tmpShirt.height = shirtImg.naturalHeight;
            const shirtCtx = tmpShirt.getContext("2d");
            shirtCtx.drawImage(shirtImg, 0, 0);
            let shirtData = shirtCtx.getImageData(0, 0, shirtImg.naturalWidth, shirtImg.naturalHeight);
            shirtData = tintImageData(shirtData, shirtTint);
            currentData = blendImageData(currentData, shirtData);
            t.putImageData(currentData, 0, 0);
        }
        
        // Pants overlay with proper blending
        if (pantsName !== "none" && pantsImg.complete && pantsImg.naturalWidth) {
            const tmpPants = document.createElement("canvas");
            tmpPants.width = pantsImg.naturalWidth;
            tmpPants.height = pantsImg.naturalHeight;
            const pantsCtx = tmpPants.getContext("2d");
            pantsCtx.drawImage(pantsImg, 0, 0);
            let pantsData = pantsCtx.getImageData(0, 0, pantsImg.naturalWidth, pantsImg.naturalHeight);
            pantsData = tintImageData(pantsData, pantsTint);
            currentData = blendImageData(currentData, pantsData);
            t.putImageData(currentData, 0, 0);
        }
        
        // Hair overlay with proper blending
        if (hairName !== "none" && hairImg.complete && hairImg.naturalWidth) {
            const tmpHair = document.createElement("canvas");
            tmpHair.width = hairImg.naturalWidth;
            tmpHair.height = hairImg.naturalHeight;
            const hairCtx = tmpHair.getContext("2d");
            hairCtx.drawImage(hairImg, 0, 0);
            let hairData = hairCtx.getImageData(0, 0, hairImg.naturalWidth, hairImg.naturalHeight);
            hairData = tintImageData(hairData, hairTint);
            currentData = blendImageData(currentData, hairData);
            t.putImageData(currentData, 0, 0);
        }
        
        const src = t.getImageData(0, 0, baseImg.naturalWidth, baseImg.naturalHeight);
        const dst = p_ctx.createImageData(w, h);
        const sx = baseImg.naturalWidth / w;
        const sy = baseImg.naturalHeight / h;
        for (let py = 0; py < h; py++) {
            for (let px = 0; px < w; px++) {
                const si = ((Math.floor(py * sy) * baseImg.naturalWidth) + Math.floor(px * sx)) * 4;
                const di = (py * w + px) * 4;
                dst.data[di] = src.data[si];
                dst.data[di + 1] = src.data[si + 1];
                dst.data[di + 2] = src.data[si + 2];
                dst.data[di + 3] = src.data[si + 3];
            }
        }
        p_ctx.putImageData(dst, x, y);
        
        // Update m_canvas with all overlays on the 16x32 clip
        m_ctx.clearRect(0, 0, m_canvas.width, m_canvas.height);
        const ms = Math.max(1, Math.round(m_canvas.height / 32));
        const msw = 16 * ms;
        const msh = 32 * ms;
        const mxPos = Math.round((m_canvas.width - msw) / 2);
        
        const tmp2 = document.createElement("canvas");
        tmp2.width = 16;
        tmp2.height = 32;
        const t2 = tmp2.getContext("2d");
        
        // Draw base onto m_canvas temp canvas
        const baseTmp = document.createElement("canvas");
        baseTmp.width = 16;
        baseTmp.height = 32;
        const baseSmallCtx = baseTmp.getContext("2d");
        baseSmallCtx.drawImage(baseImg, 0, 0, 16, 32, 0, 0, 16, 32);
        let mData = baseSmallCtx.getImageData(0, 0, 16, 32);
        mData = tintImageData(mData, baseTint);
        t2.putImageData(mData, 0, 0);
        
        const combineOverlays = (img, tint) => {
            if (img.complete && img.naturalWidth) {
                const tmpOverlay = document.createElement("canvas");
                tmpOverlay.width = 16;
                tmpOverlay.height = 32;
                const o = tmpOverlay.getContext("2d");
                o.drawImage(img, 0, 0, 16, 32, 0, 0, 16, 32);
                let overlayData = o.getImageData(0, 0, 16, 32);
                overlayData = tintImageData(overlayData, tint);
                mData = blendImageData(mData, overlayData);
                t2.putImageData(mData, 0, 0);
            }
        };
        
        combineOverlays(shirtImg, shirtTint);
        combineOverlays(pantsImg, pantsTint);
        combineOverlays(hairImg, hairTint);
        
        const src2 = t2.getImageData(0, 0, 16, 32);
        const dst2 = m_ctx.createImageData(msw, msh);
        for (let py = 0; py < msh; py++) {
            for (let px = 0; px < msw; px++) {
                const si = ((py / ms | 0) * 16 + (px / ms | 0)) * 4;
                const di = (py * msw + px) * 4;
                dst2.data[di] = src2.data[si];
                dst2.data[di + 1] = src2.data[si + 1];
                dst2.data[di + 2] = src2.data[si + 2];
                dst2.data[di + 3] = src2.data[si + 3];
            }
        }
        m_ctx.putImageData(dst2, mxPos, 0);
    };
    baseImg.src = new URL(`../assets/base/${baseName}.png`, document.baseURI).href;
}

function blendImageData(baseData, overlayData) {
    const result = new ImageData(baseData.width, baseData.height);
    for (let i = 0; i < baseData.data.length; i += 4) {
        if (overlayData.data[i + 3] > 0) {
            // Overlay has alpha - use overlay pixel
            result.data[i] = overlayData.data[i];
            result.data[i + 1] = overlayData.data[i + 1];
            result.data[i + 2] = overlayData.data[i + 2];
            result.data[i + 3] = overlayData.data[i + 3];
        } else {
            // Overlay is transparent - keep base pixel
            result.data[i] = baseData.data[i];
            result.data[i + 1] = baseData.data[i + 1];
            result.data[i + 2] = baseData.data[i + 2];
            result.data[i + 3] = baseData.data[i + 3];
        }
    }
    return result;
}

function tintImageData(imgData, tintHex) {
    if (!tintHex) return imgData;
    const r = (tintHex >> 16) & 0xFF;
    const g = (tintHex >> 8) & 0xFF;
    const b = tintHex & 0xFF;
    
    for (let i = 0; i < imgData.data.length; i += 4) {
        if (imgData.data[i + 3] > 0) {
            const luminance = 0.299 * imgData.data[i] + 0.587 * imgData.data[i + 1] + 0.114 * imgData.data[i + 2];
            imgData.data[i] = luminance * r / 255;
            imgData.data[i + 1] = luminance * g / 255;
            imgData.data[i + 2] = luminance * b / 255;
        }
    }
    return imgData;
}

function drawBaseImage(name) {
    const img = new Image();
    img.onload = () => {
        // P-canvas: fit full image with aspect ratio (tinted)
        p_ctx.clearRect(0, 0, p_canvas.width, p_canvas.height);
        const scale = Math.min(p_canvas.width / img.naturalWidth, p_canvas.height / img.naturalHeight);
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);
        const x = Math.round((p_canvas.width - w) / 2);
        const y = Math.round((p_canvas.height - h) / 2);
        
        const tmp = document.createElement("canvas");
        tmp.width = img.naturalWidth;
        tmp.height = img.naturalHeight;
        const t = tmp.getContext("2d");
        t.drawImage(img, 0, 0);
        const baseTint = getTintColor("base");
        const tintedData = tintImageData(t.getImageData(0, 0, img.naturalWidth, img.naturalHeight), baseTint);
        t.putImageData(tintedData, 0, 0);
        
        const src = t.getImageData(0, 0, img.naturalWidth, img.naturalHeight);
        const dst = p_ctx.createImageData(w, h);
        const sx = img.naturalWidth / w;
        const sy = img.naturalHeight / h;
        for (let py = 0; py < h; py++) {
            for (let px = 0; px < w; px++) {
                const si = ((Math.floor(py * sy) * img.naturalWidth) + Math.floor(px * sx)) * 4;
                const di = (py * w + px) * 4;
                dst.data[di] = src.data[si];
                dst.data[di + 1] = src.data[si + 1];
                dst.data[di + 2] = src.data[si + 2];
                dst.data[di + 3] = src.data[si + 3];
            }
        }
        p_ctx.putImageData(dst, x, y);
        
        // M-canvas: 16x32 clip scaled to fit height (tinted)
        m_ctx.clearRect(0, 0, m_canvas.width, m_canvas.height);
        const s = Math.max(1, Math.round(m_canvas.height / 32));
        const sw = 16 * s;
        const sh = 32 * s;
        const sxPos = Math.round((m_canvas.width - sw) / 2);
        
        const tmp2 = document.createElement("canvas");
        tmp2.width = 16;
        tmp2.height = 32;
        const t2 = tmp2.getContext("2d");
        t2.drawImage(img, 0, 0, 16, 32, 0, 0, 16, 32);
        const baseSmallData = t2.getImageData(0, 0, 16, 32);
        const tintedBaseSmall = tintImageData(baseSmallData, baseTint);
        t2.putImageData(tintedBaseSmall, 0, 0);
        
        const src2 = t2.getImageData(0, 0, 16, 32);
        const dst2 = m_ctx.createImageData(sw, sh);
        for (let py = 0; py < sh; py++) {
            for (let px = 0; px < sw; px++) {
                const si = ((py / s | 0) * 16 + (px / s | 0)) * 4;
                const di = (py * sw + px) * 4;
                dst2.data[di] = src2.data[si];
                dst2.data[di + 1] = src2.data[si + 1];
                dst2.data[di + 2] = src2.data[si + 2];
                dst2.data[di + 3] = src2.data[si + 3];
            }
        }
m_ctx.putImageData(dst2, sxPos, 0);
    };
    img.onerror = () => {
        p_ctx.clearRect(0, 0, p_canvas.width, p_canvas.height);
        m_ctx.clearRect(0, 0, m_canvas.width, m_canvas.height);
        p_ctx.fillStyle = "black";
        p_ctx.font = "15px Arial";
        p_ctx.fillText(`Base: ${name} (missing)`, 20, 150);
        m_ctx.fillStyle = "black";
        m_ctx.font = "15px Arial";
        m_ctx.fillText(`Base: ${name} (missing)`, 20, 20);
    };
    img.src = new URL(`../assets/base/${name}.png`, document.baseURI).href;
}

function initEditor() {
    if (!editorMenu) return;
    
    // Filename input
    const filename = document.createElement("input");
    const labelName = document.createElement("label");
    filename.type = "text";
    filename.id = "filename";
    filename.placeholder = "spritesheet.png";
    filename.className = "editor-input";
    labelName.setAttribute("for", "filename");
    labelName.textContent = "File Name: ";
    labelName.className = "editor-label";
    const filenameRow = document.createElement("div");
    filenameRow.className = "editor-filename-row";
    filenameRow.appendChild(labelName);
    filenameRow.appendChild(filename);
    editorMenu.appendChild(filenameRow);
    filenameInput = filename;
    
    // Sprite category selectors
    const spriteCategories = ["base", "hair", "shirt", "pants"];
    const baseOptions = ["old", "kid", "bulky", "adult"];
    
    // Overlay options with "none" as default
    const overlayOptions = {
        hair: ["none", "boy"],
        shirt: ["none", "shirt"],
        pants: ["none", "pants"]
    };
    
    spriteCategories.forEach(category => {
        const container = document.createElement("div");
        container.className = "sprite-category";
        
        const leftBtn = document.createElement("button");
        leftBtn.textContent = "<";
        leftBtn.className = "arrow-btn";
        
        const label = document.createElement("span");
        label.className = "category-label";
        
        const rightBtn = document.createElement("button");
        rightBtn.textContent = ">";
        rightBtn.className = "arrow-btn";
        
        container.appendChild(leftBtn);
        container.appendChild(label);
        container.appendChild(rightBtn);
        editorMenu.appendChild(container);
        
        if (category === "base") {
            categoryContainers[category] = {
                container,
                label,
                count: 0,
                maxCount: baseOptions.length,
                options: baseOptions,
            };
            label.textContent = baseOptions[0];
        } else {
            categoryContainers[category] = {
                container,
                label,
                count: 0,
                maxCount: overlayOptions[category].length,
                options: overlayOptions[category],
            };
            label.textContent = overlayOptions[category][0];
        }
        
        leftBtn.addEventListener("click", () => {
            const cat = categoryContainers[category];
            cat.count = (cat.count - 1 + cat.maxCount) % cat.maxCount;
            cat.label.textContent = cat.options[cat.count];
            if (category === "base") drawBaseImage(cat.options[cat.count]);
            else drawAllOverlays();
        });
        
        rightBtn.addEventListener("click", () => {
            const cat = categoryContainers[category];
            cat.count = (cat.count + 1) % cat.maxCount;
            cat.label.textContent = cat.options[cat.count];
            if (category === "base") drawBaseImage(cat.options[cat.count]);
            else drawAllOverlays();
        });
    });
    
    // Submit button
    const submitbtn = document.createElement("button");
    submitbtn.type = "submit";
    submitbtn.id = "submit-btn";
    submitbtn.textContent = "Save as png";
    submitbtn.addEventListener("click", () => {
        const baseName = categoryContainers["base"].options[categoryContainers["base"].count];
        const baseImg = new Image();
        baseImg.onload = () => {
            const sheetW = baseImg.naturalWidth || 16;
            const sheetH = baseImg.naturalHeight || 32;
            
            sheetCanvas.width = sheetW;
            sheetCanvas.height = sheetH;
            const sheetCtx = sheetCanvas.getContext("2d");
            sheetCtx.clearRect(0, 0, sheetW, sheetH);
            
            const baseTint = getTintColor("base");
            const tmpBase = document.createElement("canvas");
            tmpBase.width = sheetW;
            tmpBase.height = sheetH;
            const baseTmpCtx = tmpBase.getContext("2d");
            baseTmpCtx.drawImage(baseImg, 0, 0);
            let sheetData = tintImageData(baseTmpCtx.getImageData(0, 0, sheetW, sheetH), baseTint);
            sheetCtx.putImageData(sheetData, 0, 0);
            
            const hairTint = getTintColor("hair");
            const shirtTint = getTintColor("shirt");
            const pantsTint = getTintColor("pants");
            
            // Pants overlay
            const pantsName = categoryContainers["pants"].options[categoryContainers["pants"].count];
            if (pantsName !== "none") {
                const pantsImg = loadSpriteImage("pants", pantsName);
                if (pantsImg.complete && pantsImg.naturalWidth) {
                    const tmpPants = document.createElement("canvas");
                    tmpPants.width = sheetW;
                    tmpPants.height = sheetH;
                    const pantsCtx = tmpPants.getContext("2d");
                    pantsCtx.drawImage(pantsImg, 0, 0);
                    const pantsData = tintImageData(pantsCtx.getImageData(0, 0, sheetW, sheetH), pantsTint);
                    sheetData = blendImageData(sheetData, pantsData);
                    sheetCtx.putImageData(sheetData, 0, 0);
                }
            }
            
            // Shirt overlay
            const shirtName = categoryContainers["shirt"].options[categoryContainers["shirt"].count];
            if (shirtName !== "none") {
                const shirtImg = loadSpriteImage("shirt", shirtName);
                if (shirtImg.complete && shirtImg.naturalWidth) {
                    const tmpShirt = document.createElement("canvas");
                    tmpShirt.width = sheetW;
                    tmpShirt.height = sheetH;
                    const shirtCtx = tmpShirt.getContext("2d");
                    shirtCtx.drawImage(shirtImg, 0, 0);
                    const shirtData = tintImageData(shirtCtx.getImageData(0, 0, sheetW, sheetH), shirtTint);
                    sheetData = blendImageData(sheetData, shirtData);
                    sheetCtx.putImageData(sheetData, 0, 0);
                }
            }
            
            // Hair overlay
            const hairName = categoryContainers["hair"].options[categoryContainers["hair"].count];
            if (hairName !== "none") {
                const hairImg = loadSpriteImage("hair", hairName);
                if (hairImg.complete && hairImg.naturalWidth) {
                    const tmpHair = document.createElement("canvas");
                    tmpHair.width = sheetW;
                    tmpHair.height = sheetH;
                    const hairCtx = tmpHair.getContext("2d");
                    hairCtx.drawImage(hairImg, 0, 0);
                    const hairData = tintImageData(hairCtx.getImageData(0, 0, sheetW, sheetH), hairTint);
                    sheetData = blendImageData(sheetData, hairData);
                    sheetCtx.putImageData(sheetData, 0, 0);
                }
            }
            
            triggerDownload();
            
            function triggerDownload() {
                sheetCanvas.toBlob(blob => {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = filenameInput.value || "spritesheet.png";
                    a.click();
                    URL.revokeObjectURL(url);
                });
            }
        };
        baseImg.src = new URL(`../assets/base/${baseName}.png`, document.baseURI).href;
    });
    editorMenu.appendChild(submitbtn);
    
    // Color picker event listeners
    ["base", "hair", "shirt", "pants"].forEach(cat => {
        const colorInput = document.getElementById(cat);
        if (colorInput) {
            colorInput.addEventListener("input", () => {
                if (cat === "base") {
                    drawBaseImage(categoryContainers["base"].options[categoryContainers["base"].count]);
                } else {
                    drawAllOverlays();
                }
            });
        }
    });
}

// Bootstrap
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEditor);
} else {
    initEditor();
}