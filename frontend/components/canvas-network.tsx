"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "./theme-provider";

type NodePoint = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
};

const NODE_COUNT = 54;
const MAX_DISTANCE = 140;

export function CanvasNetwork() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const nodesRef = useRef<NodePoint[]>([]);
  const { colors } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const lineColor = (alpha: number) =>
      colors.canvasLine.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`);

    const createNodes = (width: number, height: number) =>
      Array.from({ length: NODE_COUNT }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.32,
        vy: (Math.random() - 0.5) * 0.32,
        radius: 2 + Math.random() * 2,
      }));

    const resize = () => {
      const parent = canvas.parentElement;
      const width = parent?.clientWidth ?? window.innerWidth;
      const height = parent?.clientHeight ?? window.innerHeight;
      const ratio = window.devicePixelRatio || 1;

      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      nodesRef.current = createNodes(width, height);
    };

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      context.clearRect(0, 0, width, height);

      const glow = context.createRadialGradient(
        width * 0.5,
        height * 0.38,
        40,
        width * 0.5,
        height * 0.38,
        width * 0.55
      );
      glow.addColorStop(0, colors.heroGlow);
      glow.addColorStop(1, "rgba(255,255,255,0)");

      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      const nodes = nodesRef.current;

      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];

        node.x += node.vx;
        node.y += node.vy;

        if (node.x <= 0 || node.x >= width) node.vx *= -1;
        if (node.y <= 0 || node.y >= height) node.vy *= -1;

        for (let j = i + 1; j < nodes.length; j += 1) {
          const target = nodes[j];
          const dx = node.x - target.x;
          const dy = node.y - target.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < MAX_DISTANCE) {
            const opacity = (1 - distance / MAX_DISTANCE) * 0.7;
            context.strokeStyle = lineColor(opacity);
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(node.x, node.y);
            context.lineTo(target.x, target.y);
            context.stroke();
          }
        }

        context.beginPath();
        context.fillStyle = colors.canvasNode;
        context.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        context.fill();
      }

      animationRef.current = window.requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);

    return () => {
      if (animationRef.current) {
        window.cancelAnimationFrame(animationRef.current);
      }

      window.removeEventListener("resize", resize);
    };
  }, [colors.canvasLine, colors.canvasNode, colors.heroGlow]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}
