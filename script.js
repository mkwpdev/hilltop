const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const locationCards = document.querySelectorAll('.location-card');
const visibleLocationCards = new Set();
const locationReveal = {
  heading: !window.gsap || !window.ScrollTrigger || !window.SplitText || motionPreference.matches,
  description: !window.gsap || !window.ScrollTrigger || !window.SplitText || motionPreference.matches,
};

function revealReadyLocationCards() {
  if (!locationReveal.heading || !locationReveal.description) return;
  visibleLocationCards.forEach((card) => card.classList.remove('is-waiting'));
}

if (window.gsap && window.ScrollTrigger && window.SplitText) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const animationMedia = gsap.matchMedia();

  animationMedia.add('(prefers-reduced-motion: no-preference)', () => {
    const splits = [];
    document.querySelectorAll('h1, main h2').forEach((heading) => {
      heading.classList.add('heading-reveal');
      const split = SplitText.create(heading, {
        type: 'lines',
        linesClass: 'revealLine',
        mask: 'lines',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 100,
            opacity: 0,
            duration: 1.2,
            stagger: 0.15,
            ease: 'expo.out',
            onComplete: () => {
              if (heading.id === 'location-title') {
                locationReveal.heading = true;
                revealReadyLocationCards();
              }
            },
            ...(heading.matches('h1') ? {} : {
              scrollTrigger: { trigger: heading, start: 'top 85%', once: true }
            })
          });
        }
      });
      splits.push(split);
    });

    document.querySelectorAll('.hero__intro p, .intro__description, .experience__text, .location__intro, .stay-booking__description').forEach((text) => {
      gsap.from(text, {
        y: 32,
        opacity: 0,
        duration: 1.1,
        delay: 0.25,
        ease: 'power2.out',
        onComplete: () => {
          if (text.matches('.location__intro')) {
            locationReveal.description = true;
            revealReadyLocationCards();
          }
        },
        ...(text.matches('.hero__intro p') ? {} : {
          scrollTrigger: { trigger: text, start: 'top 85%', once: true }
        })
      });
    });

    document.querySelectorAll('.intro__morning, .intro__evening').forEach((image) => {
      gsap.fromTo(image,
        { clipPath: 'inset(0 35% 0 35% round var(--radius-intro-photo))' },
        {
          clipPath: 'inset(0 0% 0 0% round var(--radius-intro-photo))',
          ease: 'none',
          scrollTrigger: {
            trigger: image,
            start: () => image.matches('.intro__evening') && window.matchMedia('(min-width: 769px)').matches
              ? 'top 90%' : 'top bottom',
            end: 'top 50%',
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    });

    const gallerySection = document.querySelector('.gallery');
    if (gallerySection) {
      gsap.fromTo(gallerySection,
        { scale: 0.8 },
        {
          scale: 1,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: gallerySection,
            start: 'top bottom',
            end: () => window.matchMedia('(max-width: 768px)').matches
              ? 'top 50%'
              : window.matchMedia('(min-width: 1025px)').matches ? 'top 200px' : 'bottom 30%',
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    }

    const frame = document.querySelector('.experience__photo-frame');
    const photo = frame?.querySelector('.experience__photo');
    if (frame && photo) {
      gsap.fromTo(photo,
        { scale: () => Math.min(1, 700 / frame.offsetWidth) },
        {
          scale: 1,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: frame,
            start: 'top bottom',
            end: 'top 30%',
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    }

    return () => {
      splits.forEach((split) => split.revert());
      document.querySelectorAll('.heading-reveal').forEach((heading) => heading.classList.remove('heading-reveal'));
    };
  });
}

if ('IntersectionObserver' in window && !motionPreference.matches) {
  const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      visibleLocationCards.add(entry.target);
      revealReadyLocationCards();
      cardObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  locationCards.forEach((card) => {
    card.classList.add('has-reveal', 'is-waiting');
    cardObserver.observe(card);
  });
  motionPreference.addEventListener('change', (event) => {
    if (event.matches) {
      cardObserver.disconnect();
      locationCards.forEach((card) => card.classList.remove('is-waiting'));
    }
  });
}

const dropdowns = document.querySelectorAll('[data-dropdown]');

for (const dropdown of dropdowns) {
  const button = dropdown.querySelector('button[aria-controls]');
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  const compact = dropdown.matches('.nav') && window.matchMedia('(max-width: 1024px)');

  function setOpen(open) {
    if (compact && !compact.matches) return;
    button.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
  }

  button.addEventListener('click', () => setOpen(panel.hidden));
  dropdown.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!dropdown.contains(event.target) || event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('focusin', (event) => {
    if (!dropdown.contains(event.target)) setOpen(false);
  });

  if (compact) {
    function updateNavigation() {
      button.setAttribute('aria-expanded', 'false');
      panel.classList.toggle('panel', compact.matches);
      panel.hidden = compact.matches;
    }
    compact.addEventListener('change', updateNavigation);
    updateNavigation();
  }
}

const gallery = document.querySelector('.gallery');

if (gallery && typeof Swiper === 'function') {
  const slider = gallery.querySelector('.gallery__slider');
  const photos = [...slider.querySelectorAll('.gallery__photo')];
  const panel = gallery.querySelector('.gallery__panel');
  const preview = panel.querySelector('.gallery__preview');
  const count = panel.querySelector('.gallery__count');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let previewAnimation;
  let autoplayEnabled = !reducedMotion.matches;

  function updateGallery(swiper) {
    const index = swiper.activeIndex;
    const nextPhoto = photos[(index + 1) % photos.length];
    const hadPreview = preview.hasAttribute('src');
    previewAnimation?.cancel();
    preview.src = nextPhoto.src;
    preview.style.objectPosition = getComputedStyle(nextPhoto).objectPosition;
    if (hadPreview && !reducedMotion.matches && preview.animate) {
      previewAnimation = preview.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 360,
        easing: 'ease-out',
      });
    }
    count.textContent = `${index + 1} / ${photos.length}`;
    count.setAttribute('aria-label', `Photo ${index + 1} of ${photos.length}`);
    swiper.slides.forEach((slide, slideIndex) => {
      slide.toggleAttribute('inert', slideIndex !== index);
    });
  }

  const swiper = new Swiper(slider, {
    rewind: true,
    speed: reducedMotion.matches ? 0 : 360,
    lazyPreloadPrevNext: 1,
    autoplay: { delay: 8000, disableOnInteraction: false, pauseOnMouseEnter: true },
    navigation: {
      prevEl: panel.querySelector('[data-gallery-prev]'),
      nextEl: panel.querySelector('[data-gallery-next]'),
      addIcons: false,
    },
    a11y: {
      prevSlideMessage: 'Previous photo',
      nextSlideMessage: 'Next photo',
      wrapperLiveRegion: false,
    },
    on: {
      init: updateGallery,
      slideChange: updateGallery,
    },
  });

  if (!autoplayEnabled) swiper.autoplay.stop();
  gallery.addEventListener('focusin', () => swiper.autoplay.stop());
  gallery.addEventListener('focusout', (event) => {
    if (!gallery.contains(event.relatedTarget) && autoplayEnabled) swiper.autoplay.start();
  });
  gallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      swiper.slidePrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      swiper.slideNext();
    }
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) previewAnimation?.cancel();
    if (reducedMotion.matches) {
      autoplayEnabled = false;
      swiper.autoplay.stop();
    }
    swiper.params.speed = reducedMotion.matches ? 0 : 360;
  });
  panel.hidden = false;
}

