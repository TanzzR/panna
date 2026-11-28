import './App.css'
import { useEffect, useRef, useState } from 'react'

const LANGUAGE_STORAGE_KEY = 'panna-language'
const EXPLANATION_LANGUAGE_STORAGE_KEY = 'panna-explanation-language'

const translations = {
  en: {
    welcomeTitle: 'Welcome to Panna / पन्ना में आपका स्वागत है',
    welcomeDescription: 'Choose your language / अपनी भाषा चुनें',
    tagline: 'Legal documents, made human.',
    eyebrow: 'UNDERSTAND BEFORE YOU SIGN',
    heading: 'Legal language is complicated.',
    headingEmphasis: "Understanding it shouldn't be.",
    description:
      'Upload a legal document. Panna helps you understand the clauses, obligations, deadlines and risks in simple language.',
    uploadHeading: 'Bring your document',
    uploadInstructions: 'Upload a PDF or DOCX file to get started.',
    chooseDocument: 'Choose a document',
    chooseAnotherDocument: 'Choose another document',
    chooseFileLabel: 'Choose a PDF or DOCX document',
    selectedFile: 'Selected document',
    removeFile: 'Remove {name}',
    remove: 'Remove',
    invalidFile: 'Please choose a PDF or DOCX document.',
    fileTooLarge: 'This file is over 10 MB. Please choose a smaller document.',
    fileHelp: 'Select one PDF or DOCX file no larger than 10 MB.',
    fileFormats: 'PDF or DOCX · Your document stays yours',
    analyzeDocument: 'Analyze clauses',
    analyzingDocument: 'Analyzing clauses…',
    extractionComplete: 'Text extraction complete.',
    extractionResults: 'Extracted document text',
    analysisComplete: 'Clause analysis complete.',
    analysisResults: 'Rule-based clause findings',
    findingsHeading: 'Findings',
    counterQuestionsHeading: 'Questions to consider',
    noFindings: 'No rule-based findings were detected in the extracted text.',
    findingsUnavailable: 'Finding details are unavailable or malformed.',
    someFindingsUnavailable: 'Some malformed finding data could not be displayed.',
    counterQuestionsUnavailable:
      'Counter-questions are unavailable or malformed.',
    questionHeading: 'Ask about this agreement',
    questionDescription:
      'Ask a question about the uploaded document. Review or edit the transcription before submitting.',
    questionLabel: 'Your question',
    questionPlaceholder: 'For example: When is the security deposit returned?',
    voiceInput: 'Ask by voice',
    stopListening: 'Stop listening',
    voiceDisclosure:
      'Browser speech recognition may process audio through your browser provider.',
    voiceIdle: 'Ready. You can speak or type your question.',
    voiceListening: 'Listening… Speak your question.',
    voiceProcessing: 'Searching the uploaded agreement…',
    voiceUnsupported:
      'Voice input is not supported in this browser. Type your question instead.',
    voicePermissionDenied:
      'Microphone permission was denied. Allow access or type your question.',
    voiceMicrophoneUnavailable:
      'No microphone is available. Connect a microphone or type your question.',
    voiceNetworkError:
      'Speech recognition is unavailable due to a network or service issue. You can type your question.',
    voiceNoSpeech:
      'No speech was detected. Try again or type your question.',
    voiceLanguageUnsupported:
      'Speech recognition does not support this language here. Type your question instead.',
    voiceServiceError:
      'The speech recognition service is unavailable. Try again or type your question.',
    voiceError:
      'Speech recognition failed. Try again or type your question.',
    questionRequired: 'Speak or type a question before submitting.',
    questionError: 'The question could not be processed. Please try again.',
    submitQuestion: 'Submit question',
    answerHeading: 'Evidence from the agreement',
    noEvidenceFound:
      'No sufficiently relevant evidence was found in the uploaded agreement for this question.',
    amountUnspecified:
      'The matched payment finding reports that the amount or calculation basis is not specified.',
    replayAnswer: 'Read answer aloud',
    stopAnswer: 'Stop speaking',
    speechUnavailable:
      'Spoken playback is unavailable in this browser. The answer remains visible.',
    speechError:
      'The answer could not be read aloud. You can still read it here.',
    analysisDisclaimer:
      'These automated indicators are not legal advice and may not identify every relevant clause.',
    explanationLanguageLabel: 'Explanation language',
    explanationLanguageHelp:
      'Choose the language for finding explanations and counter-questions.',
    explanationEnglish: 'English',
    explanationHindi: 'Hindi',
    explanationLabel: 'Explanation',
    sourceTextLabel: 'Matched source text',
    sourceLocatorLabel: 'Source location',
    matchStatusLabel: 'Match status',
    completenessLabel: 'Completeness',
    explicitMatch: 'Explicit',
    uncertainMatch: 'Uncertain',
    complete: 'Complete',
    incomplete: 'Incomplete',
    categories: {
      payment_obligation: 'Payment obligation',
      deadline: 'Deadline',
      penalty: 'Penalty',
      termination_renewal: 'Termination / renewal',
      collateral_security: 'Collateral / security',
    },
    pdfPage: 'PDF page {page}',
    docxParagraph: 'DOCX paragraph block {block}',
    docxTable: 'DOCX table block {block}, row {row}, cell {cell}',
    page: 'Page',
    emptyPage: 'No selectable text found on this page.',
    connectionError:
      'Could not connect to Panna. Check that the backend is running and try again.',
    malformedDocument:
      'The document is empty or malformed. Please choose a readable PDF or DOCX.',
    uploadTooLarge: 'The upload is too large. Please choose a smaller document.',
    unsupportedFormat:
      'The file format is unsupported or does not match its contents. Choose a valid PDF or DOCX.',
    noExtractableText:
      'No selectable text could be extracted. Scanned PDFs are not supported yet.',
    serverError:
      'Panna could not process the document due to a server error. Please try again.',
    extractionFailed: 'Document extraction failed. Please try again.',
    disclaimer:
      'Panna explains legal documents for understanding. It does not provide legal advice.',
    languageLabel: 'Language / भाषा',
    byte: 'bytes',
  },
  hi: {
    welcomeTitle: 'Welcome to Panna / पन्ना में आपका स्वागत है',
    welcomeDescription: 'Choose your language / अपनी भाषा चुनें',
    tagline: 'कानूनी दस्तावेज़, आसान भाषा में।',
    eyebrow: 'हस्ताक्षर करने से पहले समझें',
    heading: 'कानूनी भाषा जटिल है।',
    headingEmphasis: 'इसे समझना मुश्किल नहीं होना चाहिए।',
    description:
      'कानूनी दस्तावेज़ अपलोड करें। पन्ना आपको उसकी धाराएँ, ज़िम्मेदारियाँ, समय-सीमाएँ और जोखिम आसान भाषा में समझने में मदद करता है।',
    uploadHeading: 'अपना दस्तावेज़ यहाँ दें',
    uploadInstructions: 'शुरू करने के लिए PDF या DOCX फ़ाइल अपलोड करें।',
    chooseDocument: 'दस्तावेज़ चुनें',
    chooseAnotherDocument: 'दूसरा दस्तावेज़ चुनें',
    chooseFileLabel: 'PDF या DOCX दस्तावेज़ चुनें',
    selectedFile: 'चुना गया दस्तावेज़',
    removeFile: '{name} हटाएँ',
    remove: 'हटाएँ',
    invalidFile: 'कृपया PDF या DOCX दस्तावेज़ चुनें।',
    fileTooLarge: 'यह फ़ाइल 10 MB से बड़ी है। कृपया छोटी फ़ाइल चुनें।',
    fileHelp: '10 MB से छोटी एक PDF या DOCX फ़ाइल चुनें।',
    fileFormats: 'PDF या DOCX · आपका दस्तावेज़ आपके पास ही रहता है',
    analyzeDocument: 'धाराओं के संकेत देखें',
    analyzingDocument: 'धाराओं के संकेत देखे जा रहे हैं…',
    extractionComplete: 'दस्तावेज़ से पाठ निकालना पूरा हुआ।',
    extractionResults: 'दस्तावेज़ से निकाला गया पाठ',
    analysisComplete: 'धारा विश्लेषण पूरा हुआ।',
    analysisResults: 'नियम-आधारित धारा संकेत',
    findingsHeading: 'मिले हुए संकेत',
    counterQuestionsHeading: 'विचार के लिए प्रश्न',
    noFindings: 'निकाले गए पाठ में कोई नियम-आधारित संकेत नहीं मिला।',
    findingsUnavailable: 'धारा संकेत उपलब्ध नहीं हैं या उनका प्रारूप सही नहीं है।',
    someFindingsUnavailable: 'कुछ गलत प्रारूप वाले संकेत नहीं दिखाए जा सके।',
    counterQuestionsUnavailable: 'प्रश्न उपलब्ध नहीं हैं या उनका प्रारूप सही नहीं है।',
    questionHeading: 'इस समझौते के बारे में पूछें',
    questionDescription:
      'अपलोड किए गए दस्तावेज़ के बारे में सवाल पूछें। भेजने से पहले लिखे गए पाठ को जाँचें या बदलें।',
    questionLabel: 'आपका सवाल',
    questionPlaceholder: 'उदाहरण: सुरक्षा जमा राशि कब लौटाई जाएगी?',
    voiceInput: 'बोलकर पूछें',
    stopListening: 'सुनना बंद करें',
    voiceDisclosure:
      'ब्राउज़र की वाक् पहचान सुविधा ऑडियो को अपने सेवा प्रदाता के माध्यम से संसाधित कर सकती है।',
    voiceIdle: 'तैयार है। आप सवाल बोल सकते हैं या लिख सकते हैं।',
    voiceListening: 'सुन रहा है… अपना सवाल बोलें।',
    voiceProcessing: 'अपलोड किए गए समझौते में साक्ष्य खोजे जा रहे हैं…',
    voiceUnsupported:
      'इस ब्राउज़र में आवाज़ से सवाल पूछना समर्थित नहीं है। कृपया सवाल लिखें।',
    voicePermissionDenied:
      'माइक्रोफ़ोन की अनुमति नहीं मिली। अनुमति दें या सवाल लिखें।',
    voiceMicrophoneUnavailable:
      'माइक्रोफ़ोन उपलब्ध नहीं है। माइक्रोफ़ोन जोड़ें या सवाल लिखें।',
    voiceNetworkError:
      'नेटवर्क या सेवा की समस्या के कारण वाक् पहचान उपलब्ध नहीं है। आप सवाल लिख सकते हैं।',
    voiceNoSpeech: 'कोई आवाज़ नहीं मिली। फिर कोशिश करें या सवाल लिखें।',
    voiceLanguageUnsupported:
      'यहाँ वाक् पहचान इस भाषा का समर्थन नहीं करती। कृपया सवाल लिखें।',
    voiceServiceError:
      'वाक् पहचान सेवा उपलब्ध नहीं है। फिर कोशिश करें या सवाल लिखें।',
    voiceError: 'वाक् पहचान विफल हुई। फिर कोशिश करें या सवाल लिखें।',
    questionRequired: 'भेजने से पहले सवाल बोलें या लिखें।',
    questionError: 'सवाल पर काम नहीं हो सका। कृपया फिर कोशिश करें।',
    submitQuestion: 'सवाल भेजें',
    answerHeading: 'समझौते से मिला साक्ष्य',
    noEvidenceFound:
      'इस सवाल के लिए अपलोड किए गए समझौते में पर्याप्त रूप से प्रासंगिक साक्ष्य नहीं मिला।',
    amountUnspecified:
      'मिलान किए गए भुगतान संकेत के अनुसार राशि या गणना का आधार निर्दिष्ट नहीं है।',
    replayAnswer: 'उत्तर सुनें',
    stopAnswer: 'बोलना बंद करें',
    speechUnavailable:
      'इस ब्राउज़र में आवाज़ में सुनना उपलब्ध नहीं है। उत्तर यहाँ पढ़ा जा सकता है।',
    speechError: 'उत्तर आवाज़ में नहीं पढ़ा जा सका। आप इसे यहाँ पढ़ सकते हैं।',
    analysisDisclaimer:
      'ये स्वचालित संकेत कानूनी सलाह नहीं हैं और हर प्रासंगिक धारा की पहचान नहीं कर सकते।',
    explanationLanguageLabel: 'विवरण की भाषा',
    explanationLanguageHelp:
      'धारा संकेतों के विवरण और प्रश्नों की भाषा चुनें।',
    explanationEnglish: 'अंग्रेज़ी',
    explanationHindi: 'हिन्दी',
    explanationLabel: 'विवरण',
    sourceTextLabel: 'मिलान किया गया मूल पाठ',
    sourceLocatorLabel: 'स्रोत स्थान',
    matchStatusLabel: 'मिलान स्थिति',
    completenessLabel: 'पूर्णता',
    explicitMatch: 'स्पष्ट',
    uncertainMatch: 'अनिश्चित',
    complete: 'पूर्ण',
    incomplete: 'अपूर्ण',
    categories: {
      payment_obligation: 'भुगतान दायित्व',
      deadline: 'समय-सीमा',
      penalty: 'दंड',
      termination_renewal: 'समाप्ति / नवीनीकरण',
      collateral_security: 'संपार्श्विक / सुरक्षा',
    },
    pdfPage: 'PDF पृष्ठ {page}',
    docxParagraph: 'DOCX अनुच्छेद ब्लॉक {block}',
    docxTable: 'DOCX तालिका ब्लॉक {block}, पंक्ति {row}, सेल {cell}',
    page: 'पृष्ठ',
    emptyPage: 'इस पृष्ठ पर चयन योग्य पाठ नहीं मिला।',
    connectionError:
      'पन्ना से संपर्क नहीं हो पाया। जाँचें कि बैकएंड चल रहा है और फिर कोशिश करें।',
    malformedDocument:
      'दस्तावेज़ खाली या खराब है। कृपया पढ़ने योग्य PDF या DOCX चुनें।',
    uploadTooLarge: 'अपलोड बहुत बड़ा है। कृपया छोटी फ़ाइल चुनें।',
    unsupportedFormat:
      'फ़ाइल का फ़ॉर्मैट समर्थित नहीं है या उसकी सामग्री से मेल नहीं खाता। मान्य PDF या DOCX चुनें।',
    noExtractableText:
      'चयन योग्य पाठ नहीं मिला। स्कैन की गई PDF का पाठ निकालना अभी समर्थित नहीं है।',
    serverError:
      'सर्वर की समस्या के कारण पन्ना दस्तावेज़ संसाधित नहीं कर पाया। कृपया फिर कोशिश करें।',
    extractionFailed: 'दस्तावेज़ से पाठ नहीं निकाला जा सका। कृपया फिर कोशिश करें।',
    disclaimer:
      'पन्ना कानूनी दस्तावेज़ों को समझने में मदद करता है। यह कानूनी सलाह नहीं देता।',
    languageLabel: 'भाषा / Language',
    byte: 'बाइट',
  },
}

