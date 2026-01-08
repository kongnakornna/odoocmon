import { CarouselSlider } from "@website/interactions/carousel/carousel_slider";
import { registry } from "@web/core/registry";

const quoteCarouselSelector =
    'section[data-name="Quotes"] .s_quotes_carousel, section[data-name="Quotes Minimal"] .s_quotes_carousel';
const CarouselSliderEdit = (I) =>
    class extends I {
        dynamicContent = {
            ...this.dynamicContent,
            _root: {
                ...this.dynamicContent._root,
                "t-on-content_changed": this.onContentChanged,
                "t-on-click": this.onClickInEditMode,
                "t-on-slid.bs.carousel": this.onSlidCarousel,
            },
        };
        // Pause carousel in edit mode.
        carouselOptions = { ride: false, pause: true, keyboard: false };
        showClickableSlideLinks = false;

        onContentChanged() {
            this.computeMaxHeight();
        }
        onClickInEditMode(event) {
            const carouselRootEl = event.target.closest(quoteCarouselSelector);
            // Skip handling if not a quotes carousel or if the click is
            // outside the carousel inner element
            if (!event.target.closest(".carousel-inner") || !carouselRootEl) {
                return;
            }
            carouselRootEl
                .querySelector(".carousel-slide.o-slide-focused")
                ?.classList.remove("o-slide-focused");
            const clickedSlide = event.target.closest(".carousel-slide");
            clickedSlide?.classList.add("o-slide-focused");
        }
        onSlidCarousel(event) {
            super.onSlidCarousel(event);
            const carouselRootEl = event.target.closest(quoteCarouselSelector);
            if (!carouselRootEl) {
                return;
            }
            const carouselInnerEl = carouselRootEl.querySelector(".carousel-inner");
            const carouselSlidesEls = carouselInnerEl.querySelectorAll(".carousel-slide");
            const innerRect = carouselInnerEl.getBoundingClientRect();
            const centerX = innerRect.left + innerRect.width / 2;

            let closestSlideEl = null;
            let minDistance = Infinity;

            for (const carouselSlideEl of carouselSlidesEls) {
                const slideRect = carouselSlideEl.getBoundingClientRect();
                const slideCenterX = slideRect.left + slideRect.width / 2;
                const distance = Math.abs(slideCenterX - centerX);

                if (distance < minDistance) {
                    minDistance = distance;
                    closestSlideEl = carouselSlideEl;
                }
            }
            carouselInnerEl
                .querySelectorAll(".carousel-slide.o-slide-focused")
                .forEach((slideEl) => slideEl.classList.remove("o-slide-focused"));
            closestSlideEl.classList.add("o-slide-focused");
        }
    };

registry.category("public.interactions.edit").add("website.carousel_slider", {
    Interaction: CarouselSlider,
    mixin: CarouselSliderEdit,
});
