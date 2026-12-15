import { useEffect } from "react";

// Animate individual editorial elements. Never put transforms on a sticky or fixed container.
const selectors = [
  ".front-heading",
  ".front-story",
  ".front-lead__body",
  ".front-letter",
  ".front-voices",
  ".front-shelf > a",
  ".latest-list > article",
  ".latest-grid > a",
  ".press-story",
  ".press-manifesto",
  ".press-columns > *",
  ".press-legal article > section",
  ".press-suggestions > a",
  ".press-brand",
  ".press-issue > div:first-child",
  ".press-samples > button",
  ".business-contact-form-section",
  ".press-mark",
  ".guide-grid > *",
  ".guide-ranking > li",
  ".guide-tiles > a",
  ".review-intro",
  ".review-sheet .lgd-article > *",
  ".review-sheet .lgd-aside > *",
  ".lightbox-trigger",
  ".public-article-hero-split",
  ".public-article-blocks > *",
  ".public-article-end",
  ".article-hero",
  ".article-body > *",
  ".mh-group__head",
  ".masthead-grid > li",
  ".mh-credits",
  ".person-hero",
  ".person-bio",
  ".person-gallery__grid > figure",
  ".masthead-person",
];

const STAGGER_MS = 60;
const MAX_STAGGER = 4;
const REVEAL_MS = 650;

export default function ScrollAnimations() {
  useEffect(() => {
    const selector = selectors.join(",");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timers = new Set<number>();

    // Once revealed, the element goes back to its own styles so its hover transitions are not slowed down.
    const release = (element: HTMLElement) => {
      const delay = Number.parseFloat(element.style.getPropertyValue("--reveal-delay")) || 0;
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        element.dataset.scrollRevealed = "1";
        element.classList.remove("scroll-ready", "is-scroll-visible");
        element.style.removeProperty("--reveal-delay");
      }, REVEAL_MS + delay);
      timers.add(timer);
    };

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const element = entry.target as HTMLElement;
          element.classList.add("is-scroll-visible");
          observer.unobserve(element);
          release(element);
        });
        // Reveal once the top edge crosses 96% of the viewport. Unlike a visibility ratio, this also
        // works for blocks taller than the screen (long article bodies), which could never reach 12%.
      },
      { threshold: 0, rootMargin: "0px 0px -4% 0px" }
    );

    const watch = (element: HTMLElement) => {
      if (
        element.dataset.revealed ||
        !element.closest(".reader-page") ||
        element.closest(".admin-shell, [role='dialog'], [aria-modal='true']") ||
        element.parentElement?.closest(selector)
      )
        return;
      element.dataset.revealed = "1";
      if (motion.matches) return;
      let index = 0;
      for (
        let prev = element.previousElementSibling;
        prev && index < MAX_STAGGER - 1 && prev.matches(selector);
        prev = prev.previousElementSibling
      )
        index++;
      if (index) element.style.setProperty("--reveal-delay", `${index * STAGGER_MS}ms`);
      element.classList.add("scroll-ready");
      observer.observe(element);
    };
    const prepare = (node: Node) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.matches(selector)) watch(node);
      node.querySelectorAll<HTMLElement>(selector).forEach(watch);
    };
    prepare(document.body);
    const mutationObserver = new MutationObserver(records => {
      for (const record of records) {
        record.removedNodes.forEach(node => {
          if (!(node instanceof HTMLElement)) return;
          observer.unobserve(node);
          node.querySelectorAll(".scroll-ready").forEach(el => observer.unobserve(el));
        });
        record.addedNodes.forEach(prepare);
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    // The compact header is much shorter than the full one. If the page lost that height, every block
    // below would jump up, the browser would pull the scroll back under the threshold and the header
    // would flicker between both states. While compact, the header keeps the lost height as margin.
    const headerSelector = ".site-header, .dynamic-article__header";
    const expandedHeights = new WeakMap<HTMLElement, number>();
    const syncHeaderSpace = () => {
      const compact = document.body.classList.contains("is-scrolling-down");
      document.querySelectorAll<HTMLElement>(headerSelector).forEach(header => {
        if (!compact) {
          header.style.marginBottom = "";
          expandedHeights.set(header, header.offsetHeight);
          return;
        }
        const expanded = expandedHeights.get(header);
        if (expanded) header.style.marginBottom = `${Math.max(0, expanded - header.offsetHeight)}px`;
      });
    };
    const headerResize = new ResizeObserver(syncHeaderSpace);
    const watchHeaders = () =>
      document.querySelectorAll<HTMLElement>(headerSelector).forEach(header => {
        if (!header.dataset.heightWatched) {
          header.dataset.heightWatched = "1";
          headerResize.observe(header);
        }
      });
    watchHeaders();
    const headerObserver = new MutationObserver(watchHeaders);
    headerObserver.observe(document.body, { childList: true, subtree: true });

    let compactNav = window.scrollY > 180;
    let ticking = false;
    const updateScrollDirection = () => {
      const currentScrollY = window.scrollY;
      // The compact header is threshold-based, not gesture-based, so small
      // touchpad rebounds cannot make the navigation flash or get stuck.
      if (currentScrollY > 180) compactNav = true;
      if (currentScrollY < 80) compactNav = false;
      if (compactNav !== document.body.classList.contains("is-scrolling-down")) {
        if (compactNav) syncHeaderSpace(); // remember the full height before shrinking
        document.body.classList.toggle("is-scrolling-down", compactNav);
        syncHeaderSpace();
      }
      document.body.classList.toggle("is-scrolling-up", false);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollDirection);
        ticking = true;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      mutationObserver.disconnect();
      observer.disconnect();
      timers.forEach(timer => window.clearTimeout(timer));
      window.removeEventListener("scroll", onScroll);
      headerResize.disconnect();
      headerObserver.disconnect();
      document.body.classList.remove("is-scrolling-down", "is-scrolling-up");
    };
  }, []);

  return null;
}