const extractionErrorKeyByStatus = {
  400: 'malformedDocument',
  413: 'uploadTooLarge',
  415: 'unsupportedFormat',
  422: 'noExtractableText',
  500: 'serverError',
}

const findingCategories = [
  'payment_obligation',
  'deadline',
  'penalty',
  'termination_renewal',
  'collateral_security',
]

function isValidSourceLocator(source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return false
  }

  if (source.kind === 'pdf') {
    return Number.isInteger(source.page) && source.page > 0
  }

  if (
    source.kind !== 'docx' ||
    !Number.isInteger(source.block_index) ||
    source.block_index < 0
  ) {
    return false
  }

  if (source.block_type === 'paragraph') {
    return true
  }

  return (
    source.block_type === 'table' &&
    Number.isInteger(source.row_index) &&
    source.row_index >= 0 &&
    Number.isInteger(source.cell_index) &&
    source.cell_index >= 0
  )
}

function isValidFinding(finding) {
  return (
    finding &&
    typeof finding === 'object' &&
    !Array.isArray(finding) &&
    findingCategories.includes(finding.category) &&
    typeof finding.source_text === 'string' &&
    finding.source_text.trim().length > 0 &&
    isValidSourceLocator(finding.source) &&
    typeof finding.explanation === 'string' &&
    finding.explanation.trim().length > 0 &&
    (finding.match_status === 'explicit' ||
      finding.match_status === 'uncertain') &&
    (finding.completeness === 'complete' ||
      finding.completeness === 'incomplete') &&
    Array.isArray(finding.missing_information) &&
    finding.missing_information.every((item) => typeof item === 'string')
  )
}

