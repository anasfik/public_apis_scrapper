// Global config object
let CONFIG = {};

// Load config on page load
async function loadConfig() {
  try {
    const response = await fetch("/landing-config.json");
    CONFIG = await response.json();
    applyConfig();
  } catch (error) {
    console.error("Failed to load config:", error);
  }
}

// Apply config to all sections
function applyConfig() {
  if (!CONFIG || !CONFIG.hero) return;

  // Hero section
  document.querySelector(".hero-badge").textContent = CONFIG.hero.badge;
  document.querySelector(".hero-title").innerHTML = CONFIG.hero.title;
  document.querySelector(".hero-subtitle").textContent = CONFIG.hero.subtitle;

  // Hero buttons
  const heroButtons = document.querySelector(".hero-buttons");
  if (heroButtons) {
    heroButtons.innerHTML = CONFIG.hero.ctaButtons
      .map(
        (btn) => `
      <a href="${btn.url}" class="btn btn-${btn.style} ${
          btn.style === "primary" ? "btn-glow" : ""
        }" target="${btn.url.startsWith("#") ? "" : "_blank"}">
        <ion-icon name="${btn.icon}"></ion-icon>
        ${btn.text}
      </a>
    `
      )
      .join("");
  }

  // Stats
  const statsContainer = document.querySelector(".hero-stats");
  if (statsContainer) {
    statsContainer.innerHTML = CONFIG.stats
      .map(
        (stat) => `
      <div class="stat stat-item">
        <div class="stat-number" data-target="${stat.number}">0</div>
        <div class="stat-label">${stat.label}</div>
      </div>
    `
      )
      .join("");
  }

  // App Store buttons
  const appStores = document.querySelector(".app-store-buttons");
  if (appStores) {
    appStores.innerHTML = CONFIG.appStores
      .map(
        (store) => `
      <a href="${store.url}" class="store-button ${
          store.name === "Google Play" ? "google-play" : "apple-app"
        }" target="${
          store.status === "available" ? "_blank" : ""
        }" title="Download on ${store.name} ${
          store.status === "coming-soon" ? "(Coming Soon)" : ""
        }">
        <div class="store-icon">
          <ion-icon name="${store.icon}"></ion-icon>
        </div>
        <div class="store-text">
          <span class="store-label">${store.label}</span>
          <span class="store-name">${store.name}</span>
        </div>
      </a>
    `
      )
      .join("");
  }

  // Quick banner
  const quickBanner = document.querySelector(".quick-banner .banner-content");
  if (quickBanner) {
    quickBanner.innerHTML = CONFIG.quickBanner
      .map(
        (item) => `
      <div class="banner-item">
        <ion-icon name="${item.icon}"></ion-icon>
        <span>${item.text}</span>
      </div>
    `
      )
      .join("");
  }

  // Features section
  applyFeaturesSection();

  // Why us section
  applyWhyUsSection();

  // Use cases section
  applyUseCasesSection();

  // Testimonials section
  applyTestimonialsSection();

  // FAQ section
  applyFaqSection();

  // CTA section
  applyCtaSection();

  // Footer
  applyFooter();

  // Reinitialize observers and animations
  reinitializeAnimations();
}

function applyFeaturesSection() {
  const section = document.querySelector("#features");
  if (!section || !CONFIG.features) return;

  const header = section.querySelector(".section-header");
  if (header) {
    header.innerHTML = `
      <h2>${CONFIG.features.title}</h2>
      <p>${CONFIG.features.subtitle}</p>
    `;
  }

  const grid = section.querySelector(".features-grid");
  if (grid) {
    grid.innerHTML = CONFIG.features.items
      .map(
        (item) => `
      <div class="feature-card">
        <div class="feature-icon">
          <ion-icon name="${item.icon}"></ion-icon>
        </div>
        <h3>${item.title}</h3>
        <p>${item.description}</p>
      </div>
    `
      )
      .join("");
  }
}

function applyWhyUsSection() {
  const section = document.querySelector("#why-us");
  if (!section || !CONFIG.whyUs) return;

  const header = section.querySelector(".section-header");
  if (header) {
    header.innerHTML = `
      <h2>${CONFIG.whyUs.title}</h2>
      <p>${CONFIG.whyUs.subtitle}</p>
    `;
  }

  const grid = section.querySelector(".why-us-grid");
  if (grid) {
    grid.innerHTML = CONFIG.whyUs.items
      .map(
        (item) => `
      <div class="why-card">
        <ion-icon name="checkmark-circle-outline"></ion-icon>
        <h3>${item.title}</h3>
        <p>${item.description}</p>
      </div>
    `
      )
      .join("");
  }
}