const amenities = document.querySelector('.amenities');

if (amenities && typeof Swiper === 'function') {
  const arrows = amenities.querySelector('.amenities__arrows');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const swiper = new Swiper(amenities.querySelector('.amenities__slider'), {
    slidesPerView: 1.12,
    spaceBetween: 12,
    speed: reducedMotion.matches ? 0 : 360,
    lazyPreloadPrevNext: 1,
    breakpoints: {
      769: { slidesPerView: 1.8, spaceBetween: 16 },
      1025: { slidesPerView: 2.32, spaceBetween: 20 },
    },
    navigation: {
      prevEl: arrows.querySelector('[data-amenities-prev]'),
      nextEl: arrows.querySelector('[data-amenities-next]'),
      addIcons: false,
    },
    a11y: {
      prevSlideMessage: 'Previous amenity',
      nextSlideMessage: 'Next amenity',
    },
  });
  arrows.hidden = false;

  amenities.addEventListener('keydown', (event) => {
    if (event.target !== amenities && !arrows.contains(event.target)) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      swiper.slidePrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      swiper.slideNext();
    }
  });
  reducedMotion.addEventListener('change', () => {
    swiper.params.speed = reducedMotion.matches ? 0 : 360;
  });
}

const reviews = document.querySelector('.reviews');

if (reviews && typeof Swiper === 'function') {
  const controls = reviews.querySelector('.reviews__controls');
  const mobileReviews = window.matchMedia('(max-width: 768px)');
  const placeReviewsControls = () => {
    const destination = reviews.querySelector(mobileReviews.matches ? '.reviews__carousel' : '.reviews__summary');
    destination.append(controls);
  };
  placeReviewsControls();
  mobileReviews.addEventListener('change', placeReviewsControls);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const swiper = new Swiper(reviews.querySelector('.reviews__slider'), {
    loop: true,
    slidesPerView: 1.12,
    spaceBetween: 12,
    speed: reducedMotion.matches ? 0 : 360,
    watchSlidesProgress: true,
    autoplay: {
      delay: 5000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true,
    },
    lazyPreloadPrevNext: 1,
    breakpoints: {
      769: { slidesPerView: 1.8, spaceBetween: 16 },
      1025: { slidesPerView: 3.2, spaceBetween: 20 },
    },
    navigation: {
      prevEl: controls.querySelector('[data-reviews-prev]'),
      nextEl: controls.querySelector('[data-reviews-next]'),
      addIcons: false,
    },
    pagination: {
      el: controls.querySelector('.reviews__pagination'),
      clickable: true,
    },
    a11y: {
      prevSlideMessage: 'Previous review',
      nextSlideMessage: 'Next review',
      slideLabelMessage: '{{index}} / {{slidesLength}}',
    },
    on: {
      slidesUpdated(instance) {
        instance.slides.forEach(slide => {
          slide.toggleAttribute('inert', !slide.classList.contains('swiper-slide-visible'));
        });
      },
      progress(instance) {
        instance.slides.forEach(slide => {
          slide.toggleAttribute('inert', !slide.classList.contains('swiper-slide-visible'));
        });
      },
    },
  });
  controls.hidden = false;
  if (reducedMotion.matches) swiper.autoplay.stop();
  reviews.addEventListener('focusin', () => swiper.autoplay.stop());
  reviews.addEventListener('focusout', (event) => {
    if (!reviews.contains(event.relatedTarget) && !reducedMotion.matches) swiper.autoplay.start();
  });
  reviews.querySelector('.reviews__slider').addEventListener('keydown', (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      swiper.slidePrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      swiper.slideNext();
    }
  });
  reducedMotion.addEventListener('change', () => {
    swiper.params.speed = reducedMotion.matches ? 0 : 360;
    if (reducedMotion.matches) swiper.autoplay.stop();
    else if (!reviews.contains(document.activeElement)) swiper.autoplay.start();
  });
}