const questionAliases = new Map([
  ['किराया', 'rent'],
  ['kiraya', 'rent'],
  ['kiraaya', 'rent'],
  ['rents', 'rent'],
  ['rental', 'rent'],
  ['renting', 'rent'],
  ['कितना', 'amount'],
  ['कितनी', 'amount'],
  ['kitna', 'amount'],
  ['kitni', 'amount'],
  ['राशि', 'amount'],
  ['rashi', 'amount'],
  ['कब', 'commencement'],
  ['kab', 'commencement'],
  ['शुरू', 'start'],
  ['shuru', 'start'],
  ['तारीख', 'commencement'],
  ['tareekh', 'commencement'],
  ['मासिक', 'monthly'],
  ['maasik', 'monthly'],
  ['हर', 'every'],
  ['महीने', 'month'],
  ['महिने', 'month'],
  ['mahine', 'month'],
  ['mahina', 'month'],
])

const questionStopWords = new Set([
  'a',
  'about',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'can',
  'could',
  'did',
  'do',
  'does',
  'for',
  'from',
  'how',
  'i',
  'in',
  'is',
  'it',
  'me',
  'my',
  'of',
  'on',
  'or',
  'please',
  'tell',
  'the',
  'this',
  'to',
  'what',
  'when',
  'where',
  'which',
  'who',
  'why',
  'will',
  'with',
  'would',
  'you',
  'your',
  'क्या',
  'कहाँ',
  'कौन',
  'कैसे',
  'का',
  'की',
  'के',
  'को',
  'में',
  'से',
  'और',
  'है',
  'हैं',
  'था',
  'थे',
  'मेरा',
  'मेरी',
  'मेरे',
  'मुझे',
  'बताइए',
  'बताएं',
  'समझाएं',
])

const paymentTimingTerms = new Set([
  'annual',
  'annually',
  'daily',
  'monthly',
  'quarterly',
  'weekly',
])

const paymentActionTerms = new Set([
  'pay',
  'paid',
  'payment',
  'payable',
  'pays',
  'remit',
  'remitted',
  'remits',
])

const missingAmountValues = new Set([
  'amount or calculation basis',
  'राशि या गणना का आधार',
])

function getCanonicalTokens(text) {
  const tokens = text
    .normalize('NFKC')
    .toLocaleLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu)

  return (tokens || []).map((token) => questionAliases.get(token) || token)
}

function getQuestionTerms(text) {
  return getCanonicalTokens(text).filter(
    (term) => !questionStopWords.has(term),
  )
}

function containsSequence(tokens, sequence) {
  return tokens.some((_, index) =>
    sequence.every((token, offset) => tokens[index + offset] === token),
  )
}

