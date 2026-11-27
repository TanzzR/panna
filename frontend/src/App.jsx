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
    disclaimer:
      'पन्ना कानूनी दस्तावेज़ों को समझने में मदद करता है। यह कानूनी सलाह नहीं देता।',
    languageLabel: 'भाषा / Language',
    byte: 'बाइट',
  },
}

function App() {
  const fileInputRef = useRef(null)
  const firstLanguageButtonRef = useRef(null)
  const uploadButtonRef = useRef(null)
  const focusUploadAfterDialogRef = useRef(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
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
    if (fileInputRef.current) {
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
    setSelectedFile(null)
    setFileError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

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

        <div className="upload-card">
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
          />
          <button
            ref={uploadButtonRef}
            type="button"
            onClick={openFilePicker}
            aria-controls="document-upload"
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
        </div>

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