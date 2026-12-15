(() => {
    "use strict";

    /* Note: AI tools helped us debug the local image-preview and demo-score flow,
       and we checked the steps ourselves. The browser File API and object URLs show a
       local preview; the file is never uploaded and the score never analyses it.
       References: MDN, Using files from web applications:
       https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications
       MDN, URL.createObjectURL():
       https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static
       MDN, URL.revokeObjectURL():
       https://developer.mozilla.org/en-US/docs/Web/API/URL/revokeObjectURL_static */
    window.HumainMotion?.reveal([
        ".detector-hero .page-hero-inner",
        ".detector-workspace .upload-panel",
        ".detector-workspace .result-panel",
        ".detector-steps .step-card",
        ".detector-cta .detector-container"
    ]);

    const fileInput = document.querySelector("#image-upload");
    const uploadBox = document.querySelector(".upload-box");
    const uploadStatus = document.querySelector("#upload-status");
    const confirmButton = document.querySelector("#confirm-image");
    const previewBox = document.querySelector("#preview-box");
    const previewImage = document.querySelector("#image-preview");
    const previewSymbol = document.querySelector("#preview-symbol");
    const previewPlaceholderText = document.querySelector("#preview-placeholder-text");
    const resultCard = document.querySelector(".result-card");
    const resultInformation = document.querySelector(".result-information");
    const resultHeading = document.querySelector("#result-heading");
    const resultPercentage = document.querySelector("#result-percentage");
    const resultBar = document.querySelector("#result-bar");
    const resultProgress = document.querySelector("#result-progress");
    const resultCaption = document.querySelector("#result-caption");

    if (!fileInput || !uploadBox || !uploadStatus || !confirmButton || !previewBox ||
        !previewImage || !previewSymbol || !previewPlaceholderText || !resultCard ||
        !resultInformation || !resultHeading || !resultPercentage || !resultBar ||
        !resultProgress || !resultCaption) return;

    const maxFileSize = 10 * 1024 * 1024;
    const acceptedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
    const acceptedExtensions = /\.(png|jpe?g|webp)$/i;
    let selectedFile = null;
    let previewUrl = null;

    const resetResult = () => {
        resultCard.classList.remove("has-result");
        resultInformation.classList.remove("is-ai", "is-human", "is-inconclusive");
        resultHeading.textContent = "Waiting for confirmation";
        resultPercentage.textContent = "—";
        resultProgress.style.width = "0%";
        resultBar.setAttribute("aria-valuenow", "0");
        resultCaption.textContent = "Choose an image, then confirm to see a random score.";
    };

    const clearPreview = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = null;
        previewImage.removeAttribute("src");
        previewImage.hidden = true;
        previewSymbol.hidden = false;
        previewPlaceholderText.hidden = false;
        previewBox.classList.remove("has-image");
    };

    const rejectFile = (message) => {
        selectedFile = null;
        confirmButton.disabled = true;
        fileInput.value = "";
        uploadStatus.textContent = message;
        uploadStatus.classList.add("is-error");
        clearPreview();
        resetResult();
    };

    const useFile = async (file) => {
        if (!file) return;

        const supportedType = file.type ? acceptedTypes.has(file.type) : acceptedExtensions.test(file.name);
        if (!supportedType) {
            rejectFile("Please choose a JPG, PNG, or WEBP image.");
            return;
        }
        if (file.size > maxFileSize) {
            rejectFile("This image is over 10 MB. Please choose a smaller file.");
            return;
        }

        clearPreview();
        resetResult();
        selectedFile = null;
        confirmButton.disabled = true;
        const url = URL.createObjectURL(file);
        previewUrl = url;
        previewImage.src = url;
        uploadStatus.textContent = "Loading image…";
        uploadStatus.classList.remove("is-error");

        // Wait for a readable picture. If someone picks another file first, only its preview counts.
        try {
            await previewImage.decode();
        } catch {
            if (previewUrl === url) rejectFile("This image could not be opened. Please choose another JPG, PNG, or WEBP.");
            return;
        }
        if (previewUrl !== url) return;

        selectedFile = file;
        previewImage.hidden = false;
        previewSymbol.hidden = true;
        previewPlaceholderText.hidden = true;
        previewBox.classList.add("has-image");
        uploadStatus.textContent = `Selected: ${file.name}`;
        confirmButton.disabled = false;
    };

    fileInput.addEventListener("change", () => useFile(fileInput.files?.[0]));

    // Keep the advertised drag-and-drop area useful as well as the native file picker.
    uploadBox.addEventListener("dragover", (event) => {
        event.preventDefault();
        uploadBox.classList.add("is-dragging");
    });
    uploadBox.addEventListener("dragleave", (event) => {
        if (!uploadBox.contains(event.relatedTarget)) uploadBox.classList.remove("is-dragging");
    });
    uploadBox.addEventListener("drop", (event) => {
        event.preventDefault();
        uploadBox.classList.remove("is-dragging");
        const files = event.dataTransfer?.files;
        if (!files?.length) return;
        if (files.length > 1) {
            rejectFile("Please choose one image at a time.");
            return;
        }
        fileInput.files = files;
        useFile(files[0]);
    });

    confirmButton.addEventListener("click", () => {
        if (!selectedFile) return;

        // This random percentage is only a visual teaching example; it never checks the image itself.
        const score = Math.floor(Math.random() * 101);
        let resultState = "is-inconclusive";
        if (score > 50) {
            resultState = "is-ai";
            resultHeading.textContent = "Likely AI-generated";
        } else if (score < 50) {
            resultState = "is-human";
            resultHeading.textContent = "Likely Human-created";
        } else {
            resultHeading.textContent = "Inconclusive · exactly 50%";
        }

        resultInformation.classList.remove("is-ai", "is-human", "is-inconclusive");
        resultInformation.classList.add(resultState);
        resultPercentage.textContent = `${score}%`;
        resultBar.setAttribute("aria-valuenow", String(score));
        resultProgress.style.width = `${score}%`;
        resultCaption.textContent = score === 50
            ? "Random 50/50 result · illustrative purposes only"
            : "Random number · illustrative purposes only";

        // Re-adding this state on the next frame lets the result card pop in on every confirmation.
        resultCard.classList.remove("has-result");
        window.requestAnimationFrame(() => resultCard.classList.add("has-result"));
    });
})();