function getQuestionIntent(question) {
  const tokens = getCanonicalTokens(question)
  const tokenSet = new Set(tokens)
  if (!tokenSet.has('rent')) {
    return 'unsupported'
  }

  if (
    [
      'commencement',
      'start',
      'starting',
      'commence',
      'begin',
      'effective',
    ].some((term) => tokenSet.has(term))
  ) {
    return 'commencement'
  }

  const asksForAmount =
    tokenSet.has('amount') ||
    containsSequence(tokens, ['how', 'much']) ||
    /^(?:what|which)\s+(?:is|are)\s+(?:the\s+)?(?:(?:monthly|weekly|annual|annually)\s+)?rent\b/.test(
      tokens.join(' '),
    ) ||
    containsSequence(tokens, ['rent', 'amount']) ||
    containsSequence(tokens, ['amount', 'of', 'rent'])
  const hasExplicitFrequencyCue =
    tokenSet.has('frequency') ||
    tokenSet.has('often') ||
    containsSequence(tokens, ['every', 'month']) ||
    containsSequence(tokens, ['each', 'month'])
  if (
    hasExplicitFrequencyCue &&
    !tokenSet.has('amount') &&
    !containsSequence(tokens, ['how', 'much'])
  ) {
    return 'frequency'
  }

  if (
    tokenSet.has('date') ||
    tokenSet.has('due')
  ) {
    return 'ambiguous'
  }

  if (asksForAmount) {
    return 'amount'
  }

  if (
    tokens.some((term) => paymentTimingTerms.has(term)) &&
    (tokens.some((term) => paymentActionTerms.has(term)) ||
      tokenSet.has('is') ||
      tokenSet.has('are'))
  ) {
    return 'frequency'
  }

  if (tokens.some((term) => paymentTimingTerms.has(term))) {
    return 'ambiguous'
  }

  if (
    tokenSet.has('who') ||
    tokenSet.has('tenant') ||
    tokenSet.has('landlord') ||
    tokenSet.has('owner') ||
    tokenSet.has('property') ||
    tokenSet.has('relationship') ||
    containsSequence(tokens, ['rent', 'out']) ||
    containsSequence(tokens, ['let', 'out'])
  ) {
    return 'rental_relationship'
  }

  return 'ambiguous'
}

function getSourceUnits(extraction) {
  if (extraction?.file_type === 'pdf' && Array.isArray(extraction.pages)) {
    return extraction.pages.flatMap((page) =>
      page &&
      Number.isInteger(page.page) &&
      page.page > 0 &&
      typeof page.text === 'string'
        ? [{ text: page.text, source: { kind: 'pdf', page: page.page } }]
        : [],
    )
  }

  if (extraction?.file_type !== 'docx' || !Array.isArray(extraction.content)) {
    return []
  }

  return extraction.content.flatMap((block, blockIndex) => {
    if (!block || typeof block !== 'object' || Array.isArray(block)) {
      return []
    }

    if (block.type === 'paragraph' && typeof block.text === 'string') {
      return [
        {
          text: block.text,
          source: {
            kind: 'docx',
            block_index: blockIndex,
            block_type: 'paragraph',
          },
        },
      ]
    }

    if (block.type !== 'table' || !Array.isArray(block.rows)) {
      return []
    }

    return block.rows.flatMap((row, rowIndex) =>
      Array.isArray(row)
        ? row.flatMap((cell, cellIndex) =>
            typeof cell === 'string'
              ? [
                  {
                    text: cell,
                    source: {
                      kind: 'docx',
                      block_index: blockIndex,
                      block_type: 'table',
                      row_index: rowIndex,
                      cell_index: cellIndex,
                    },
                  },
                ]
              : [],
          )
        : [],
    )
  })
}

function splitSourceText(text) {
  return text
    .split(
      /(?<!Rs\.)(?<!रु\.)(?<=[.!?;।])\s+|(?<!Rs\.)(?<!रु\.)(?:\r?\n+)/i,
    )
    .map((part) => part.trim())
    .filter(Boolean)
}

function hasMissingAmount(finding) {
  return finding.missing_information.some((item) =>
    missingAmountValues.has(
      item.normalize('NFKC').toLocaleLowerCase().trim(),
    ),
  )
}

function hasAmountPlaceholder(text) {
  return (
    /\(\s*amount\s*\.{2,}\s*\)/i.test(text) ||
    /\bamount\s+to\s+be\s+(?:filled|specified|decided|inserted)\b/i.test(
      text,
    )
  )
}

function hasFrequencyPhrase(tokens) {
  return (
    tokens.some((term) => paymentTimingTerms.has(term)) ||
    containsSequence(tokens, ['every', 'month']) ||
    containsSequence(tokens, ['each', 'month']) ||
    containsSequence(tokens, ['per', 'month']) ||
    containsSequence(tokens, ['once', 'a', 'month'])
  )
}

function getRelevantFindings(evidence, intent) {
  const relevantCategories =
    intent === 'commencement'
      ? new Set(['deadline', 'payment_obligation'])
      : new Set(['payment_obligation'])

  return evidence.findings.filter((finding) =>
    relevantCategories.has(finding.category),
  )
}

function scoreEvidence(evidence, intent) {
  const tokens = getCanonicalTokens(evidence.source_text)
  const tokenSet = new Set(tokens)
  const hasRent = tokenSet.has('rent')
  const relevantFindings = getRelevantFindings(evidence, intent)
  const paymentFindings = relevantFindings.filter(
    (finding) => finding.category === 'payment_obligation',
  )
  const hasPaymentAction = tokens.some((term) => paymentActionTerms.has(term))
  const hasMonthlyRent = containsSequence(tokens, ['monthly', 'rent'])
  const hasRentAmountPhrase =
    containsSequence(tokens, ['rent', 'amount']) ||
    containsSequence(tokens, ['amount', 'of', 'rent'])
  const hasActualAmount =
    /(?:[$€£₹]\s*\d|(?:\bINR\b|\bRs\.?|\bरु\.?)\s*\d|\b\d[\d,]*(?:\.\d+)?\s*(?:INR|rupees?|रुपये|रुपए|रुपया)\b)/i.test(
      evidence.source_text,
    ) && !hasAmountPlaceholder(evidence.source_text)
  const hasPaymentContext =
    paymentFindings.length > 0 ||
    hasPaymentAction ||
    (hasActualAmount &&
      hasRent &&
      (hasMonthlyRent || hasRentAmountPhrase))
  const amountUnspecified =
    hasAmountPlaceholder(evidence.source_text) ||
    paymentFindings.some(hasMissingAmount)
  let score = 0

  if (intent === 'amount') {
    if (
      !hasRent ||
      !hasPaymentContext ||
      (paymentFindings.length === 0 &&
        !hasActualAmount &&
        !hasMonthlyRent &&
        !hasRentAmountPhrase)
    ) {
      return null
    }

    if (hasMonthlyRent || hasRentAmountPhrase) {
      score += 4
    }
    if (paymentFindings.length > 0) {
      score += 4
    }
    if (hasPaymentAction) {
      score += 2
    }
    if (hasActualAmount) {
      score += 2
    }
    if (amountUnspecified) {
      score += 1
    }
  } else if (intent === 'commencement') {
    const hasStartCue = tokens.some((term) =>
      [
        'start',
        'starting',
        'commence',
        'commencement',
        'begin',
        'effective',
      ].includes(term),
    )
    if (!hasRent || !hasStartCue) {
      return null
    }

    score += 4
    if (relevantFindings.some((finding) => finding.category === 'deadline')) {
      score += 2
    }
    if (paymentFindings.length > 0) {
      score += 1
    }
  } else if (intent === 'frequency') {
    if (
      !hasRent ||
      !hasFrequencyPhrase(tokens) ||
      !(hasPaymentContext || hasMonthlyRent)
    ) {
      return null
    }

    score += 4
    if (paymentFindings.length > 0) {
      score += 3
    }
    if (hasPaymentAction) {
      score += 2
    }
  } else if (intent === 'rental_relationship') {
    const hasRelationshipContext =
      containsSequence(tokens, ['rent', 'out']) ||
      containsSequence(tokens, ['let', 'out']) ||
      (hasRent &&
        ['tenant', 'landlord', 'owner', 'property'].some((term) =>
          tokenSet.has(term),
        ))
    if (!hasRelationshipContext) {
      return null
    }

    score += 3
  } else {
    return null
  }

  for (const finding of relevantFindings) {
    if (finding.match_status === 'explicit') {
      score += 1
    }
    if (
      intent === 'amount' &&
      finding.completeness === 'complete' &&
      !hasMissingAmount(finding)
    ) {
      score += 1
    }
  }

  return {
    score,
    findings: relevantFindings,
    amountUnspecified: intent === 'amount' && amountUnspecified,
  }
}