function applyUseCasesSection() {
  const section = document.querySelector(".use-cases");
  if (!section || !CONFIG.useCases) return;

  const header = section.querySelector(".section-header");
  if (header) {
    header.innerHTML = `
      <h2>${CONFIG.useCases.title}</h2>
      <p>${CONFIG.useCases.subtitle}</p>
    `;
  }

  const grid = section.querySelector(".use-cases-grid");
  if (grid) {
    grid.innerHTML = CONFIG.useCases.items
      .map(
        (item) => `
      <div class="use-case">
        <ion-icon name="${item.icon}"></ion-icon>
        <h3>${item.title}</h3>
        <p>${item.description}</p>
      </div>
    `
      )
      .join("");
  }
}

function applyTestimonialsSection() {
  const section = document.querySelector("#testimonial");
  if (!section || !CONFIG.testimonials) return;

  const header = section.querySelector(".section-header");
  if (header) {
    header.innerHTML = `
      <h2>${CONFIG.testimonials.title}</h2>
      <p>${CONFIG.testimonials.subtitle}</p>
    `;
  }

  const grid = section.querySelector(".testimonials-grid");
  if (grid) {
    grid.innerHTML = CONFIG.testimonials.items
      .map(
        (item) => `
      <div class="testimonial-card">
        <div class="stars">${"★".repeat(item.rating)}</div>
        <p>"${item.text}"</p>
        <div class="testimonial-author">${item.author}</div>
        <div class="testimonial-role">${item.role}</div>
      </div>
    `
      )
      .join("");
  }
}

function applyFaqSection() {
  const section = document.querySelector("#faq");
  if (!section || !CONFIG.faq) return;

  const header = section.querySelector(".section-header");
  if (header) {
    header.innerHTML = `
      <h2>${CONFIG.faq.title}</h2>
      <p>${CONFIG.faq.subtitle}</p>
    `;
  }

  const container = section.querySelector(".faq-container");
  if (container) {
    container.innerHTML = CONFIG.faq.items
      .map(
        (item) => `
      <div class="faq-item">
        <button class="faq-question">
          <span>${item.question}</span>
          <ion-icon name="chevron-down-outline"></ion-icon>
        </button>
        <div class="faq-answer">
          <p>${item.answer}</p>
        </div>
      </div>
    `
      )
      .join("");
  }
}

function applyCtaSection() {
  const section = document.querySelector("#download");
  if (!section || !CONFIG.cta) return;

  const header = section.querySelector(".cta-header");
  if (header) {
    header.innerHTML = `
      <h2>${CONFIG.cta.title}</h2>
      <p>${CONFIG.cta.subtitle}</p>
    `;
  }

  const btn = section.querySelector(".btn-large");
  if (btn) {
    btn.href = CONFIG.cta.buttonUrl;
    btn.textContent = CONFIG.cta.buttonText;
  }

  const subtext = section.querySelector(".cta-subtext");
  if (subtext) {
    subtext.textContent = CONFIG.cta.subtext;
  }
}

function applyFooter() {
  if (!CONFIG.footer) return;

  const footer = document.querySelector("footer");
  if (!footer) return;

  // Recreate footer from config
  footer.innerHTML = `
    <div class="footer-content">
      <div class="footer-section">
        <div class="footer-logo">
          ${
            CONFIG.footer.brand.logo
              ? `<img src="${CONFIG.footer.brand.logo}" alt="${CONFIG.footer.brand.name}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: contain;">`
              : '<ion-icon name="layers-outline"></ion-icon>'
          }
          <div>
            <h4>${CONFIG.footer.brand.name}</h4>
            <p>${CONFIG.footer.brand.tagline}</p>
          </div>
        </div>
      </div>
      ${Object.entries(CONFIG.footer.links)
        .map(
          ([title, links]) => `
        <div class="footer-section">
          <h4>${title}</h4>
          <ul>
            ${links
              .map(
                (link) =>
                  `<li><a href="${link.url}" ${
                    !link.url.startsWith("#") ? 'target="_blank"' : ""
                  }>${link.text}</a></li>`
              )
              .join("")}
          </ul>
        </div>
      `
        )
        .join("")}
      <div class="footer-section">
        <h4>Connect</h4>
        <ul class="social-links">
          ${CONFIG.footer.social
            .map(
              (social) =>
                `<li><a href="${social.url}" target="_blank" title="${social.title}"><ion-icon name="${social.icon}"></ion-icon></a></li>`
            )
            .join("")}
        </ul>
      </div>
    </div>
    <div class="footer-divider"></div>
    <div class="footer-bottom">
      <p>${CONFIG.footer.copyright}</p>
      <p class="footer-contact">
        <a href="mailto:${CONFIG.footer.contact.email}">${
    CONFIG.footer.contact.email
  }</a> • 
        <a href="${
          CONFIG.footer.contact.website
        }" target="_blank">${CONFIG.footer.contact.website.replace(
    "https://",
    ""
  )}</a>
      </p>
    </div>
  `;
}

