/* Note: AI tools helped us debug the shared phone menu, scroll reveals,
 * and Back to Top control, and we reviewed them across the pages. These features
 * use browser APIs, so we did not add an external JavaScript library. References:
 * https://developer.mozilla.org/en-US/docs/Web/API/Window/matchMedia
 * https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver
 * https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
 * https://developer.mozilla.org/en-US/docs/Web/API/Window/scrollTo
 */
(() => {
    "use strict";

    // We read the visitor’s motion preference and skip animated movement when requested.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let observer = null;

    if (document.body) document.body.classList.add("motion-enabled");

    // One shared controller keeps the header and Tools disclosure consistent across pages.
    const mobileNavQuery = window.matchMedia("(max-width: 760px)");
    const tabletDropdownQuery = window.matchMedia("(min-width: 761px) and (max-width: 1024px)");
    const navToggle = document.querySelector(".mobile-menu-toggle");
    const primaryNav = document.querySelector("#primary-navigation");
    const siteHeader = navToggle?.closest(".site-header");

    if (navToggle && primaryNav && siteHeader) {
        const setDropdownOpen = (dropdown, open) => {
            dropdown.classList.toggle("is-open", open);
            dropdown.querySelector(":scope > .nav-link")?.setAttribute("aria-expanded", String(open));
        };

        const closeDropdowns = () => {
            primaryNav.querySelectorAll(".nav-dropdown.is-open").forEach((dropdown) => {
                setDropdownOpen(dropdown, false);
            });
        };

        const setNavOpen = (open) => {
            primaryNav.classList.toggle("is-open", open);
            navToggle.setAttribute("aria-expanded", String(open));
            navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
            if (!open) closeDropdowns();
        };

        navToggle.addEventListener("click", () => {
            setNavOpen(navToggle.getAttribute("aria-expanded") !== "true");
        });

        // Tools is a disclosure control on every screen, so a click or keyboard press opens the menu.
        primaryNav.querySelectorAll(".nav-dropdown > .nav-link").forEach((dropdownLink) => {
            dropdownLink.setAttribute("aria-expanded", "false");
            const dropdown = dropdownLink.parentElement;
            dropdownLink.addEventListener("click", () => {
                const open = !dropdown.classList.contains("is-open");
                closeDropdowns();
                setDropdownOpen(dropdown, open);
            });
            dropdown.addEventListener("focusout", (event) => {
                if (!dropdown.contains(event.relatedTarget)) setDropdownOpen(dropdown, false);
            });
        });

        // Choosing a destination closes the phone panel or the open Tools menu.
        primaryNav.addEventListener("click", (event) => {
            const trigger = event.target.closest(".nav-dropdown > .nav-link");
            const link = event.target.closest("a");
            if (mobileNavQuery.matches) {
                if (trigger) return;
                if (link) setNavOpen(false);
                return;
            }
            if (!trigger) closeDropdowns();
        });

        // Clicking outside closes the open panel or dropdown; Escape restores focus to its control.
        document.addEventListener("click", (event) => {
            if (mobileNavQuery.matches && navToggle.getAttribute("aria-expanded") === "true" && !siteHeader.contains(event.target)) {
                setNavOpen(false);
            }
            if (!event.target.closest(".nav-dropdown")) closeDropdowns();
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
                setNavOpen(false);
                navToggle.focus();
                return;
            }
            if (event.key === "Escape") {
                const openDropdown = primaryNav.querySelector(".nav-dropdown.is-open");
                if (!openDropdown) return;
                const trigger = openDropdown.querySelector(":scope > .nav-link");
                closeDropdowns();
                trigger?.focus();
            }
        });

        // Reset the phone menu when returning to the full desktop navigation at a wider size.
        const closeOnDesktop = (event) => {
            if (!event.matches) setNavOpen(false);
        };
        if (mobileNavQuery.addEventListener) mobileNavQuery.addEventListener("change", closeOnDesktop);
        else mobileNavQuery.addListener(closeOnDesktop);

        // Clear an open Tools menu when changing between tablet and desktop navigation.
        const closeTabletDropdown = (event) => {
            if (!event.matches) closeDropdowns();
        };
        if (tabletDropdownQuery.addEventListener) tabletDropdownQuery.addEventListener("change", closeTabletDropdown);
        else tabletDropdownQuery.addListener(closeTabletDropdown);
    }

    // Reveal items as they approach the screen; if unsupported, show them immediately.
    if (!reduceMotion && "IntersectionObserver" in window) {
        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    }

    const reveal = (selectors) => {
        const list = Array.isArray(selectors) ? selectors : [selectors];
        const elements = [...new Set(list.flatMap((selector) => [...document.querySelectorAll(selector)]))];

        elements.forEach((element, index) => {
            // Selector groups can overlap, so mark each element once instead of observing it twice.
            if (element.dataset.motionReady === "true") return;
            element.dataset.motionReady = "true";

            // Keep the first-screen heading steady on phones while the page loads.
            if (mobileNavQuery.matches && element.closest(".hero-section, .page-hero")) {
                element.classList.add("is-visible");
                return;
            }

            element.dataset.motionReveal = "true";
            element.style.setProperty("--motion-delay", `${Math.min(index, 4) * 45}ms`);

            if (observer) observer.observe(element);
            else element.classList.add("is-visible");
        });
    };

    window.HumainMotion = { reveal };

    const backToTop = document.createElement("button");
    backToTop.type = "button";
    backToTop.className = "back-to-top";
    backToTop.setAttribute("aria-label", "Back to top");
    backToTop.setAttribute("aria-hidden", "true");
    backToTop.tabIndex = -1;
    backToTop.innerHTML = '<span aria-hidden="true">↑</span>';
    document.body.append(backToTop);

    let scheduled = false;
    // Batch scroll-driven visibility work to one animation frame.
    const updateBackToTop = () => {
        if (scheduled) return;
        scheduled = true;
        window.requestAnimationFrame(() => {
            const show = window.scrollY > 420;
            backToTop.classList.toggle("is-visible", show);
            // Keep the hidden control out of assistive technology and keyboard tab order.
            backToTop.setAttribute("aria-hidden", String(!show));
            backToTop.tabIndex = show ? 0 : -1;
            scheduled = false;
        });
    };

    window.addEventListener("scroll", updateBackToTop, { passive: true });
    window.addEventListener("resize", updateBackToTop, { passive: true });
    updateBackToTop();

    backToTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });

})();
