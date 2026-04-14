const displayName = document.getElementById("displayName");
const facebookUrl = document.getElementById("facebookUrl");
const instagramUrl = document.getElementById("instagramUrl");
const xUrl = document.getElementById("xUrl");

const saveProfileBtn = document.getElementById("saveProfileBtn");
const resetProfileBtn = document.getElementById("resetProfileBtn");
const profileStatus = document.getElementById("profileStatus");

const startCameraBtn = document.getElementById("startCameraBtn");
const captureBtn = document.getElementById("captureBtn");
const retakeBtn = document.getElementById("retakeBtn");
const cameraStatus = document.getElementById("cameraStatus");

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const photoPreview = document.getElementById("photoPreview");

const dashboardPhoto = document.getElementById("dashboardPhoto");
const photoPlaceholder = document.getElementById("photoPlaceholder");
const profileNamePreview = document.getElementById("profileNamePreview");

const fbPreview = document.getElementById("fbPreview");
const igPreview = document.getElementById("igPreview");
const xPreview = document.getElementById("xPreview");

const generateQrBtn = document.getElementById("generateQrBtn");
const qrCodeBox = document.getElementById("qrCodeBox");
const qrStatus = document.getElementById("qrStatus");

const startScanBtn = document.getElementById("startScanBtn");
const stopScanBtn = document.getElementById("stopScanBtn");
const scanStatus = document.getElementById("scanStatus");

const resultName = document.getElementById("resultName");
const resultFb = document.getElementById("resultFb");
const resultIg = document.getElementById("resultIg");
const resultX = document.getElementById("resultX");

const openFacebookBtn = document.getElementById("openFacebookBtn");
const openInstagramBtn = document.getElementById("openInstagramBtn");
const openXBtn = document.getElementById("openXBtn");

let stream = null;
let savedPhoto = null;
let savedProfile = null;
let qrScanner = null;
let scannedProfile = null;

function safeText(value) {
  return value && value.trim() ? value.trim() : "—";
}

function normalizeUrl(value) {
  if (!value || !value.trim()) return "";
  const v = value.trim();
  if (v.startsWith("http://") || v.startsWith("https://")) return v;
  return "https://" + v;
}

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    video.srcObject = stream;
    video.classList.remove("hidden");
    photoPreview.classList.add("hidden");
    cameraStatus.innerHTML = "<strong>Status:</strong> Camera started. Take a photo for your Facescape card.";
  } catch (err) {
    cameraStatus.innerHTML = "<strong>Status:</strong> Camera permission denied or unavailable.";
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
}

function capturePhoto() {
  if (!video.srcObject) {
    cameraStatus.innerHTML = "<strong>Status:</strong> Start the camera first.";
    return;
  }

  const ctx = canvas.getContext("2d");
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  savedPhoto = canvas.toDataURL("image/png");
  photoPreview.src = savedPhoto;
  photoPreview.classList.remove("hidden");
  video.classList.add("hidden");

  dashboardPhoto.src = savedPhoto;
  dashboardPhoto.classList.remove("hidden");
  photoPlaceholder.classList.add("hidden");

  cameraStatus.innerHTML = "<strong>Status:</strong> Photo captured successfully.";
}

function retakePhoto() {
  savedPhoto = null;
  photoPreview.classList.add("hidden");
  video.classList.remove("hidden");
  dashboardPhoto.classList.add("hidden");
  photoPlaceholder.classList.remove("hidden");
  cameraStatus.innerHTML = "<strong>Status:</strong> Retake ready.";
}

function saveProfile() {
  savedProfile = {
    name: safeText(displayName.value),
    facebook: normalizeUrl(facebookUrl.value),
    instagram: normalizeUrl(instagramUrl.value),
    x: normalizeUrl(xUrl.value),
    photo: savedPhoto || ""
  };

  profileNamePreview.textContent = savedProfile.name;
  fbPreview.textContent = savedProfile.facebook || "—";
  igPreview.textContent = savedProfile.instagram || "—";
  xPreview.textContent = savedProfile.x || "—";

  profileStatus.innerHTML = `<strong>Status:</strong> Profile saved for <strong>${savedProfile.name}</strong>. Generate your QR next.`;
}