function findRelevantEvidence(question, extraction, findings) {
  if (getQuestionTerms(question).length === 0) {
    return []
  }

  const intent = getQuestionIntent(question)
  if (intent === 'unsupported' || intent === 'ambiguous') {
    return []
  }

  const sameSource = (left, right) =>
    JSON.stringify(left) === JSON.stringify(right)
  const evidence = []

  for (const unit of getSourceUnits(extraction)) {
    for (const sourceText of splitSourceText(unit.text)) {
      if (
        !evidence.some(
          (item) =>
            sameSource(item.source, unit.source) &&
            item.source_text === sourceText,
        )
      ) {
        evidence.push({
          source_text: sourceText,
          source: unit.source,
          findings: findings.filter(
            (finding) =>
              sameSource(finding.source, unit.source) &&
              finding.source_text === sourceText,
          ),
        })
      }
    }
  }

  for (const finding of findings) {
    if (
      !evidence.some(
        (item) =>
          sameSource(item.source, finding.source) &&
          item.source_text === finding.source_text,
      )
    ) {
      evidence.push({
        source_text: finding.source_text,
        source: finding.source,
        findings: findings.filter(
          (item) =>
            sameSource(item.source, finding.source) &&
            item.source_text === finding.source_text,
        ),
      })
    }
  }

  return evidence
    .map((item, index) => ({
      ...item,
      originalOrder: index,
      ...scoreEvidence(item, intent),
    }))
    .filter((item) => Number.isInteger(item.score))
    .sort(
      (left, right) =>
        right.score - left.score || left.originalOrder - right.originalOrder,
    )
    .map(({ source_text, source, findings: matchingFindings, amountUnspecified }) => ({
      source_text,
      source,
      findings: matchingFindings,
      amountUnspecified,
    }))
}

function getSourceLocatorLabel(source, t) {
  if (source.kind === 'pdf') {
    return t.pdfPage.replace('{page}', String(source.page))
  }

  if (source.block_type === 'paragraph') {
    return t.docxParagraph.replace(
      '{block}',
      String(source.block_index + 1),
    )
  }

  return t.docxTable
    .replace('{block}', String(source.block_index + 1))
    .replace('{row}', String(source.row_index + 1))
    .replace('{cell}', String(source.cell_index + 1))
}

