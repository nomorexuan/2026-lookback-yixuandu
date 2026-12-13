const images = document.querySelectorAll(".article__image");
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

images.forEach((image) => observer.observe(image));

document.querySelector("#back-link")?.addEventListener("click", (event) => {
  const previousRoute = sessionStorage.getItem("tlb-previous-route");
  if (!previousRoute) return;
  event.preventDefault();
  sessionStorage.removeItem("tlb-previous-route");
  location.href = `${previousRoute}${previousRoute.includes("?") ? "&" : "?"}restore=1`;
});
