const workspace = document.getElementById('workspace');
const readoutLabel = document.getElementById('readoutLabel');
const statusText = document.getElementById('statusText');
const resetBtn = document.getElementById('resetBtn');
const closeBtn = document.getElementById('closeBtn');

let baseRect = null;
let baseRectEl = null;
let measurementRectEl = null;
let dragStart = null;
let activeRectEl = null;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const getPoint = (event) => {
  const bounds = workspace.getBoundingClientRect();
  return {
    x: clamp(event.clientX - bounds.left, 0, bounds.width),
    y: clamp(event.clientY - bounds.top, 0, bounds.height)
  };
};

const normalizeRect = (start, end) => ({
  x: Math.min(start.x, end.x),
  y: Math.min(start.y, end.y),
  width: Math.abs(start.x - end.x),
  height: Math.abs(start.y - end.y)
});

const updateElementRect = (element, start, end) => {
  const rect = normalizeRect(start, end);
  element.style.left = `${rect.x}px`;
  element.style.top = `${rect.y}px`;
  element.style.width = `${rect.width}px`;
  element.style.height = `${rect.height}px`;
  return rect;
};

const setLabel = (element, text) => {
  element.dataset.label = text;
};

const updateStatus = () => {
  statusText.textContent = baseRect ? 'Draw a measurement rectangle' : 'Select a base area';
};

const updateReadout = (text) => {
  readoutLabel.textContent = text;
};

const resetWorkspace = () => {
  [baseRectEl, measurementRectEl, activeRectEl].forEach((el) => {
    if (el && el.parentElement) {
      el.parentElement.removeChild(el);
    }
  });
  baseRect = null;
  baseRectEl = null;
  measurementRectEl = null;
  activeRectEl = null;
  dragStart = null;
  updateStatus();
  updateReadout('Define a base rectangle by dragging anywhere on the screen.');
};

resetBtn.addEventListener('click', () => {
  resetWorkspace();
});

if (closeBtn) {
  closeBtn.addEventListener('click', () => {
    if (window.overlayControls?.close) {
      window.overlayControls.close();
    } else {
      window.close();
    }
  });
}

const formatPixels = (rect) => `${Math.round(rect.width)} × ${Math.round(rect.height)} px`;

const formatMeasurement = (rect) => {
  if (!baseRect || baseRect.width === 0 || baseRect.height === 0) {
    return null;
  }
  const percentWidth = (rect.width / baseRect.width) * 100;
  const percentHeight = (rect.height / baseRect.height) * 100;
  return {
    percentWidth,
    percentHeight,
    label: `${percentWidth.toFixed(1)}% × ${percentHeight.toFixed(1)}%`
  };
};

workspace.addEventListener('mousedown', (event) => {
  if (event.button !== 0) {
    return;
  }

  event.preventDefault();

  const mode = baseRect ? 'measure' : 'base';
  dragStart = getPoint(event);
  activeRectEl = document.createElement('div');
  activeRectEl.classList.add('selection');
  activeRectEl.classList.add(mode === 'base' ? 'selection-base' : 'selection-measure');
  workspace.appendChild(activeRectEl);

  const onMove = (moveEvent) => {
    const rect = updateElementRect(activeRectEl, dragStart, getPoint(moveEvent));
    setLabel(
      activeRectEl,
      mode === 'base' ? formatPixels(rect) : `${formatPixels(rect)} (${baseRect ? formatMeasurement(rect)?.label ?? '' : ''})`
    );
  };

  const onUp = (upEvent) => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);

    const rect = updateElementRect(activeRectEl, dragStart, getPoint(upEvent));

    if (rect.width < 2 || rect.height < 2) {
      activeRectEl.remove();
      activeRectEl = null;
      dragStart = null;
      return;
    }

    if (mode === 'base') {
      if (baseRectEl) {
        baseRectEl.remove();
      }
      baseRect = rect;
      baseRectEl = activeRectEl;
      setLabel(baseRectEl, `Base: ${formatPixels(rect)}`);
      updateReadout(`Base area locked at ${formatPixels(rect)}.`);
      measurementRectEl = null;
    } else {
      if (measurementRectEl) {
        measurementRectEl.remove();
      }
      measurementRectEl = activeRectEl;
      const measurement = formatMeasurement(rect);
      if (measurement) {
        setLabel(measurementRectEl, `${measurement.label}`);
        updateReadout(
          `Measurement: ${rect.width.toFixed(0)} × ${rect.height.toFixed(0)} px → ${measurement.percentWidth.toFixed(2)}% width, ${measurement.percentHeight.toFixed(2)}% height.`
        );
      } else {
        setLabel(measurementRectEl, `Measurement: ${formatPixels(rect)}`);
        updateReadout('Set a valid base area before measuring.');
      }
    }

    activeRectEl = null;
    dragStart = null;
    updateStatus();
  };

  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
});

resetWorkspace();
