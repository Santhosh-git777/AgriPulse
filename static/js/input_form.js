/**
 * AgriPulse Input Form Handler
 * Handles crop selection, demo scenario presets, client-side image compression, dropzone preview, and Geolocation API.
 */
const InputForm = (function () {
  let selectedFile = null;

  function init() {
    const cropSelect = document.getElementById("cropTypeSelect");
    const cropCustom = document.getElementById("cropTypeCustom");
    const dropzone = document.getElementById("imageDropzone");
    const fileInput = document.getElementById("imageInput");
    const removeBtn = document.getElementById("removeImageBtn");
    const replaceBtn = document.getElementById("replaceImageBtn");
    const gpsBtn = document.getElementById("getGpsBtn");
    const presetBtns = document.querySelectorAll(".preset-pill");

    // Crop Selection Handler
    if (cropSelect) {
      cropSelect.addEventListener("change", function () {
        if (this.value === "Custom") {
          cropCustom.classList.remove("hidden");
          cropCustom.required = true;
          cropCustom.focus();
        } else {
          cropCustom.classList.add("hidden");
          cropCustom.required = false;
        }
      });
    }

    // Demo Scenario Presets Click Handler
    presetBtns.forEach(btn => {
      btn.addEventListener("click", function () {
        const preset = this.getAttribute("data-preset");
        loadDemoPreset(preset);
      });
    });

    // Dropzone Click & Drag events
    if (dropzone && fileInput) {
      dropzone.addEventListener("click", (e) => {
        if (!e.target.closest("#removeImageBtn") && !e.target.closest("#replaceImageBtn")) {
          fileInput.click();
        }
      });

      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });

      dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("dragover");
      });

      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          handleFile(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener("change", function () {
        if (this.files && this.files.length > 0) {
          handleFile(this.files[0]);
        }
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener("click", clearImage);
    }

    if (replaceBtn) {
      replaceBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        fileInput.click();
      });
    }

    // Geolocation API Handler
    if (gpsBtn) {
      gpsBtn.addEventListener("click", fetchGpsLocation);
    }
  }

  function loadDemoPreset(preset) {
    const cropSelect = document.getElementById("cropTypeSelect");
    const cropCustom = document.getElementById("cropTypeCustom");
    const latInput = document.getElementById("latitudeInput");
    const lonInput = document.getElementById("longitudeInput");
    const notesInput = document.getElementById("farmerNotes");

    if (preset === "tomato") {
      cropSelect.value = "Tomato";
      cropCustom.classList.add("hidden");
      latInput.value = "18.5204";
      lonInput.value = "73.8567";
      notesInput.value = "Yellow concentric spots appeared on lower leaves 2 days after heavy morning rain.";
      createSyntheticPresetImage("Tomato Leaf Sample", "#2e7d32");
      if (typeof ActiveLocationState !== "undefined") {
        ActiveLocationState.updateLocation("18.5204", "73.8567", "demo", "Pune, Maharashtra (Demo Scenario)");
      }
    } else if (preset === "rice") {
      cropSelect.value = "Rice";
      cropCustom.classList.add("hidden");
      latInput.value = "16.5062";
      lonInput.value = "80.6480";
      notesInput.value = "Spindle-shaped brown lesions on leaves following high humidity and fog.";
      createSyntheticPresetImage("Rice Leaf Sample", "#388e3c");
      if (typeof ActiveLocationState !== "undefined") {
        ActiveLocationState.updateLocation("16.5062", "80.6480", "demo", "Vijayawada, Andhra Pradesh (Demo Scenario)");
      }
    } else if (preset === "chilli") {
      cropSelect.value = "Custom";
      cropCustom.classList.remove("hidden");
      cropCustom.value = "Chilli";
      latInput.value = "17.3850";
      lonInput.value = "78.4867";
      notesInput.value = "Leaf curling and non-specific mottling on top shoots.";
      createSyntheticPresetImage("Chilli Leaf Sample", "#1b5e20");
      if (typeof ActiveLocationState !== "undefined") {
        ActiveLocationState.updateLocation("17.3850", "78.4867", "demo", "Hyderabad, Telangana (Demo Scenario)");
      }
    }
  }

  function createSyntheticPresetImage(label, bgColor) {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");

    // Draw background gradient
    const grad = ctx.createLinearGradient(0, 0, 800, 600);
    grad.addColorStop(0, bgColor);
    grad.addColorStop(1, "#0d3b11");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 600);

    // Draw leaf shape
    ctx.beginPath();
    ctx.ellipse(400, 300, 260, 150, Math.PI / 4, 0, 2 * Math.PI);
    ctx.fillStyle = "#4caf50";
    ctx.fill();
    ctx.strokeStyle = "#81c784";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Draw leaf spots
    ctx.fillStyle = "#5d4037";
    ctx.beginPath();
    ctx.arc(380, 280, 24, 0, 2 * Math.PI);
    ctx.arc(440, 330, 18, 0, 2 * Math.PI);
    ctx.fill();

    // Draw text overlay
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(`DEMO PRESET: ${label}`, 30, 50);

    canvas.toBlob(blob => {
      if (blob) {
        const file = new File([blob], `${label.toLowerCase().replace(/\s+/g, '_')}.jpg`, { type: "image/jpeg" });
        handleFile(file);
      }
    }, "image/jpeg", 0.9);
  }

  function handleFile(file) {
    const validTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!validTypes.includes(file.type)) {
      DiagnosticView.showError(
        "Invalid Image Format",
        "Please select a valid image file (JPG, PNG, or WEBP)."
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      DiagnosticView.showError(
        "Image File Too Large",
        "The selected image exceeds the maximum 10MB limit."
      );
      return;
    }

    // Default to original file as baseline
    selectedFile = file;

    const reader = new FileReader();
    reader.onload = function (e) {
      const dataUrl = e.target.result;
      const previewImg = document.getElementById("imagePreview");
      const dropzoneContent = document.getElementById("dropzoneContent");
      const previewContainer = document.getElementById("imagePreviewContainer");
      const filenameEl = document.getElementById("previewFilename");
      const sizeEl = document.getElementById("previewSize");
      const dimsEl = document.getElementById("previewDimensions");

      const img = new Image();
      img.onload = function () {
        const origWidth = img.naturalWidth || img.width;
        const origHeight = img.naturalHeight || img.height;
        const maxDim = 1600;
        const needsResize = Math.max(origWidth, origHeight) > maxDim;
        const needsCompression = file.size > 1.5 * 1024 * 1024;

        if (needsResize || needsCompression) {
          compressImageOnCanvas(img, file, origWidth, origHeight, maxDim, (compressedFile, newWidth, newHeight) => {
            selectedFile = compressedFile || file;
            const finalSize = selectedFile.size;
            
            previewImg.src = dataUrl;
            filenameEl.textContent = file.name;
            dimsEl.textContent = `${newWidth || origWidth} × ${newHeight || origHeight} px`;
            sizeEl.textContent = `${formatBytes(finalSize)} (Optimized)`;

            dropzoneContent.classList.add("hidden");
            previewContainer.classList.remove("hidden");
          });
        } else {
          previewImg.src = dataUrl;
          filenameEl.textContent = file.name;
          dimsEl.textContent = `${origWidth} × ${origHeight} px`;
          sizeEl.textContent = formatBytes(file.size);

          dropzoneContent.classList.add("hidden");
          previewContainer.classList.remove("hidden");
        }
      };

      img.onerror = function () {
        previewImg.src = dataUrl;
        filenameEl.textContent = file.name;
        sizeEl.textContent = formatBytes(file.size);
        dropzoneContent.classList.add("hidden");
        previewContainer.classList.remove("hidden");
      };

      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  }

  function compressImageOnCanvas(img, originalFile, width, height, maxDim, callback) {
    try {
      let targetWidth = width;
      let targetHeight = height;

      if (Math.max(width, height) > maxDim) {
        if (width > height) {
          targetWidth = maxDim;
          targetHeight = Math.round((height * maxDim) / width);
        } else {
          targetHeight = maxDim;
          targetWidth = Math.round((width * maxDim) / height);
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const mimeType = originalFile.type === "image/png" ? "image/png" : "image/jpeg";
      const quality = 0.88;

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            callback(originalFile, width, height);
            return;
          }
          const compressedFile = new File([blob], originalFile.name, {
            type: blob.type || mimeType,
            lastModified: Date.now()
          });
          callback(compressedFile, targetWidth, targetHeight);
        },
        mimeType,
        quality
      );
    } catch (err) {
      console.warn("Client-side compression fallback to original image:", err);
      callback(originalFile, width, height);
    }
  }

  function clearImage(e) {
    if (e) e.stopPropagation();
    selectedFile = null;
    document.getElementById("imageInput").value = "";
    document.getElementById("dropzoneContent").classList.remove("hidden");
    document.getElementById("imagePreviewContainer").classList.add("hidden");
    document.getElementById("imagePreview").src = "";
  }

  function fetchGpsLocation() {
    const statusEl = document.getElementById("locationStatus");
    const latInput = document.getElementById("latitudeInput");
    const lonInput = document.getElementById("longitudeInput");
    const gpsBtn = document.getElementById("getGpsBtn");

    if (!navigator.geolocation) {
      statusEl.textContent = "⚠️ Geolocation is not supported by your browser. Please enter coordinates manually.";
      statusEl.style.color = "#f59e0b";
      return;
    }

    statusEl.textContent = "📡 Requesting device GPS location permission...";
    statusEl.style.color = "#67e8f9";
    gpsBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(4);
        const lon = position.coords.longitude.toFixed(4);
        latInput.value = lat;
        lonInput.value = lon;
        statusEl.textContent = `📍 Device GPS Acquired: ${lat}°, ${lon}° (Fetching live location & microclimate...)`;
        statusEl.style.color = "#10b981";
        gpsBtn.disabled = false;
        if (typeof ActiveLocationState !== "undefined") {
          ActiveLocationState.updateLocation(lat, lon, "device");
        }
      },
      (error) => {
        gpsBtn.disabled = false;
        let errMsg = "⚠️ GPS location unavailable. Please enter coordinates manually.";
        if (error.code === error.PERMISSION_DENIED) {
          errMsg = "❌ GPS permission denied. Please enter latitude and longitude manually.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          errMsg = "⚠️ Position unavailable. Please enter latitude and longitude manually.";
        } else if (error.code === error.TIMEOUT) {
          errMsg = "⏱️ Location request timed out. Please enter latitude and longitude manually.";
        }
        statusEl.textContent = errMsg;
        statusEl.style.color = "#fca5a5";
      },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 0 }
    );
  }

  function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function getSelectedCrop() {
    const cropSelect = document.getElementById("cropTypeSelect");
    const cropCustom = document.getElementById("cropTypeCustom");

    if (cropSelect.value === "Custom") {
      return cropCustom.value.trim();
    }
    return cropSelect.value;
  }

  function getSelectedFile() {
    return selectedFile;
  }

  return {
    init: init,
    getSelectedCrop: getSelectedCrop,
    getSelectedFile: getSelectedFile,
    clearImage: clearImage
  };
})();
