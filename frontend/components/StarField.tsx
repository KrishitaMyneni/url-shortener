"use client";

import { useEffect, useRef } from "react";

type Star = {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  radius: number;
  opacity: number;
  phase: number;
  twinkleSpeed: number;
  glow: boolean;
};

export default function StarField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let animationFrame: number | null = null;
    let pointerX = -10000;
    let pointerY = -10000;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const stars: Star[] = [];

    const randomBetween = (min: number, max: number) =>
      min + Math.random() * (max - min);

    const createStar = (index: number, count: number): Star => {
      const glow = Math.random() < 0.05;
      const columns = Math.max(
        1,
        Math.ceil(Math.sqrt((count * Math.max(width, 1)) / Math.max(height, 1)))
      );
      const rows = Math.ceil(count / columns);
      const column = index % columns;
      const row = Math.floor(index / columns);
      const homeX =
        (column + randomBetween(0.15, 0.85)) * (width / columns);
      const homeY = (row + randomBetween(0.15, 0.85)) * (height / rows);

      return {
        homeX,
        homeY,
        x: homeX,
        y: homeY,
        velocityX: 0,
        velocityY: 0,
        radius: glow ? randomBetween(1.7, 2) : randomBetween(0.5, 1.8),
        opacity: randomBetween(0.3, 1),
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: randomBetween(0.5, 1.5),
        glow,
      };
    };

    const drawStars = (time: number) => {
      context.clearRect(0, 0, width, height);

      for (const star of stars) {
        const twinkle = reducedMotion
          ? 1
          : 0.8 + 0.2 * Math.sin(time * 0.001 * star.twinkleSpeed + star.phase);
        const opacity = star.opacity * twinkle;

        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        context.shadowColor = star.glow
          ? `rgba(255, 255, 255, ${opacity * 0.45})`
          : "transparent";
        context.shadowBlur = star.glow ? 6 : 0;
        context.fill();
      }

      context.shadowBlur = 0;
    };

    const resizeCanvas = () => {
      const previousWidth = width;
      const previousHeight = height;
      width = window.innerWidth;
      height = window.innerHeight;
      const pixelRatio = window.devicePixelRatio || 1;

      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      if (previousWidth > 0 && previousHeight > 0) {
        const scaleX = width / previousWidth;
        const scaleY = height / previousHeight;
        for (const star of stars) {
          star.homeX *= scaleX;
          star.homeY *= scaleY;
          star.x *= scaleX;
          star.y *= scaleY;
        }
      }

      const targetCount = width < 640 ? 180 : 360;
      if (stars.length !== targetCount) {
        stars.length = 0;
        for (let index = 0; index < targetCount; index += 1) {
          stars.push(createStar(index, targetCount));
        }
      }
    };

    const updateStars = () => {
      for (const star of stars) {
        const offsetX = star.x - pointerX;
        const offsetY = star.y - pointerY;
        const distance = Math.hypot(offsetX, offsetY);

        if (distance > 0 && distance < 220) {
          const force = (1 - distance / 220) * 1.6;
          star.velocityX += (offsetX / distance) * force;
          star.velocityY += (offsetY / distance) * force;
        }

        star.velocityX += (star.homeX - star.x) * 0.016;
        star.velocityY += (star.homeY - star.y) * 0.016;
        star.velocityX *= 0.93;
        star.velocityY *= 0.93;
        star.x += star.velocityX;
        star.y += star.velocityY;
      }
    };

    const animate = (time: number) => {
      animationFrame = null;
      if (document.hidden) return;

      updateStars();
      drawStars(time);
      animationFrame = window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (!reducedMotion && !document.hidden && animationFrame === null) {
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    const stopAnimation = () => {
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
    };

    const clearPointer = () => {
      pointerX = -10000;
      pointerY = -10000;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    };

    const handleResize = () => {
      resizeCanvas();
      if (reducedMotion) {
        drawStars(0);
      } else {
        startAnimation();
      }
    };

    resizeCanvas();
    drawStars(0);

    if (!reducedMotion) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerleave", clearPointer);
      window.addEventListener("blur", clearPointer);
      startAnimation();
    }

    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopAnimation();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", clearPointer);
      window.removeEventListener("blur", clearPointer);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
