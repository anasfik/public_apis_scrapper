// Smooth scroll for navigation links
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

// Navbar scroll effect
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

// Intersection Observer for fade-in animations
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

// Observe all sections for fade-in effect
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

    // Format the number
    const formatted = Math.floor(current).toLocaleString();
    if (target >= 1000) {
      element.textContent = (Math.floor(current) / 1000).toFixed(1) + "K";
    } else {
      element.textContent = formatted + "+";
    }
  }, 50);
}

// Trigger counter animation when stats are visible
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

// Track clicks on download buttons for analytics
document.querySelectorAll('a[href*="play.google.com"]').forEach((link) => {
  link.addEventListener("click", function (e) {
    // Log analytics event if available
    if (typeof gtag !== "undefined") {
      gtag("event", "app_download_click", {
        button_location: this.closest("section")?.className || "unknown",
      });
    }
  });
});

// Mobile menu toggle (for future use)
function setupMobileMenu() {
  // This can be expanded later if needed
  const navbarMenu = document.querySelector(".navbar-menu");

  // Close menu when a link is clicked
  document.querySelectorAll(".navbar-menu a").forEach((link) => {
    link.addEventListener("click", () => {
      // Menu would close here
    });
  });
}

// Initialize mobile menu
setupMobileMenu();

// Parallax effect for blobs with throttling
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

// FAQ Accordion functionality
document.querySelectorAll(".faq-question").forEach((button) => {
  button.addEventListener("click", () => {
    const faqItem = button.parentElement;
    const isActive = faqItem.classList.contains("active");

    // Close all other items
    document.querySelectorAll(".faq-item").forEach((item) => {
      item.classList.remove("active");
    });

    // Toggle current item
    if (!isActive) {
      faqItem.classList.add("active");
    }
  });
});

// Scroll animation for quick banner
const quickBanner = document.querySelector(".quick-banner");
if (quickBanner) {
  const bannerObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = "1";
        bannerObserver.unobserve(entry.target);
      }
    });
  });

  quickBanner.style.opacity = "0";
  quickBanner.style.transition = "opacity 0.6s ease";
  bannerObserver.observe(quickBanner);
}

// Smooth scroll for navigation links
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

console.log("✨ Landing page initialized successfully!");
