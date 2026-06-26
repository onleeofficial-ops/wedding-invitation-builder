const $ = (id) => document.getElementById(id);

const fields = {
  fontFamily: $("fontFamily"),
  backgroundColor: $("backgroundColor"),
  accentColor: $("accentColor"),
  texture: $("texture"),
  groomName: $("groomName"),
  brideName: $("brideName"),
  heroMessage: $("heroMessage"),
  weddingDate: $("weddingDate"),
  venueName: $("venueName"),
  invitationTitle: $("invitationTitle"),
  invitationText: $("invitationText"),
  groomFamily: $("groomFamily"),
  brideFamily: $("brideFamily"),
  groomPhone: $("groomPhone"),
  bridePhone: $("bridePhone"),
  venueAddress: $("venueAddress"),
  transportText: $("transportText"),
  mapLink: $("mapLink"),
  accountTitle: $("accountTitle"),
  groomAccount: $("groomAccount"),
  brideAccount: $("brideAccount"),
  closingText: $("closingText")
};

const textBindings = {
  groomName: ["previewGroomName", "previewClosingGroom"],
  brideName: ["previewBrideName", "previewClosingBride"],
  heroMessage: ["previewHeroMessage"],
  venueName: ["previewVenueName", "previewVenueLarge", "previewVenueLocation"],
  invitationTitle: ["previewInvitationTitle"],
  invitationText: ["previewInvitationText"],
  groomFamily: ["previewGroomFamily"],
  brideFamily: ["previewBrideFamily"],
  groomPhone: ["previewGroomPhone"],
  bridePhone: ["previewBridePhone"],
  venueAddress: ["previewVenueAddress"],
  transportText: ["previewTransportText"],
  accountTitle: ["previewAccountTitle"],
  groomAccount: ["previewGroomAccount"],
  brideAccount: ["previewBrideAccount"],
  closingText: ["previewClosingText"]
};

const defaultValues = Object.fromEntries(
  Object.entries(fields).map(([key, element]) => [key, element.value])
);

const mediaState = {
  mainImage: "",
  gallery: []
};

let saveTimer = null;
let toastTimer = null;

function formatWeddingDate(value) {
  if (!value) {
    return {
      hero: "날짜를 입력해 주세요",
      date: "날짜 미정",
      time: "",
      iso: ""
    };
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return {
      hero: value,
      date: value,
      time: "",
      iso: value
    };
  }

  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();
  const minute = String(date.getMinutes()).padStart(2, "0");
  const period = hour < 12 ? "오전" : "오후";
  const displayHour = hour % 12 || 12;

  return {
    hero: `${year}. ${String(month).padStart(2, "0")}. ${String(day).padStart(2, "0")} ${weekdays[date.getDay()]}요일 ${period} ${displayHour}:${minute}`,
    date: `${year}년 ${month}월 ${day}일 ${weekdays[date.getDay()]}요일`,
    time: `${period} ${displayHour}시${minute === "00" ? "" : ` ${Number(minute)}분`}`,
    iso: date.toISOString()
  };
}

function sanitizeTel(value) {
  return value.replace(/[^\d+]/g, "");
}

function renderTextFields() {
  Object.entries(textBindings).forEach(([fieldName, targetIds]) => {
    const value = fields[fieldName].value;
    targetIds.forEach((targetId) => {
      $(targetId).textContent = value;
    });
  });

  $("groomCallLink").href = `tel:${sanitizeTel(fields.groomPhone.value)}`;
  $("brideCallLink").href = `tel:${sanitizeTel(fields.bridePhone.value)}`;

  const mapUrl = fields.mapLink.value.trim();
  $("previewMapLink").href = mapUrl || "#";
  $("previewMapLink").style.pointerEvents = mapUrl ? "auto" : "none";
  $("previewMapLink").style.opacity = mapUrl ? "1" : "0.45";
}

function renderDate() {
  const formatted = formatWeddingDate(fields.weddingDate.value);
  $("previewWeddingDate").textContent = formatted.hero;
  $("previewDateLarge").textContent = formatted.date;
  $("previewTimeLarge").textContent = formatted.time;
}

