(() => {
    "use strict";

    /*
     * Note: AI tools helped us plan and debug the date and citation builder.
     * We checked its examples against APA Style, University of Toronto Libraries,
     * and Centennial College, then reviewed the final wording ourselves. Their
     * full citations are in Pages/citation.html#citation-sources. The feature uses
     * browser-native date and clipboard APIs; it does not import a citation library.
     * Native date input reference: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date
     * Date display reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleDateString
     */

    window.HumainMotion?.reveal([
        ".citation-heading .page-hero-inner",
        ".citation-workspace > .citation-panel",
        ".citation-acknowledgement",
        ".citation-guide-heading",
        ".citation-guide-card",
        ".citation-guide-sources"
    ]);

    const styleButtons = document.querySelectorAll(".citation-style-button");
    const aiToolSelect = document.getElementById("ai-tool");
    const citationDateInput = document.getElementById("citation-date");
    const purposeSelect = document.getElementById("prompt-purpose");
    const output = document.getElementById("citation-output");
    const resultStyle = document.getElementById("result-style");
    const acknowledgement = document.getElementById("acknowledgement-example");
    const generateButton = document.getElementById("generate-citation");
    const copyButton = document.getElementById("copy-citation");
    const statusMessage = document.getElementById("citation-status");

    if (!generateButton || !aiToolSelect || !purposeSelect || !output) return;

    const toolUrls = {
        ChatGPT: "https://chatgpt.com/",
        "Google Gemini": "https://gemini.google.com/",
        "Microsoft Copilot": "https://copilot.microsoft.com/",
        Claude: "https://claude.ai/"
    };
    // The browser gives us YYYY-MM-DD here; splitting the date ourselves keeps the selected calendar day intact.
    const formatDateInput = (date) => [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");

    if (citationDateInput && !citationDateInput.value) {
        citationDateInput.value = formatDateInput(new Date());
    }

    let selectedStyle = "APA";
    let generatedCitation = "";

    styleButtons.forEach((button) => {
        button.addEventListener("click", () => {
            styleButtons.forEach((item) => {
                item.classList.remove("is-active");
                item.setAttribute("aria-pressed", "false");
            });

            button.classList.add("is-active");
            button.setAttribute("aria-pressed", "true");
            selectedStyle = button.dataset.style;
            if (!generatedCitation && resultStyle) resultStyle.textContent = selectedStyle;
        });
    });

    generateButton.addEventListener("click", () => {
        const tool = aiToolSelect.value;
        const purpose = purposeSelect.value;
        const toolUrl = toolUrls[tool] || "";
        const urlSuffix = toolUrl ? ` ${toolUrl}` : "";
        const dateValue = citationDateInput?.value || formatDateInput(new Date());
        // Build from local calendar parts so the chosen day does not shift with a timezone conversion.
        const [publicationYear, month, day] = dateValue.split("-").map(Number);
        const citedDate = new Date(publicationYear, month - 1, day);
        const accessDate = citedDate.toLocaleDateString("en-CA", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

        // Our demo uses the picked year for APA and the full picked date for MLA/Chicago.
        if (selectedStyle === "APA") {
            generatedCitation = `${tool}. (${publicationYear}). ${tool} [Large language model].${urlSuffix}`;
        } else if (selectedStyle === "MLA") {
            generatedCitation = `${tool}. “Response generated with ${tool}.” ${accessDate}${toolUrl ? `, ${toolUrl}` : ""}.`;
        } else {
            generatedCitation = `${tool}. ${tool}, large language model. Accessed ${accessDate}.${urlSuffix}`;
        }

        output.textContent = generatedCitation;
        output.classList.remove("is-placeholder");
        if (resultStyle) resultStyle.textContent = selectedStyle;
        if (copyButton) copyButton.disabled = false;

        if (acknowledgement) {
            acknowledgement.textContent =
                `I acknowledge the use of ${tool} to support ${purpose} during the development of this work. I reviewed, evaluated, and edited the AI-generated material, and I take responsibility for the final submission.`;
        }

        if (statusMessage) {
            statusMessage.textContent = "Example generated. Check your institution’s guidelines before submitting.";
        }
    });

    // Clipboard access can be denied by the browser, so we show a manual-copy fallback.
    // Reference: MDN Clipboard.writeText(), https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
    copyButton?.addEventListener("click", async () => {
        if (!generatedCitation) return;

        try {
            await navigator.clipboard.writeText(generatedCitation);
            if (statusMessage) statusMessage.textContent = "Citation copied to clipboard.";
        } catch (error) {
            if (statusMessage) {
                statusMessage.textContent = "Copy was unavailable in this browser. Please select and copy the citation manually.";
            }
        }
    });
})();