function resetProfile() {
  displayName.value = "";
  facebookUrl.value = "";
  instagramUrl.value = "";
  xUrl.value = "";

  savedProfile = null;
  savedPhoto = null;

  profileNamePreview.textContent = "Your Name";
  fbPreview.textContent = "—";
  igPreview.textContent = "—";
  xPreview.textContent = "—";

  dashboardPhoto.classList.add("hidden");
  photoPlaceholder.classList.remove("hidden");
  photoPreview.classList.add("hidden");
  video.classList.remove("hidden");

  qrCodeBox.innerHTML = "";
  qrStatus.innerHTML = "<strong>Status:</strong> Save your profile, then generate your QR code.";
  profileStatus.innerHTML = "<strong>Status:</strong> Form reset.";
}

function generateQr() {
  if (!savedProfile) {
    qrStatus.innerHTML = "<strong>Status:</strong> Save your profile first.";
    return;
  }

  const payload = JSON.stringify({
    app: "Facescape",
    version: 1,
    name: savedProfile.name,
    facebook: savedProfile.facebook,
    instagram: savedProfile.instagram,
    x: savedProfile.x
  });

  qrCodeBox.innerHTML = "";

  try {
    new QRCode(qrCodeBox, {
      text: payload,
      width: 220,
      height: 220,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H
    });

    qrStatus.innerHTML = "<strong>Status:</strong> QR generated successfully.";
  } catch (err) {
    qrStatus.innerHTML = "<strong>Status:</strong> QR generation failed. Check internet connection and reload.";
    console.error(err);
  }
}

function updateScannedResult(profile) {
  scannedProfile = profile;

  resultName.textContent = profile.name || "—";
  resultFb.textContent = profile.facebook || "—";
  resultIg.textContent = profile.instagram || "—";
  resultX.textContent = profile.x || "—";

  openFacebookBtn.disabled = !profile.facebook;
  openInstagramBtn.disabled = !profile.instagram;
  openXBtn.disabled = !profile.x;
}

async function startScanner() {
  if (!window.Html5Qrcode) {
    scanStatus.innerHTML = "<strong>Status:</strong> QR scanner library not loaded.";
    return;
  }

  try {
    qrScanner = new Html5Qrcode("reader");

    await qrScanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      (decodedText) => {
        try {
          const parsed = JSON.parse(decodedText);
          if (parsed.app === "Facescape") {
            updateScannedResult(parsed);
            scanStatus.innerHTML = `<strong>Status:</strong> Facescape profile scanned for <strong>${parsed.name}</strong>.`;
          } else {
            scanStatus.innerHTML = "<strong>Status:</strong> This QR is not a Facescape profile.";
          }
        } catch (err) {
          scanStatus.innerHTML = "<strong>Status:</strong> Invalid QR data.";
        }
      },
      () => {}
    );

    scanStatus.innerHTML = "<strong>Status:</strong> Scanner started. Point camera at a Facescape QR code.";
  } catch (err) {
    scanStatus.innerHTML = "<strong>Status:</strong> Could not start scanner. Camera may be blocked.";
    console.error(err);
  }
}

async function stopScanner() {
  if (qrScanner) {
    try {
      await qrScanner.stop();
      await qrScanner.clear();
    } catch (err) {
      console.error(err);
    }
    qrScanner = null;
  }
  scanStatus.innerHTML = "<strong>Status:</strong> Scanner stopped.";
}

saveProfileBtn.addEventListener("click", saveProfile);
resetProfileBtn.addEventListener("click", resetProfile);

startCameraBtn.addEventListener("click", startCamera);
captureBtn.addEventListener("click", capturePhoto);
retakeBtn.addEventListener("click", retakePhoto);

generateQrBtn.addEventListener("click", generateQr);

startScanBtn.addEventListener("click", startScanner);
stopScanBtn.addEventListener("click", stopScanner);

openFacebookBtn.addEventListener("click", () => {
  if (scannedProfile?.facebook) window.open(scannedProfile.facebook, "_blank");
});
openInstagramBtn.addEventListener("click", () => {
  if (scannedProfile?.instagram) window.open(scannedProfile.instagram, "_blank");
});
openXBtn.addEventListener("click", () => {
  if (scannedProfile?.x) window.open(scannedProfile.x, "_blank");
});

window.addEventListener("beforeunload", () => {
  stopCamera();
  stopScanner();
});