function renderDesign() {
  document.body.dataset.font = fields.fontFamily.value;
  document.documentElement.style.setProperty("--preview-bg", fields.backgroundColor.value);
  document.documentElement.style.setProperty("--accent", fields.accentColor.value);

  const invitation = $("invitationPreview");
  invitation.classList.remove("texture-clean", "texture-grain", "texture-linen");
  invitation.classList.add(`texture-${fields.texture.value}`);
}

function renderMainImage() {
  const image = $("previewMainImage");
  const placeholder = $("heroPlaceholder");

  if (mediaState.mainImage) {
    image.src = mediaState.mainImage;
    image.hidden = false;
    placeholder.hidden = true;
  } else {
    image.removeAttribute("src");
    image.hidden = true;
    placeholder.hidden = false;
  }
}

function renderGallery() {
  const gallery = $("previewGallery");
  const section = $("gallerySection");

  gallery.replaceChildren();
  section.hidden = mediaState.gallery.length === 0;

  mediaState.gallery.forEach((source, index) => {
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    image.src = source;
    image.alt = `웨딩 갤러리 사진 ${index + 1}`;
    image.loading = "lazy";
    image.addEventListener("click", () => openImage(source));
    figure.appendChild(image);
    gallery.appendChild(figure);
  });
}

function renderAll() {
  renderTextFields();
  renderDate();
  renderDesign();
  renderMainImage();
  renderGallery();
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function compressImage(dataUrl, maxWidth = 1600, quality = 0.84) {
  return new Promise((resolve) => {
    const image = new Image();

    image.onload = () => {
      const ratio = Math.min(1, maxWidth / image.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * ratio);
      canvas.height = Math.round(image.height * ratio);

      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      resolve(canvas.toDataURL("image/jpeg", quality));
    };

    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}

async function handleMainImage(event) {
  const [file] = event.target.files;
  if (!file) return;

  try {
    const dataUrl = await readFileAsDataURL(file);
    mediaState.mainImage = await compressImage(dataUrl, 1800, 0.86);
    renderMainImage();
    scheduleSave();
    showToast("메인 사진이 적용되었습니다.");
  } catch (error) {
    console.error(error);
    showToast("사진을 불러오지 못했습니다.");
  }
}

async function handleGalleryImages(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;

  try {
    const images = [];
    for (const file of files.slice(0, 20)) {
      const dataUrl = await readFileAsDataURL(file);
      images.push(await compressImage(dataUrl, 1400, 0.82));
    }
    mediaState.gallery.push(...images);
    renderGallery();
    scheduleSave();
    showToast(`${images.length}장의 사진을 추가했습니다.`);
    event.target.value = "";
  } catch (error) {
    console.error(error);
    showToast("일부 사진을 불러오지 못했습니다.");
  }
}

function collectState() {
  return {
    fields: Object.fromEntries(
      Object.entries(fields).map(([key, element]) => [key, element.value])
    ),
    media: mediaState
  };
}

function applyState(state) {
  if (!state || !state.fields) return;

  Object.entries(fields).forEach(([key, element]) => {
    if (Object.prototype.hasOwnProperty.call(state.fields, key)) {
      element.value = state.fields[key];
    }
  });

  if (state.media) {
    mediaState.mainImage = state.media.mainImage || "";
    mediaState.gallery = Array.isArray(state.media.gallery) ? state.media.gallery : [];
  }

  renderAll();
}

function scheduleSave() {
  $("saveStatus").textContent = "변경사항 저장 중...";
  clearTimeout(saveTimer);

  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem("weddingInvitationBuilderState", JSON.stringify(collectState()));
      $("saveStatus").textContent = "자동 저장됨";
    } catch (error) {
      console.warn("Local storage save failed:", error);
      $("saveStatus").textContent = "텍스트는 반영됨 · 사진 저장 공간 부족";
    }
  }, 350);
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem("weddingInvitationBuilderState");
    if (!raw) {
      renderAll();
      return;
    }
    applyState(JSON.parse(raw));
    $("saveStatus").textContent = "이전 작업 불러옴";
  } catch (error) {
    console.warn("Saved state load failed:", error);
    renderAll();
  }
}

