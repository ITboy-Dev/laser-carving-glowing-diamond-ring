document.addEventListener("DOMContentLoaded", () => {
  // 1. Initialize Lenis Smooth Scrolling with smooth touch & hardware sync
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    const isMobile = window.innerWidth <= 768;
    lenis = new Lenis({
      duration: isMobile ? 0.9 : 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.2
    });

    function updateLenis(time) {
      lenis.raf(time);
      requestAnimationFrame(updateLenis);
    }
    requestAnimationFrame(updateLenis);

    if (typeof ScrollTrigger !== "undefined") {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.lagSmoothing(500, 33);
    }
  }

  // 2. Navigation Bar Scroll State & Mobile Hamburger Toggle
  const navHeader = document.querySelector(".nav-header");
  if (navHeader) {
    let navTicking = false;
    window.addEventListener("scroll", () => {
      if (!navTicking) {
        requestAnimationFrame(() => {
          if (window.scrollY > 30) {
            navHeader.classList.add("scrolled");
          } else {
            navHeader.classList.remove("scrolled");
          }
          navTicking = false;
        });
        navTicking = true;
      }
    }, { passive: true });
  }

  const mobileToggle = document.getElementById("mobile-toggle");
  const navMenu = document.getElementById("nav-menu");

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener("click", () => {
      mobileToggle.classList.toggle("active");
      navMenu.classList.toggle("active");
    });

    // Close mobile menu when a navigation link is clicked
    document.querySelectorAll(".nav-link").forEach(link => {
      link.addEventListener("click", () => {
        mobileToggle.classList.remove("active");
        navMenu.classList.remove("active");
      });
    });
  }

  // 3. Global Ambient Canvas Frame Scrubbing for Secondary Pages (rAF Optimized)
  const ambientCanvas = document.getElementById("bg-ambient-canvas");
  if (ambientCanvas && typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
    const ctx = ambientCanvas.getContext("2d", { alpha: false });
    const bgFrameCount = 100;
    const bgImages = [];
    const bgState = { frame: 0 };
    let lastDrawnBgFrame = -1;
    let bgRenderRequested = false;

    const getBgFramePath = (index) => {
      const frameNum = Math.min(200, index * 2 + 1);
      return `frames/frame_${frameNum.toString().padStart(4, '0')}.jpg`;
    };

    function getDpr() {
      const isMobile = window.innerWidth <= 768;
      return isMobile ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2);
    }

    function setAmbientCanvasSize() {
      const dpr = getDpr();
      ambientCanvas.width = Math.floor(window.innerWidth * dpr);
      ambientCanvas.height = Math.floor(window.innerHeight * dpr);
      ambientCanvas.style.width = window.innerWidth + "px";
      ambientCanvas.style.height = window.innerHeight + "px";
      requestAmbientRender();
    }

    function getBestBgFrame(targetFrame) {
      const target = Math.round(targetFrame);
      if (bgImages[target] && bgImages[target].complete && bgImages[target].naturalWidth > 0) {
        return { img: bgImages[target], idx: target };
      }
      for (let i = target - 1; i >= 0; i--) {
        if (bgImages[i] && bgImages[i].complete && bgImages[i].naturalWidth > 0) {
          return { img: bgImages[i], idx: i };
        }
      }
      for (let i = target + 1; i < bgFrameCount; i++) {
        if (bgImages[i] && bgImages[i].complete && bgImages[i].naturalWidth > 0) {
          return { img: bgImages[i], idx: i };
        }
      }
      return null;
    }

    function requestAmbientRender() {
      if (!bgRenderRequested) {
        bgRenderRequested = true;
        requestAnimationFrame(renderAmbientFrame);
      }
    }

    function renderAmbientFrame() {
      bgRenderRequested = false;
      const res = getBestBgFrame(bgState.frame);
      if (!res) return;
      if (res.idx === lastDrawnBgFrame) return;
      lastDrawnBgFrame = res.idx;

      const img = res.img;
      const dpr = getDpr();
      const canvasW = ambientCanvas.width / dpr;
      const canvasH = ambientCanvas.height / dpr;

      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = canvasW / canvasH;

      let drawW, drawH, drawX, drawY;
      if (canvasAspect > imgAspect) {
        drawW = canvasW;
        drawH = canvasW / imgAspect;
        drawX = 0;
        drawY = (canvasH - drawH) / 2;
      } else {
        drawH = canvasH;
        drawW = canvasH * imgAspect;
        drawX = (canvasW - drawW) / 2;
        drawY = 0;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, canvasW, canvasH);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    for (let i = 0; i < bgFrameCount; i++) {
      const img = new Image();
      img.onload = () => {
        if (img.decode) img.decode().catch(() => {});
        requestAmbientRender();
      };
      img.src = getBgFramePath(i);
      bgImages.push(img);
    }

    setAmbientCanvasSize();
    window.addEventListener("resize", setAmbientCanvasSize, { passive: true });

    gsap.to(bgState, {
      frame: bgFrameCount - 1,
      ease: "none",
      scrollTrigger: {
        trigger: "body",
        start: "top top",
        end: "bottom bottom",
        scrub: 0.1,
        onUpdate: requestAmbientRender
      }
    });
  }

  // 4. Global Scroll Progress Bar Setup (rAF Throttled)
  const progressBar = document.getElementById("scroll-progress");
  if (progressBar) {
    let progressTicking = false;
    window.addEventListener("scroll", () => {
      if (!progressTicking) {
        requestAnimationFrame(() => {
          const scrollTop = window.scrollY || document.documentElement.scrollTop;
          const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
          const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
          progressBar.style.height = `${progress}vh`;
          progressTicking = false;
        });
        progressTicking = true;
      }
    }, { passive: true });
  }

  // 5. Highlight Active Navigation Link
  const currentPath = window.location.pathname.split("/").pop() || "index.html";
  const navLinks = document.querySelectorAll(".nav-link");
  navLinks.forEach(link => {
    const href = link.getAttribute("href");
    if (href === currentPath || (currentPath === "" && href === "index.html")) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  // 6. Cart State Persistence & Management
  function getCart() {
    try {
      return JSON.parse(localStorage.getItem("aeterna_cart") || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem("aeterna_cart", JSON.stringify(cart));
    updateCartUI();
  }

  function updateCartUI() {
    const cart = getCart();
    const count = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);
    
    const cartBtns = document.querySelectorAll(".nav-cart-btn");
    cartBtns.forEach(btn => {
      btn.textContent = `CART (${count})`;
    });

    const cartItemsList = document.getElementById("cart-items-list");
    const cartTotalEl = document.getElementById("cart-total-price");
    if (cartItemsList) {
      if (cart.length === 0) {
        cartItemsList.innerHTML = `<div style="text-align:center; color:var(--platinum-muted); padding:3rem 0; font-size:12px; letter-spacing:2px; text-transform:uppercase;">Your bag is empty</div>`;
        if (cartTotalEl) cartTotalEl.textContent = "$0";
      } else {
        let total = 0;
        cartItemsList.innerHTML = cart.map((item, index) => {
          const itemPriceNum = parseInt(item.price.replace(/[^0-9]/g, '')) || 0;
          total += itemPriceNum * (item.quantity || 1);
          return `
            <div class="cart-item">
              <img src="${item.image}" alt="${item.title}" class="cart-item-img">
              <div class="cart-item-info">
                <div class="cart-item-name">${item.title}</div>
                <div class="cart-item-price">${item.price} x ${item.quantity || 1}</div>
              </div>
              <button class="remove-cart-item" data-index="${index}" style="background:transparent; border:none; color:var(--platinum-muted); cursor:pointer; font-size:16px;">&times;</button>
            </div>
          `;
        }).join('');
        if (cartTotalEl) cartTotalEl.textContent = `$${total.toLocaleString()}`;

        document.querySelectorAll(".remove-cart-item").forEach(btn => {
          btn.addEventListener("click", (e) => {
            const idx = parseInt(e.target.getAttribute("data-index"));
            const currentCart = getCart();
            currentCart.splice(idx, 1);
            saveCart(currentCart);
            showToast("Item removed from your bag");
          });
        });
      }
    }
  }

  window.addItemToCart = function(item) {
    const cart = getCart();
    const existingIndex = cart.findIndex(i => i.title === item.title && i.material === item.material && i.size === item.size);
    if (existingIndex > -1) {
      cart[existingIndex].quantity = (cart[existingIndex].quantity || 1) + 1;
    } else {
      cart.push({ ...item, quantity: 1 });
    }
    saveCart(cart);
    showToast(`"${item.title}" added to your bag.`);
  };

  updateCartUI();

  // 7. Cart Drawer & Backdrop Toggle
  const cartBtn = document.getElementById("nav-cart");
  const cartDrawer = document.getElementById("cart-drawer");
  const drawerBackdrop = document.getElementById("drawer-backdrop");
  const cartCloseBtn = document.getElementById("cart-close");

  function openCart() {
    if (cartDrawer && drawerBackdrop) {
      cartDrawer.classList.add("active");
      drawerBackdrop.classList.add("active");
    }
  }

  function closeCart() {
    if (cartDrawer && drawerBackdrop) {
      cartDrawer.classList.remove("active");
      drawerBackdrop.classList.remove("active");
    }
  }

  if (cartBtn) cartBtn.addEventListener("click", openCart);
  if (cartCloseBtn) cartCloseBtn.addEventListener("click", closeCart);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeCart);

  // 8. Global Toast System
  const toast = document.getElementById("toast");
  window.showToast = function(msg) {
    if (!toast) return;
    if (msg) toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 4000);
  };

  // 9. Accordion Toggle System
  const accordions = document.querySelectorAll(".accordion-header");
  accordions.forEach(header => {
    header.addEventListener("click", () => {
      const item = header.parentElement;
      const isActive = item.classList.contains("active");
      
      document.querySelectorAll(".accordion-item").forEach(el => el.classList.remove("active"));
      
      if (!isActive) {
        item.classList.add("active");
      }
    });
  });

  // 10. Newsletter Form Submit
  const newsletterForm = document.getElementById("newsletter-form");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      showToast("Welcome to the AETERNA Private Registry.");
      e.target.reset();
    });
  }
});
