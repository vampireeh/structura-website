(function () {
  const canvas = document.createElement("canvas");
  canvas.id = "bg-particles";
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:0.85;";
  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d");
  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  const mouse = { x: -9999, y: -9999, radius: 150 };
  window.addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener("mouseleave", () => { mouse.x = -9999; mouse.y = -9999; });
  window.addEventListener("resize", () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });

  const COUNT = Math.min(85, Math.max(40, Math.floor((w * h) / 18000)));
  const colors = ["#8b5cf6", "#38bdf8", "#a78bfa", "#22d3ee", "#c4b5fd"];
  const particles = Array.from({ length: COUNT }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.45,
    vy: (Math.random() - 0.5) * 0.45,
    r: Math.random() * 1.9 + 0.9,
    c: colors[Math.floor(Math.random() * colors.length)],
    alpha: Math.random() * 0.55 + 0.35,
  }));

  let stars = [];
  function spawnShootingStar() {
    if (stars.length > 2) return;
    stars.push({
      x: Math.random() * w * 0.8,
      y: Math.random() * h * 0.35,
      len: Math.random() * 110 + 70,
      speed: Math.random() * 6 + 6,
      alpha: 1,
    });
  }
  setInterval(spawnShootingStar, 4200);

  function draw() {
    ctx.clearRect(0, 0, w, h);

    // Draw particles & connecting constellation lines
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      const mdx = p.x - mouse.x;
      const mdy = p.y - mouse.y;
      const md = Math.hypot(mdx, mdy);
      if (md < mouse.radius && md > 0) {
        const force = (mouse.radius - md) / mouse.radius;
        p.x += (mdx / md) * force * 0.8;
        p.y += (mdy / md) * force * 0.8;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = p.alpha;
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = "#8b5cf6";
          ctx.globalAlpha = (1 - dist / 130) * 0.16;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      if (md < mouse.radius) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = "#22d3ee";
        ctx.globalAlpha = (1 - md / mouse.radius) * 0.35;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Draw shooting stars
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i];
      const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.len, s.y - s.len * 0.4);
      grad.addColorStop(0, `rgba(196, 181, 253, ${s.alpha})`);
      grad.addColorStop(1, "rgba(196, 181, 253, 0)");
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.len, s.y - s.len * 0.4);
      ctx.strokeStyle = grad;
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      s.x += s.speed;
      s.y += s.speed * 0.4;
      s.alpha -= 0.022;
      if (s.alpha <= 0 || s.x > w + 120) stars.splice(i, 1);
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }
  draw();
})();
