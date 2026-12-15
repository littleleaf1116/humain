/* Note: AI tools helped us debug the community interactions, and we
 * reviewed the changes ourselves. New posts, votes, and replies only stay in this
 * page's memory; this classroom demo does not send them to a server. We used these
 * browser references:
 * https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener
 * https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver
 * https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakMap
 * https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent
 */
(() => {
    "use strict";
    const motion = window.HumainMotion;
    if (!motion) return;

    motion.reveal([
        ".community-hero .page-hero-inner",
        ".community-section-heading",
        ".community-post",
        ".community-side-card",
        ".community-composer"
    ]);

    const postList = document.querySelector(".community-post-list");
    // New cards get the same entrance effect without re-running it on existing posts.
    if (postList && "MutationObserver" in window) {
        const postObserver = new MutationObserver(() => {
            motion.reveal(".community-post");
        });
        postObserver.observe(postList, { childList: true });
    }
})();

(() => {
    "use strict";

    document.addEventListener("DOMContentLoaded", () => {
        const postList = document.getElementById("community-post-list");
        const filterButtons = [...document.querySelectorAll(".community-filter")];
        const emptyState = document.getElementById("community-empty-state");
        const modal = document.getElementById("post-modal");
        const modalTitle = document.getElementById("modal-post-title");
        const modalMeta = document.getElementById("modal-post-meta");
        const modalDescription = document.getElementById("modal-post-description");
        const modalReplies = document.getElementById("modal-replies-list");
        const modalScore = document.getElementById("modal-score");
        const modalReplyCount = document.getElementById("modal-reply-count");
        const replyForm = document.getElementById("modal-reply-form");
        const replyInput = document.getElementById("modal-reply-input");
        const replyFeedback = document.getElementById("modal-reply-feedback");
        let activePost = null;
        let lastFocusedElement = null;
        let backgroundInertStates = [];

        const demoReplies = [
            [
                ["alex.creates", "I think the key is being transparent about the role AI played. Brainstorming feels different from submitting an image generated entirely by a tool.", "12 min ago"],
                ["juniper.png", "Agreed. I also think the creator should review and make meaningful decisions instead of accepting the first output.", "28 min ago"],
                ["mira.design", "That distinction is helpful. Maybe the question is less about whether AI was used and more about how it shaped the final work.", "1 hour ago"]
            ],
            [
                ["promptlab", "I get better results when I include the audience, purpose, constraints, and the format I need.", "35 min ago"],
                ["kai.studies", "Adding examples of what I don't want has helped me reduce generic responses.", "1 hour ago"]
            ],
            [
                ["nora.academic", "I usually include the tool name, what I used it for, and the date. Then I follow the citation style my instructor requests.", "18 min ago"],
                ["mira.design", "It is worth checking your course policy too. Requirements can differ between classes.", "42 min ago"]
            ],
            [
                ["framebyframe", "I look for inconsistent reflections, repeated textures, and details that don't make sense in context. None of these is proof on its own, though.", "22 min ago"],
                ["alex.creates", "Good point. Image compression and editing can create odd details too, so I try not to jump to conclusions.", "50 min ago"]
            ]
        ];
        // WeakMaps keep temporary votes and replies tied to each card without adding state to the page markup.
        const repliesByPost = new WeakMap();
        const votesByPost = new WeakMap();

        // I assign starter replies once in the same order as the four sample posts in the HTML.
        // New posts can then be added to the top without changing which replies belong to each sample.
        postList.querySelectorAll(".community-post").forEach((post, index) => {
            const replies = (demoReplies[index] || []).map(([name, message, time]) => ({name, message, time}));
            repliesByPost.set(post, replies);
            updateReplyCount(post);
        });

        function getPostReplies(post) {
            if (!repliesByPost.has(post)) {
                repliesByPost.set(post, []);
            }
            return repliesByPost.get(post);
        }

        function setVote(post, direction) {
            // The displayed count is the card's starting score plus the visitor's current vote.
            // Clicking the same arrow clears that vote; choosing the other arrow replaces it.
            const state = votesByPost.get(post) || {direction: 0, base: Number(post.querySelector(".vote-count")?.textContent || 0)};
            state.direction = state.direction === direction ? 0 : direction;
            votesByPost.set(post, state);
            const count = state.base + state.direction;
            post.querySelector(".vote-count").textContent = String(count);
            post.querySelector(".vote-up")?.classList.toggle("is-voted", state.direction === 1);
            post.querySelector(".vote-down")?.classList.toggle("is-voted", state.direction === -1);
            post.querySelector(".vote-up")?.setAttribute("aria-pressed", String(state.direction === 1));
            post.querySelector(".vote-down")?.setAttribute("aria-pressed", String(state.direction === -1));
            if (activePost === post) updateModalVote(post);
        }

        function updateModalVote(post) {
            const direction = votesByPost.get(post)?.direction ?? 0;
            const original = Number(post.querySelector(".vote-count").textContent);
            modalScore.textContent = String(original);
            document.getElementById("modal-upvote").classList.toggle("is-selected", direction === 1);
            document.getElementById("modal-downvote").classList.toggle("is-selected", direction === -1);
            document.getElementById("modal-upvote").setAttribute("aria-pressed", String(direction === 1));
            document.getElementById("modal-downvote").setAttribute("aria-pressed", String(direction === -1));
        }

        // Show the number of replies that are actually available when a visitor opens the card.
        function updateReplyCount(post) {
            const count = getPostReplies(post).length;
            const label = count + (count === 1 ? " reply" : " replies");
            post.querySelector(".post-reply-count").textContent = "💬 " + label + " · View discussion";
            if (activePost === post) modalReplyCount.textContent = label;
        }

        function renderReplies(post) {
            const replies = getPostReplies(post);
            modalReplies.replaceChildren();
            replies.forEach((reply) => {
                const item = document.createElement("article");
                item.className = "modal-reply";
                const avatar = document.createElement("div");
                avatar.className = "reply-avatar";
                avatar.textContent = reply.name.slice(0, 1).toUpperCase();
                const content = document.createElement("div");
                content.className = "reply-content";
                const top = document.createElement("div");
                top.className = "reply-author-row";
                const author = document.createElement("strong");
                author.textContent = reply.name;
                const time = document.createElement("span");
                time.textContent = reply.time;
                const message = document.createElement("p");
                message.textContent = reply.message;
                top.append(author, time);
                content.append(top, message);
                item.append(avatar, content);
                modalReplies.append(item);
            });
            updateReplyCount(post);
        }

        function openPost(post) {
            // Save the clicked card before opening the dialog so closing it returns keyboard focus here.
            // I update aria-hidden with the visual state and lock background scrolling while it is open.
            activePost = post;
            lastFocusedElement = document.activeElement;
            const title = post.querySelector("h3")?.textContent.trim() || "Community discussion";
            const description = post.querySelector(".post-body > p")?.textContent.trim() || "";
            const tag = post.querySelector(".post-tag")?.textContent.trim() || "DISCUSSION";
            const author = post.querySelector(".post-footer strong")?.textContent.trim() || "community member";
            const timestamp = post.querySelector(".post-meta span:last-child")?.textContent.trim() || "Just now";
            modalMeta.textContent = `${tag}  ·  Posted by ${author}  ·  ${timestamp}`;
            modalTitle.textContent = title;
            modalDescription.textContent = description;
            renderReplies(post);
            updateModalVote(post);
            replyInput.value = "";
            replyFeedback.textContent = "";
            modal.classList.add("is-open");
            modal.setAttribute("aria-hidden", "false");
            document.body.classList.add("community-modal-open");
            // aria-modal describes the dialog for assistive technology. `inert` also removes
            // the page behind it from keyboard navigation; save old values so closing the
            // dialog restores the page exactly as it was before this discussion was opened.
            backgroundInertStates = [...document.body.children]
                .filter((element) => element !== modal)
                .map((element) => ({element, wasInert: element.inert}));
            backgroundInertStates.forEach(({element}) => { element.inert = true; });
            modal.querySelector(".community-modal-close").focus();
        }

        function closeModal() {
            // I remove the open state, unlock the page, and return focus to the control that opened the dialog.
            modal.classList.remove("is-open");
            modal.setAttribute("aria-hidden", "true");
            document.body.classList.remove("community-modal-open");
            backgroundInertStates.forEach(({element, wasInert}) => { element.inert = wasInert; });
            backgroundInertStates = [];
            activePost = null;
            if (lastFocusedElement) lastFocusedElement.focus();
        }

        modal.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModal));
        document.addEventListener("keydown", (event) => {
            if (!modal.classList.contains("is-open")) return;
            if (event.key === "Escape") {
                closeModal();
                return;
            }
            if (event.key !== "Tab") return;

            // Keep keyboard focus inside the open dialog so users do not tab behind its overlay.
            const focusable = [...modal.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )].filter((element) => !element.hidden && element.getAttribute("aria-hidden") !== "true");
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first) return;

            if (!modal.contains(document.activeElement)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });

        document.getElementById("modal-upvote").addEventListener("click", () => activePost && setVote(activePost, 1));
        document.getElementById("modal-downvote").addEventListener("click", () => activePost && setVote(activePost, -1));

        // One delegated listener handles current posts and cards added later.
        postList.addEventListener("click", (event) => {
            const voteButton = event.target.closest(".vote-button");
            if (voteButton) {
                event.stopPropagation();
                const post = voteButton.closest(".community-post");
                setVote(post, voteButton.classList.contains("vote-up") ? 1 : -1);
                return;
            }
            if (event.target.closest("a")) return;
            const post = event.target.closest(".community-post");
            if (post) openPost(post);
        });

        replyForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const message = replyInput.value.trim();
            if (!message || !activePost) return;
            // Replies are added to the in-memory list for this card, so refreshing the page clears them.
            getPostReplies(activePost).push({name: "you", message, time: "Just now"});
            renderReplies(activePost);
            replyInput.value = "";
            replyFeedback.textContent = "Your reply has been added to this demo discussion.";
        });

        filterButtons.forEach((button) => {
            button.addEventListener("click", () => {
                filterButtons.forEach((item) => {
                    item.classList.toggle("is-active", item === button);
                    item.setAttribute("aria-pressed", String(item === button));
                });
                filterPosts(button.dataset.filter);
            });
        });

        function filterPosts(category) {
            let visibleCount = 0;
            postList.querySelectorAll(".community-post").forEach((post) => {
                const visible = category === "all" || post.dataset.category === category;
                post.hidden = !visible;
                if (visible) visibleCount++;
            });
            emptyState.hidden = visibleCount !== 0;
        }

        document.querySelectorAll("[data-topic-filter]").forEach((link) => {
            link.addEventListener("click", () => {
                const category = link.dataset.topicFilter;
                const matchingButton = filterButtons.find((button) => button.dataset.filter === category);
                if (matchingButton) matchingButton.click();
            });
        });

        // Live character count for the new-post composer.
        const authorInput = document.getElementById("post-author");
        const postMessage = document.getElementById("post-message");
        const characterCount = document.getElementById("post-character-count");
        postMessage.addEventListener("input", () => {
            characterCount.textContent = `${postMessage.value.length} / 600`;
        });

        const postForm = document.getElementById("community-post-form");
        const postFeedback = document.getElementById("composer-feedback");
        postForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const username = authorInput.value.trim();
            const title = document.getElementById("post-title").value.trim();
            const message = postMessage.value.trim();
            const category = document.getElementById("post-category").value;
            if (!username) {
                postFeedback.textContent = "Please add a display name so readers know who started the discussion.";
                return;
            }
            if (title.length < 8 || message.length < 20) {
                postFeedback.textContent = "Use a title of at least 8 characters and add at least 20 characters of context to your message.";
                return;
            }

            const post = document.createElement("article");
            post.className = "community-post";
            post.dataset.category = category;

            const vote = document.createElement("div");
            vote.className = "post-vote";
            vote.innerHTML = '<button class="vote-button vote-up" type="button" aria-label="Upvote discussion" aria-pressed="false">▲</button><span class="vote-count" aria-live="polite" aria-atomic="true">0</span><button class="vote-button vote-down" type="button" aria-label="Downvote discussion" aria-pressed="false">▼</button>';

            const body = document.createElement("div");
            body.className = "post-body";
            const meta = document.createElement("div");
            meta.className = "post-meta";
            const tag = document.createElement("span");
            if (category === "ethics") {
                tag.className = "post-tag tag-ethics";
                tag.textContent = "AI ETHICS";
            } else if (category === "prompts") {
                tag.className = "post-tag tag-prompts";
                tag.textContent = "PROMPT SHARING";
            } else {
                tag.className = "post-tag tag-questions";
                tag.textContent = "QUESTION";
            }
            const time = document.createElement("span");
            time.textContent = "Just now";
            meta.append(tag, time);

            // textContent inserts visitor text literally, so a typed message is never treated as page markup.
            const heading = document.createElement("h3");
            const openButton = document.createElement("button");
            openButton.className = "post-open-button";
            openButton.type = "button";
            openButton.textContent = title;
            heading.append(openButton);
            const paragraph = document.createElement("p");
            paragraph.textContent = message;
            const postFooter = document.createElement("div");
            postFooter.className = "post-footer";
            const author = document.createElement("span");
            author.textContent = "Posted by ";
            const authorName = document.createElement("strong");
            authorName.textContent = username;
            author.append(authorName);
            const replyCount = document.createElement("span");
            replyCount.className = "post-reply-count";
            const openLink = document.createElement("span");
            openLink.className = "post-open-hint";
            openLink.textContent = "Open discussion ↗";
            postFooter.append(author, replyCount, openLink);

            body.append(meta, heading, paragraph, postFooter);
            post.append(vote, body);
            postList.prepend(post);
            votesByPost.set(post, {direction: 0, base: 0});
            repliesByPost.set(post, []);
            updateReplyCount(post);
            postForm.reset();
            characterCount.textContent = "0 / 600";
            postFeedback.textContent = "Published to this page. Open your post to see the discussion.";
            filterButtons[0].click();
            post.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                block: "center"
            });
        });
    });
})();
