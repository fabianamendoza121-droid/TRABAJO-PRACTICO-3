// ════════════════════════════════════════════════════
//  MÓDULO 7 – GENERADOR DE MOCKUP CON IA
//  Usa la API de Anthropic para generar una descripción
//  visual detallada y luego la convierte en imagen SVG
//  renderizada directamente en el navegador.
// ════════════════════════════════════════════════════

(function () {

  // ── Nombres legibles por producto ──────────────────
  const PRODUCT_NAMES = {
    'taza':        'Taza Personalizada',
    'case':        'Case de Celular',
    'mousepad':    'Mouse Pad',
    'taza-magica': 'Taza Mágica',
    'boligrafos':  'Bolígrafos Personalizados',
    'termo':       'Termo Personalizado',
    'remera':      'Remera Personalizada',
    'vaso-cafe':   'Vaso para Café Sublimable',
  };

  // ── Estado ─────────────────────────────────────────
  let lastPrompt = '';

  // ── Referencias al DOM ─────────────────────────────
  const generateBtn    = document.getElementById('generateMockupBtn');
  const clearBtn       = document.getElementById('clearMockupBtn');
  const retryBtn       = document.getElementById('retryMockupBtn');
  const regenerateBtn  = document.getElementById('regenerateMockupBtn');
  const downloadBtn    = document.getElementById('downloadMockupBtn');
  const shareBtn       = document.getElementById('shareMockupBtn');

  const emptyState     = document.getElementById('mockupEmptyState');
  const loadingEl      = document.getElementById('mockupLoading');
  const loadingMsg     = document.getElementById('mockupLoadingMsg');
  const errorEl        = document.getElementById('mockupError');
  const errorMsg       = document.getElementById('mockupErrorMsg');
  const resultEl       = document.getElementById('mockupResult');
  const generatedImg   = document.getElementById('mockupGeneratedImg');
  const resultProduct  = document.getElementById('mockupResultProductTag');
  const resultDesc     = document.getElementById('mockupResultDescTag');

  if (!generateBtn) return; // Sección no montada aún

  // ── Mostrar/ocultar paneles ─────────────────────────
  function showPanel(name) {
    emptyState.style.display   = name === 'empty'   ? 'flex' : 'none';
    loadingEl.style.display    = name === 'loading' ? 'flex' : 'none';
    errorEl.style.display      = name === 'error'   ? 'flex' : 'none';
    resultEl.style.display     = name === 'result'  ? 'block': 'none';
  }

  // ── Mensajes de carga rotativos ─────────────────────
  const LOADING_MSGS = [
    'Analizando tu descripción...',
    'Diseñando la composición...',
    'Aplicando colores y estilo...',
    'Renderizando el producto...',
    'Finalizando detalles del diseño...',
  ];
  let loadingInterval;
  function startLoadingMessages() {
    let i = 0;
    loadingMsg.textContent = LOADING_MSGS[0];
    loadingInterval = setInterval(() => {
      i = (i + 1) % LOADING_MSGS.length;
      loadingMsg.textContent = LOADING_MSGS[i];
    }, 1800);
  }
  function stopLoadingMessages() {
    clearInterval(loadingInterval);
  }

  // ── Construir el prompt para la IA ─────────────────
  function buildPrompt(product, colors, text, style, desc) {
    const productName = PRODUCT_NAMES[product] || product;
    return `Eres un diseñador gráfico experto en productos personalizados y en generar código SVG de alta calidad.

Tu tarea: generar un mockup SVG realista y visualmente atractivo de un "${productName}" con el diseño personalizado que describe el cliente.

DATOS DEL DISEÑO:
- Producto: ${productName}
- Colores: ${colors || 'A tu criterio según el estilo'}
- Texto/Nombre: ${text || 'Ninguno'}
- Estilo visual: ${style}
- Descripción del cliente: ${desc}

INSTRUCCIONES ESTRICTAS:
1. Genera ÚNICAMENTE código SVG válido, sin explicaciones, sin markdown, sin texto fuera del SVG.
2. El SVG debe tener viewBox="0 0 500 500" y ser completamente autocontenido.
3. Dibuja el producto de forma reconocible (silueta/forma del ${productName}).
4. Aplica el diseño personalizado SOBRE el producto: colores, texto, patrones, decoraciones.
5. Usa gradientes, sombras y efectos para darle profundidad y realismo.
6. El texto del cliente debe verse legible y bien posicionado sobre el producto.
7. Incluye fondo suave o degradado que complemente el diseño.
8. El resultado debe verse como un mockup profesional de tienda online.

Responde SOLO con el código SVG comenzando con <svg y terminando con </svg>.`;
  }

  // ── Llamar a la API de Anthropic ───────────────────
  async function callAnthropicAPI(prompt) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Error HTTP ${response.status}`);
    }

    const data = await response.json();
    const raw = data.content
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('');

    // Extraer el SVG del texto de respuesta
    const svgMatch = raw.match(/<svg[\s\S]*<\/svg>/i);
    if (!svgMatch) throw new Error('La IA no devolvió un SVG válido. Intentá reformular la descripción.');
    return svgMatch[0];
  }

  // ── Convertir SVG a Data URL para descarga ─────────
  function svgToDataURL(svgString) {
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    return URL.createObjectURL(blob);
  }

  // ── Generación principal ────────────────────────────
  async function generateMockup() {
    const product = document.getElementById('mockupProduct').value;
    const colors  = document.getElementById('mockupColors').value.trim();
    const text    = document.getElementById('mockupText').value.trim();
    const style   = document.getElementById('mockupStyle').value;
    const desc    = document.getElementById('mockupDesc').value.trim();

    // Validaciones
    if (!product) {
      alert('Por favor seleccioná un producto.');
      return;
    }
    if (!desc) {
      alert('Por favor describí el diseño que querés.');
      document.getElementById('mockupDesc').focus();
      return;
    }

    lastPrompt = buildPrompt(product, colors, text, style, desc);

    showPanel('loading');
    startLoadingMessages();

    try {
      const svgCode = await callAnthropicAPI(lastPrompt);
      stopLoadingMessages();

      // Mostrar SVG como imagen inline
      const svgBlob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl  = URL.createObjectURL(svgBlob);
      generatedImg.src = svgUrl;
      generatedImg.onload = () => URL.revokeObjectURL(svgUrl);

      // Guardar SVG para descarga
      generatedImg.dataset.svgCode = svgCode;

      // Info
      resultProduct.textContent = PRODUCT_NAMES[product] || product;
      resultDesc.textContent    = desc.length > 120 ? desc.slice(0, 117) + '...' : desc;

      showPanel('result');
    } catch (err) {
      stopLoadingMessages();
      errorMsg.textContent = err.message || 'Ocurrió un error inesperado.';
      showPanel('error');
      console.error('[Mockup IA]', err);
    }
  }

  // ── Descargar imagen ───────────────────────────────
  function downloadMockup() {
    const svgCode = generatedImg.dataset.svgCode;
    if (!svgCode) return;
    const url = svgToDataURL(svgCode);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mockup-personashop.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ── Compartir por WhatsApp ─────────────────────────
  function shareWhatsApp() {
    const product = document.getElementById('mockupProduct');
    const productName = PRODUCT_NAMES[product.value] || product.value;
    const desc    = document.getElementById('mockupDesc').value.trim();
    const msg = encodeURIComponent(
      `¡Hola PersonaShop! 👋 Quiero pedir un mockup de:\n\n` +
      `📦 Producto: ${productName}\n` +
      `🎨 Diseño: ${desc}\n\n` +
      `¿Podemos coordinar los detalles?`
    );
    window.open(`https://wa.me/595981000000?text=${msg}`, '_blank');
  }

  // ── Limpiar formulario ─────────────────────────────
  function clearForm() {
    document.getElementById('mockupProduct').value = '';
    document.getElementById('mockupColors').value  = '';
    document.getElementById('mockupText').value    = '';
    document.getElementById('mockupStyle').value   = 'minimalista';
    document.getElementById('mockupDesc').value    = '';
    showPanel('empty');
  }

  // ── Event listeners ────────────────────────────────
  generateBtn.addEventListener('click',   generateMockup);
  clearBtn.addEventListener('click',      clearForm);
  retryBtn.addEventListener('click',      generateMockup);
  regenerateBtn.addEventListener('click', generateMockup);
  downloadBtn.addEventListener('click',   downloadMockup);
  shareBtn.addEventListener('click',      shareWhatsApp);

})();