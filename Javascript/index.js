(() => {
    "use strict";

    /* Note: AI tools helped us plan and debug the homepage photo carousel.
       It uses built-in browser APIs rather than an added JavaScript library.
       References: MDN IntersectionObserver
       (https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API),
       setInterval (https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval),
       and visibilitychange
       (https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event). */

    window.HumainMotion?.reveal([
        ".hero-content > *",
        ".tools-section .section-heading",
        ".feature-card",
        ".about-preview-copy",
        ".about-photo-carousel",
        ".final-cta .cta-content"
    ]);
})();

(() => {
    "use strict";

    const carousel = document.querySelector("[data-about-carousel]");
    if (!carousel) return;

    const slides = Array.from(carousel.querySelectorAll(".about-carousel-slide"));
    const indexes = Array.from(carousel.querySelectorAll("[data-slide-to]"));
    const previousButton = carousel.querySelector(".about-carousel-previous");
    const nextButton = carousel.querySelector(".about-carousel-next");
    const rotationButton = carousel.querySelector(".about-carousel-toggle");
    const status = carousel.querySelector(".about-carousel-status");
    if (!slides.length || !previousButton || !nextButton || !rotationButton || !status) return;

    let currentIndex = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
    let userPaused = true;
    let pointerPaused = false;
    let focusPaused = false;
    let carouselVisible = false;
    let rotationTimer = null;
    const rotationDelay = 5000;

    const renderSlide = (requestedIndex) => {
        currentIndex = (requestedIndex + slides.length) % slides.length;
        slides.forEach((slide, index) => {
            const isActive = index === currentIndex;
            slide.classList.toggle("is-active", isActive);
            slide.setAttribute("aria-hidden", String(!isActive));
            slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
        });
        indexes.forEach((button, index) => {
            const isActive = index === currentIndex;
            button.classList.toggle("is-active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });
        status.textContent = `${currentIndex + 1} / ${slides.length}`;
    };

    const updateRotationButton = () => {
        rotationButton.textContent = userPaused ? "Play" : "Pause";
        rotationButton.setAttribute("aria-label", userPaused ? "Play automatic slideshow" : "Pause automatic slideshow");
        rotationButton.setAttribute("aria-pressed", String(!userPaused));
    };

    // I use one timer and run it only after the visitor presses Play while the carousel is visible.
    // Hover, keyboard focus, or a hidden browser tab pauses it so photos do not change unexpectedly.
    const syncRotation = () => {
        const shouldRotate = !userPaused && !pointerPaused && !focusPaused && carouselVisible && !document.hidden;
        if (shouldRotate && rotationTimer === null) {
            rotationTimer = window.setInterval(() => renderSlide(currentIndex + 1), rotationDelay);
        } else if (!shouldRotate && rotationTimer !== null) {
            window.clearInterval(rotationTimer);
            rotationTimer = null;
        }
        updateRotationButton();
    };

    previousButton.addEventListener("click", () => renderSlide(currentIndex - 1));
    nextButton.addEventListener("click", () => renderSlide(currentIndex + 1));
    indexes.forEach((button) => {
        button.addEventListener("click", () => renderSlide(Number(button.dataset.slideTo)));
    });
    rotationButton.addEventListener("click", () => {
        userPaused = !userPaused;
        // Pressing Play is a clear choice to resume, even if the button still has focus or the pointer is over it.
        if (!userPaused) {
            focusPaused = false;
            pointerPaused = false;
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

    // Save work while the About section is off screen; the first photo stays put until visitors reach it.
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
