import "../styles/app.css";

// Smooth scroll for navigation links
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (event) => {
    const id = anchor.getAttribute("href");
    if (!id || id === "#") return;
    const target = document.querySelector<HTMLElement>(id);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

// Subtle parallax on the stone decorations
const patterns = document.querySelectorAll<HTMLElement>(".stone-pattern");
document.addEventListener("mousemove", (event) => {
  const x = event.clientX / window.innerWidth;
  const y = event.clientY / window.innerHeight;

  patterns.forEach((pattern, index) => {
    const speed = (index + 1) * 20;
    pattern.style.transform = `translate(${x * speed}px, ${y * speed}px)`;
  });
});
