// Las palabras que la página web y la guía en PDF NO pueden decir.
// Una sola lista para las dos: `revisar-textos.mjs` y `hacer-guia-lote.mjs` la
// importan de aquí, así no se separan.

// El nombre del bróker va codificado: escribirlo aquí para vigilar que no se
// escriba sería justo lo que se vigila. Es la misma expresión que usan las
// pruebas de las apps.
export const BROKER = new RegExp(Buffer.from('YXZhXHMqdHJhZGV8YXZhLXJlYWw=', 'base64').toString('utf8'), 'i')

export const PROHIBIDAS = [
  [/señal/i, 'la palabra «señal/señales»'],
  [BROKER, 'el nombre del bróker del desarrollador'],
  [/\b(qwen|alibaba|openrouter|openai|chatgpt|gpt-?\d|anthropic|claude|gemini|deepseek)\b|\bllama[- ]?\d/i, 'el nombre de una empresa o modelo de IA'],
  [/gan[oóa]\s+(las\s+)?competencias?/i, '«ganó competencias» o parecido'],
  [/\b(gana|ganar|ganarás|ganes)\s+dinero\b/i, 'una promesa de ganar dinero'],
  [/rentabilidad/i, '«rentabilidad»'],
  [/m[aá]s rentable/i, '«más rentable»'],
  [/libertad financiera/i, '«libertad financiera»'],
  [/sin riesgo/i, '«sin riesgo»'],
  [/(es|son|100\s*%)\s+segur[oa]s?\b/i, '«seguro» como promesa'],
  [/cop(ia|iar)\s+(las\s+)?operaciones/i, '«copia operaciones»'],
  [/alertas?\s+de\s+(compra|venta)/i, '«alertas de compra o venta»'],
  [/%\s*de\s+acierto/i, 'un porcentaje de acierto como ventaja'],
  [/ia avanzada/i, '«IA avanzada»'],
]