// Reinitialize animations after config applied
function reinitializeAnimations() {
  // Reattach observers
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = "1";
        entry.target.style.transform = "translateY(0)";
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document
    .querySelectorAll(
      ".feature-card, .why-card, .use-case, .screenshot-item, .testimonial-card"
    )
    .forEach((element) => {
      element.style.opacity = "0";
      element.style.transform = "translateY(20px)";
      element.style.transition = "opacity 0.6s ease, transform 0.6s ease";
      observer.observe(element);
    });

  // Reattach stat observers
  const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !entry.target.hasAttribute("data-animated")) {
        entry.target.setAttribute("data-animated", "true");
        const statNumber = entry.target.querySelector(".stat-number");
        const target = parseInt(statNumber.getAttribute("data-target"));
        animateCounter(statNumber, target);
      }
    });
  }, observerOptions);

  document.querySelectorAll(".stat-item").forEach((stat) => {
    statsObserver.observe(stat);
  });

  // Reattach FAQ handlers
  attachFaqHandlers();

  // Reattach download tracking
  attachDownloadTracking();
}

// Enhanced counter animation for stats
function animateCounter(element, target, duration = 2000) {
  const start = 0;
  const increment = target / (duration / 50);
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }

    const formatted = Math.floor(current).toLocaleString();
    if (target >= 1000) {
      element.textContent = (Math.floor(current) / 1000).toFixed(1) + "K";
    } else {
      element.textContent = formatted + "+";
    }
  }, 50);
}

// FAQ Accordion functionality
function attachFaqHandlers() {
  document.querySelectorAll(".faq-question").forEach((button) => {
    button.addEventListener("click", () => {
      const faqItem = button.parentElement;
      const isActive = faqItem.classList.contains("active");

      document.querySelectorAll(".faq-item").forEach((item) => {
        item.classList.remove("active");
      });

      if (!isActive) {
        faqItem.classList.add("active");
      }
    });
  });
}

// Track download clicks
function attachDownloadTracking() {
  document.querySelectorAll('a[href*="play.google.com"]').forEach((link) => {
    link.addEventListener("click", function (e) {
      if (typeof gtag !== "undefined") {
        gtag("event", "app_download_click", {
          button_location: this.closest("section")?.className || "unknown",
        });
      }
    });
  });
}

// Smooth scroll for navigation links
function attachSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute("href"));
      if (target) {
        target.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    });
  });
}

// Navbar scroll effect
function setupNavbar() {
  const navbar = document.querySelector(".navbar");
  let lastScrollTop = 0;

  window.addEventListener("scroll", function () {
    let scrollTop = window.pageYOffset || document.documentElement.scrollTop;

    if (scrollTop > 100) {
      navbar.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.3)";
      navbar.style.background = "rgba(10, 14, 39, 0.98)";
    } else {
      navbar.style.boxShadow = "none";
      navbar.style.background = "rgba(10, 14, 39, 0.95)";
    }

    lastScrollTop = scrollTop;
  });
}

// Parallax effect for blobs
function setupParallax() {
  let ticking = false;
  window.addEventListener("mousemove", function (e) {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        const blobs = document.querySelectorAll(".blob");
        const x = e.clientX / window.innerWidth;
        const y = e.clientY / window.innerHeight;

        blobs.forEach((blob, index) => {
          const moveX = x * 50 - 25;
          const moveY = y * 50 - 25;
          blob.style.transform = `translate(${moveX * (index + 1) * 0.5}px, ${
            moveY * (index + 1) * 0.5
          }px)`;
        });

        ticking = false;
      });

      ticking = true;
    }
  });
}

// Initialize on page load
document.addEventListener("DOMContentLoaded", () => {
  loadConfig();
  setupNavbar();
  setupParallax();
  attachSmoothScroll();
  attachFaqHandlers();
  attachDownloadTracking();
  console.log("✨ Landing page initialized successfully!");
});