function App() {
  const fileInputRef = useRef(null)
  const firstLanguageButtonRef = useRef(null)
  const uploadButtonRef = useRef(null)
  const focusUploadAfterDialogRef = useRef(false)
  const speechRecognitionRef = useRef(null)
  const speechUtteranceRef = useRef(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [extractionError, setExtractionError] = useState('')
  const [extractionResult, setExtractionResult] = useState(null)
  const [isExtracting, setIsExtracting] = useState(false)
  const [question, setQuestion] = useState('')
  const [answerEvidence, setAnswerEvidence] = useState(null)
  const [voiceStatus, setVoiceStatus] = useState('idle')
  const [voiceError, setVoiceError] = useState('')
  const [speechMessage, setSpeechMessage] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [language, setLanguage] = useState(() => {
    const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return savedLanguage === 'en' || savedLanguage === 'hi'
      ? savedLanguage
      : null
  })
  const [explanationLanguage, setExplanationLanguage] = useState(() => {
    const savedLanguage = window.localStorage.getItem(
      EXPLANATION_LANGUAGE_STORAGE_KEY,
    )
    return savedLanguage === 'en' || savedLanguage === 'hi'
      ? savedLanguage
      : 'en'
  })

  const t = translations[language || 'en']
  const speechSynthesisAvailable =
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  const answerText =
    answerEvidence === null
      ? ''
      : answerEvidence.length === 0
        ? t.noEvidenceFound
        : answerEvidence
            .map((item) => {
              const explanationText = item.findings
                .map(
                  (finding) =>
                    `${t.explanationLabel}: ${finding.explanation}`,
                )
                .join('. ')
              return [
                `${t.sourceLocatorLabel}: ${getSourceLocatorLabel(item.source, t)}`,
                item.amountUnspecified ? t.amountUnspecified : '',
                explanationText,
                `${t.sourceTextLabel}: ${item.source_text}`,
              ]
                .filter(Boolean)
                .join('. ')
            })
            .join('. ')
  const rawFindings = extractionResult?.findings
  const findings = Array.isArray(rawFindings)
    ? rawFindings.filter(isValidFinding)
    : []
  const hasMalformedFindings =
    Array.isArray(rawFindings) && findings.length !== rawFindings.length
  const rawCounterQuestions = extractionResult?.counter_questions
  const counterQuestionsAreValid =
    Array.isArray(rawCounterQuestions) &&
    rawCounterQuestions.length === 2 &&
    rawCounterQuestions.every(
      (question) => typeof question === 'string' && question.trim().length > 0,
    )

  useEffect(() => {
    document.documentElement.lang = language || 'en'

    if (language === null) {
      firstLanguageButtonRef.current?.focus()
      return
    }

    if (focusUploadAfterDialogRef.current) {
      focusUploadAfterDialogRef.current = false
      uploadButtonRef.current?.focus()
    }
  }, [language])

  useEffect(() => {
    window.localStorage.setItem(
      EXPLANATION_LANGUAGE_STORAGE_KEY,
      explanationLanguage,
    )
  }, [explanationLanguage])

  useEffect(
    () => () => {
      if (speechRecognitionRef.current) {
        const recognition = speechRecognitionRef.current
        speechRecognitionRef.current = null
        recognition.abort()
      }

      speechUtteranceRef.current = null
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    },
    [],
  )

  const cancelVoiceInput = () => {
    if (speechRecognitionRef.current) {
      const recognition = speechRecognitionRef.current
      speechRecognitionRef.current = null
      recognition.abort()
    }

    setVoiceStatus('idle')
    setVoiceError('')
  }

  const stopSpeaking = () => {
    speechUtteranceRef.current = null
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
  }

  const startVoiceInput = () => {
    if (voiceStatus === 'listening') {
      speechRecognitionRef.current?.stop()
      return
    }

    const SpeechRecognitionConstructor =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognitionConstructor) {
      setVoiceStatus('error')
      setVoiceError(t.voiceUnsupported)
      return
    }

    setVoiceError('')
    setVoiceStatus('idle')
    let recognition
    try {
      recognition = new SpeechRecognitionConstructor()
    } catch {
      setVoiceStatus('error')
      setVoiceError(t.voiceError)
      return
    }

    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.onstart = () => {
      if (speechRecognitionRef.current === recognition) {
        setVoiceStatus('listening')
      }
    }
    recognition.onresult = (event) => {
      if (speechRecognitionRef.current !== recognition) {
        return
      }

      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || '')
        .filter(Boolean)
        .join(' ')
        .trim()

      if (transcript) {
        setQuestion(transcript)
        setAnswerEvidence(null)
        setSpeechMessage('')
      }
    }
    recognition.onerror = (event) => {
      if (speechRecognitionRef.current !== recognition) {
        return
      }

      const errorKeyByType = {
        'not-allowed': 'voicePermissionDenied',
        'service-not-allowed': 'voiceServiceError',
        'audio-capture': 'voiceMicrophoneUnavailable',
        network: 'voiceNetworkError',
        'no-speech': 'voiceNoSpeech',
        'language-not-supported': 'voiceLanguageUnsupported',
      }
      setVoiceError(t[errorKeyByType[event.error]] || t.voiceError)
      setVoiceStatus('error')
    }
    recognition.onend = () => {
      if (speechRecognitionRef.current !== recognition) {
        return
      }

      speechRecognitionRef.current = null
      setVoiceStatus((status) =>
        status === 'listening' ? 'idle' : status,
      )
    }

    speechRecognitionRef.current = recognition
    try {
      recognition.start()
    } catch (error) {
      speechRecognitionRef.current = null
      setVoiceStatus('error')
      setVoiceError(
        error?.name === 'NotAllowedError'
          ? t.voicePermissionDenied
          : error?.name === 'NotFoundError'
            ? t.voiceMicrophoneUnavailable
            : t.voiceError,
      )
    }
  }

  const handleQuestionChange = (event) => {
    setQuestion(event.target.value)
    setAnswerEvidence(null)
    setSpeechMessage('')
    setVoiceError('')
    setVoiceStatus((status) => (status === 'error' ? 'idle' : status))
    stopSpeaking()
  }

  const handleQuestionSubmit = async (event) => {
    event.preventDefault()
    if (voiceStatus === 'processing' || voiceStatus === 'listening') {
      return
    }
    if (!question.trim()) {
      setVoiceStatus('error')
      setVoiceError(t.questionRequired)
      return
    }

    setVoiceStatus('processing')
    setVoiceError('')
    setSpeechMessage('')
    setAnswerEvidence(null)
    stopSpeaking()

    await new Promise((resolve) => window.setTimeout(resolve, 0))
    try {
      setAnswerEvidence(
        findRelevantEvidence(question, extractionResult, findings),
      )
      setVoiceStatus('idle')
    } catch {
      setVoiceStatus('error')
      setVoiceError(t.questionError)
    }
  }

  const speakAnswer = () => {
    if (!speechSynthesisAvailable) {
      setSpeechMessage(t.speechUnavailable)
      return
    }

    setSpeechMessage('')
    const utterance = new window.SpeechSynthesisUtterance(answerText)
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN'
    utterance.onstart = () => {
      if (speechUtteranceRef.current === utterance) {
        setIsSpeaking(true)
      }
    }
    utterance.onend = () => {
      if (speechUtteranceRef.current === utterance) {
        speechUtteranceRef.current = null
        setIsSpeaking(false)
      }
    }
    utterance.onerror = () => {
      if (speechUtteranceRef.current === utterance) {
        speechUtteranceRef.current = null
        setIsSpeaking(false)
        setSpeechMessage(t.speechError)
      }
    }

    speechUtteranceRef.current = utterance
    try {
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(utterance)
    } catch {
      speechUtteranceRef.current = null
      setIsSpeaking(false)
      setSpeechMessage(t.speechError)
    }
  }

  const selectLanguage = (nextLanguage, fromDialog = false) => {
    cancelVoiceInput()
    stopSpeaking()
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage)
    focusUploadAfterDialogRef.current = fromDialog
    setLanguage(nextLanguage)
  }

  const handleLanguageDialogKeyDown = (event) => {
    if (event.key !== 'Tab') {
      return
    }

    const buttons = event.currentTarget.querySelectorAll('button')
    const firstButton = buttons[0]
    const lastButton = buttons[buttons.length - 1]

    if (event.shiftKey && document.activeElement === firstButton) {
      event.preventDefault()
      lastButton.focus()
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault()
      firstButton.focus()
    }
  }

  const openFilePicker = () => {
    if (!isExtracting && fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.click()
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) {
      return `${bytes} ${bytes === 1 ? 'byte' : t.byte}`
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    cancelVoiceInput()
    stopSpeaking()
    setQuestion('')
    setAnswerEvidence(null)
    setSpeechMessage('')
    setExtractionError('')
    setExtractionResult(null)

    const fileName = file.name.toLowerCase()
    const hasAllowedExtension =
      fileName.endsWith('.pdf') || fileName.endsWith('.docx')

    if (!hasAllowedExtension) {
      setSelectedFile(null)
      setFileError('invalidFile')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null)
      setFileError('fileTooLarge')
      return
    }

    setFileError('')
    setSelectedFile(file)
  }

  const removeFile = () => {
    if (isExtracting) {
      return
    }

    cancelVoiceInput()
    stopSpeaking()
    setQuestion('')
    setAnswerEvidence(null)
    setSpeechMessage('')
    setSelectedFile(null)
    setFileError('')
    setExtractionError('')
    setExtractionResult(null)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleAnalyze = async () => {
    if (!selectedFile || isExtracting) {
      return
    }

    cancelVoiceInput()
    stopSpeaking()
    setQuestion('')
    setAnswerEvidence(null)
    setSpeechMessage('')
    setIsExtracting(true)
    setFileError('')
    setExtractionError('')
    setExtractionResult(null)

    const formData = new FormData()
    formData.append('file', selectedFile)
    formData.append('explanation_language', explanationLanguage)

    try {
      const response = await fetch('/documents/analyze', {
        method: 'POST',
        body: formData,
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        setExtractionError(
          extractionErrorKeyByStatus[response.status] || 'extractionFailed',
        )
        return
      }

      if (!result || typeof result.text !== 'string') {
        setExtractionError('extractionFailed')
        return
      }

      setExtractionResult(result)
    } catch {
      setExtractionError('connection')
    } finally {
      setIsExtracting(false)
    }
  }

  const extractionErrorMessage =
    extractionError === 'connection'
      ? t.connectionError
      : extractionError
        ? t[extractionError] || t.extractionFailed
        : ''

  return (
    <main className="app" lang={language || 'en'}>
      <header className="navbar">
        <div className="logo">पन्ना<span>.</span></div>
        <div className="navbar-actions">
          <span className="tagline">{t.tagline}</span>
          <label className="visually-hidden" htmlFor="language-select">
            {t.languageLabel}
          </label>
          <select
            id="language-select"
            className="language-select"
            value={language || 'en'}
            onChange={(event) => selectLanguage(event.target.value)}
            aria-label={t.languageLabel}
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">{t.eyebrow}</p>

        <h1>
          {t.heading}
          <br />
          <span>{t.headingEmphasis}</span>
        </h1>

        <p className="description">{t.description}</p>

        <div className="upload-card" aria-busy={isExtracting}>
          <div className="upload-icon">↑</div>
          <h2>{t.uploadHeading}</h2>
          <p>{t.uploadInstructions}</p>
          <div className="explanation-language-control">
            <label htmlFor="explanation-language">
              {t.explanationLanguageLabel}
            </label>
            <select
              id="explanation-language"
              className="language-select"
              value={explanationLanguage}
              onChange={(event) => setExplanationLanguage(event.target.value)}
              aria-describedby="explanation-language-help"
              disabled={isExtracting}
            >
              <option value="en">{t.explanationEnglish}</option>
              <option value="hi">{t.explanationHindi}</option>
            </select>
            <small id="explanation-language-help">
              {t.explanationLanguageHelp}
            </small>
          </div>
          <input
            ref={fileInputRef}
            id="document-upload"
            className="file-input"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            aria-label={t.chooseFileLabel}
            aria-describedby={fileError ? 'file-error' : 'file-help'}
            tabIndex="-1"
            disabled={isExtracting}
          />
          <button
            ref={uploadButtonRef}
            type="button"
            onClick={openFilePicker}
            aria-controls="document-upload"
            disabled={isExtracting}
          >
            {selectedFile ? t.chooseAnotherDocument : t.chooseDocument}
          </button>

          {selectedFile && (
            <div
              className="selected-file"
              role="status"
              aria-live="polite"
              aria-label={`${t.selectedFile}: ${selectedFile.name}, ${formatFileSize(selectedFile.size)}`}
            >
              <div className="selected-file-details">
                <span className="selected-file-name">{selectedFile.name}</span>
                <span className="selected-file-size">
                  {formatFileSize(selectedFile.size)}
                </span>
              </div>
              <button
                type="button"
                className="remove-file"
                onClick={removeFile}
                aria-label={t.removeFile.replace('{name}', selectedFile.name)}
                disabled={isExtracting}
              >
                {t.remove}
              </button>
            </div>
          )}

          {fileError && (
            <p id="file-error" className="file-error" role="alert">
              {t[fileError]}
            </p>
          )}
          <span id="file-help" className="visually-hidden">
            {t.fileHelp}
          </span>
          <small>{t.fileFormats}</small>

          {selectedFile && (
            <button
              type="button"
              className="extract-button"
              onClick={handleAnalyze}
              disabled={isExtracting}
            >
              {t.analyzeDocument}
            </button>
          )}

          {isExtracting && (
            <p className="extraction-status" role="status" aria-live="polite">
              {t.analyzingDocument}
            </p>
          )}

          {extractionErrorMessage && (
            <p className="file-error" role="alert">
              {extractionErrorMessage}
            </p>
          )}
        </div>

        {extractionResult && (
          <section
            className="extraction-results question-panel"
            aria-labelledby="question-heading"
          >
            <h2 id="question-heading">{t.questionHeading}</h2>
            <p className="question-description">{t.questionDescription}</p>
            <form className="question-form" onSubmit={handleQuestionSubmit}>
              <label htmlFor="agreement-question">{t.questionLabel}</label>
              <textarea
                id="agreement-question"
                className="question-textarea"
                value={question}
                onChange={handleQuestionChange}
                placeholder={t.questionPlaceholder}
                aria-describedby="voice-disclosure voice-status"
                rows="3"
              />
              <div className="question-actions">
                <button
                  type="button"
                  className="question-button question-voice-button"
                  onClick={startVoiceInput}
                  aria-pressed={voiceStatus === 'listening'}
                  disabled={voiceStatus === 'processing'}
                >
                  {voiceStatus === 'listening' ? t.stopListening : t.voiceInput}
                </button>
                <button
                  type="submit"
                  className="question-button question-submit-button"
                  disabled={
                    voiceStatus === 'processing' ||
                    voiceStatus === 'listening'
                  }
                >
                  {t.submitQuestion}
                </button>
              </div>
              <p id="voice-disclosure" className="voice-disclosure">
                {t.voiceDisclosure}
              </p>
              <p
                id="voice-status"
                className={`voice-status voice-status-${voiceStatus}`}
                role={voiceStatus === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {voiceStatus === 'listening'
                  ? t.voiceListening
                  : voiceStatus === 'processing'
                    ? t.voiceProcessing
                    : voiceStatus === 'error'
                      ? voiceError || t.voiceError
                      : t.voiceIdle}
              </p>
            </form>

            {answerEvidence !== null && (
              <div className="question-answer" aria-labelledby="answer-heading">
                <h3 id="answer-heading">{t.answerHeading}</h3>
                {answerEvidence.length === 0 ? (
                  <p className="analysis-fallback" role="status">
                    {t.noEvidenceFound}
                  </p>
                ) : (
                  <div className="answer-list">
                    {answerEvidence.map((item, index) => (
                      <article className="answer-card" key={index}>
                        <p className="finding-detail finding-locator">
                          <strong>{t.sourceLocatorLabel}:</strong>{' '}
                          {getSourceLocatorLabel(item.source, t)}
                        </p>
                        {item.amountUnspecified && (
                          <p className="finding-detail answer-unspecified">
                            {t.amountUnspecified}
                          </p>
                        )}
                        {item.findings.map((finding, findingIndex) => (
                          <p
                            className="finding-detail answer-explanation"
                            key={`${finding.category}-${findingIndex}`}
                          >
                            <strong>{t.explanationLabel}:</strong>{' '}
                            <span lang={explanationLanguage}>
                              {finding.explanation}
                            </span>
                          </p>
                        ))}
                        <p className="finding-field-label">
                          <strong>{t.sourceTextLabel}:</strong>
                        </p>
                        <blockquote className="finding-source-text">
                          {item.source_text}
                        </blockquote>
                      </article>
                    ))}
                  </div>
                )}
                <div className="speech-controls">
                  {speechSynthesisAvailable ? (
                    <>
                      <button
                        type="button"
                        className="question-button question-submit-button"
                        onClick={speakAnswer}
                      >
                        {t.replayAnswer}
                      </button>
                      <button
                        type="button"
                        className="question-button question-secondary-button"
                        onClick={stopSpeaking}
                        disabled={!isSpeaking}
                      >
                        {t.stopAnswer}
                      </button>
                    </>
                  ) : (
                    <p className="speech-message" role="status">
                      {t.speechUnavailable}
                    </p>
                  )}
                  {speechMessage && speechSynthesisAvailable && (
                    <p className="speech-message" role="status">
                      {speechMessage}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {extractionResult && (
          <details className="extraction-results analysis-results">
            <summary className="analysis-summary">
              <span
                id="analysis-results-heading"
                role="heading"
                aria-level="2"
              >
                {t.analysisResults}
              </span>
            </summary>
            <p className="analysis-disclaimer" role="note">
              {t.analysisDisclaimer}
            </p>
            <section
              className="analysis-group"
              aria-labelledby="findings-heading"
            >
              <h3 id="findings-heading">{t.findingsHeading}</h3>
              {!Array.isArray(rawFindings) ? (
                <p className="analysis-fallback" role="status">
                  {t.findingsUnavailable}
                </p>
              ) : rawFindings.length === 0 ? (
                <p className="analysis-fallback" role="status">
                  {t.noFindings}
                </p>
              ) : (
                <>
                  {findings.length > 0 && (
                    <div className="findings-list">
                      {findings.map((finding, index) => (
                        <article className="finding-card" key={index}>
                          <div className="finding-title-row">
                            <h4>{t.categories[finding.category]}</h4>
                            <div className="finding-badges">
                              <span className="finding-badge">
                                {t.matchStatusLabel}:{' '}
                                {finding.match_status === 'explicit'
                                  ? t.explicitMatch
                                  : t.uncertainMatch}
                              </span>
                              <span
                                className={`finding-badge finding-completeness-${finding.completeness}`}
                              >
                                {t.completenessLabel}:{' '}
                                {finding.completeness === 'complete'
                                  ? t.complete
                                  : t.incomplete}
                              </span>
                            </div>
                          </div>
                          <p className="finding-detail">
                            <strong>{t.explanationLabel}:</strong>{' '}
                            <span lang={explanationLanguage}>
                              {finding.explanation}
                            </span>
                          </p>
                          <p className="finding-field-label">
                            <strong>{t.sourceTextLabel}:</strong>
                          </p>
                          <blockquote className="finding-source-text">
                            {finding.source_text}
                          </blockquote>
                          <p className="finding-detail finding-locator">
                            <strong>{t.sourceLocatorLabel}:</strong>{' '}
                            {getSourceLocatorLabel(finding.source, t)}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                  {findings.length === 0 && (
                    <p className="analysis-fallback" role="status">
                      {t.findingsUnavailable}
                    </p>
                  )}
                  {hasMalformedFindings && findings.length > 0 && (
                    <p className="analysis-fallback" role="status">
                      {t.someFindingsUnavailable}
                    </p>
                  )}
                </>
              )}
            </section>
            <section
              className="analysis-group"
              aria-labelledby="counter-questions-heading"
            >
              <h3 id="counter-questions-heading">
                {t.counterQuestionsHeading}
              </h3>
              {counterQuestionsAreValid ? (
                <ol
                  className="counter-questions"
                  lang={explanationLanguage}
                >
                  {rawCounterQuestions.map((question, index) => (
                    <li key={index}>{question}</li>
                  ))}
                </ol>
              ) : (
                <p className="analysis-fallback" role="status">
                  {t.counterQuestionsUnavailable}
                </p>
              )}
            </section>
            <p className="extraction-status" role="status" aria-live="polite">
              {t.analysisComplete}
            </p>
          </details>
        )}

        {extractionResult && (
          <section
            className="extraction-results"
            aria-labelledby="extraction-results-heading"
          >
            <h2 id="extraction-results-heading">{t.extractionResults}</h2>
            <p className="extraction-status" role="status" aria-live="polite">
              {t.extractionComplete}
            </p>
            {Array.isArray(extractionResult.pages) ? (
              <div className="extraction-pages">
                {extractionResult.pages.map((page) => (
                  <article className="extraction-page" key={page.page}>
                    <h3>
                      {t.page} {page.page}
                    </h3>
                    <p className="extraction-text">
                      {page.text || t.emptyPage}
                    </p>
                  </article>
                ))}
              </div>
            ) : Array.isArray(extractionResult.content) ? (
              <div className="extraction-content">
                {extractionResult.content.map((block, index) => {
                  if (
                    !block ||
                    typeof block !== 'object' ||
                    Array.isArray(block)
                  ) {
                    return null
                  }

                  if (block.type === 'table') {
                    if (
                      !Array.isArray(block.rows) ||
                      !block.rows.every(
                        (row) =>
                          Array.isArray(row) &&
                          row.every((cell) => typeof cell === 'string'),
                      )
                    ) {
                      return null
                    }

                    return (
                      <div className="extraction-table-scroll" key={index}>
                        <table>
                          <tbody>
                            {block.rows.map((row, rowIndex) => (
                              <tr key={rowIndex}>
                                {row.map((cell, cellIndex) => (
                                  <td key={cellIndex}>{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  }

                  if (
                    block.type !== 'paragraph' ||
                    typeof block.text !== 'string'
                  ) {
                    return null
                  }

                  return (
                    <p className="extraction-text" key={index}>
                      {block.text}
                    </p>
                  )
                })}
              </div>
            ) : (
              <p className="extraction-text">{extractionResult.text}</p>
            )}
          </section>
        )}

        <p className="disclaimer">{t.disclaimer}</p>
      </section>

      {language === null && (
        <div className="language-overlay">
          <section
            className="language-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="language-dialog-title"
            aria-describedby="language-dialog-description"
            onKeyDown={handleLanguageDialogKeyDown}
          >
            <h2 id="language-dialog-title">{t.welcomeTitle}</h2>
            <p id="language-dialog-description">{t.welcomeDescription}</p>
            <div className="language-choices">
              <button
                ref={firstLanguageButtonRef}
                type="button"
                onClick={() => selectLanguage('en', true)}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => selectLanguage('hi', true)}
              >
                हिन्दी
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default App