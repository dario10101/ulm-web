/**
 * Logica pura de la practica de ingles (sin Vue): casillas del vocabulario,
 * comparacion de la respuesta y textos de la UI en español o ingles segun el
 * nivel (ENGLISH-TEACHER-PLAN.md, seccion 4: instrucciones en español en A1-A2).
 */

/** Una casilla por letra; los espacios y guiones van fijos (no se escriben). */
export interface LetterSlot {
  fixed: boolean
  char: string
}

export function letterSlots(word: string): LetterSlot[] {
  return [...word].map((char) => ({ fixed: char === ' ' || char === '-', char }))
}

function normalize(value: string): string {
  return value.trim().toLowerCase()
}

export type AnswerResult = 'correct' | 'synonym' | 'wrong'

/**
 * Compara lo escrito con la palabra y sus respuestas aceptadas (ya filtradas
 * por el backend al mismo largo, D30). Un sinonimo cuenta como acierto: la UI
 * muestra cual era la palabra objetivo.
 */
export function checkAnswer(typed: string, lemma: string, accepted: string[]): AnswerResult {
  const value = normalize(typed)
  if (value === normalize(lemma)) return 'correct'
  if (accepted.some((answer) => normalize(answer) === value)) return 'synonym'
  return 'wrong'
}

// --- Textos de la UI ---

export type InstructionsLang = 'es' | 'en'

const TEXTS = {
  en: {
    stepVocabulary: 'Vocabulary',
    stepListening: 'Listening',
    stepWriting: 'Writing',
    stepSpeaking: 'Speaking',
    vocabularyInstruction: 'Write the English word for this picture.',
    verbHint: 'Use the base form of the verb (e.g. "run", not "running").',
    correct: 'Correct!',
    synonym: 'Correct! The word we were looking for is',
    wrong: 'Not quite. Try again.',
    showWord: 'Show word',
    showHint: 'Show hint',
    hint: 'Hint',
    continue: 'Continue',
    listeningInstruction: 'Listen to the sentence. You can play it again.',
    play: 'Play',
    playAgain: 'Play again',
    showText: 'Show text',
    noSpeech: 'Your browser cannot play the audio. Read the text instead.',
    dictationInstruction: 'Write exactly the sentence you heard. You can play it again.',
    check: 'Check',
    checking: 'Checking...',
    dictationMatch: 'Words written correctly',
    dictationExpected: 'The sentence was',
    feedbackDictation: 'Dictation',
    writingInstruction: 'Answer in English.',
    characters: 'characters',
    minimum: 'minimum',
    speakingReadInstruction: 'Press the microphone and read the text aloud.',
    speakingFreeInstruction: 'Keep the conversation going and answer the question out loud:',
    record: 'Record',
    stop: 'Stop',
    recordAgain: 'Record again',
    transcribing: 'Transcribing...',
    match: 'Words read correctly',
    youSaid: 'What we heard',
    secondsLeft: 'seconds left',
    micDenied: 'Microphone access was denied. Allow it in your browser to practice speaking.',
    micUnsupported: 'Your browser cannot record audio.',
    skipSpeaking: 'Skip speaking',
    transcriptionNote:
      'The transcription may "fix" mispronounced words: it shows words, not sounds.',
    closingTitle: 'Practice complete',
    masteredLabel: 'I know this word (do not show it again)',
    masteredRepeat:
      'You already know this word: it came back because you mastered every word of your level.',
    finish: 'Finish for today',
    newPractice: 'New practice',
    feedback: 'Get feedback',
    feedbackLoading: 'Reviewing your practice...',
    feedbackTitle: 'Feedback',
    feedbackWriting: 'Writing',
    feedbackReading: 'Reading aloud',
    feedbackSpeaking: 'Speaking',
    feedbackTips: 'Tips',
    feedbackNoMistakes: 'No mistakes found.',
    answeredQuestion: 'You answered the question.',
    missedQuestion: 'You did not answer the question.',
    saving: 'Saving...',
    suggestUp: 'Your level seems easy for you. Try',
    suggestDown: 'Your level seems hard right now. Try',
    suggestCompleted: 'You mastered every word of your level. Try',
    changeLevel: 'Change level',
    notNow: 'Not now',
    guideShow: 'Why & how',
    guideHide: 'Hide',
    partOf: 'Part {n} of {total}',
  },
  es: {
    stepVocabulary: 'Vocabulario',
    stepListening: 'Escucha',
    stepWriting: 'Escritura',
    stepSpeaking: 'Habla',
    vocabularyInstruction: 'Escribe en inglés la palabra de esta imagen.',
    verbHint: 'Usa el verbo en forma base (ej. "run", no "running").',
    correct: '¡Correcto!',
    synonym: '¡Correcto! La palabra que buscábamos es',
    wrong: 'Casi. Inténtalo de nuevo.',
    showWord: 'Ver la palabra',
    showHint: 'Ver pista',
    hint: 'Pista',
    continue: 'Continuar',
    listeningInstruction: 'Escucha la frase. Puedes repetirla.',
    play: 'Escuchar',
    playAgain: 'Escuchar de nuevo',
    showText: 'Ver el texto',
    noSpeech: 'Tu navegador no puede reproducir el audio. Lee el texto.',
    dictationInstruction: 'Escribe exactamente la frase que escuchaste. Puedes repetirla.',
    check: 'Revisar',
    checking: 'Revisando...',
    dictationMatch: 'Palabras escritas bien',
    dictationExpected: 'La frase era',
    feedbackDictation: 'Dictado',
    writingInstruction: 'Responde en inglés.',
    characters: 'caracteres',
    minimum: 'mínimo',
    speakingReadInstruction: 'Presiona el micrófono y lee el texto en voz alta.',
    speakingFreeInstruction: 'Continúa la conversación y responde en voz alta la pregunta:',
    record: 'Grabar',
    stop: 'Detener',
    recordAgain: 'Grabar de nuevo',
    transcribing: 'Transcribiendo...',
    match: 'Palabras leídas bien',
    youSaid: 'Lo que escuchamos',
    secondsLeft: 'segundos restantes',
    micDenied:
      'Se negó el acceso al micrófono. Permítelo en el navegador para practicar el speaking.',
    micUnsupported: 'Tu navegador no puede grabar audio.',
    skipSpeaking: 'Saltar el speaking',
    transcriptionNote:
      'La transcripción puede "corregir" palabras mal pronunciadas: muestra palabras, no sonidos.',
    closingTitle: 'Práctica completada',
    masteredLabel: 'Ya conozco esta palabra (no mostrarla más)',
    masteredRepeat: 'Ya conoces esta palabra: volvió porque dominaste todas las de tu nivel.',
    finish: 'Terminar por hoy',
    newPractice: 'Nueva práctica',
    feedback: 'Pedir retroalimentación',
    feedbackLoading: 'Revisando tu práctica...',
    feedbackTitle: 'Retroalimentación',
    feedbackWriting: 'Escritura',
    feedbackReading: 'Lectura en voz alta',
    feedbackSpeaking: 'Habla',
    feedbackTips: 'Consejos',
    feedbackNoMistakes: 'Sin errores.',
    answeredQuestion: 'Respondiste la pregunta.',
    missedQuestion: 'No respondiste la pregunta.',
    saving: 'Guardando...',
    suggestUp: 'Tu nivel parece fácil para ti. Prueba',
    suggestDown: 'Tu nivel parece difícil por ahora. Prueba',
    suggestCompleted: 'Dominaste todas las palabras de tu nivel. Prueba',
    changeLevel: 'Cambiar de nivel',
    notNow: 'Ahora no',
    guideShow: 'Para qué y cómo',
    guideHide: 'Ocultar',
    partOf: 'Parte {n} de {total}',
  },
} as const

