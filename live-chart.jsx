import { useEffect, useRef } from "react";

const STEPS = {
  "1m": 60, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600,
  "4h": 14400, "1d": 86400, "1w": 604800, "1M": 2592000,
};

function buildSeries(basePrice, timeframe) {
  const step = STEPS[timeframe] ?? 900;
  const now = Math.floor(Date.now() / 1000 / step) * step;
  let current = basePrice * 0.992;
  const data = [];
  for (let i = 60; i >= 0; i--) {
    const open = current;
    const close = open + (Math.random() - 0.48) * basePrice * 0.0022;
    data.push({
      time: now - i * step,
      open,
      close,
      high: Math.max(open, close) + Math.random() * basePrice * 0.001,
      low: Math.min(open, close) - Math.random() * basePrice * 0.001,
    });
    current = close;
  }
  return data;
}

function movingAverage(data, period) {
  return data.map((item, i) => {
    if (i < period - 1) return null;
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += data[j].close;
    return sum / period;
  });
}

export default function LiveCandlestickChart({ basePrice, timeframe, onPriceUpdate }) {
  const canvasRef = useRef(null);
  const callback = useRef(onPriceUpdate);
  callback.current = onPriceUpdate;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const styles = window.getComputedStyle(canvas);
    const token = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
    const colors = {
      grid: token("--grid", "#191919"),
      border: token("--border", "#3a3122"),
      up: token("--positive", "#3ecf7f"),
      down: token("--destructive", "#e5484d"),
      ma5: token("--ma-short", "#f0c24b"),
      ma10: token("--ma-long", "#63b3ed"),
      text: token("--muted-foreground", "#9aa0ab"),
      primary: token("--primary", "#e2b93b"),
    };

    let data = buildSeries(basePrice, timeframe);

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padLeft = 6;
      const padRight = 58;
      const padTop = 12;
      const padBottom = 20;
      const plotW = Math.max(10, width - padLeft - padRight);
      const plotH = Math.max(10, height - padTop - padBottom);

      const ma5 = movingAverage(data, 5);
      const ma10 = movingAverage(data, 10);
      const values = data.flatMap((d) => [d.high, d.low]).concat(ma5.filter(Boolean), ma10.filter(Boolean));
      let min = Math.min(...values);
      let max = Math.max(...values);
      const span = Math.max(0.0001, max - min);
      min -= span * 0.12;
      max += span * 0.12;
      const y = (value) => padTop + plotH - ((value - min) / (max - min)) * plotH;
      const slot = plotW / data.length;

      // grid + price labels
      ctx.font = "10px Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let i = 0; i <= 4; i++) {
        const value = min + ((max - min) * i) / 4;
        const y = padTop + plotH - (plotH * i) / 4;
        ctx.strokeStyle = colors.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
        ctx.fillStyle = colors.text;
        ctx.fillText(value.toFixed(2), padLeft + plotW + 6, y);
      }

      // candles
      const bodyW = Math.max(1.6, (plotW / data.length) * 0.62);
      data.forEach((candle, i) => {
        const x = padLeft + (plotW / data.length) * (i + 0.5);
        const yHigh = padTop + plotH - ((candle.high - min) / (max - min || 1)) * plotH;
        const yLow = padTop + plotH - ((candle.low - min) / (max - min || 1)) * plotH;
        const yOpen = padTop + plotH - ((candle.open - min) / (max - min || 1)) * plotH;
        const yClose = padTop + plotH - ((candle.close - min) / (max - min || 1)) * plotH;
        const rising = candle.close >= candle.open;
        ctx.strokeStyle = rising ? colors.up : colors.down;
        ctx.fillStyle = rising ? colors.up : colors.down;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        ctx.stroke();
        const top = Math.min(yOpen, yClose);
        const bodyH = Math.max(1, Math.abs(yClose - yOpen));
        ctx.fillRect(x - bodyW / 2, top, bodyW, bodyH);
      });

      // moving averages
      const drawLine = (series, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        let started = false;
        series.forEach((value, i) => {
          if (value === null) return;
          const x = padLeft + (plotW / data.length) * (i + 0.5);
          const y = padTop + plotH - ((value - min) / (max - min || 1)) * plotH;
          if (!started) { ctx.moveTo(x, y); started = true; } else { ctx.lineTo(x, y); }
        });
        ctx.stroke();
      };
      drawLine(ma5, colors.ma5);
      drawLine(ma10, colors.ma10);

      // last price marker
      const last = data[data.length - 1];
      const lastY = padTop + plotH - ((last.close - min) / (max - min || 1)) * plotH;
      ctx.strokeStyle = colors.primary;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padLeft, lastY);
      ctx.lineTo(padLeft + plotW, lastY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colors.primary;
      ctx.fillRect(padLeft + plotW + 2, lastY - 8, padRight - 4, 16);
      ctx.fillStyle = "#000";
      ctx.fillText(last.close.toFixed(2), padLeft + plotW + 6, lastY);

      ctx.strokeStyle = colors.border;
      ctx.beginPath();
      ctx.moveTo(padLeft, padTop + plotH);
      ctx.lineTo(padLeft + plotW, padTop + plotH);
      ctx.stroke();
    };

    const pushUpdate = () => {
      const last = data[data.length - 1];
      const short = movingAverage(data, 5);
      const long = movingAverage(data, 10);
      if (callback.current && last) {
        callback.current(last.close, short[short.length - 1] ?? last.close, long[long.length - 1] ?? last.close);
      }
    };

    draw();
    pushUpdate();

    const timer = setInterval(() => {
      const last = data[data.length - 1];
      if (!last) return;
      last.close += (Math.random() - 0.49) * basePrice * 0.0009;
      last.high = Math.max(last.high, last.close);
      last.low = Math.min(last.low, last.close);
      draw();
      pushUpdate();
    }, 2500);

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);

    return () => {
      clearInterval(timer);
      observer.disconnect();
      data = [];
    };
  }, [basePrice, timeframe]);

  return <canvas ref={canvasRef} className="trading-chart" role="img" aria-label="Market candlestick chart" />;
}