import React from 'react';
import { StyleSheet, SafeAreaView, Platform, Alert } from 'react-native';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const DOODLEBAY_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<title>NeonDoodle Studio</title>
<style>
  * { box-sizing: border-box; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: #141726; color: #FFFFFF;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden; display: flex; flex-direction: column;
  }
    .header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    padding: 6px max(10px, env(safe-area-inset-right)) 6px max(10px, env(safe-area-inset-left));
    background: #141726; flex-shrink: 0; gap: 6px;
  }
  .brand-title { font-size: 17px; font-weight: 900; color: #00F5D4; letter-spacing: 0.3px; line-height: 1.1; }
  .brand-sub { font-size: 10px; color: #94A3B8; font-weight: 600; }
  .pill-row { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
  .pill {
    border: none; border-radius: 11px; padding: 5px 9px;
    background: #1E2235; color: #CBD5E1; font-size: 11px; font-weight: 700; cursor: pointer;
  }
  .pill.active-teal { background: #00F5D4; color: #0D0F1A; }
  .pill.active-pink { background: #FF2A85; color: #FFFFFF; }
  .btn-save { background: #00F5D4; color: #0D0F1A; font-weight: 800; }
  .btn-share { background: #9B5DE5; color: #FFFFFF; font-weight: 700; }
  .btn-undo { background: #252A42; border: 1.5px solid #00F5D4; color: #FFFFFF; font-weight: 700; }
  .btn-clear { background: #FF2A85; color: #FFFFFF; font-weight: 700; }

  .canvas-wrap {
    flex: 1; margin: 0 10px; border-radius: 18px; overflow: hidden;
    border: 2px solid #262B44; background: #0D0F1A; position: relative;
  }
  canvas { width: 100%; height: 100%; display: block; touch-action: none; cursor: crosshair; }

  .bar {
    display: flex; align-items: center; gap: 6px;
    padding: 6px 12px; overflow-x: auto; flex-shrink: 0;
    scrollbar-width: none;
  }
  .bar::-webkit-scrollbar { display: none; }
  .divider { width: 1px; height: 20px; background: #2E344E; flex-shrink: 0; margin: 0 2px; }
  .size-btn {
    width: 28px; height: 28px; border-radius: 14px; border: none;
    background: #1E2235; color: #CBD5E1; font-size: 11px; font-weight: 800; flex-shrink: 0;
  }
  .size-btn.active { background: #FEE440; color: #0D0F1A; }
  .sticker-btn {
    width: 34px; height: 34px; border-radius: 17px; border: none;
    background: #1E2235; font-size: 18px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .sticker-btn.active { background: #FEE440; transform: scale(1.1); }
  .palette-bar {
    display: flex; align-items: center; gap: 9px;
    padding: 7px 12px 9px; background: #0F121E;
    border-top: 1px solid #232840; overflow-x: auto; flex-shrink: 0;
    scrollbar-width: none;
  }
  .palette-bar::-webkit-scrollbar { display: none; }
  .swatch {
    width: 34px; height: 34px; border-radius: 17px; border: 2px solid #2E344E; flex-shrink: 0;
  }
  .swatch.selected { border: 3.5px solid #FFFFFF; transform: scale(1.12); }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand-title">NeonDoodle Studio</div>
      <div class="brand-sub">Glow &amp; Sketch Pad</div>
    </div>
    <div class="pill-row">
      <button class="pill btn-save" id="btnSave">Save</button>
      <button class="pill btn-share" id="btnShare">Share</button>
      <button class="pill btn-undo" id="btnUndo">Undo</button>
      <button class="pill btn-clear" id="btnClear">Clear</button>
    </div>
    <div class="pill-row" id="themeRow" style="width: 100%;"></div>
  </div>

  <div class="canvas-wrap" id="canvasWrap">
    <canvas id="canvas"></canvas>
  </div>

  <div class="bar" id="toolsBar"></div>
  <div class="bar" id="stampsBar"></div>
  <div class="palette-bar" id="paletteBar"></div>

<script>
const BRUSH_TOOLS = [
  { id: 'neon', label: 'Neon' },
  { id: 'paintbrush', label: 'Paintbrush' },
  { id: 'marker', label: 'Marker' },
  { id: 'pen', label: 'Pen' },
  { id: 'pencil', label: 'Pencil' },
  { id: 'eraser', label: 'Eraser' },
];

const BRUSH_SIZES = [
  { id: 's', label: 'S', size: 3 },
  { id: 'm', label: 'M', size: 7 },
  { id: 'l', label: 'L', size: 14 },
  { id: 'xl', label: 'XL', size: 24 },
];

const CANVAS_THEMES = [
  { id: 'midnight', label: 'Midnight', bg: '#0D0F1A' },
  { id: 'white', label: 'Paper', bg: '#FFFFFF' },
  { id: 'grid', label: 'Dot Grid', bg: '#F7F8FC' },
];

const DOODLE_COLORS = [
  '#00F5D4', '#FF2A85', '#FEE440', '#9B5DE5', '#00BBF9', '#38B000',
  '#FF6D00', '#FF0054', '#72EFDD', '#B5179E', '#CCFF33', '#FF9E00',
  '#FF85A1', '#FFB5A7', '#FCD5CE', '#FFF3B0', '#CAFFBF', '#9BF6FF',
  '#A0C4FF', '#BDB2FF', '#FFC6FF', '#FF595E', '#FFCA3A', '#8AC926',
  '#1982C4', '#6A4C93', '#E63946', '#2A9D8F', '#3A0CA3', '#D97706',
  '#F4A261', '#8D5B4C', '#582F0E', '#FFFFFF', '#ADB5BD', '#1E1E24',
];

const STAMP_SHAPES = [
  { id: 'star', label: '★ Star' },
  { id: 'heart', label: '♥ Heart' },
  { id: 'circle', label: '● Circle' },
  { id: 'square', label: '■ Square' },
  { id: 'diamond', label: '◆ Diamond' },
  { id: 'triangle', label: '▲ Triangle' },
  { id: 'pentagon', label: '⬟ Pentagon' },
  { id: 'hexagon', label: '⬡ Hexagon' },
  { id: 'moon', label: '☾ Moon' },
  { id: 'cloud', label: '☁ Cloud' },
  { id: 'bolt', label: '⚡ Bolt' },
  { id: 'spiral', label: '🌀 Spiral' },
  { id: 'arrow', label: '➔ Arrow' },
  { id: 'crown', label: '♛ Crown' },
  { id: 'flower', label: '✿ Flower' },
  { id: 'smiley', label: '☺ Smiley' },
  { id: 'sun', label: '☀ Sun' },
  { id: 'infinity', label: '∞ Infinity' },
];

const STAMP_STICKERS = [
  '🍕','🍩','🍦','🍓','🥑','🌮','🍔','🍟','🧁',
  '🌲','🌳','🌴','🌵','🌸','🌻','🍀','☀️','🌙',
  '🚗','🏎️','🚙','🛻','🚚','🚛','🚒','🚓','🚌',
  '🦄','🐱','🐶','🐼','🦊','🦋','🦖','🐙','🐝',
  '👑','✨','🔥','🚀','🌈','💎','🎸','😎','🎉',
];

let tool = 'neon';
let brushSize = 7;
let color = '#00F5D4';
let theme = CANVAS_THEMES[0];
let activeStamp = null;
let isDrawing = false;
let lastX = 0;
let lastY = 0;

// Separate saved state & undo stack per canvas mode (Midnight, Paper, Dot Grid)
const boardStates = { midnight: null, white: null, grid: null };
const boardHistory = { midnight: [], white: [], grid: [] };

const canvas = document.getElementById('canvas');
const canvasWrap = document.getElementById('canvasWrap');
const ctx = canvas.getContext('2d');

function syncCanvasResolution(preserveDrawing) {
  const rect = canvasWrap.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 2, 3);
  const targetW = Math.max(300, Math.round(rect.width * dpr));
  const targetH = Math.max(300, Math.round(rect.height * dpr));
  if (canvas.width === targetW && canvas.height === targetH) return;

  const oldW = canvas.width;
  const oldH = canvas.height;
  let snapshot = null;
  if (preserveDrawing && oldW > 0 && oldH > 0) {
    snapshot = canvas.toDataURL('image/png');
  }
  canvas.width = targetW;
  canvas.height = targetH;
  paintBackground(theme);

  if (snapshot) {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(targetW / oldW, targetH / oldH);
      const drawW = oldW * scale;
      const drawH = oldH * scale;
      const offsetX = (targetW - drawW) / 2;
      const offsetY = (targetH - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      boardStates[theme.id] = canvas.toDataURL('image/png');
    };
    img.src = snapshot;
  }
}

function paintBackground(selectedTheme) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  if (selectedTheme.id === 'grid') {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvasWrap.style.backgroundColor = '#F7F8FC';
    canvasWrap.style.backgroundImage = 'radial-gradient(#7C89A0 1.6px, transparent 1.6px)';
    canvasWrap.style.backgroundSize = '22px 22px';
  } else {
    canvasWrap.style.backgroundImage = 'none';
    canvasWrap.style.backgroundColor = selectedTheme.bg;
    ctx.fillStyle = selectedTheme.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.restore();
}

function saveCurrentBoard() {
  boardStates[theme.id] = canvas.toDataURL('image/png');
}

function pushHistory() {
  const current = canvas.toDataURL('image/png');
  boardHistory[theme.id] = [...boardHistory[theme.id].slice(-14), current];
}

function switchBoard(nextTheme) {
  if (nextTheme.id === theme.id) return;
  saveCurrentBoard();
  theme = nextTheme;
  canvasWrap.style.background = nextTheme.bg;
  paintBackground(nextTheme);

  const saved = boardStates[nextTheme.id];
  if (saved) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = saved;
  }
  renderControls();
}

function renderControls() {
  const themeRow = document.getElementById('themeRow');
  themeRow.innerHTML = '';
  CANVAS_THEMES.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'pill' + (theme.id === item.id ? ' active-teal' : '');
    btn.textContent = item.label;
    btn.onclick = () => switchBoard(item);
    themeRow.appendChild(btn);
  });

  const toolsBar = document.getElementById('toolsBar');
  toolsBar.innerHTML = '';
  BRUSH_TOOLS.forEach(item => {
    const active = tool === item.id && !activeStamp;
    const btn = document.createElement('button');
    btn.className = 'pill' + (active ? ' active-pink' : '');
    btn.textContent = item.label;
    btn.onclick = () => {
      tool = item.id;
      activeStamp = null;
      renderControls();
    };
    toolsBar.appendChild(btn);
  });

  const div = document.createElement('div');
  div.className = 'divider';
  toolsBar.appendChild(div);

  BRUSH_SIZES.forEach(sz => {
    const btn = document.createElement('button');
    btn.className = 'size-btn' + (brushSize === sz.size ? ' active' : '');
    btn.textContent = sz.label;
    btn.onclick = () => {
      brushSize = sz.size;
      renderControls();
    };
    toolsBar.appendChild(btn);
  });

  const stampsBar = document.getElementById('stampsBar');
  stampsBar.innerHTML = '';
  STAMP_SHAPES.forEach(sh => {
    const active = activeStamp && activeStamp.type === 'shape' && activeStamp.value === sh.id;
    const btn = document.createElement('button');
    btn.className = 'pill' + (active ? ' active-teal' : '');
    btn.textContent = sh.label;
    btn.onclick = () => {
      activeStamp = active ? null : { type: 'shape', value: sh.id };
      renderControls();
    };
    stampsBar.appendChild(btn);
  });

  const div2 = document.createElement('div');
  div2.className = 'divider';
  stampsBar.appendChild(div2);

  STAMP_STICKERS.forEach(emoji => {
    const active = activeStamp && activeStamp.type === 'sticker' && activeStamp.value === emoji;
    const btn = document.createElement('button');
    btn.className = 'sticker-btn' + (active ? ' active' : '');
    btn.textContent = emoji;
    btn.onclick = () => {
      activeStamp = active ? null : { type: 'sticker', value: emoji };
      renderControls();
    };
    stampsBar.appendChild(btn);
  });

  const paletteBar = document.getElementById('paletteBar');
  paletteBar.innerHTML = '';
  DOODLE_COLORS.forEach(hex => {
    const btn = document.createElement('button');
    btn.className = 'swatch' + (color === hex && tool !== 'eraser' ? ' selected' : '');
    btn.style.background = hex;
    btn.onclick = () => {
      color = hex;
      if (tool === 'eraser') tool = 'neon';
      renderControls();
    };
    paletteBar.appendChild(btn);
  });
}

function getCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  const pressure = (e.pointerType === 'pen' && typeof e.pressure === 'number' && e.pressure > 0) ? e.pressure : 0.55;
  return { x, y, pressure };
}

function stampAtPoint(x, y) {
  if (!activeStamp) return;
  const scale = brushSize * 6.2;
  ctx.save();
  if (activeStamp.type === 'sticker') {
    ctx.font = Math.round(scale * 1.6) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(activeStamp.value, x, y);
  } else {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3.5, brushSize * 0.9);
    if (tool === 'neon') {
      ctx.shadowColor = color;
      ctx.shadowBlur = brushSize * 2.6;
    }
    ctx.beginPath();
    const v = activeStamp.value;
    if (v === 'circle') {
      ctx.arc(x, y, scale, 0, Math.PI * 2);
    } else if (v === 'square') {
      ctx.rect(x - scale * 0.85, y - scale * 0.85, scale * 1.7, scale * 1.7);
    } else if (v === 'diamond') {
      ctx.moveTo(x, y - scale); ctx.lineTo(x + scale * 0.75, y);
      ctx.lineTo(x, y + scale); ctx.lineTo(x - scale * 0.75, y); ctx.closePath();
    } else if (v === 'triangle') {
      ctx.moveTo(x, y - scale); ctx.lineTo(x + scale * 0.95, y + scale * 0.8);
      ctx.lineTo(x - scale * 0.95, y + scale * 0.8); ctx.closePath();
    } else if (v === 'pentagon' || v === 'hexagon') {
      const sides = v === 'pentagon' ? 5 : 6;
      for (let i = 0; i < sides; i++) {
        const a = (i * 2 * Math.PI) / sides - Math.PI / 2;
        const px = x + Math.cos(a) * scale, py = y + Math.sin(a) * scale;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (v === 'star') {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? scale : scale * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (v === 'heart') {
      const s = scale * 0.065;
      ctx.moveTo(x, y + 6 * s);
      ctx.bezierCurveTo(x - 16 * s, y - 8 * s, x - 8 * s, y - 20 * s, x, y - 10 * s);
      ctx.bezierCurveTo(x + 8 * s, y - 20 * s, x + 16 * s, y - 8 * s, x, y + 6 * s);
    } else if (v === 'moon') {
      ctx.arc(x, y, scale * 0.9, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.quadraticCurveTo(x - scale * 0.15, y, x + Math.cos(0.35 * Math.PI) * scale * 0.9, y + Math.sin(0.35 * Math.PI) * scale * 0.9);
    } else if (v === 'cloud') {
      const r = scale * 0.42;
      ctx.arc(x - r * 1.1, y + r * 0.2, r * 0.85, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(x - r * 0.2, y - r * 0.45, r * 1.05, Math.PI * 1.05, Math.PI * 1.95);
      ctx.arc(x + r * 1.05, y + r * 0.15, r * 0.9, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
    } else if (v === 'bolt') {
      ctx.moveTo(x + scale * 0.15, y - scale); ctx.lineTo(x - scale * 0.45, y + scale * 0.1);
      ctx.lineTo(x + scale * 0.05, y + scale * 0.1); ctx.lineTo(x - scale * 0.15, y + scale);
      ctx.lineTo(x + scale * 0.5, y - scale * 0.15); ctx.lineTo(x, y - scale * 0.15); ctx.closePath();
    } else if (v === 'spiral') {
      for (let a = 0; a < Math.PI * 6; a += 0.2) {
        const r = (a / (Math.PI * 6)) * scale;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    } else if (v === 'arrow') {
      ctx.moveTo(x - scale, y); ctx.lineTo(x + scale * 0.85, y);
      ctx.moveTo(x + scale * 0.25, y - scale * 0.55); ctx.lineTo(x + scale * 0.85, y); ctx.lineTo(x + scale * 0.25, y + scale * 0.55);
    } else if (v === 'crown') {
      ctx.moveTo(x - scale * 0.9, y + scale * 0.55); ctx.lineTo(x - scale * 0.9, y - scale * 0.45);
      ctx.lineTo(x - scale * 0.35, y + scale * 0.05); ctx.lineTo(x, y - scale * 0.65);
      ctx.lineTo(x + scale * 0.35, y + scale * 0.05); ctx.lineTo(x + scale * 0.9, y - scale * 0.45);
      ctx.lineTo(x + scale * 0.9, y + scale * 0.55); ctx.closePath();
    } else if (v === 'flower') {
      for (let i = 0; i < 6; i++) {
        const a = (i * 2 * Math.PI) / 6;
        const px = x + Math.cos(a) * scale * 0.52, py = y + Math.sin(a) * scale * 0.52;
        ctx.moveTo(px + scale * 0.42, py); ctx.arc(px, py, scale * 0.42, 0, Math.PI * 2);
      }
    } else if (v === 'smiley') {
      ctx.arc(x, y, scale * 0.9, 0, Math.PI * 2);
      ctx.moveTo(x - scale * 0.32, y - scale * 0.25); ctx.arc(x - scale * 0.35, y - scale * 0.25, scale * 0.07, 0, Math.PI * 2);
      ctx.moveTo(x + scale * 0.38, y - scale * 0.25); ctx.arc(x + scale * 0.35, y - scale * 0.25, scale * 0.07, 0, Math.PI * 2);
      ctx.moveTo(x - scale * 0.42, y + scale * 0.12); ctx.arc(x, y + scale * 0.1, scale * 0.44, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (v === 'sun') {
      ctx.arc(x, y, scale * 0.48, 0, Math.PI * 2);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.moveTo(x + Math.cos(a) * scale * 0.65, y + Math.sin(a) * scale * 0.65);
        ctx.lineTo(x + Math.cos(a) * scale, y + Math.sin(a) * scale);
      }
    } else if (v === 'infinity') {
      for (let t = 0; t <= Math.PI * 2 + 0.1; t += 0.1) {
        const d = 1 + Math.sin(t) * Math.sin(t);
        const px = x + (scale * 1.05 * Math.cos(t)) / d;
        const py = y + (scale * 1.05 * Math.sin(t) * Math.cos(t)) / d;
        if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
  saveCurrentBoard();
}

function drawSegment(x1, y1, x2, y2, pressure) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const dynamicWidth = Math.max(1.8, brushSize * (0.65 + pressure * 0.95));

    if (tool === 'eraser') {
    if (theme.id === 'grid') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.strokeStyle = theme.bg;
    }
    ctx.lineWidth = brushSize * 2.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  } else if (tool === 'neon') {
    ctx.shadowColor = color;
    ctx.shadowBlur = brushSize * 2.8;
    ctx.strokeStyle = color;
    ctx.lineWidth = dynamicWidth * 1.3;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.shadowBlur = brushSize * 0.85;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.6, dynamicWidth * 0.42);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  } else if (tool === 'paintbrush') {
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = color;
    ctx.lineWidth = dynamicWidth * 1.85;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

    ctx.globalAlpha = 0.35;
    ctx.lineWidth = dynamicWidth * 2.45;
    ctx.beginPath(); ctx.moveTo(x1 + 1.5, y1 + 1.5); ctx.lineTo(x2 + 1.5, y2 + 1.5); ctx.stroke();
  } else if (tool === 'marker') {
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = dynamicWidth * 1.65;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  } else if (tool === 'pencil') {
    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.4, dynamicWidth * 0.58);
    ctx.setLineDash([2.5, 1.8]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = dynamicWidth * 0.9;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.restore();
}

canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  pushHistory();
  const { x, y } = getCoords(e);
  if (activeStamp) {
    stampAtPoint(x, y);
    return;
  }
  isDrawing = true;
  lastX = x; lastY = y;
  drawSegment(x, y, x + 0.1, y + 0.1, 0.55);
});

canvas.addEventListener('pointermove', e => {
  if (!isDrawing) return;
  e.preventDefault();
  const { x, y, pressure } = getCoords(e);
  drawSegment(lastX, lastY, x, y, pressure);
  lastX = x; lastY = y;
});

canvas.addEventListener('pointerup', e => {
  if (isDrawing) {
    isDrawing = false;
    saveCurrentBoard();
  }
  try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
});
canvas.addEventListener('pointercancel', () => {
  if (isDrawing) {
    isDrawing = false;
    saveCurrentBoard();
  }
});

document.getElementById('btnUndo').onclick = () => {
  const stack = boardHistory[theme.id];
  if (!stack || stack.length === 0) return;
  const last = stack.pop();
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    saveCurrentBoard();
  };
  img.src = last;
};

document.getElementById('btnClear').onclick = () => {
  pushHistory();
  paintBackground(theme);
  saveCurrentBoard();
};

function sendImageToNative(action) {
  let exportCanvas = canvas;
  if (theme.id === 'grid') {
    exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ectx = exportCanvas.getContext('2d');
    ectx.fillStyle = '#F7F8FC';
    ectx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ectx.fillStyle = '#7C89A0';
    const step = 42;
    for (let y = step; y < exportCanvas.height; y += step) {
      for (let x = step; x < exportCanvas.width; x += step) {
        ectx.beginPath();
        ectx.arc(x, y, 3.6, 0, Math.PI * 2);
        ectx.fill();
      }
    }
    ectx.drawImage(canvas, 0, 0);
  }
  const dataUrl = exportCanvas.toDataURL('image/png');
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ action, dataUrl }));
  } else {
    const link = document.createElement('a');
    link.download = 'NeonDoodle-' + Date.now() + '.png';
    link.href = dataUrl;
    link.click();
  }
}


document.getElementById('btnSave').onclick = () => sendImageToNative('save');
document.getElementById('btnShare').onclick = () => sendImageToNative('share');

window.addEventListener('resize', () => syncCanvasResolution(true));
requestAnimationFrame(() => {
  syncCanvasResolution(false);
  renderControls();
});
</script>
</body>
</html>`;

export default function App() {
  const handleMessage = async (event) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data);
      if (!payload?.dataUrl) return;

      const base64Data = payload.dataUrl.replace(/^data:image\/png;base64,/, '');
      const fileUri = `${FileSystem.cacheDirectory}NeonDoodle-${Date.now()}.png`;
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'image/png',
          dialogTitle: 'Save or Share Your NeonDoodle Creation',
          UTI: 'public.png',
        });
      } else {
        Alert.alert('Saved', 'Your NeonDoodle artwork is ready!');
      }
    } catch (error) {
      Alert.alert('Oops', 'Could not export image. Please try again.');
    }
  };

  if (Platform.OS === 'web') {
    return (
      <SafeAreaView style={styles.container}>
        <iframe
          srcDoc={DOODLEBAY_HTML}
          style={{ flex: 1, width: '100%', height: '100%', border: 'none' }}
          title="NeonDoodle Studio"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html: DOODLEBAY_HTML }}
        onMessage={handleMessage}
        scrollEnabled={false}
        bounces={false}
        style={styles.webview}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#141726' },
  webview: { flex: 1, backgroundColor: '#141726' },
});