function resetBuilder() {
  const confirmed = window.confirm("작성한 내용을 모두 초기화할까요?");
  if (!confirmed) return;

  Object.entries(fields).forEach(([key, element]) => {
    element.value = defaultValues[key];
  });

  mediaState.mainImage = "";
  mediaState.gallery = [];
  $("mainImage").value = "";
  $("galleryImages").value = "";

  localStorage.removeItem("weddingInvitationBuilderState");
  renderAll();
  $("phoneScreen").scrollTo({ top: 0, behavior: "smooth" });
  $("saveStatus").textContent = "초기화됨";
  showToast("기본 예시로 초기화했습니다.");
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return Promise.resolve();
}

function openImage(source) {
  const overlay = document.createElement("div");
  overlay.style.cssText = [
    "position:fixed",
    "inset:0",
    "z-index:999",
    "display:grid",
    "place-items:center",
    "padding:20px",
    "background:rgba(0,0,0,.88)",
    "cursor:zoom-out"
  ].join(";");

  const image = document.createElement("img");
  image.src = source;
  image.alt = "확대된 갤러리 사진";
  image.style.cssText = "max-width:100%;max-height:92vh;border-radius:8px;object-fit:contain;";
  overlay.appendChild(image);
  overlay.addEventListener("click", () => overlay.remove());
  document.body.appendChild(overlay);
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function multilineHtml(value) {
  return escapeHtml(value).replaceAll("\n", "<br>");
}

function createGalleryHtml(images) {
  if (!images.length) return "";
  const figures = images.map((source, index) => `
    <figure><img src="${source}" alt="웨딩 갤러리 사진 ${index + 1}" loading="lazy"></figure>
  `).join("");

  return `
    <section class="content-section gallery-section">
      <p class="section-kicker">GALLERY</p>
      <h3>우리의 순간</h3>
      <div class="gallery-grid">${figures}</div>
    </section>
  `;
}

function exportStandaloneHtml() {
  const state = collectState();
  const f = state.fields;
  const date = formatWeddingDate(f.weddingDate);
  const mainImageHtml = state.media.mainImage
    ? `<img src="${state.media.mainImage}" alt="신랑 신부 메인 사진">`
    : `<div class="hero-placeholder"><span>MAIN PHOTO</span><small>메인 사진</small></div>`;

  const exportedStyles = `
    :root{--bg:${f.backgroundColor};--accent:${f.accentColor};--font:${getComputedStyle(document.body).getPropertyValue("--preview-font")};}
    *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;color:#302a27;background:#ddd;font-family:var(--font)}
    .invitation{width:min(100%,480px);min-height:100vh;margin:auto;background-color:var(--bg)}
    .texture-clean{background-image:none}
    .texture-grain{background-image:radial-gradient(rgba(76,58,47,.07) .55px,transparent .8px),radial-gradient(rgba(255,255,255,.35) .6px,transparent .85px);background-position:0 0,4px 4px;background-size:8px 8px}
    .texture-linen{background-image:repeating-linear-gradient(0deg,rgba(92,68,53,.038) 0,rgba(92,68,53,.038) 1px,transparent 1px,transparent 4px),repeating-linear-gradient(90deg,rgba(255,255,255,.16) 0,rgba(255,255,255,.16) 1px,transparent 1px,transparent 5px)}
    .hero{position:relative;min-height:650px;overflow:hidden;color:#fff;background:#c8bbb1}
    .hero>img,.hero-placeholder{position:absolute;inset:0;width:100%;height:100%}.hero>img{object-fit:cover}
    .hero-placeholder{display:grid;place-content:center;text-align:center;background:linear-gradient(135deg,rgba(89,68,57,.4),rgba(255,255,255,.05))}
    .hero-placeholder span{font-size:18px;letter-spacing:.2em}.hero-placeholder small{margin-top:8px}
    .hero:after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(23,17,13,.08) 25%,rgba(23,17,13,.72) 100%)}
    .hero-copy{position:absolute;z-index:1;right:25px;bottom:48px;left:25px;text-align:center}.hero-copy p{margin:8px 0;font-family:Arial,sans-serif;font-size:13px}.hero-copy .message{margin-bottom:18px;letter-spacing:.14em}
    .hero-copy h1{display:flex;justify-content:center;gap:12px;margin:0 0 18px;font-size:32px;font-weight:500}.hero-copy h1 span:nth-child(2){font-size:18px;opacity:.75}
    .content-section{padding:74px 30px;text-align:center;border-bottom:1px solid rgba(88,66,54,.11)}
    .section-kicker{margin:0 0 13px;color:var(--accent);font:700 10px Arial,sans-serif;letter-spacing:.23em}.content-section h2{margin:0 0 30px;font-size:24px;font-weight:500;line-height:1.4}
    .multiline{margin:0;line-height:2;word-break:keep-all}.family{margin-top:30px;padding-top:22px;border-top:1px solid rgba(88,66,54,.15);font:13px/1.8 Arial,sans-serif}
    .date-card{display:grid;gap:10px;padding:28px 20px;border:1px solid rgba(88,66,54,.16);border-radius:18px;background:rgba(255,255,255,.26)}.date-card strong{color:var(--accent);font-size:25px;font-weight:500}.date-card span{font:13px Arial,sans-serif}
    .gallery-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.gallery-grid figure{overflow:hidden;margin:0;aspect-ratio:1/1.18;border-radius:8px}.gallery-grid figure:nth-child(3n){grid-column:span 2;aspect-ratio:1.7/1}.gallery-grid img{width:100%;height:100%;object-fit:cover}
    .contact-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.contact-grid a{display:grid;gap:6px;padding:17px 10px;border:1px solid rgba(88,66,54,.16);border-radius:13px;color:#302a27;background:rgba(255,255,255,.28);text-decoration:none;font:13px Arial,sans-serif}.contact-grid small{color:#777}
    .venue{color:var(--accent);font-size:18px;font-weight:700}.transport{margin-top:24px;padding:20px 0;border-top:1px solid rgba(88,66,54,.12);border-bottom:1px solid rgba(88,66,54,.12);font:13px/2 Arial,sans-serif}
    .map{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:24px;padding:0 22px;border-radius:999px;color:#fff;background:var(--accent);text-decoration:none;font:700 13px Arial,sans-serif}
    .accounts{display:grid;gap:10px}.account{display:grid;gap:6px;padding:16px;border:1px solid rgba(88,66,54,.15);border-radius:13px;background:rgba(255,255,255,.28);font:13px/1.6 Arial,sans-serif}.account span{color:var(--accent);font-weight:700}
    .closing{padding:82px 28px 92px;text-align:center}.closing-names{display:flex;justify-content:center;gap:10px;margin-top:28px;color:var(--accent);font-size:17px}
    @media(max-width:520px){.invitation{width:100%}.hero{min-height:610px}.content-section{padding-right:24px;padding-left:24px}}
  `;

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <meta name="theme-color" content="${escapeHtml(f.backgroundColor)}">
  <title>${escapeHtml(f.groomName)} & ${escapeHtml(f.brideName)} 모바일 청첩장</title>
  <style>${exportedStyles}</style>
</head>
<body>
  <main class="invitation texture-${escapeHtml(f.texture)}">
    <section class="hero">
      ${mainImageHtml}
      <div class="hero-copy">
        <p class="message">${escapeHtml(f.heroMessage)}</p>
        <h1><span>${escapeHtml(f.groomName)}</span><span>&amp;</span><span>${escapeHtml(f.brideName)}</span></h1>
        <p>${escapeHtml(date.hero)}</p>
        <p>${escapeHtml(f.venueName)}</p>
      </div>
    </section>

    <section class="content-section">
      <p class="section-kicker">INVITATION</p>
      <h2>${escapeHtml(f.invitationTitle)}</h2>
      <p class="multiline">${multilineHtml(f.invitationText)}</p>
      <div class="family">
        <p>${escapeHtml(f.groomFamily)}</p>
        <p>${escapeHtml(f.brideFamily)}</p>
      </div>
    </section>

    <section class="content-section">
      <p class="section-kicker">WEDDING DAY</p>
      <h2>예식 안내</h2>
      <div class="date-card">
        <strong>${escapeHtml(date.date)}</strong>
        <span>${escapeHtml(date.time)}</span>
        <span>${escapeHtml(f.venueName)}</span>
      </div>
    </section>

    ${createGalleryHtml(state.media.gallery)}

    <section class="content-section">
      <p class="section-kicker">CONTACT</p>
      <h2>연락하기</h2>
      <div class="contact-grid">
        <a href="tel:${escapeHtml(sanitizeTel(f.groomPhone))}"><small>신랑에게</small><strong>${escapeHtml(f.groomPhone)}</strong></a>
        <a href="tel:${escapeHtml(sanitizeTel(f.bridePhone))}"><small>신부에게</small><strong>${escapeHtml(f.bridePhone)}</strong></a>
      </div>
    </section>

    <section class="content-section">
      <p class="section-kicker">LOCATION</p>
      <h2>오시는 길</h2>
      <p class="venue">${escapeHtml(f.venueName)}</p>
      <p>${escapeHtml(f.venueAddress)}</p>
      <p class="transport">${multilineHtml(f.transportText)}</p>
      <a class="map" href="${escapeHtml(f.mapLink || "#")}" target="_blank" rel="noopener noreferrer">지도에서 보기</a>
    </section>

    <section class="content-section">
      <p class="section-kicker">FOR YOUR HEART</p>
      <h2>${escapeHtml(f.accountTitle)}</h2>
      <div class="accounts">
        <div class="account"><span>신랑 측</span><strong>${escapeHtml(f.groomAccount)}</strong></div>
        <div class="account"><span>신부 측</span><strong>${escapeHtml(f.brideAccount)}</strong></div>
      </div>
    </section>

    <section class="closing">
      <p class="multiline">${multilineHtml(f.closingText)}</p>
      <div class="closing-names"><span>${escapeHtml(f.groomName)}</span><span>&amp;</span><span>${escapeHtml(f.brideName)}</span></div>
    </section>
  </main>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "mobile-wedding-invitation.html";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  showToast("완성본 HTML 파일을 만들었습니다.");
}

Object.entries(fields).forEach(([name, element]) => {
  const eventName = element.tagName === "SELECT" || element.type === "color" || element.type === "datetime-local"
    ? "change"
    : "input";

  element.addEventListener(eventName, () => {
    if (["fontFamily", "backgroundColor", "accentColor", "texture"].includes(name)) {
      renderDesign();
    } else if (name === "weddingDate") {
      renderDate();
    } else {
      renderTextFields();
    }
    scheduleSave();
  });

  if (eventName === "change" && element.tagName !== "SELECT") {
    element.addEventListener("input", () => {
      if (["backgroundColor", "accentColor"].includes(name)) renderDesign();
    });
  }
});

$("mainImage").addEventListener("change", handleMainImage);
$("galleryImages").addEventListener("change", handleGalleryImages);

$("clearGalleryButton").addEventListener("click", () => {
  mediaState.gallery = [];
  $("galleryImages").value = "";
  renderGallery();
  scheduleSave();
  showToast("갤러리를 비웠습니다.");
});

$("resetButton").addEventListener("click", resetBuilder);
$("downloadButton").addEventListener("click", exportStandaloneHtml);

$("scrollTopButton").addEventListener("click", () => {
  $("phoneScreen").scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelectorAll(".account-item").forEach((button) => {
  button.addEventListener("click", async () => {
    const target = $(button.dataset.copyTarget);
    try {
      await copyText(target.textContent.trim());
      showToast("계좌정보를 복사했습니다.");
    } catch (error) {
      console.error(error);
      showToast("복사하지 못했습니다.");
    }
  });
});

loadSavedState();
