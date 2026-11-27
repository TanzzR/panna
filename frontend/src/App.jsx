import './App.css'
import { useEffect, useRef, useState } from 'react'

const LANGUAGE_STORAGE_KEY = 'panna-language'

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
    extractDocument: 'Extract document text',
    extracting: 'Extracting document text…',
    extractionComplete: 'Text extraction complete.',
    extractionResults: 'Extracted document text',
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
    extractDocument: 'दस्तावेज़ का पाठ निकालें',
    extracting: 'दस्तावेज़ का पाठ निकाला जा रहा है…',
    extractionComplete: 'दस्तावेज़ से पाठ निकालना पूरा हुआ।',
    extractionResults: 'दस्तावेज़ से निकाला गया पाठ',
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

function App() {
  const fileInputRef = useRef(null)
  const firstLanguageButtonRef = useRef(null)
  const uploadButtonRef = useRef(null)
  const focusUploadAfterDialogRef = useRef(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [extractionError, setExtractionError] = useState('')
  const [extractionResult, setExtractionResult] = useState(null)
  const [isExtracting, setIsExtracting] = useState(false)
  const [language, setLanguage] = useState(() => {
    const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return savedLanguage === 'en' || savedLanguage === 'hi'
      ? savedLanguage
      : null
  })

  const t = translations[language || 'en']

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

  const selectLanguage = (nextLanguage, fromDialog = false) => {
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

    setSelectedFile(null)
    setFileError('')
    setExtractionError('')
    setExtractionResult(null)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleExtract = async () => {
    if (!selectedFile || isExtracting) {
      return
    }

    setIsExtracting(true)
    setFileError('')
    setExtractionError('')
    setExtractionResult(null)

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const response = await fetch('/documents/extract', {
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
              onClick={handleExtract}
              disabled={isExtracting}
            >
              {t.extractDocument}
            </button>
          )}

          {isExtracting && (
            <p className="extraction-status" role="status" aria-live="polite">
              {t.extracting}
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