export type PracticeTexts = { [K in keyof (typeof TEXTS)['en']]: string }

export function practiceTexts(lang: InstructionsLang): PracticeTexts {
  return TEXTS[lang]
}

// --- Guia de cada paso (que se entrena, como se hace) ---

/** Cada pantalla de la practica; writing y speaking tienen dos fases. */
export type GuidePhase =
  'vocabulary' | 'listening' | 'dictation' | 'writing' | 'speakingRead' | 'speakingFree'

export interface StepGuide {
  /** Habilidad del paso (la misma etiqueta de la barra de pasos). */
  skill: string
  /** Fase dentro del paso, si tiene varias (ej. "Parte 1 de 2 · Dictado"). */
  part?: string
  /** Que hacer ahora, en una linea (siempre visible). */
  action: string
  /** Que se entrena y por que sirve. */
  goal: string
  /** Como funciona: reglas concretas, con los valores del nivel. */
  how: string[]
}

interface GuideConfig {
  writing_min_chars: number
  free_speaking_seconds: number
}

/** Tope de la lectura en voz alta, en minutos (READING_MAX_SECONDS = 120 del backend). */
const READING_MAX_MINUTES = 2

/**
 * Guia de cada fase en el idioma de las instrucciones. Solo afirma lo que la
 * practica realmente hace: ver la palabra o el texto se registra y alimenta
 * la sugerencia de nivel (english_level_suggestion.py); el dictado, la
 * respuesta escrita y el speaking se revisan en el feedback del cierre.
 */
