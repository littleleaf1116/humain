(() => {
    "use strict";

    /* Note: AI tools helped us plan and debug the team photo carousel,
       and we reviewed the controls ourselves. It uses built-in browser APIs, so
       there is no extra slideshow library. We used MDN's guides for setInterval
       (https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval),
       visibilitychange
       (https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event),
       matchMedia (https://developer.mozilla.org/en-US/docs/Web/API/Window/matchMedia),
       and IntersectionObserver
       (https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API). */

    window.HumainMotion?.reveal([
        ".about-hero .page-hero-inner",
        ".belief-heading",
        ".belief-logo-card",
        ".belief-copy",
        ".team-copy",
        ".team-photo-frame",
        ".mission-card",
        ".values-section .about-container",
        ".platform-heading",
        ".platform-card",
        ".about-cta-inner"
    ]);

    const carousel = document.querySelector("[data-team-carousel]");
    if (!carousel) return;

    const slides = Array.from(carousel.querySelectorAll("[data-team-slide]"));
    const indexButtons = Array.from(carousel.querySelectorAll("[data-team-slide-to]"));
    const previousButton = carousel.querySelector("[data-team-previous]");
    const nextButton = carousel.querySelector("[data-team-next]");
    const toggleButton = carousel.querySelector("[data-team-toggle]");
    const counter = carousel.querySelector("[data-team-counter]");
    const liveStatus = carousel.querySelector("[data-team-live]");

    if (!slides.length || !previousButton || !nextButton || !toggleButton || !counter || !liveStatus) return;

    const activeSlide = slides.findIndex((slide) => slide.classList.contains("is-active"));
    let currentIndex = activeSlide < 0 ? 0 : activeSlide;
    let userPaused = true;
    let pointerPaused = false;
    let focusPaused = false;
    let carouselVisible = false;
    let rotationTimer = null;
    const rotationDelay = 5000;

    // Each slide gets a real name from its caption, so the visual counter and screen-reader update stay together.
    const getSlideName = (index) => slides[index].querySelector("figcaption")?.textContent.trim() || `Team member ${index + 1}`;

    function renderSlide(requestedIndex) {
        currentIndex = (requestedIndex + slides.length) % slides.length;

        slides.forEach((slide, index) => {
            const isActive = index === currentIndex;
            slide.classList.toggle("is-active", isActive);
            slide.setAttribute("aria-hidden", String(!isActive));
            slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
        });

        indexButtons.forEach((button, index) => {
            const isActive = index === currentIndex;
            button.classList.toggle("is-active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });

        counter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
        liveStatus.textContent = `Showing ${getSlideName(currentIndex)}`;
    }

    function updateToggleButton() {
        toggleButton.textContent = userPaused ? "Play" : "Pause";
        toggleButton.setAttribute("aria-label", userPaused ? "Play automatic photo rotation" : "Pause automatic photo rotation");
        toggleButton.setAttribute("aria-pressed", String(!userPaused));
    }

    // I use one timer and run it only after the visitor presses Play while the carousel is visible.
    // Hover, keyboard focus, or a hidden browser tab pauses it so photos do not change unexpectedly.
    function syncRotation() {
        const shouldRotate = !userPaused && !pointerPaused && !focusPaused && carouselVisible && !document.hidden;

        if (shouldRotate && rotationTimer === null) {
            rotationTimer = window.setInterval(() => renderSlide(currentIndex + 1), rotationDelay);
        } else if (!shouldRotate && rotationTimer !== null) {
            window.clearInterval(rotationTimer);
            rotationTimer = null;
        }

        updateToggleButton();
    }

    previousButton.addEventListener("click", () => renderSlide(currentIndex - 1));
    nextButton.addEventListener("click", () => renderSlide(currentIndex + 1));
    indexButtons.forEach((button) => {
        button.addEventListener("click", () => renderSlide(Number(button.dataset.teamSlideTo)));
    });
    toggleButton.addEventListener("click", () => {
        userPaused = !userPaused;
        // Choosing Play clears temporary hover or keyboard pauses so the timer can restart right away.
        if (!userPaused) {
            pointerPaused = false;
            focusPaused = false;
        }
        syncRotation();
    });

    carousel.addEventListener("mouseenter", () => {
        pointerPaused = true;
        syncRotation();
    });
    carousel.addEventListener("mouseleave", () => {
        pointerPaused = false;
        syncRotation();
    });
    carousel.addEventListener("focusin", () => {
        focusPaused = true;
        syncRotation();
    });
    carousel.addEventListener("focusout", (event) => {
        if (!carousel.contains(event.relatedTarget)) {
            focusPaused = false;
            syncRotation();
        }
    });
    document.addEventListener("visibilitychange", syncRotation);

    // Rotation starts only after the visitor chooses Play and while the carousel is visible.
    if ("IntersectionObserver" in window) {
        const visibilityObserver = new IntersectionObserver((entries) => {
            carouselVisible = entries.some((entry) => entry.isIntersecting);
            syncRotation();
        }, { threshold: 0.2 });
        visibilityObserver.observe(carousel);
    } else {
        carouselVisible = true;
    }

    renderSlide(currentIndex);
    syncRotation();
})();