export function stepGuide(
  phase: GuidePhase,
  lang: InstructionsLang,
  config: GuideConfig,
): StepGuide {
  const t = TEXTS[lang]
  const part = (n: number, name: string) =>
    `${t.partOf.replace('{n}', String(n)).replace('{total}', '2')} · ${name}`
  const min = config.writing_min_chars
  const secs = config.free_speaking_seconds
  const es = lang === 'es'

  switch (phase) {
    case 'vocabulary':
      return {
        skill: t.stepVocabulary,
        action: t.vocabularyInstruction,
        goal: es
          ? 'Recordar la palabra a partir de una imagen, sin verla escrita. Sacarla de la memoria la fija mucho mejor que volver a leerla.'
          : 'Recall the word from a picture, without seeing it written. Pulling it from memory fixes it far better than re-reading it.',
        how: es
          ? [
              'Escribe una letra por casilla: se revisa sola al llenarlas todas.',
              'Un sinónimo del mismo largo también cuenta como correcto.',
              '¿Atascado? Primero la pista, después "Ver la palabra". Intenta sin ellas: cuántas veces ves la palabra se usa para sugerirte el nivel.',
            ]
          : [
              'Type one letter per box: it checks itself once every box is filled.',
              'A synonym of the same length also counts as correct.',
              'Stuck? Try the hint first, then "Show word". Try without them: how often you reveal the word is used to suggest your level.',
            ],
      }
    case 'listening':
      return {
        skill: t.stepListening,
        action: t.listeningInstruction,
        goal: es
          ? 'Entrenar el oído con la palabra dentro de una frase real, leída a la velocidad de tu nivel.'
          : 'Train your ear with the word inside a real sentence, read at the speed of your level.',
        how: es
          ? [
              'Escúchala las veces que necesites.',
              'Intenta entenderla de oído antes de ver el texto: verlo queda registrado y se usa para sugerirte el nivel.',
              'En el siguiente paso escribirás esta misma frase (dictado).',
            ]
          : [
              'Play it as many times as you need.',
              'Try to understand it by ear before showing the text: showing it is recorded and used to suggest your level.',
              'In the next step you will write this same sentence (dictation).',
            ],
      }
    case 'dictation':
      return {
        skill: t.stepWriting,
        part: part(1, t.feedbackDictation),
        action: t.dictationInstruction,
        goal: es
          ? 'Pasar lo que oyes a palabras escritas: une el sonido con la ortografía.'
          : 'Turn what you hear into written words: it links sound and spelling.',
        how: es
          ? [
              '"Revisar" la compara palabra por palabra y te muestra la frase original.',
              'Bien o mal, sigues adelante: el resultado entra en la retroalimentación final.',
            ]
          : [
              '"Check" compares it word by word and shows you the original sentence.',
              'Right or wrong, you move on: the result goes into the final feedback.',
            ],
      }
    case 'writing':
      return {
        skill: t.stepWriting,
        part: part(2, es ? 'Tu respuesta' : 'Your answer'),
        action: t.writingInstruction,
        goal: es
          ? 'Producir inglés propio: responder con tus palabras, no solo reconocerlas.'
          : 'Produce your own English: answer in your own words, not just recognize them.',
        how: es
          ? [
              `Escribe al menos ${min} caracteres. Si puedes, usa la palabra de hoy.`,
              'Frases cortas y simples mejor que traducir palabra por palabra.',
              'Aquí no hay corrección: los errores se revisan en la retroalimentación del final.',
            ]
          : [
              `Write at least ${min} characters. Use today's word if you can.`,
              'Short, simple sentences beat translating word by word.',
              'No corrections here: mistakes are reviewed in the feedback at the end.',
            ],
      }
    case 'speakingRead':
      return {
        skill: t.stepSpeaking,
        part: part(1, es ? 'Lectura en voz alta' : 'Read aloud'),
        action: t.speakingReadInstruction,
        goal: es
          ? 'Practicar pronunciación y fluidez leyendo un texto corto con la palabra.'
          : 'Practice pronunciation and fluency by reading a short text with the word.',
        how: es
          ? [
              `Graba, lee con calma y detén la grabación (máximo ${READING_MAX_MINUTES} minutos).`,
              'Verás qué palabras se entendieron; puedes grabar de nuevo.',
              'Cada grabación se transcribe con IA (gasta tokens).',
            ]
          : [
              `Record, read calmly and stop the recording (${READING_MAX_MINUTES} minutes max).`,
              'You will see which words were understood; you can record again.',
              'Each recording is transcribed with AI (uses tokens).',
            ],
      }
    case 'speakingFree':
      return {
        skill: t.stepSpeaking,
        part: part(2, es ? 'Habla libre' : 'Free speaking'),
        action: t.speakingFreeInstruction,
        goal: es
          ? 'Hablar sin guion: responder como en una conversación real.'
          : 'Speak without a script: answer as in a real conversation.',
        how: es
          ? [
              `Tienes hasta ${secs} segundos.`,
              'Equivocarse está bien: la retroalimentación revisa lo que dijiste y si respondiste la pregunta.',
              'Cada grabación se transcribe con IA (gasta tokens).',
            ]
          : [
              `You have up to ${secs} seconds.`,
              'Mistakes are fine: the feedback reviews what you said and whether you answered the question.',
              'Each recording is transcribed with AI (uses tokens).',
            ],
      }
  }
}
